'use client'

import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { canvasTexture, damp } from './stone'

/** Lets visitors turn the object. Sideways drags turn it; up and down still scrolls the page. */
function Turntable({ children, still }: { children: ReactNode; still: boolean }) {
  const group = useRef<THREE.Group>(null)
  const turn = useRef({ to: 0, tilt: 0, held: false })
  const el = useThree((s) => s.gl.domElement)
  useEffect(() => {
    const t = turn.current
    const down = (e: PointerEvent) => { t.held = true; el.setPointerCapture(e.pointerId) }
    const up = () => { t.held = false }
    const move = (e: PointerEvent) => { if (t.held) t.to += e.movementX * 0.008 }
    const look = (e: PointerEvent) => { if (!still && e.pointerType === 'mouse') t.tilt = e.clientX / innerWidth - 0.5 }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    addEventListener('pointermove', look, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
      removeEventListener('pointermove', look)
    }
  }, [el, still])
  useFrame((_, dt) => {
    const t = turn.current
    if (!t.held) t.to = damp(t.to, 0, 0.7, dt)
    if (group.current) group.current.rotation.y = damp(group.current.rotation.y, t.to + t.tilt * 0.35, 6, dt)
  })
  return <group ref={group}>{children}</group>
}

/** Moves the camera back on narrow canvases, so the object always fits. */
function Framing({ position, target, width }: { position: [number, number, number]; target: [number, number, number]; width: number }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const at = new THREE.Vector3(...target), from = new THREE.Vector3(...position).sub(at)
    const needed = width / 2 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (size.width / size.height))
    cam.position.copy(at).add(from.setLength(Math.max(from.length(), needed)))
    cam.lookAt(at)
  }, [camera, size, position, target, width])
  return null
}

/** Ground that shows only the shadow falling on it: a soft pool underneath, and the sun's own shadow. */
function Ground({ color, size }: { color: string; size: number }) {
  const pool = useMemo(() => {
    const { ctx, tex } = canvasTexture(256, 256)
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128)
    g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#999'); g.addColorStop(1, '#000')
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256)
    return tex
  }, [])
  return <group rotation-x={-Math.PI / 2}>
    <mesh position-z={0.004} scale={[size * 1.45, size, 1]}><planeGeometry /><meshBasicMaterial color={color} alphaMap={pool} transparent opacity={0.6} depthWrite={false} /></mesh>
    <mesh position-z={0.008} receiveShadow><circleGeometry args={[9, 48]} /><shadowMaterial color={color} transparent opacity={0.3} depthWrite={false} /></mesh>
  </group>
}

export type SceneProps = { active: boolean; still: boolean }

export default function StoneCanvas({ active, still, children, position, target, width, sun = '#fff3df', sky = '#dcecf5', shadow = '#1D2B33', pool = 4.4 }: SceneProps & {
  children: ReactNode; position: [number, number, number]; target: [number, number, number]; width: number; sun?: string; sky?: string; shadow?: string; pool?: number
}) {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ fov: 30, position }} gl={{ antialias: true, alpha: true }} style={{ touchAction: 'pan-y' }} aria-hidden="true">
      <Framing position={position} target={target} width={width} />
      <directionalLight position={[-4, 6.5, 8]} intensity={2.9} color={sun} castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.04}>
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 6, -4, 0.1, 24]} />
      </directionalLight>
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.5} color={sky} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={2.2} color={sun} position={[-6, 3, 4]} target={[0, 0, 0]} scale={[5, 6, 1]} />
        <Lightformer form="rect" intensity={0.9} color={sky} position={[6, 2, 3]} target={[0, 0, 0]} scale={[4, 6, 1]} />
      </Environment>
      <Turntable still={still}>{children}</Turntable>
      <Ground color={shadow} size={pool} />
    </Canvas>
  )
}
