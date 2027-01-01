'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { measure, newLive, sample, type Frame } from './story'

const StoryCanvas = dynamic(() => import('./StoryCanvas'), { ssr: false })

function supports3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const ok = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return ok
  } catch {
    return false
  }
}

/** Still images of the same scene, for reduced motion and devices without WebGL. */
function Posters({ hidden }: { hidden: boolean }) {
  const [current, setCurrent] = useState('stone')
  const [seen, setSeen] = useState<string[]>(['stone'])

  useEffect(() => {
    if (hidden) return
    let frames: Frame[] = []
    const live = newLive()
    const update = () => {
      if (frames.length < 2) return
      const { poster } = sample(frames, window.scrollY, live)
      setCurrent(poster)
      setSeen((s) => (s.includes(poster) ? s : [...s, poster]))
    }
    const remeasure = () => { frames = measure(() => 0); update() }
    remeasure()
    const watch = new ResizeObserver(remeasure)
    watch.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    return () => { watch.disconnect(); window.removeEventListener('scroll', update) }
  }, [hidden])

  return (
    <>
      {seen.filter((p) => p !== 'blank').map((p) => (
        <picture key={p}>
          <source media="(max-width: 1023px)" srcSet={`/scene/${p}-m.webp`} />
          <img
            src={`/scene/${p}.webp`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
            style={{ opacity: !hidden && p === current ? 1 : 0 }}
          />
        </picture>
      ))}
    </>
  )
}

/** The fixed backdrop that carries the stone through the whole page. */
export default function Stage() {
  const [mode, setMode] = useState<'pending' | 'webgl' | 'still'>('pending')
  const [ready, setReady] = useState(false)
  // ?scene=3d keeps the full scene on slow machines. It is how the stills are captured.
  const [keep, setKeep] = useState(false)

  useEffect(() => {
    setKeep(new URLSearchParams(window.location.search).get('scene') === '3d')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const decide = () => setMode(calm.matches || !supports3D() ? 'still' : 'webgl')
    decide()
    calm.addEventListener('change', decide)
    return () => calm.removeEventListener('change', decide)
  }, [])

  return (
    <div aria-hidden="true" data-scene={mode === 'webgl' && !ready ? 'pending' : mode} className="pointer-events-none fixed inset-0 z-0 h-[100lvh] bg-obsidian">
      <Posters hidden={mode === 'webgl' && ready} />
      {mode === 'webgl' && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <StoryCanvas keep={keep} onReady={() => setReady(true)} onTooSlow={() => { setReady(false); setMode('still') }} />
        </div>
      )}
    </div>
  )
}
