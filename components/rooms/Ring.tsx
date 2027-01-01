'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { Line } from '@/components/stone/PhoneScene'
import Stage from '@/components/stone/Stage'
import { enquire, request } from '@/lib/live/client'
import { MAX_CALLER_TURNS, shops, type Slip, type Turn } from '@/lib/live/shops'
import { canListen, listen, pause, ringTone, speak } from '@/lib/live/voice'

const PhoneScene = dynamic(() => import('@/components/stone/PhoneScene'), { ssr: false })
const noSlip: Slip = { name: '', about: '', when: '', next: '' }
const slipRows: [keyof Slip, string][] = [['name', 'Who rang'], ['about', 'What about'], ['when', 'When'], ['next', 'Do next']]

export default function Ring() {
  const [shop, setShop] = useState(shops[0])
  const [line, setLine] = useState<Line>('idle')
  const [turns, setTurns] = useState<Turn[]>([])
  const [slip, setSlip] = useState(noSlip)
  const [typed, setTyped] = useState('')
  const [hearing, setHearing] = useState('')
  const [trouble, setTrouble] = useState('')
  const [example, setExample] = useState(false)
  const [mic, setMic] = useState(false)
  const [over, setOver] = useState(false)
  const call = useRef<AbortController>(null), ear = useRef<AbortController>(null)
  const said = useRef<Turn[]>([]), byVoice = useRef(false), log = useRef<HTMLOListElement>(null), field = useRef<HTMLInputElement>(null)
  const onCall = line !== 'idle'

  useEffect(() => {
    setMic(canListen())
    return () => { call.current?.abort(); ear.current?.abort() }
  }, [])
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }) }, [turns, hearing, line])

  const add = (t: Turn) => { said.current = [...said.current, t]; setTurns(said.current) }
  const begin = () => {
    call.current?.abort(); ear.current?.abort()
    call.current = new AbortController()
    said.current = []; byVoice.current = false
    setTurns([]); setSlip(noSlip); setTrouble(''); setExample(false); setOver(false); setLine('ringing')
    // On a phone, bring the telephone and the conversation onto one screen
    if (matchMedia('(max-width: 1023px)').matches) requestAnimationFrame(() => document.querySelector('#ring .stage')?.scrollIntoView())
    return call.current.signal
  }
  const hangUp = () => { call.current?.abort(); ear.current?.abort(); setLine('idle'); setHearing(''); setOver(true) }

  async function ring() {
    const signal = begin()
    // Wakes up speech on phones, which only allow it straight after a tap
    if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''))
    await ringTone(2, signal)
    if (signal.aborted) return
    await say(shop.greeting, signal)
  }
  async function say(words: string, signal: AbortSignal, last = false) {
    add({ who: 'desk', text: words }); setLine('desk')
    await speak(words, signal)
    if (signal.aborted) return
    if (last) return hangUp()
    setLine('caller')
    if (byVoice.current) hear(); else if (matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true })
  }
  async function answer(words: string) {
    const signal = call.current!.signal
    setTyped(''); setTrouble(''); add({ who: 'caller', text: words }); setLine('waiting')
    const r = await request<{ say: string; slip: Slip; ended: boolean }>('call', { shop: shop.id, turns: said.current.slice(1) }, signal)
    if (signal.aborted) return
    if ('trouble' in r) {
      said.current = said.current.slice(0, -1); setTurns(said.current); setTyped(words)
      setTrouble(r.trouble.message); byVoice.current = false
      if (r.trouble.code === 'failed' || r.trouble.code === 'input') setLine('caller'); else hangUp()
      return
    }
    setSlip(r.data.slip)
    const count = said.current.filter((t) => t.who === 'caller').length
    await say(r.data.say, signal, r.data.ended || count >= MAX_CALLER_TURNS)
  }
  async function hear() {
    byVoice.current = true; setTrouble(''); setHearing('Listening…')
    ear.current = new AbortController()
    const heard = await listen(ear.current.signal, setHearing)
    setHearing('')
    if (ear.current.signal.aborted || call.current?.signal.aborted) return
    if ('text' in heard) return answer(heard.text)
    byVoice.current = false
    setTrouble(heard.problem === 'blocked' ? 'Your browser would not let us use the microphone. Type instead.' : 'We did not hear anything. Press Speak to try again, or type.')
  }
  async function playExample() {
    const signal = begin()
    setExample(true)
    await ringTone(1, signal)
    for (const t of [{ who: 'desk' as const, text: shop.greeting }, ...shop.example.turns]) {
      if (signal.aborted) return
      add(t); setLine(t.who)
      await speak(t.text, signal)
      await pause(350, signal)
    }
    if (!signal.aborted) { setSlip(shop.example.slip); hangUp() }
  }
  const filled = slipRows.some(([k]) => slip[k])

  return (
    <section id="ring" className="room room-slate" aria-labelledby="ring-title">
      <div className={`wrap callroom ${onCall ? 'on-call' : ''}`}>
        <div className="ring-head">
          <h2 id="ring-title" className="display display-m">Ring a shop that always picks up</h2>
          <p className="lead">It is lunchtime and nobody can get to the phone. Choose a made-up business, ring it, and see what the owner finds waiting.</p>
        </div>
        <div className="ring-left">
          <fieldset disabled={onCall} className="directory">
            <legend>Who shall we ring?</legend>
            {shops.map((s) => <label key={s.id}><input type="radio" name="shop" checked={shop.id === s.id} onChange={() => { setShop(s); setTurns([]); setSlip(noSlip); setOver(false); setTrouble('') }} /><span><b>{s.name}</b><small>{s.trade}</small></span></label>)}
          </fieldset>
          {onCall
            ? <button type="button" className="btn btn-red" onClick={hangUp}>Hang up</button>
            : <button type="button" className="btn btn-pale" onClick={ring}>{over ? 'Ring again' : `Ring ${shop.name}`}</button>}
          <p className="note mt-3">Turn your sound on. These businesses are made up, and the voice is a computer’s.</p>
        </div>
        <Stage image="/stills/phone.webp" className="stage-mid" alt="A telephone carved from white marble, with a slate dial">
          {(p) => <PhoneScene {...p} line={line} />}
        </Stage>
        <div className="ring-right">
          {turns.length === 0 && !onCall && <div className="try"><h3>Try asking</h3><ul>{shop.tryAsking.map((t) => <li key={t}>“{t}”</li>)}</ul></div>}
          {(turns.length > 0 || onCall) && <>
            {example && <p className="made-up">This is an example call we wrote in advance. It is not live AI.</p>}
            <ol ref={log} className="talk" aria-live="polite" aria-label="What was said" tabIndex={0}>
              {line === 'ringing' && <li className="quiet">Ringing…</li>}
              {turns.map((t, i) => <li key={i} className={t.who}><span className="sr-only">{t.who === 'desk' ? `${shop.name}: ` : 'You: '}</span>{t.text}</li>)}
              {line === 'waiting' && <li className="quiet">Thinking…</li>}
              {hearing && <li className="quiet">{hearing}</li>}
            </ol>
            {onCall && !example && line !== 'ringing' && <form className="mt-3" onSubmit={(e) => { e.preventDefault(); if (line === 'caller' && typed.trim()) { ear.current?.abort(); answer(typed.trim()) } }}>
              <label htmlFor="say">Your turn to talk</label>
              <div className="join">
                <input ref={field} id="say" value={typed} maxLength={300} autoComplete="off" onChange={(e) => setTyped(e.target.value)} placeholder={shop.tryAsking[0]} />
                <button className="btn btn-pale" disabled={line !== 'caller' || !typed.trim()}>Say it</button>
              </div>
              {mic && <p className="note mt-2"><button type="button" className="text-btn" disabled={line !== 'caller' || !!hearing} onClick={hear}>Speak instead</button><span className="block">Your browser turns speech into text, and may send the sound to its maker to do so.</span></p>}
            </form>}
          </>}
          <p role="alert" className="trouble">{trouble}</p>
          {trouble && !onCall && <button type="button" className="btn btn-pale" onClick={playExample}>Hear an example call</button>}
          {filled && <div className="slip">
            <h3>Left for the owner</h3>
            <dl>{slipRows.map(([k, label]) => slip[k] && <div key={k}><dt>{label}</dt><dd>{slip[k]}</dd></div>)}</dl>
            {over && <button type="button" className="btn mt-4" onClick={() => enquire('I rang your AI receptionist and would like to talk about having one for my business.')}>I’d like this for my phone</button>}
          </div>}
        </div>
      </div>
    </section>
  )
}
