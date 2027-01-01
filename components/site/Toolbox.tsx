'use client'

import { useEffect, useRef, useState } from 'react'
import { services } from '@/lib/content'
import { world } from '@/components/journey/world'

export default function Toolbox() {
  const [at, setAt] = useState(0)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const pick = (i: number) => { setAt(i); world.tool = i; world.toolRx = 0; world.toolRy = 0 }

  // links such as #service-automation open that tool, wherever they are on the page
  useEffect(() => {
    const open = (hash: string) => {
      const i = services.findIndex((s) => `#service-${s.id}` === hash)
      if (i >= 0) pick(i)
    }
    open(location.hash)
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#service-"]')
      if (a) open(a.getAttribute('href')!)
    }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [])

  const key = (e: React.KeyboardEvent) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!d) return
    e.preventDefault()
    const i = (at + d + services.length) % services.length
    pick(i)
    document.getElementById(`service-${services[i].id}`)?.focus()
  }
  const s = services[at]

  return (
    <section id="services" className="tools" aria-labelledby="services-title">
      <div className="wrap py-20 lg:py-28">
        <h2 id="services-title" className="display">Pick up a better tool</h2>
        <p className="lead mt-5">Five of them, all sharp, none of them heavy. Choose one and turn it over.</p>
        <div className="mt-10 grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <div role="tablist" aria-label="Our services" aria-orientation="vertical" className="tool-tabs lg:col-span-4" onKeyDown={key}>
            {services.map((v, i) => (
              <button key={v.id} id={`service-${v.id}`} type="button" role="tab" aria-selected={i === at} aria-controls="tool-panel" tabIndex={i === at ? 0 : -1} onClick={() => pick(i)}>{v.name}</button>
            ))}
          </div>
          <div className="lg:col-span-8">
            <div
              id="tools-stage" className="tools-stage" aria-hidden
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, moved: false } }}
              onPointerMove={(e) => {
                const d = drag.current
                if (!d) return
                const dx = e.clientX - d.x, dy = e.clientY - d.y
                if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true
                world.toolRy += dx * 0.012
                world.toolRx = Math.max(-1.2, Math.min(1.2, world.toolRx + dy * 0.008))
                d.x = e.clientX
                d.y = e.clientY
              }}
              onPointerUp={(e) => {
                // a tap on the box picks up the nearest tool
                const r = e.currentTarget.getBoundingClientRect()
                if (drag.current && !drag.current.moved && e.clientY > r.top + r.height * 0.55) pick(Math.max(0, Math.min(4, Math.floor(((e.clientX - r.left) / r.width) * 5))))
                drag.current = null
              }}
              onPointerCancel={() => { drag.current = null }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/stills/tool-${s.id}.webp`} alt="" width={1000} height={640} loading="lazy" className="panel-still" />
            </div>
            <div className="only-3d mt-3 flex gap-2">
              <button type="button" className="btn btn-line btn-small" onClick={() => { world.toolRy -= 0.8 }}>Turn left</button>
              <button type="button" className="btn btn-line btn-small" onClick={() => { world.toolRy += 0.8 }}>Turn right</button>
            </div>
          </div>
        </div>
        <div id="tool-panel" role="tabpanel" aria-labelledby={`service-${s.id}`} tabIndex={0} className="mt-8 grid gap-6 border-t-4 border-ink pt-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="h-mid">{s.name}</h3>
            <p className="mt-2 font-semibold">{s.tool}</p>
            <p className="lead mt-3">{s.line}</p>
          </div>
          <ul className="ticks lg:col-span-5">{s.does.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
        {/* the full list stays on the page for search engines and for anyone who prefers reading */}
        <details className="mt-8"><summary>Read all five at once</summary>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((v) => <div key={v.id}><h3 className="h-small">{v.name}</h3><p className="mt-2">{v.line}</p></div>)}
          </div>
        </details>
      </div>
    </section>
  )
}
