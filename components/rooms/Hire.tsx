'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { Mood } from '@/components/stone/CairnScene'
import Stage from '@/components/stone/Stage'
import { enquire, stream, type Trouble } from '@/lib/live/client'
import { jobs, type Job } from '@/lib/live/examples'

const CairnScene = dynamic(() => import('@/components/stone/CairnScene'), { ssr: false })
const own: Job = { id: 'own', label: 'Give it your own job', business: '', instruction: '', material: '', example: '' }
const split = (s: string) => {
  const [work, checks = ''] = s.split(/\n\s*={3,}\s*(?:\n|$)/)
  // Hide the divider while it is still arriving
  return { work: work.replace(/\n\s*=*\s*$/, ''), checks: checks.split('\n').map((c) => c.replace(/^[-•]\s*/, '').trim()).filter(Boolean) }
}

export default function Hire() {
  const [name, setName] = useState('Cobble')
  const [job, setJob] = useState<Job>(jobs[0])
  const [business, setBusiness] = useState(jobs[0].business)
  const [material, setMaterial] = useState(jobs[0].material)
  const [change, setChange] = useState('')
  const [out, setOut] = useState('')
  const [mood, setMood] = useState<Mood>('waiting')
  const [seconds, setSeconds] = useState(0)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [example, setExample] = useState(false)
  const [copied, setCopied] = useState(false)
  const call = useRef<AbortController>(null), paper = useRef<HTMLDivElement>(null)
  const busy = mood === 'thinking' || mood === 'writing'
  const who = name.trim() || 'Cobble'
  const { work, checks } = split(out)

  useEffect(() => () => call.current?.abort(), [])
  useEffect(() => {
    if (!busy) return
    const from = performance.now()
    setSeconds(0)
    const t = setInterval(() => setSeconds((performance.now() - from) / 1000), 200)
    return () => { clearInterval(t); setSeconds((performance.now() - from) / 1000) }
  }, [busy])

  function pick(j: Job) {
    setJob(j); setBusiness(j.business); setMaterial(j.material); setTrouble(null)
  }
  async function start(again?: string) {
    const previous = again ? out : ''
    setTrouble(null); setExample(false); setCopied(false); setOut(''); setMood('thinking')
    paper.current?.scrollIntoView({ block: 'nearest' })
    call.current = new AbortController()
    let text = ''
    const failed = await stream('work', { business, job: `${job.instruction}\n\n${material}`, ...(again && { previous, change: again }) }, (line) => {
      if (line.text) { text += line.text; setOut(text); setMood('writing') }
    }, call.current.signal)
    if (call.current.signal.aborted) return
    if (failed) { setTrouble(failed); setMood('waiting'); setOut(previous) } else { setMood('done'); setChange('') }
  }
  const ready = material.trim().length > 14

  return (
    <section id="hire" className="room room-granite" aria-labelledby="hire-title">
      <Stage image="/stills/cairn.webp" className="stage-left" alt={`${who}, an assistant made of stacked pebbles, at a stone desk`}>
        {(p) => <CairnScene {...p} name={who} mood={mood} />}
      </Stage>
      <div className="wrap room-text">
        <div className="col col-right">
          <h2 id="hire-title" className="display display-m">Give a new assistant one real job</h2>
          <p className="lead">No training and no tea breaks. Hand over some paperwork and watch the clock.</p>

          <form className="sheet" onSubmit={(e) => { e.preventDefault(); if (!busy && ready) start() }}>
            <fieldset disabled={busy}>
              <legend>The job</legend>
              <div className="chips">
                {[...jobs, own].map((j) => <label key={j.id} className="chip"><input type="radio" name="job" checked={job.id === j.id} onChange={() => pick(j)} /><span>{j.label}</span></label>)}
              </div>
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                <div><label htmlFor="starter">Your assistant’s name</label><input id="starter" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} /></div>
                <div><label htmlFor="business">Your kind of business</label><input id="business" value={business} maxLength={100} placeholder="a family dental practice" onChange={(e) => setBusiness(e.target.value)} /></div>
                <div className="sm:col-span-2">
                  <label htmlFor="material">{job.id === 'own' ? 'What needs doing? Paste in anything it should work from' : job.instruction}</label>
                  <textarea id="material" rows={5} value={material} maxLength={1800} onChange={(e) => setMaterial(e.target.value)} placeholder="Write a polite message telling customers we are closed on Monday for stocktaking." />
                </div>
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button className="btn" disabled={busy || !ready}>{busy ? `${who} is on it` : `Hand it to ${who}`}</button>
              <p className="note">{job.id === 'own' ? 'Leave out names and private details. We do not save this.' : 'A made-up example. Change the words if you like.'}</p>
            </div>
            <p role="alert" className="trouble">{trouble?.message}</p>
            {trouble && job.example && <button type="button" className="btn btn-plain" onClick={() => { setTrouble(null); setExample(true); setOut(job.example); setMood('done'); setSeconds(0) }}>See an example instead</button>}
          </form>

          <div ref={paper} className={`paper ${out || busy ? '' : 'hidden'}`}>
            {example
              ? <p className="made-up">We wrote this example in advance. It is not live AI.</p>
              : <div className="clock" role="timer" aria-label={`${Math.round(seconds)} seconds`}>
                  <span className="ticks" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <i key={i} className={i < seconds ? 'on' : ''} />)}</span>
                  <span>{busy ? `${Math.floor(seconds)} s` : `Done in ${Math.max(2, Math.ceil(seconds))} seconds`}</span>
                </div>}
            <div className="written" aria-live="polite" aria-busy={busy}>{work || (busy ? `${who} is reading it through.` : '')}</div>
            {checks.length > 0 && <div className="checks"><h3>{who} needs you to check</h3><ul>{checks.map((c) => <li key={c}>{c}</li>)}</ul></div>}
            {mood === 'done' && <>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" className="btn btn-plain" onClick={() => navigator.clipboard.writeText(work).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy'}</button>
                <button type="button" className="btn" onClick={() => enquire(`I gave your AI assistant a job (${job.id === 'own' ? 'one of my own' : job.label.toLowerCase()}) and would like to talk about having one in my business.`)}>I’d like one of these</button>
              </div>
              {!example && <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (change.trim()) start(change.trim()) }}>
                <label htmlFor="change">Ask {who} to change something</label>
                <div className="join"><input id="change" value={change} maxLength={400} placeholder="Make it shorter and a bit warmer" onChange={(e) => setChange(e.target.value)} /><button className="btn" disabled={!change.trim()}>Change it</button></div>
              </form>}
            </>}
          </div>
        </div>
      </div>
    </section>
  )
}
