'use client'

import { useEffect, useRef, useState } from 'react'
import { ages, questions, scoreQuiz } from '@/lib/quiz'
import { services } from '@/lib/content'
import { eraInfo } from '@/components/journey/eraInfo'
import { emit } from '@/components/journey/world'
import QuizArt from './QuizArt'
import { drawResult } from './resultImage'

export default function Quiz() {
  const [picks, setPicks] = useState<number[]>([])
  const [started, setStarted] = useState(false)
  const head = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const q = questions[picks.length]
  const step = started ? picks.length : -1

  useEffect(() => {
    if (!moved.current) return
    head.current?.focus({ preventScroll: true })
    document.getElementById('which-age')?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [step])
  const go = (fn: () => void) => { moved.current = true; fn() }

  return (
    <section id="which-age" className="quiz" aria-label="Which age is your business in?">
      <div className="wrap flex min-h-[calc(100svh-4rem)] flex-col justify-center py-16">
        {!started ? (
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 ref={head} tabIndex={-1} className="display">Which age is your business in?</h2>
              <p className="lead mt-6">Five quick questions and one honest answer. Nobody fails, and nobody marks your spelling.</p>
              <button type="button" className="btn btn-ink mt-8" onClick={() => go(() => setStarted(true))}>Start the five questions</button>
            </div>
            <ul className="grid grid-cols-3 gap-5 lg:col-span-5" aria-hidden>
              {eraInfo.map((e, i) => <li key={e.id}><svg viewBox="0 0 24 24" className="h-auto w-full" style={{ rotate: `${[-8, 5, -3, 6, -5, 3][i]}deg` }}><path d={e.icon} fill="#16161A" fillRule="evenodd" /></svg></li>)}
            </ul>
          </div>
        ) : q ? (
          <div>
            <div className="flex items-center justify-between gap-4">
              <p className="font-semibold">Question {picks.length + 1} of {questions.length}</p>
              <button type="button" className="text-btn" onClick={() => go(() => (picks.length ? setPicks(picks.slice(0, -1)) : setStarted(false)))}>Back</button>
            </div>
            <h2 ref={head} tabIndex={-1} className="display display-m mt-3">{q.ask}</h2>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {q.answers.map((a, i) => (
                <li key={a.label} className="flex">
                  <button type="button" className={`answer answer-${i}`} onClick={() => go(() => setPicks([...picks, i]))}>
                    <QuizArt id={a.art} />
                    <span>{a.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Result picks={picks} head={head} again={() => go(() => { setPicks([]); setStarted(false) })} />
        )}
      </div>
    </section>
  )
}

function Result({ picks, head, again }: { picks: number[]; head: React.RefObject<HTMLHeadingElement | null>; again: () => void }) {
  const r = scoreQuiz(picks), age = ages[r.age], service = services.find((s) => s.id === r.service)!
  const [img, setImg] = useState<{ url: string; file: File } | null>(null)
  const [canShare, setCanShare] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    let url = '', dead = false
    drawResult(r.age).then((blob) => {
      if (dead) return
      const file = new File([blob], `${age.title.toLowerCase().replace(/\s+/g, '-')}.png`, { type: 'image/png' })
      url = URL.createObjectURL(blob)
      setImg({ url, file })
      setCanShare(!!navigator.canShare?.({ files: [file] }))
    }).catch(() => setNote('The picture could not be made in this browser. The result above is still yours.'))
    return () => { dead = true; URL.revokeObjectURL(url) }
  }, [r.age, age.title])

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <ol className="result-line" aria-label={`Your place on the timeline: age ${r.age + 1} of 6`}>
          {eraInfo.map((e, i) => <li key={e.id} className={i === r.age ? 'here' : i < r.age ? 'past' : ''}><svg viewBox="0 0 24 24" aria-hidden><path d={e.icon} fillRule="evenodd" /></svg><span>{e.name}</span></li>)}
        </ol>
        <h2 ref={head} tabIndex={-1} className="result-title" style={{ fontFamily: `var(--font-${age.era === 'milestone' ? 'body' : age.era})` }}>
          <span className="sr-only">Your business is in the </span>{age.title}
        </h2>
        <p className="lead mt-4">{age.line}</p>
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="h-small">What you already do well</h3>
            <ul className="mt-3 space-y-3">{r.good.map((g) => <li key={g}>{g}</li>)}</ul>
          </div>
          <div>
            <h3 className="h-small">The next sensible step</h3>
            <p className="mt-3">{r.next}</p>
            <p className="mt-3">The tool for it: <a href={`#service-${service.id}`} className="inline-link">{service.name}</a></p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a href="#contact" className="btn btn-ink" onClick={() => emit('enquiry', `We got “${age.title}” in your quiz, and I would like to talk about ${service.name === 'AI consulting' ? service.name : service.name.toLowerCase().replace('ai ', 'AI ')}.`)}>Book a free consultation</a>
          <button type="button" className="text-btn" onClick={again}>Start again</button>
        </div>
        <p className="mt-8 max-w-[60ch] text-sm">This is a light-hearted guide, not a professional assessment or a guarantee.</p>
      </div>
      <div className="lg:col-span-4">
        {img && (
          <figure className="mx-auto max-w-[17rem] lg:max-w-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={`Picture to share: our business is in the ${age.title}`} width={1080} height={1350} className="h-auto w-full" />
            <figcaption className="mt-4 flex flex-wrap gap-3">
              <a href={img.url} download={img.file.name} className="btn btn-line">Save the picture</a>
              {canShare && <button type="button" className="btn btn-line" onClick={() => navigator.share({ files: [img.file], title: age.title }).catch(() => null)}>Share it</button>}
            </figcaption>
          </figure>
        )}
        {note && <p role="status">{note}</p>}
      </div>
    </div>
  )
}
