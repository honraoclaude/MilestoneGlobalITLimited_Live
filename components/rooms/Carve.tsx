'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import Stage from '@/components/stone/Stage'
import type { Stage as Progress } from '@/components/stone/ShopScene'
import { enquire, stream, type Trouble } from '@/lib/live/client'
import { examplePlan } from '@/lib/live/examples'
import type { Plan } from '@/lib/live/plan'

const ShopScene = dynamic(() => import('@/components/stone/ShopScene'), { ssr: false })
type Spot = Plan['ideas'][number]['spot']
const where: Record<Spot, string> = { door: 'At the door', window: 'In the window', sign: 'On the sign', upstairs: 'Upstairs' }
const host = (s: string) => s.trim().replace(/^[a-z]+:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0]

export default function Carve() {
  const [by, setBy] = useState<'address' | 'words'>('address')
  const [address, setAddress] = useState('')
  const [description, setDescription] = useState('')
  const [progress, setProgress] = useState<Progress>('rough')
  const [status, setStatus] = useState('')
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [colour, setColour] = useState<string | null>(null)
  const [example, setExample] = useState(false)
  const [lit, setLit] = useState<Spot | null>(null)
  const result = useRef<HTMLHeadingElement>(null), field = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const call = useRef<AbortController>(null)
  const busy = !plan && progress !== 'rough'

  useEffect(() => () => call.current?.abort(), [])
  useEffect(() => { if (plan) result.current?.focus({ preventScroll: true }) }, [plan])

  function show(p: Plan, c: string | null, isExample: boolean) {
    setTrouble(null); setColour(c); setPlan(p); setExample(isExample); setProgress('done'); setLit(p.ideas[0].spot)
    setStatus(`${p.name} is carved. Three ideas are ready to read.`)
  }
  function again() {
    setPlan(null); setProgress('rough'); setLit(null); setStatus(''); setTrouble(null)
    setTimeout(() => field.current?.focus({ preventScroll: true }))
  }
  async function carve(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setTrouble(null); setProgress('opening'); setStatus(by === 'address' ? `Opening ${host(address) || 'your website'}` : 'Reading what you wrote')
    call.current = new AbortController()
    const failed = await stream('carve', by === 'address' ? { address } : { description }, (line) => {
      if (line.step === 'read') { setProgress('read'); setStatus(`Reading “${line.title || line.host}”`) }
      if (line.step === 'thinking') { setProgress('thinking'); setStatus('Working out where AI could help') }
      if (line.step === 'done') show(line.plan, line.colour, false)
    }, call.current.signal)
    if (failed && !call.current.signal.aborted) {
      setTrouble(failed); setProgress('rough'); setStatus('')
      if (failed.code === 'site') setBy('words')
      if (failed.code !== 'resting') field.current?.focus({ preventScroll: true })
    }
  }

  return (
    <section id="carve" className="room room-sky" aria-labelledby="carve-title">
      <Stage image="/stills/shop.webp" imageAlt="A small café carved out of honey-coloured stone" className="stage-right" alt={plan ? `${plan.name}, a ${plan.trade}, carved as a small stone building` : 'A large boulder of honey-coloured stone, waiting to be carved'}>
        {(p) => <ShopScene {...p} stage={progress} chalk={plan?.name ?? (by === 'address' ? host(address) || 'Your business' : 'Your business')} plan={plan} colour={colour} lit={lit} />}
      </Stage>
      <div className="wrap room-text">
        {!plan ? (
          <div className="col">
            <h1 id="carve-title" className="display">See AI work on your own business</h1>
            <p className="lead">Type in your website. AI reads the front page, we carve your premises out of stone, and you get three jobs AI could take off your hands.</p>
            <form onSubmit={carve} className="mt-7" noValidate>
              {by === 'address' ? <>
                <label htmlFor="address">Your website address</label>
                <div className="join">
                  <input ref={field} id="address" name="address" value={address} onChange={(e) => setAddress(e.target.value)} inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} placeholder="yourshop.co.uk" maxLength={300} disabled={busy} aria-describedby="carve-note carve-trouble" />
                  <button className="btn" disabled={busy}>{busy ? 'Carving…' : 'Carve my business'}</button>
                </div>
              </> : <>
                <label htmlFor="description">Your business in a sentence</label>
                <textarea ref={field} id="description" name="description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A two-chair barber shop in Leeds. Walk-ins only, closed Mondays." maxLength={500} disabled={busy} aria-describedby="carve-note carve-trouble" />
                <button className="btn mt-3" disabled={busy}>{busy ? 'Carving…' : 'Carve my business'}</button>
              </>}
              <p id="carve-trouble" role="alert" className="trouble">{trouble?.message}</p>
              {trouble?.code === 'resting' || trouble?.code === 'busy' || trouble?.code === 'failed' ? <button type="button" className="btn btn-plain mb-3" onClick={() => show(examplePlan, '#2F6B5E', true)}>See an example instead</button> : null}
              <p id="carve-note" className="note">
                {busy ? <span className="working">{status}</span> : <>
                  <button type="button" className="text-btn" onClick={() => { setBy(by === 'address' ? 'words' : 'address'); setTrouble(null) }}>{by === 'address' ? 'No website? Describe your business' : 'Use a website address'}</button>
                  <span className="block mt-1">We read the public front page once and do not save it.</span>
                </>}
              </p>
            </form>
          </div>
        ) : (
          <div className="col">
            {example && <p className="made-up">This is an example we wrote earlier, about a made-up café. It is not live AI.</p>}
            <h1 id="carve-title" ref={result} tabIndex={-1} className="display display-name">{plan.name}</h1>
            <p className="lead mt-2">Three places AI could help a {plan.trade.replace(/^(a|an) /i, '')}.</p>
            <ul className="ideas">
              {plan.ideas.map((i) => (
                <li key={i.spot + i.title}>
                  <button type="button" aria-expanded={lit === i.spot} onClick={() => setLit(lit === i.spot ? null : i.spot)}>
                    <span className="idea-spot">{where[i.spot]}</span>
                    <span className="idea-title">{i.title}</span>
                  </button>
                  {lit === i.spot && <div className="idea-body"><p>{i.idea}</p><p className="because">{i.seen}</p></div>}
                </li>
              ))}
            </ul>
            <p className="keep"><strong>Keep this one human.</strong> {plan.keep}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn" onClick={() => enquire(example ? 'I would like to talk about how AI could help my business.' : `I tried the live demo for ${plan.name}. I would like to talk about:\n${plan.ideas.map((i) => `- ${i.title}`).join('\n')}`, example ? '' : plan.name)}>Talk to us about these</button>
              <button type="button" className="btn btn-plain" onClick={again}>Carve another</button>
            </div>
            <p className="note mt-4">{example ? '' : 'Written by AI from your words, so check anything that matters. These are starting points, not promises.'}</p>
          </div>
        )}
        <p className="sr-only" role="status">{status}</p>
      </div>
    </section>
  )
}
