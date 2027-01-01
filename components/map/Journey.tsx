'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Place } from '@/lib/geo/place'
import { toSector } from '@/lib/geo/postcode'
import { trades, tradeOf, type TradeId } from '@/lib/trades'
import { validateStone, type StoneFields } from '@/lib/validate'
import { loadLand } from './land'
import { setTrip, useTrip } from './store'
import type { View, World } from './world'

type Step = 'map' | 'old' | 'new' | 'road' | 'join' | 'joined'
/** Same as in site.css: the panel sits beside the view instead of under it. */
const SIDE_BY_SIDE = '(min-width: 900px), (min-width: 640px) and (orientation: landscape)'
type Errors = Partial<Record<keyof StoneFields, string>>

const miles = (m: number) => { const n = m < 10 ? m.toFixed(1).replace('.0', '') : String(Math.round(m)); return `${n} mile${n === '1' ? '' : 's'}` }
const lists = { england: 'See it on the National Heritage List for England', scotland: 'See it on the trove.scot record', wales: 'Read the Cadw listing', 'northern-ireland': 'Search the Northern Ireland Buildings Database' }

export default function Journey({ total }: { total: number }) {
  const { place, name, trade, stones } = useTrip()
  const [step, setStep] = useState<Step>('map')
  const [postcode, setPostcode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [nameError, setNameError] = useState<{ name?: string; trade?: string }>({})
  const [mile, setMile] = useState<number | null>(null)
  const [join, setJoin] = useState({ email: '', website: '', consent: false })
  const [joinErrors, setJoinErrors] = useState<Errors>({})
  const [ready, setReady] = useState(false)
  const [flying, setFlying] = useState(false)

  const canvas = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const world = useRef<World | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  /** Tells the 3D view which part of the canvas the panel leaves free. */
  const measure = useCallback(() => {
    const el = canvas.current, p = panel.current
    if (!el || !p || !world.current) return
    const c = el.getBoundingClientRect(), r = p.getBoundingClientRect()
    const wide = matchMedia(SIDE_BY_SIDE).matches
    const top = 76
    world.current.resize(Math.round(c.width), Math.round(c.height), wide
      ? { left: r.right - c.left + 24, top, right: c.width - 24, bottom: c.height - 24 }
      : { left: 12, top, right: c.width - 12, bottom: Math.max(top + 120, r.top - c.top - 10) })
  }, [])

  useEffect(() => {
    let gone = false
    const start = async () => {
      // Without real graphics hardware the still picture is kinder. ?scene=3d overrides this, for testing.
      const forced = new URLSearchParams(location.search).get('scene') === '3d'
      const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forced })
      if (!probe) return
      probe.getExtension('WEBGL_lose_context')?.loseContext()
      const family = getComputedStyle(document.documentElement).getPropertyValue('--font-stone') || 'serif'
      const [{ createWorld }, lights, map] = await Promise.all([
        import('./world'),
        fetch('/map/lights.bin').then((r) => r.arrayBuffer()),
        fetch('/map/uk.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })),
        document.fonts.load(`700 40px ${family}`).catch(() => []),
      ])
      if (gone) return
      world.current = createWorld(canvas.current!, {
        lights: new Uint16Array(lights), map, family,
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        small: innerWidth < 900,
        onReady: () => setReady(true),
        onTooSlow: () => { if (forced) return false; setReady(false); world.current?.dispose(); world.current = null; return true },
      })
      measure()
    }
    start().catch((err) => console.error('3D scene unavailable', err))
    const sized = new ResizeObserver(measure)
    sized.observe(canvas.current!); sized.observe(panel.current!)
    const seen = new IntersectionObserver(([e]) => world.current?.setShown(e.isIntersecting))
    seen.observe(stage.current!)
    return () => { gone = true; sized.disconnect(); seen.disconnect(); world.current?.dispose(); world.current = null }
  }, [measure])

  useEffect(() => { fetch('/api/stones').then((r) => (r.ok ? r.json() : [])).then((list) => setTrip({ stones: list })).catch(() => {}) }, [])
  useEffect(() => {
    const own = step === 'joined' && place ? [{ x: place.x, y: place.y }] : []
    world.current?.setFresh(stones, own)
  }, [stones, ready, step, place])

  // Once the visitor has started, each new step is announced by moving to its heading
  useEffect(() => { if (moved.current) heading.current?.focus({ preventScroll: true }) }, [step])
  useEffect(() => { world.current?.carve(name) }, [name, ready])

  const show = (v: View) => world.current?.setView(v)
  const go = (s: Step) => { moved.current = true; setStep(s) }

  async function find(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const area = toSector(postcode)
    if (!area) { setError('Enter a UK postcode, such as CB2 1AB, or just its first half.'); document.getElementById('j-postcode')?.focus(); return }
    setBusy(true)
    try {
      // Only the area is sent, never the whole postcode
      const res = await fetch(`/api/place?area=${encodeURIComponent(area)}`)
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      const found = data as Place
      if (world.current) {
        const land = await loadLand(found)
        setTrip({ place: found })
        setFlying(true)
        await world.current?.dive(found, land)
        world.current?.raiseOld(found.town ?? found.area, miles(found.nearest.miles))
      } else setTrip({ place: found })
      go('old')
    } catch {
      setError('The map could not be reached. Check your connection and try again.')
    } finally { setBusy(false); setFlying(false) }
  }

  function setStone() { show('new'); world.current?.carve(name); world.current?.raiseNew(); go('new') }

  function walk(e: React.FormEvent) {
    e.preventDefault()
    const errs = { ...(!name.trim() && { name: 'Enter your business name.' }), ...(!trade && { trade: 'Choose the closest trade.' }) }
    setNameError(errs)
    if (errs.name || errs.trade) { document.getElementById(errs.name ? 'j-name' : 'j-trade')?.focus(); return }
    setMile(null); show('road'); world.current?.setRoad(true); go('road')
  }

  async function restart() { setMile(null); setError(''); setBusy(true); setFlying(true); await world.current?.climb(); setFlying(false); setBusy(false); go('map') }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const f: StoneFields = { business: name, ...join }
    const errs = validateStone(f)
    setJoinErrors(errs)
    const first = (['email', 'website', 'consent'] as const).find((k) => errs[k])
    if (first) { document.getElementById(`j-${first}`)?.focus(); return }
    setBusy(true)
    try {
      const res = await fetch('/api/stones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, area: place!.area }) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Your stone was not sent. Please try again.'); return }
      setFlying(true)
      await world.current?.climb()
      go('joined')
    } catch { setError('Your stone was not sent. Check your connection and try again.') } finally { setBusy(false); setFlying(false) }
  }

  const near = place?.nearest
  const where = place && (place.town ? `${place.town}, ${place.area}` : place.area)
  const ideas = trade ? tradeOf(trade).ideas : []

  return (
    <section id="milestone" ref={stage} className={`journey ${step === 'map' || step === 'joined' ? 'is-night' : 'is-day'}`} aria-label="Find your milestone">
      <canvas ref={canvas} className={ready ? 'ready' : ''} aria-hidden />
      <div ref={panel} className={`panel ${step === 'map' ? 'panel-open' : ''} ${flying ? 'away' : ''}`} inert={flying}>
        {step === 'map' && (
          <>
            <h1 ref={heading} tabIndex={-1} className="h-giant">Put your business on the map</h1>
            <p className="lead">Each of these {total.toLocaleString('en-GB')} lights is a real old milestone or guide post. Find the one nearest you, then set your own stone for the AI age beside it.</p>
            <form onSubmit={find} noValidate className="ask">
              <label htmlFor="j-postcode">Your business postcode</label>
              <div className="ask-row">
                <input id="j-postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" autoCapitalize="characters" spellCheck={false} maxLength={10} aria-invalid={!!error} aria-describedby="j-postcode-help" />
                <button type="submit" className="btn" disabled={busy}>{busy ? 'Finding it…' : 'Find my milestone'}</button>
              </div>
              <p role="alert" className="field-error">{error}</p>
              <p id="j-postcode-help" className="small">We only look up the area, such as CB2 1, never the full postcode.</p>
            </form>
          </>
        )}

        {step === 'old' && place && near && (
          <>
            <h2 ref={heading} tabIndex={-1} className="h-mid">{near.miles < 0.3 ? 'Your nearest waymarker is just around the corner' : `Your nearest waymarker stands about ${miles(near.miles)} to the ${near.direction}`}</h2>
            <dl className="facts">
              <div><dt>Recorded as</dt><dd>{near.name}</dd></div>
              {near.date && <div><dt>Dates from</dt><dd>{near.date.replace(' - ', ' to ')}</dd></div>}
              {near.listed && <div><dt>Protected by law since</dt><dd>{near.listed}</dd></div>}
            </dl>
            <p className="small">The marker and its place are real. {ready && `Our drawing of it is not a likeness, and we carved it to point to you. The hills are the real land around ${where}, made about twice as tall. `}<a href={near.url} target="_blank" rel="noreferrer">{lists[near.kind]}<span className="sr-only"> (opens in a new tab)</span></a></p>
            <div className="actions">
              <button type="button" className="btn" onClick={setStone}>Set my stone beside it</button>
              <button type="button" className="text-btn" onClick={restart} disabled={busy}>Try another postcode</button>
            </div>
          </>
        )}

        {step === 'new' && (
          <form onSubmit={walk} noValidate>
            <h2 ref={heading} tabIndex={-1} className="h-mid">Now carve your own</h2>
            <p className="mt-2">It reads 0 miles, because this is where you start.</p>
            <div className="fields">
              <div>
                <label htmlFor="j-name">Business name</label>
                <input id="j-name" value={name} onChange={(e) => { setTrip({ name: e.target.value }); setNameError({ ...nameError, name: undefined }) }} maxLength={40} autoComplete="organization" aria-invalid={!!nameError.name} aria-describedby={nameError.name ? 'e-name' : undefined} />
                {nameError.name && <p id="e-name" className="field-error">{nameError.name}</p>}
              </div>
              <div>
                <label htmlFor="j-trade">What you do</label>
                <select id="j-trade" value={trade} onChange={(e) => { setTrip({ trade: e.target.value as TradeId }); setNameError({ ...nameError, trade: undefined }) }} aria-invalid={!!nameError.trade} aria-describedby={nameError.trade ? 'e-trade' : undefined}>
                  <option value="">Choose the closest</option>
                  {trades.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                {nameError.trade && <p id="e-trade" className="field-error">{nameError.trade}</p>}
              </div>
            </div>
            <div className="actions">
              <button type="submit" className="btn">Show me the road ahead</button>
              <button type="button" className="text-btn" onClick={() => { show('old'); go('old') }}>Back</button>
            </div>
          </form>
        )}

        {step === 'road' && (
          <>
            <h2 ref={heading} tabIndex={-1} className="h-mid">Three miles AI could take you first</h2>
            <ol className="miles">
              {ideas.map((i, n) => (
                <li key={i.title}>
                  <button type="button" aria-expanded={mile === n} aria-controls={`mile-${n}`} onClick={() => { const next = mile === n ? null : n; setMile(next); show(next === null ? 'road' : (`mile${next + 1}` as View)) }}>
                    <span className="mile-no" aria-hidden>{n + 1}</span>{i.title}
                  </button>
                  <p id={`mile-${n}`} hidden={mile !== n}>{i.how}</p>
                </li>
              ))}
            </ol>
            <p className="small">These are common starting points for your trade. Yours may differ, and that is what the free consultation is for.</p>
            <div className="actions">
              <a href="#contact" className="btn">Book a free consultation</a>
              <button type="button" className="text-btn" onClick={() => { setMile(null); show('new'); go('join') }}>Add my stone to the map</button>
              <button type="button" className="text-btn" onClick={() => { setMile(null); world.current?.setRoad(false); show('new'); go('new') }}>Back</button>
            </div>
          </>
        )}

        {step === 'join' && place && (
          <form onSubmit={send} noValidate>
            <h2 ref={heading} tabIndex={-1} className="h-mid">Add {name} to the public map</h2>
            <p className="mt-2">Visitors will see your business name and area, {where}. A person checks each stone first, and may email you to confirm it is yours.</p>
            <div className="fields">
              <div>
                <label htmlFor="j-email">Your business email</label>
                <input id="j-email" type="email" autoComplete="email" maxLength={200} value={join.email} onChange={(e) => setJoin({ ...join, email: e.target.value })} aria-invalid={!!joinErrors.email} aria-describedby={joinErrors.email ? 'e-email' : undefined} />
                {joinErrors.email && <p id="e-email" className="field-error">{joinErrors.email}</p>}
              </div>
              <div>
                <label htmlFor="j-website">Website (optional)</label>
                <input id="j-website" type="url" autoComplete="url" maxLength={200} value={join.website} onChange={(e) => setJoin({ ...join, website: e.target.value })} aria-invalid={!!joinErrors.website} aria-describedby={joinErrors.website ? 'e-website' : undefined} />
                {joinErrors.website && <p id="e-website" className="field-error">{joinErrors.website}</p>}
              </div>
            </div>
            <label className="tick"><input id="j-consent" type="checkbox" checked={join.consent} onChange={(e) => setJoin({ ...join, consent: e.target.checked })} aria-invalid={!!joinErrors.consent} aria-describedby={joinErrors.consent ? 'e-consent' : undefined} /> <span>I can speak for this business, and I agree to its name and area being shown. My email stays private. <a href="/privacy-policy">Privacy policy</a></span></label>
            {joinErrors.consent && <p id="e-consent" className="field-error">{joinErrors.consent}</p>}
            <p role="alert" className="field-error">{error}</p>
            <div className="actions">
              <button type="submit" className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send my stone'}</button>
              <button type="button" className="text-btn" onClick={() => { setError(''); show('road'); go('road') }}>Back</button>
            </div>
          </form>
        )}

        {step === 'joined' && place && (
          <>
            <h2 ref={heading} tabIndex={-1} className="h-mid">Your stone is on its way</h2>
            <p className="mt-2">{ready && `The bright light at ${where} is yours, and only you can see it for now. `}Once a person has checked your stone, everyone will see it on the map.</p>
            <div className="actions">
              <a href="#contact" className="btn">Book a free consultation</a>
              <button type="button" className="text-btn" onClick={() => { setJoin({ email: '', website: '', consent: false }); go('map') }}>Look up another postcode</button>
            </div>
          </>
        )}
      </div>
      <p className="sr-only" role="status">{flying ? (step === 'map' ? 'Travelling to your area.' : 'Returning to the map.') : ''}</p>
    </section>
  )
}
