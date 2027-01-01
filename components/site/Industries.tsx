'use client'

import { useState } from 'react'
import { industries } from '@/lib/content'
import IndustryArt from './IndustryArt'

export default function Industries() {
  const [at, setAt] = useState(0)
  const [cut, setCut] = useState(50)
  const v = industries[at]
  return (
    <section id="industries" className="bg-bone text-ink" aria-labelledby="industries-title">
      <div className="wrap py-20 lg:py-28">
        <h2 id="industries-title" className="display">Then and now</h2>
        <p className="lead mt-5">Same trade, same people, far fewer sticky notes. Pick your business and drag the line.</p>
        <div className="industry-tabs mt-9" role="group" aria-label="Choose an industry">
          {industries.map((n, i) => <button key={n.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setCut(50) }}>{n.name}</button>)}
        </div>
        <div className="compare mt-6" style={{ '--cut': `${cut}%` } as React.CSSProperties}>
          <div className="absolute inset-0"><IndustryArt id={v.id} now /></div>
          <div className="compare-then"><IndustryArt id={v.id} now={false} /></div>
          <span className="compare-tag left-0" aria-hidden>Then</span>
          <span className="compare-tag right-0" aria-hidden>Now</span>
          <span className="compare-line" aria-hidden><svg viewBox="0 0 48 48"><path d="M24 2 42 9l4 17-9 17-15 3L5 38 2 20 9 6Z" fill="#C6FF3D" stroke="#16161A" strokeWidth="3.500" /><path d="m18 16-8 8 8 8M30 16l8 8-8 8" fill="none" stroke="#16161A" strokeWidth="4" /></svg></span>
          <input type="range" min={0} max={100} value={cut} onChange={(e) => setCut(+e.target.value)} aria-label={`${v.name}: compare then and now`} aria-valuetext={`${cut}% the old way, ${100 - cut}% the AI-assisted way`} />
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2" aria-live="polite">
          <div><h3 className="h-small">Then</h3><p className="mt-2 max-w-[46ch] text-lg">{v.then}</p></div>
          <div><h3 className="h-small">Now, with AI lending a hand</h3><p className="mt-2 max-w-[46ch] text-lg">{v.now}</p></div>
        </div>
        <p className="mt-8 text-sm">These scenes show the sort of thing we can help with. They are not client stories.</p>
      </div>
    </section>
  )
}
