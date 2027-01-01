'use client'

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { emit, FLOUR_WORDS, on, world } from './world'
import Poster from './Poster'

const still = () => document.documentElement.classList.contains('stills')

function Scene({ id, title, children, first }: { id: string; title: string; children: ReactNode; first?: boolean }) {
  return (
    <section id={id} className={`scene scene-${id}`} aria-labelledby={`${id}-title`} data-scene>
      <div className="scene-pin">
        <picture className="scene-still">
          <source media="(max-aspect-ratio: 1/1)" srcSet={`/stills/${id}-m.webp`} />
          <img src={`/stills/${id}.webp`} alt="" width={1600} height={900} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} decoding={first ? 'sync' : 'async'} />
        </picture>
        <div className="scene-copy">
          <h2 id={`${id}-title`} className="scene-title">{title}</h2>
          {children}
        </div>
      </div>
    </section>
  )
}

/** Drag across the stone to spin it. Sideways only, so a thumb can always scroll past. */
function Grab({ mode, onSpin }: { mode: 'turn' | 'slide'; onSpin?: () => void }) {
  const last = useRef<{ v: number; t: number } | null>(null)
  const read = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return mode === 'slide' ? (e.clientX - r.left) / (r.width * 0.45) : Math.atan2(r.top + r.height / 2 - e.clientY, e.clientX - r.left - r.width / 2)
  }
  return (
    <div
      className="grab" aria-hidden
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = { v: read(e), t: e.timeStamp } }}
      onPointerMove={(e) => {
        if (!last.current) return
        const v = read(e), dt = Math.max(8, e.timeStamp - last.current.t) / 1000
        let d = v - last.current.v
        if (d > Math.PI) d -= Math.PI * 2
        if (d < -Math.PI) d += Math.PI * 2
        world.spinV = Math.max(-14, Math.min(14, world.spinV * 0.5 + (d / dt) * 0.5))
        last.current = { v, t: e.timeStamp }
        onSpin?.()
      }}
      onPointerUp={() => { last.current = null }}
      onPointerCancel={() => { last.current = null }}
    />
  )
}

function Flint() {
  const [n, setN] = useState(0)
  const strike = () => {
    world.strikes = Math.min(3, world.strikes + 1)
    world.spark = 1
    emit('strike')
    setN((v) => Math.min(3, v + 1))
  }
  const said = ['', 'A spark. Promising.', 'Nearly. Mind your eyebrows.', 'Fire. That’s the heating sorted.'][n]
  return (
    <Scene id="flint" title="First, we got a sharper edge." first>
      <p className="scene-line">Every great leap in business started with a better tool. This one was lying on the floor.</p>
      <div className="scene-play">
        <button type="button" className="era-btn" onClick={strike}>Strike the flint</button>
        <p className="scene-said" aria-live="polite">{said}</p>
      </div>
      <div className="grab grab-tap" aria-hidden onClick={strike} />
      <div className={`fire fire-${n}`} aria-hidden />
    </Scene>
  )
}

