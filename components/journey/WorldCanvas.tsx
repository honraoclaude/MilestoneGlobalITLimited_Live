'use client'

import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import Stone from './Stone'

/** The one 3D canvas. It stays mounted behind the page from the first scene to the last. */
export default function World({ lite }: { lite: boolean }) {
  const best = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio, lite ? 1.5 : 2)
  const [dpr, setDpr] = useState(best)
  return (
    <Canvas flat dpr={dpr} gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }} camera={{ position: [0, 0, 8], fov: 30 }} onCreated={({ gl }) => {
      // phones sometimes take the graphics chip away: show the stills until it comes back
      const show = (on: boolean) => () => document.documentElement.classList.toggle('is-3d', on)
      gl.domElement.addEventListener('webglcontextlost', show(false))
      gl.domElement.addEventListener('webglcontextrestored', show(true))
    }}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d * 0.8))} flipflops={4} />
      <Stone lite={lite} />
    </Canvas>
  )
}
