'use client'

import { useEffect, useRef, useState } from 'react'
import { steps } from '@/lib/content'
import { world } from '@/components/journey/world'

export default function Process() {
  const list = useRef<HTMLOListElement>(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    const read = () => {
      let n = 0
      list.current?.querySelectorAll('li').forEach((li, i) => { if (li.getBoundingClientRect().top < innerHeight * 0.62) n = i + 1 })
      world.step = n
      setAt(n)
    }
    read()
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [])
  return (
    <section id="process" className="process" aria-labelledby="process-title">
      <div className="wrap grid gap-x-10 py-20 lg:grid-cols-12 lg:py-28">
        <div className="process-side lg:col-span-6">
          <div id="process-stage" className="process-stage" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/stills/process.webp" alt="" width={800} height={1000} loading="lazy" className="panel-still" />
          </div>
        </div>
        <div className="lg:col-span-6">
          <h2 id="process-title" className="display">Four marks in the stone</h2>
          <p className="lead mt-5">The whole process, short enough to carve.</p>
          <ol ref={list} className="steps">
            {steps.map((s, i) => (
              <li key={s.name} className={i < at ? 'cut' : ''}>
                <span className="numeral" aria-hidden>{['I', 'II', 'III', 'IV'][i]}</span>
                <div><h3 className="h-mid">{s.name}</h3><p className="mt-2 max-w-[44ch] text-lg">{s.line}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
