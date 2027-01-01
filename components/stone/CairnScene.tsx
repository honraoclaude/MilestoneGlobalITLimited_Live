'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvasTexture, carvedFont, damp, fitText, pebble, seeded, stone } from './stone'
import StoneCanvas, { type SceneProps } from './StoneCanvas'

export type Mood = 'waiting' | 'thinking' | 'writing' | 'done'

/** The assistant: a cairn with a name badge, at a stone desk. */
function Cairn({ name, mood, still }: { name: string; mood: Mood; still: boolean }) {
  const body = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null), belly = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Group>(null), left = useRef<THREE.Mesh>(null), right = useRef<THREE.Group>(null), sheets = useRef<THREE.Group>(null)
  const since = useRef({ mood, t: 0 })
  const g = useMemo(() => ({
    base: pebble(1.2, 0.8, 0.95, 3), belly: pebble(0.93, 0.6, 0.8, 8), head: pebble(0.72, 0.56, 0.66, 21), hat: pebble(0.3, 0.13, 0.27, 5, 3), hand: pebble(0.2, 0.15, 0.2, 9, 3),
    desk: new RoundedBoxGeometry(4.5, 0.28, 1.35, 3, 0.06), leg: new RoundedBoxGeometry(0.5, 1.05, 1.05, 3, 0.05), sheet: new RoundedBoxGeometry(0.78, 0.028, 1, 2, 0.012), tray: new RoundedBoxGeometry(0.98, 0.07, 1.16, 2, 0.03), badge: new RoundedBoxGeometry(0.78, 0.34, 0.05, 2, 0.02),
  }), [])
  const m = useMemo(() => ({
    grey: stone({ color: '#C3C9CC', dark: '#4C575E', grain: 2.6, fleck: 0.55, bump: 0.022, roughness: 0.72 }),
    red: stone({ color: '#9A3F39', dark: '#561C1E', grain: 1.6, fleck: 0.3, vein: 0.2, bump: 0.012, roughness: 0.5 }),
    pale: stone({ color: '#F4F1E8', dark: '#CFC8B8', grain: 2, bump: 0.006 }),
    eye: new THREE.MeshStandardMaterial({ color: '#111c22', roughness: 0.12 }),
    blue: stone({ color: '#1C46D6', dark: '#12309a', grain: 4, bump: 0.01, roughness: 0.55 }),
  }), [])
  const badge = useMemo(() => canvasTexture(512, 224), [])
  useEffect(() => {
    let gone = false
    const draw = () => {
      if (gone) return
      const { ctx, tex } = badge
      ctx.clearRect(0, 0, 512, 224); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1D2B33'
      ctx.font = carvedFont(44, 800); ctx.fillText('Hello, I’m', 256, 52)
      fitText(ctx, name || 'Cobble', 256, 142, 460, 120)
      tex.needsUpdate = true
    }
    document.fonts.load(carvedFont(80)).then(draw, draw)
    return () => { gone = true }
  }, [name, badge])
  const jitter = useMemo(() => { const r = seeded(4); return Array.from({ length: 9 }, () => r() - 0.5) }, [])

  useFrame(({ clock }, step) => {
    const dt = Math.min(step, 0.05), s = since.current, t = still ? 0 : clock.elapsedTime
    if (s.mood !== mood) { s.mood = mood; s.t = 0 } else s.t += dt
    const writing = mood === 'writing' && !still, thinking = mood === 'thinking'
    const hop = mood === 'done' && !still ? Math.abs(Math.sin(s.t * 7)) * Math.exp(-s.t * 2.4) : 0
    if (body.current) body.current.position.y = hop * 0.12
    if (belly.current) belly.current.rotation.z = Math.sin(t * 1.3) * 0.02 + (writing ? Math.sin(t * 9) * 0.015 : 0)
    if (head.current) {
      head.current.position.y = 2.86 + hop * 0.34 + Math.sin(t * 1.6) * 0.012
      head.current.rotation.x = damp(head.current.rotation.x, writing ? 0.3 : thinking ? -0.2 : 0, 6, dt)
      head.current.rotation.z = damp(head.current.rotation.z, thinking ? 0.2 : mood === 'done' ? -0.07 : 0, 5, dt)
      head.current.rotation.y = damp(head.current.rotation.y, (writing ? 0.16 : thinking ? 0.3 : 0) + Math.sin(t * 0.7) * 0.07, 5, dt)
    }
    if (eyes.current) eyes.current.scale.y = damp(eyes.current.scale.y, t % 4.1 > 3.97 ? 0.08 : mood === 'done' ? 0.55 : 1, 26, dt)
    if (right.current) {
      right.current.position.x = damp(right.current.position.x, 0.72 + (writing ? Math.sin(t * 11) * 0.17 : 0), 16, dt)
      right.current.position.y = damp(right.current.position.y, writing ? 1.55 : thinking ? 2.2 : 1.53, 9, dt)
      right.current.position.z = damp(right.current.position.z, 1.28 + (writing ? Math.sin(t * 2.3) * 0.16 : 0), 12, dt)
    }
    if (left.current) left.current.position.y = damp(left.current.position.y, mood === 'done' ? 2.15 + Math.sin(s.t * 9) * 0.1 * Math.exp(-s.t) : 1.5, 8, dt)
    sheets.current?.children.forEach((c, i) => { c.visible = i < (mood === 'waiting' ? 6 : mood === 'done' ? 3 : 5) })
  })
  const shadow = { castShadow: true, receiveShadow: true }
  return (
    <group>
      <group ref={body}>
        <mesh geometry={g.base} material={m.grey} position={[0, 0.76, -0.3]} {...shadow} />
        <group ref={belly} position={[0.03, 1.9, -0.3]}>
          <mesh geometry={g.belly} material={m.grey} {...shadow} />
          <group position={[0, 0.06, 0.79]} rotation={[-0.1, 0, -0.05]}>
            <mesh geometry={g.badge} material={m.pale} {...shadow} />
            <mesh position-z={0.028}><planeGeometry args={[0.76, 0.33]} /><meshStandardMaterial map={badge.tex} transparent roughness={0.9} /></mesh>
          </group>
        </group>
        <group ref={head} position={[-0.03, 2.86, -0.28]}>
          <mesh geometry={g.head} material={m.grey} {...shadow} />
          <mesh geometry={g.hat} material={m.blue} position={[0.05, 0.59, 0]} rotation-z={-0.12} {...shadow} />
          <group ref={eyes} position={[0, 0.03, 0.585]}>
            {[-0.21, 0.21].map((x) => <mesh key={x} position={[x, 0, 0]} material={m.eye} scale={[0.085, 0.115, 0.085]}><sphereGeometry args={[1, 20, 16]} /></mesh>)}
          </group>
        </group>
        <mesh ref={left} geometry={g.hand} material={m.grey} position={[-0.95, 1.5, 0.95]} {...shadow} />
        <group ref={right} position={[0.72, 1.53, 1.28]}>
          <mesh geometry={g.hand} material={m.grey} {...shadow} />
          <mesh material={m.blue} position={[0.03, 0.17, 0.05]} rotation={[0.5, 0, -0.45]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.68, 8]} /></mesh>
        </group>
      </group>
      <mesh geometry={g.desk} material={m.red} position={[0, 1.2, 1.05]} {...shadow} />
      {[-1.7, 1.7].map((x) => <mesh key={x} geometry={g.leg} material={m.red} position={[x, 0.53, 1.05]} {...shadow} />)}
      <mesh geometry={g.sheet} material={m.pale} position={[0.62, 1.355, 1.2]} rotation-y={0.08} {...shadow} />
      <mesh geometry={g.tray} material={m.grey} position={[-1.6, 1.375, 1.05]} {...shadow} />
      <group ref={sheets} position={[-1.6, 1.43, 1.05]}>
        {jitter.slice(0, 6).map((j, i) => <mesh key={i} geometry={g.sheet} material={i % 3 === 1 ? m.red : m.pale} position={[j * 0.1, i * 0.034, j * 0.08]} rotation-y={j * 0.3} {...shadow} />)}
      </group>
    </group>
  )
}

export default function CairnScene({ name, mood, ...rest }: SceneProps & { name: string; mood: Mood }) {
  return (
    <StoneCanvas {...rest} position={[-1.2, 3, 10.5]} target={[0, 1.72, 0.2]} width={5.9} shadow="#5b2420" sky="#ffe6df" pool={5}>
      <Cairn name={name} mood={mood} still={rest.still} />
    </StoneCanvas>
  )
}
