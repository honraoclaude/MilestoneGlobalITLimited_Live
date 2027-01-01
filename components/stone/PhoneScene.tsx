'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { damp, stone } from './stone'
import StoneCanvas, { type SceneProps } from './StoneCanvas'

export type Line = 'idle' | 'ringing' | 'desk' | 'caller' | 'waiting'

class Coil extends THREE.Curve<THREE.Vector3> {
  constructor(private spine: THREE.Curve<THREE.Vector3>, private turns: number, private r: number) { super() }
  getPoint(t: number, out = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2
    return out.copy(this.spine.getPoint(t)).add(new THREE.Vector3(0, Math.sin(a) * this.r, Math.cos(a) * this.r))
  }
}

function Telephone({ line, still }: { line: Line; still: boolean }) {
  const handset = useRef<THREE.Group>(null), dial = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), rings = useRef<THREE.Group>(null)
  const spin = useRef(0), last = useRef(line)
  const g = useMemo(() => {
    // The body is a side profile pushed through sideways, like a wedge of cheese with shoulders
    const side = new THREE.Shape()
    side.moveTo(-1.25, 0); side.lineTo(1.35, 0); side.quadraticCurveTo(1.5, 0.05, 1.42, 0.3); side.lineTo(0.42, 1.5); side.quadraticCurveTo(0.3, 1.72, 0, 1.72); side.lineTo(-0.62, 1.72); side.quadraticCurveTo(-0.95, 1.7, -1, 1.35); side.lineTo(-1.25, 0)
    const shell = new THREE.ExtrudeGeometry(side, { depth: 2.5, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.16, bevelSegments: 6, curveSegments: 20 })
    shell.translate(0, 0, -1.25); shell.rotateY(-Math.PI / 2)
    const grip = new THREE.CatmullRomCurve3([[-1.3, -0.1, 0], [-0.95, 0.24, 0], [0, 0.4, 0], [0.95, 0.24, 0], [1.3, -0.1, 0]].map((p) => new THREE.Vector3(...p)))
    const plate = new THREE.Shape().absarc(0, 0, 0.78, 0, Math.PI * 2)
    for (let i = 0; i < 10; i++) { const a = 0.95 + i * 0.5; plate.holes.push(new THREE.Path().absarc(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.125, 0, Math.PI * 2)) }
    const spine = new THREE.CatmullRomCurve3([[-1.35, 0.35, -0.2], [-1.9, 0.12, 0.25], [-2.15, 0.13, 1.0], [-1.55, 0.13, 1.5], [-1.0, 0.13, 1.65]].map((p) => new THREE.Vector3(...p)))
    return {
      shell, plate: new THREE.ExtrudeGeometry(plate, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 20 }),
      grip: new THREE.TubeGeometry(grip, 50, 0.2, 20), cup: new THREE.CylinderGeometry(0.38, 0.46, 0.34, 36), ear: new THREE.CylinderGeometry(0.4, 0.34, 0.1, 36), cord: new THREE.TubeGeometry(new Coil(spine, 24, 0.085), 620, 0.03, 7),
    }
  }, [])
  const m = useMemo(() => ({
    marble: stone({ color: '#F1F2EE', dark: '#7F8C8C', grain: 1.1, vein: 0.5, bump: 0.005, roughness: 0.38 }),
    slate: stone({ color: '#38474F', dark: '#1A252B', grain: 2, bump: 0.014, roughness: 0.6 }),
    honey: stone({ color: '#E2B45E', dark: '#9C6B24', grain: 3, bump: 0.008, roughness: 0.5 }),
  }), [])
  useFrame(({ clock }, step) => {
    const dt = Math.min(step, 0.05), t = clock.elapsedTime
    if (last.current !== line) { if (line === 'ringing') spin.current = Math.PI * 1.5; last.current = line }
    const lifted = line === 'desk' || line === 'caller' || line === 'waiting'
    // British ringing: two short bursts, then a pause
    const beat = t % 3, ring = line === 'ringing' && !still && (beat < 0.4 || (beat > 0.6 && beat < 1))
    const talk = line === 'desk' && !still ? Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 0
    if (handset.current) {
      const h = handset.current
      h.position.y = damp(h.position.y, lifted ? 2.95 + talk * 0.07 : 2.12 + (ring ? Math.abs(Math.sin(t * 60)) * 0.06 : 0), ring ? 40 : 5, dt)
      h.rotation.z = damp(h.rotation.z, lifted ? (line === 'caller' ? -0.34 : 0.22) + talk * 0.05 : ring ? Math.sin(t * 70) * 0.05 : 0, ring ? 40 : 5, dt)
      h.rotation.x = damp(h.rotation.x, lifted ? 0.25 : 0, 5, dt)
    }
    if (body.current) body.current.rotation.z = ring ? Math.sin(t * 64) * 0.008 : 0
    spin.current = damp(spin.current, 0, still ? 99 : 2.6, dt)
    if (dial.current) dial.current.rotation.z = -spin.current
    rings.current?.children.forEach((c, i) => {
      const p = (t * 0.75 + i / 3) % 1, mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
      const show = !still && (ring || line === 'desk' || line === 'caller')
      c.scale.setScalar(line === 'caller' ? 1.15 - p * 0.4 : 0.75 + p * 0.4)
      mat.opacity = damp(mat.opacity, show ? (1 - Math.abs(p * 2 - 1)) * 0.75 : 0, 12, dt)
    })
  })
  const shadow = { castShadow: true, receiveShadow: true }
  return (
    <group rotation-y={0.12}>
      <group ref={body}>
        <mesh geometry={g.shell} material={m.marble} {...shadow} />
        {[-0.95, 0.95].map((x) => <mesh key={x} material={m.slate} position={[x, 1.86, -0.3]} {...shadow}><boxGeometry args={[0.3, 0.22, 0.72]} /></mesh>)}
        <group position={[0, 0.97, 1.07]} rotation-x={-0.695}>
          <mesh material={m.slate} position-z={-0.03} rotation-x={Math.PI / 2} {...shadow}><cylinderGeometry args={[0.92, 1, 0.16, 48]} /></mesh>
          <group ref={dial} position-z={0.07}><mesh geometry={g.plate} material={m.marble} {...shadow} /></group>
          <mesh material={m.honey} position-z={0.12} rotation-x={Math.PI / 2} {...shadow}><cylinderGeometry args={[0.27, 0.27, 0.12, 36]} /></mesh>
          <mesh material={m.honey} position={[0.62, -0.5, 0.17]} rotation-z={-0.7} {...shadow}><boxGeometry args={[0.34, 0.07, 0.05]} /></mesh>
        </group>
      </group>
      <group ref={handset} position={[0, 2.12, -0.3]}>
        <mesh geometry={g.grip} material={m.marble} {...shadow} />
        {[-1.3, 1.3].map((x) => <group key={x} position={[x, -0.16, 0]} rotation-z={x > 0 ? -0.12 : 0.12}><mesh geometry={g.cup} material={m.marble} {...shadow} /><mesh geometry={g.ear} material={m.slate} position-y={-0.21} {...shadow} /></group>)}
        <group ref={rings} position={[0, 0.1, 0]}>{[0, 1, 2].map((i) => <mesh key={i}><torusGeometry args={[1.55, 0.022, 8, 72]} /><meshBasicMaterial color="#F2C76B" transparent opacity={0} depthWrite={false} /></mesh>)}</group>
      </group>
      <mesh geometry={g.cord} material={m.slate} castShadow />
    </group>
  )
}

export default function PhoneScene({ line, ...rest }: SceneProps & { line: Line }) {
  return (
    <StoneCanvas {...rest} position={[1.2, 4.2, 10.5]} target={[0, 1.55, 0]} width={5} shadow="#071c19" sky="#cfeee4">
      <Telephone line={line} still={rest.still} />
    </StoneCanvas>
  )
}