function Cart() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = ref.current!
    const section = el.closest('section')!
    const wheels = el.querySelectorAll<SVGGElement>('[data-w]')
    let raf = 0, x = 0.08, last = 0, seen = false
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0)
      last = t
      // without the canvas running, the spin has to slow down here instead
      if (still()) world.spinV *= Math.exp(-dt * 0.75)
      const speed = Math.abs(world.spinV) * 0.035 + (calm ? 0 : 0.012)
      x += speed * dt
      if (x > 1.05) x = -0.15
      el.style.transform = `translateX(${x * innerWidth}px) rotate(${Math.sin(x * 160) * Math.min(1.6, speed * 12)}deg)`
      wheels.forEach((w) => w.setAttribute('transform', `rotate(${(x * innerWidth * 2.6) % 360})`))
      if (seen) raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      cancelAnimationFrame(raf)
      if (seen) raf = requestAnimationFrame(tick)
    })
    io.observe(section)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} 74)`}>
      <circle cx="3" cy="3" r="20" fill="#6b3413" />
      <g data-w><circle r="20" fill="#f3cf8d" /><circle r="14" fill="#a85f22" /><path d="M-15 0H15M0-15V15" stroke="#f3cf8d" strokeWidth="6" /><circle r="5" fill="#6b3413" /></g>
    </g>
  )
  return (
    <svg ref={ref} className="cart" viewBox="0 0 170 98" aria-hidden>
      <path d="M22 34h118l-10 34H34Z" fill="#6b3413" transform="translate(4 4)" />
      <circle cx="58" cy="28" r="14" fill="#c9822b" /><circle cx="84" cy="24" r="17" fill="#e0a24a" /><circle cx="110" cy="29" r="13" fill="#c9822b" />
      <path d="M22 34h118l-10 34H34Z" fill="#f3cf8d" /><path d="M29 46h104M32 57h98" stroke="#a85f22" strokeWidth="3" />
      <path d="M136 60l32-8" stroke="#6b3413" strokeWidth="6" strokeLinecap="round" />
      {wheel(50)}{wheel(114)}
    </svg>
  )
}

function Wheel() {
  const [pushed, setPushed] = useState(0)
  return (
    <Scene id="wheel" title="Then, we got rolling.">
      <p className="scene-line">Nobody remembers who invented the wheel. Everyone remembers carrying things before it.</p>
      <div className="scene-play">
        <button type="button" className="era-btn" onClick={() => { world.spinV = Math.max(-14, world.spinV - 5); setPushed((n) => n + 1) }}>Give it a push</button>
        <p className="scene-said" aria-live="polite">{pushed === 0 ? 'Or drag the wheel. The cart keeps up.' : pushed < 3 ? 'Off it goes. Push again for more.' : 'Steady. There are turnips on board.'}</p>
      </div>
      <Grab mode="turn" />
      <Cart />
    </Scene>
  )
}

function Mill() {
  const [word, setWord] = useState('')
  useEffect(() => on<string>('flour', setWord), [])
  const turn = () => {
    world.spinV = Math.max(-9, world.spinV - 4.5)
    if (still()) setWord((w) => FLOUR_WORDS[(FLOUR_WORDS.indexOf(w) + 1) % FLOUR_WORDS.length])
  }
  return (
    <Scene id="mill" title="Then, we let something else do the grinding.">
      <p className="scene-line">Wind and water took over the heavy shift. Nobody asked for the old job back.</p>
      <div className="scene-play">
        <button type="button" className="era-btn" onClick={turn}>Turn the stone</button>
        <p className="scene-said" aria-live="polite">{word ? <>The flour says: <span className="flour-word">{word}</span></> : 'Or drag it, and see what the flour has to say.'}</p>
      </div>
      <Grab mode="slide" />
    </Scene>
  )
}

function Print() {
  const [text, setText] = useState('')
  const [printed, setPrinted] = useState<{ word: string; n: number } | null>(null)
  const go = () => {
    world.press = 1
    setPrinted((p) => ({ word: text.trim() || 'Biscuits', n: (p?.n ?? 0) + 1 }))
  }
  return (
    <Scene id="print" title="Then, word got around.">
      <p className="scene-line">One carved block, as many copies as you like. Handwriting has never quite forgiven us.</p>
      <form className="scene-play" onSubmit={(e) => { e.preventDefault(); go() }}>
        <label htmlFor="word" className="scene-label">Your word, in large type</label>
        <div className="flex gap-2">
          <input id="word" className="print-input" value={text} maxLength={12} placeholder="Biscuits" autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="era-btn">Print it</button>
        </div>
        <p className="scene-said" aria-live="polite">{printed ? `Copy ${printed.n}, hot off the block: “${printed.word}”.` : ''}</p>
      </form>
      <div className="grab grab-tap" aria-hidden onClick={go} />
      {printed && <Poster key={printed.n} word={printed.word} n={printed.n} />}
    </Scene>
  )
}

const switches = ['Sums', 'Filing', 'Memory', 'Solitaire']
function Chip() {
  const [lit, setLit] = useState([false, false, false, false])
  const flip = (i: number) => setLit((v) => v.map((x, k) => (k === i ? !x : x)))
  useEffect(() => { world.circuits = lit.map(Number) }, [lit])
  const count = lit.filter(Boolean).length
  return (
    <Scene id="chip" title="Then, stone learned to count.">
      <p className="scene-line">Really. Chips are made from silicon, which comes from sand and rock.</p>
      <div className="scene-play">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Circuits">
          {switches.map((s, i) => (
            <button key={s} type="button" role="switch" aria-checked={lit[i]} className="chip-switch" onClick={() => flip(i)}>
              <span className="chip-knob" aria-hidden />{s}
            </button>
          ))}
        </div>
        <p className="scene-said" aria-live="polite">{count === 0 ? 'Flip the switches to wake it up.' : count < 4 ? `${count} of 4 circuits on. It can nearly add up.` : 'All on. It can do anything except make the tea.'}</p>
      </div>
    </Scene>
  )
}

const words = [
  { t: 'Enquiries answered', s: 'assistants' }, { t: 'Rotas sorted', s: 'automation' }, { t: 'Invoices sent', s: 'automation' },
  { t: 'Regulars remembered', s: 'experience' }, { t: 'Numbers explained', s: 'insights' }, { t: 'Home on time', s: 'consulting' },
]
function Milestone() {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const light = (e: PointerEvent) => {
      const el = list.current
      if (!el || el.getBoundingClientRect().bottom < 0) return
      el.querySelectorAll('a').forEach((a) => {
        const r = a.getBoundingClientRect()
        const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom))
        a.classList.toggle('lit', d < 110)
      })
    }
    addEventListener('pointermove', light, { passive: true })
    addEventListener('pointerdown', light, { passive: true })
    return () => { removeEventListener('pointermove', light); removeEventListener('pointerdown', light) }
  }, [])
  return (
    <Scene id="milestone" title="Now, it’s your turn.">
      <p className="scene-line">Same stone, better tool. This one answers the phone.</p>
      <div className="scene-play"><a href="#contact" className="era-btn">Book a free consultation</a></div>
      <ul ref={list} className="ai-words" aria-label="What a better tool could take off your hands">
        {words.map((w) => <li key={w.t}><a href={`#service-${w.s}`}>{w.t}</a></li>)}
      </ul>
    </Scene>
  )
}

