'use client'

import { useEffect, useRef, useState } from 'react'
import type { CarveEvent } from '@/app/api/carve/route'
import { tradeOf, trades, type Carving, type TradeId } from '@/lib/carve/trades'
import { setStory, useStory } from './store'

type Mode = 'website' | 'trade'

const manualNote = {
  unreadable: 'We could not read that website. Some sites block visits like ours. Tell us your trade and we will carve it from that.',
  unsuitable: 'We could not find a business to carve at that address. Check it, or tell us your trade instead.',
  busy: 'Our AI can’t take this one right now. Tell us your trade and we will show you ideas that suit it.',
}

export default function Carve() {
  const { phase, carving, activeIdea } = useStory()
  const [mode, setMode] = useState<Mode>('website')
  const [address, setAddress] = useState('')
  const [name, setName] = useState('')
  const [trade, setTrade] = useState<TradeId | ''>('')
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const call = useRef<AbortController | null>(null)

  useEffect(() => () => call.current?.abort(), [])
  useEffect(() => { if (phase === 'carved') title.current?.focus({ preventScroll: true }) }, [phase])

  // Wait for the new panel, or the browser scrolls relative to the one being replaced
  const toTop = () => requestAnimationFrame(() => scrollTo({ top: 0 }))
  const reveal = (c: Carving) => { setStory({ phase: 'carved', carving: c, activeIdea: -1 }); toTop() }
  const askTrade = (note: string, known?: string) => {
    setStory({ phase: 'rock' })
    setMode('trade')
    setError(note)
    if (known) setName(known.slice(0, 32))
  }

  async function readWebsite(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const typed = address.trim()
    if (!typed) { setError('Enter a website address, such as yourbusiness.co.uk.'); document.getElementById('address')?.focus(); return }
    const ctrl = (call.current = new AbortController())
    setProgress(`Reading ${typed.replace(/^https?:\/\//i, '').replace(/\/$/, '')}`)
    setStory({ phase: 'working', carving: null })
    toTop()
    try {
      const res = await fetch('/api/carve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: typed }), signal: ctrl.signal })
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}))
        setStory({ phase: 'rock' })
        setError(data.error || 'That did not work. Try again, or tell us your trade instead.')
        return
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let rest = ''
      for (;;) {
        const { value, done } = await reader.read()
        const lines = (rest + (value ?? '')).split('\n')
        rest = lines.pop()!
        for (const line of lines) {
          const ev = JSON.parse(line) as CarveEvent
          if (ev.type === 'site') setProgress(`Found ${ev.name}. Choosing three ideas`)
          else if (ev.type === 'done') return reveal(ev.carving)
          else return askTrade(manualNote[ev.reason], ev.name)
        }
        if (done) throw new Error('Ended early')
      }
    } catch {
      if (!ctrl.signal.aborted) askTrade('The connection dropped. Try again, or tell us your trade instead.')
    }
  }

  function carveTrade(e: React.FormEvent) {
    e.preventDefault()
    if (!trade) { setError('Choose the closest trade.'); document.getElementById('trade')?.focus(); return }
    setError('')
    reveal({ name: name.trim() || 'Your business', trade, ideas: tradeOf(trade).ideas.map((i) => ({ ...i })) })
  }

  if (phase === 'working') return (
    <section id="carve" data-shot="hero" className="story story-scene" aria-label="Carving your business">
      <div className="slab slab-slim">
        <p role="status" className="h-small working">{progress}</p>
        <p className="mt-2">This usually takes under half a minute.</p>
        <button type="button" className="text-btn mt-3" onClick={() => { call.current?.abort(); setStory({ phase: 'rock' }) }}>Stop</button>
      </div>
    </section>
  )

  if (phase === 'carved' && carving) return (
    <section id="carve" data-shot="hero" className="story story-scene" aria-labelledby="carved-title">
      <div className="slab">
        <h1 id="carved-title" ref={title} tabIndex={-1} className="h-mid">{carving.name}, and three jobs AI could take on</h1>
        <ol className="ideas">
          {carving.ideas.map((idea, i) => (
            <li key={idea.title} className={activeIdea === i ? 'on' : ''}>
              <h2><button type="button" aria-expanded={activeIdea === i} aria-controls={`idea-${i}`} onClick={() => setStory({ activeIdea: activeIdea === i ? -1 : i })}><span className="spray" aria-hidden>{i + 1}</span>{idea.title}</button></h2>
              <div id={`idea-${i}`} hidden={activeIdea !== i}>
                <p>{idea.how}</p>
                {idea.noticed && <p className="mt-2">On your website: <q>{idea.noticed}</q></p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="note">{carving.seen ? `Written by AI from the homepage of ${carving.seen.host}. It can get things wrong, so treat these as a starting point.` : `General ideas for this kind of business, not written about yours. Nothing was sent to an AI.`}</p>
        <div className="actions">
          <a href="#time" className="btn">See what they cost you in hours</a>
          <button type="button" className="text-btn" onClick={() => { setStory({ phase: 'rock', carving: null, activeIdea: -1 }); setMode('website'); setError(''); toTop() }}>Carve another</button>
        </div>
      </div>
    </section>
  )

  return (
    <section id="carve" data-shot="hero" className="story hero" aria-labelledby="hero-title">
      <div className="hero-words">
        <h1 id="hero-title" className="h-giant">Let’s carve your business</h1>
        <p className="lead">Enter your website address. Your shopfront comes out of the rock, and AI suggests three jobs it could take off your hands.</p>
        {mode === 'website' ? (
          <form onSubmit={readWebsite} noValidate className="ask">
            <label htmlFor="address">Your website address</label>
            <div className="ask-row">
              <input id="address" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} placeholder="yourbusiness.co.uk" maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} aria-invalid={!!error} aria-describedby="ask-error ask-note" />
              <button type="submit" className="btn">Carve my business</button>
            </div>
            <p id="ask-error" role="alert" className="field-error">{error}</p>
            <p id="ask-note" className="ask-note">We read your homepage once and don’t keep it. The text goes to Claude, an AI made by Anthropic.</p>
            <button type="button" className="text-btn" onClick={() => { setMode('trade'); setError('') }}>No website? Choose your trade</button>
          </form>
        ) : (
          <form onSubmit={carveTrade} noValidate className="ask">
            <p role="alert" className="field-error">{error}</p>
            <div className="ask-pair">
              <div><label htmlFor="shop-name">Business name</label><input id="shop-name" autoComplete="organization" maxLength={32} value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div><label htmlFor="trade">Trade</label><select id="trade" value={trade} onChange={(e) => setTrade(e.target.value as TradeId)}><option value="">Choose the closest</option>{trades.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            </div>
            <div className="actions"><button type="submit" className="btn">Carve my business</button>
            <button type="button" className="text-btn" onClick={() => { setMode('website'); setError('') }}>Use a website address</button></div>
          </form>
        )}
      </div>
    </section>
  )
}
