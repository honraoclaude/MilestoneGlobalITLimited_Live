'use client'

import { useEffect, useRef, useState } from 'react'
import { eraInfo } from './eraInfo'

type Sound = typeof import('./sound')

/** The six eras, always one click away during the journey, plus the sound switch. */
export default function Timeline() {
  const [at, setAt] = useState(0)
  const [away, setAway] = useState(false)
  const [sound, setSound] = useState(false)
  const lib = useRef<Sound | null>(null)
  const now = useRef(0)

  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const mid = innerHeight * 0.45
      const scenes = document.querySelectorAll<HTMLElement>('[data-scene]')
      let i = 0
      scenes.forEach((s, k) => { if (s.getBoundingClientRect().top <= mid) i = k })
      const gone = scenes[5].getBoundingClientRect().bottom < mid
      now.current = i
      setAt(i)
      setAway(gone)
      document.documentElement.classList.toggle('ai-age', i === 5)
      if (lib.current) lib.current.playEra(gone ? -1 : i)
    }
    const ask = () => { raf ||= requestAnimationFrame(read) }
    read()
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf); lib.current?.stopSound() }
  }, [])

  const toggle = async () => {
    if (sound) {
      lib.current?.stopSound()
      lib.current = null
      setSound(false)
      return
    }
    const m = await import('./sound')
    lib.current = m
    m.startSound(now.current)
    setSound(true)
  }

  return (
    <nav aria-label="Timeline" className={`timeline ${away ? 'timeline-away' : ''}`} inert={away}>
      <ol>
        {eraInfo.map((e, i) => (
          <li key={e.id}>
            <a href={`#${e.id}`} aria-current={i === at ? 'step' : undefined} aria-label={`${e.name} age`}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={e.icon} fillRule="evenodd" /></svg>
              <span aria-hidden>{e.name}</span>
            </a>
          </li>
        ))}
      </ol>
      <button type="button" aria-pressed={sound} onClick={toggle} aria-label="Sound">
        <svg viewBox="0 0 24 24" aria-hidden><path d="M3 9v6h4l6 5V4L7 9Z" />{sound ? <path d="M16 8.500q3 3.500 0 7M18.500 5.500q6 6.500 0 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="m16 9 6 6m0-6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>
      </button>
    </nav>
  )
}
