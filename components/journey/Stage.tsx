'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { emit, on, world } from './world'

const World = dynamic(() => import('./WorldCanvas'), { ssr: false })

/** Decides between live 3D and illustrated stills, then mounts the canvas once. */
function pickMode(): 'still' | 'lite' | 'full' {
  const forced = new URLSearchParams(location.search).get('scene')
  if (forced === 'still') return 'still'
  const small = matchMedia('(pointer: coarse)').matches || innerWidth < 900 || (navigator.hardwareConcurrency ?? 8) <= 4
  if (forced === '3d') return small ? 'lite' : 'full'
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'
  // refuses machines that would have to draw 3D without a graphics chip
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  if (!gl) return 'still'
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return small ? 'lite' : 'full'
}

export default function Stage() {
  const [mode, setMode] = useState<'still' | 'lite' | 'full' | null>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const m = pickMode()
    if (m === 'still') {
      document.documentElement.classList.add('stills')
      emit('mode', 'still')
      setMode(m)
      return
    }
    const off = on<string>('mode', () => { setLive(true); document.documentElement.classList.add('is-3d') })
    // text and the first picture come first; the 3D follows once the browser is free
    const start = () => setMode(m)
    const id = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300)
    const move = (e: PointerEvent) => {
      world.px = (e.clientX / innerWidth) * 2 - 1
      world.py = 1 - (e.clientY / innerHeight) * 2
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', move, { passive: true })
    return () => {
      off()
      if ('cancelIdleCallback' in window) cancelIdleCallback(id as number)
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', move)
      document.documentElement.classList.remove('is-3d', 'stills')
    }
  }, [])

  return (
    <div aria-hidden className={`stage ${live ? 'stage-live' : ''}`}>
      {(mode === 'lite' || mode === 'full') && <World lite={mode === 'lite'} />}
    </div>
  )
}
