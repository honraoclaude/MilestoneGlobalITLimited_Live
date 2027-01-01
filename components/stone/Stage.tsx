'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { SceneProps } from './StoneCanvas'

let supported: boolean | undefined
/** 3D needs a real graphics chip. `/?scene=3d` and `/?scene=still` force one or the other, for testing. */
function can3D() {
  const forced = new URLSearchParams(location.search).get('scene')
  if (forced) return forced === '3d'
  if (supported === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    supported = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return supported
}

/** Holds one 3D scene. It loads when the visitor gets near and rests when out of sight. */
export default function Stage({ image, alt, imageAlt = alt, className = '', children }: {
  image: string; alt: string; imageAlt?: string; className?: string; children: (p: SceneProps) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'waiting' | '3d' | 'still'>('waiting')
  const [active, setActive] = useState(false)
  const [calm, setCalm] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setCalm(motion.matches)
    sync(); motion.addEventListener('change', sync)
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setMode(can3D() ? '3d' : 'still'); near.disconnect() } }, { rootMargin: '60% 0px' })
    const seen = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '8% 0px' })
    near.observe(box.current!); seen.observe(box.current!)
    return () => { motion.removeEventListener('change', sync); near.disconnect(); seen.disconnect() }
  }, [])
  return (
    <div ref={box} className={`stage ${className}`} role="img" aria-label={mode === 'still' ? imageAlt : alt}>
      {mode === '3d' ? children({ active, still: calm }) : mode === 'still' ? <img src={image} alt="" /> : null}
    </div>
  )
}
