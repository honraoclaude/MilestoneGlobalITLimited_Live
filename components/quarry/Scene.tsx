'use client'

import { useEffect, useRef, useState } from 'react'
import { getStory, subscribe } from './store'
import type { Shot, World } from './world'

/** The fixed 3D backdrop. Sections marked data-shot tell the camera where to look. */
export default function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = canvas.current!
    let world: World | null = null, gone = false
    const sections = [...document.querySelectorAll<HTMLElement>('[data-shot]')]
    const track = () => {
      if (!world) return
      const eye = innerHeight * 0.55
      let shown = false
      for (const s of sections) {
        const r = s.getBoundingClientRect()
        if (r.bottom > 0 && r.top < innerHeight) shown = true
        if (r.top <= eye && r.bottom > eye) {
          const shot = s.dataset.shot === 'hero' && getStory().phase !== 'rock' ? 'carved' : (s.dataset.shot as Shot)
          world.setShot(shot, ((eye - r.top) / r.height) * 2 - 1)
        }
      }
      world.setShown(shown)
    }
    const start = async () => {
      // Without real graphics hardware the still picture is kinder. ?scene=3d overrides this, for testing.
      const forced = new URLSearchParams(location.search).get('scene') === '3d'
      const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forced })
      if (!probe) return
      probe.getExtension('WEBGL_lose_context')?.loseContext()
      const family = getComputedStyle(document.documentElement).getPropertyValue('--font-site') || 'sans-serif'
      const [{ createWorld }] = await Promise.all([import('./world'), document.fonts.load(`900 40px ${family}`).catch(() => []), document.fonts.load(`800 40px ${family}`).catch(() => [])])
      if (gone) return
      world = createWorld(el, { still: matchMedia('(prefers-reduced-motion: reduce)').matches, family, onReady: () => setReady(true), onTooSlow: () => { if (forced) return false; setReady(false); world?.dispose(); world = null; return true } })
      track()
    }
    start().catch((err) => console.error('3D scene unavailable', err))
    addEventListener('scroll', track, { passive: true })
    addEventListener('resize', track)
    const unsub = subscribe(track)
    return () => { gone = true; removeEventListener('scroll', track); removeEventListener('resize', track); unsub(); world?.dispose() }
  }, [])

  return <div className="scene" aria-hidden><canvas ref={canvas} className={ready ? 'ready' : ''} /></div>
}