export default function Journey() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })
    const el = root.current!
    let ctx: gsap.Context | undefined
    const build = () => {
      ctx?.revert()
      ctx = gsap.context(() => {
        const calm = still()
        // one unit of p per scene, however tall the scene is
        const scenes = gsap.utils.toArray<HTMLElement>('[data-scene]', el)
        const glide = gsap.quickTo(world, 'p', { duration: 0.45, ease: 'power2' })
        const track = (self: ScrollTrigger) => {
          const y = self.scroll() - el.offsetTop
          const i = Math.max(0, scenes.findLastIndex((s) => s.offsetTop <= y))
          glide(Math.min(6, i + Math.max(0, y - scenes[i].offsetTop) / scenes[i].offsetHeight))
        }
        ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom top', onUpdate: track, onRefresh: track })
        if (calm) return
        scenes.forEach((s, i) => {
          const copy = s.querySelector('.scene-copy')
          if (i) gsap.fromTo(copy, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 32%', end: 'top 4%', scrub: true } })
          const out = i === 5 ? [0.36, 0.44] : [0.5, 0.59]
          gsap.fromTo(copy, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: s, start: () => `top+=${s.offsetHeight * out[0]} top`, end: () => `top+=${s.offsetHeight * out[1]} top`, scrub: true, invalidateOnRefresh: true } })
        })
      }, el)
    }
    build()
    const off = on<string>('mode', (m) => m === 'still' && build())
    // tabbing into a scene brings that scene to the front
    const focus = (e: FocusEvent) => {
      const s = (e.target as HTMLElement).closest<HTMLElement>('[data-scene]')
      if (!s || still() || !(e.target as HTMLElement).matches(':focus-visible')) return
      const top = s.offsetTop + el.offsetTop, past = scrollY - top
      if (past < -2 || past > s.offsetHeight * 0.45) scrollTo({ top: top + 2, behavior: 'instant' })
    }
    el.addEventListener('focusin', focus)
    return () => { off(); ctx?.revert(); el.removeEventListener('focusin', focus) }
  }, [])

  return (
    <div id="journey" ref={root} className="journey">
      {/* roughens the cave lettering so it looks daubed rather than typed */}
      <svg width="0" height="0" className="absolute" aria-hidden><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" /></filter></svg>
      <Flint /><Wheel /><Mill /><Print /><Chip /><Milestone />
    </div>
  )
}
