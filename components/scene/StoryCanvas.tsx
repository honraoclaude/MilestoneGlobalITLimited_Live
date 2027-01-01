'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { buildRockTexture, buildStone } from './stoneGeometry'
import { SHAPES, SLAB, TEX_W, buildLines, buildShapeTexture, buildSlab, latticeEdges, networkEdges } from './shapes'
import * as sh from './shaders'
import { measure, newLive, sample, signals, type Frame } from './story'

/** R3F copies uniforms passed as props, so materials are made here to keep the links live. */
function material(uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, extra?: THREE.ShaderMaterialParameters) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...extra })
}

const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const

function useUniforms<T extends Record<string, THREE.IUniform>>(make: () => T) {
  return useMemo(make, []) // eslint-disable-line react-hooks/exhaustive-deps
}

function Scene({ small, onReady }: { small: boolean; onReady: () => void }) {
  const { viewport } = useThree()
  const frames = useRef<Frame[]>([])
  const live = useRef(newLive())
  const eased = useRef({ x: 0, y: 0, quiz: 0, done: 0, drew: 0 })
  const pointer = useRef({ x: 0, y: 0 })

  const group = useRef<THREE.Group>(null!)
  const stone = useRef<THREE.Mesh>(null!)
  const points = useRef<THREE.Points>(null!)
  const net = useRef<THREE.LineSegments>(null!)
  const lattice = useRef<THREE.LineSegments>(null!)
  const slab = useRef<THREE.Mesh>(null!)
  const halo = useRef<THREE.Mesh>(null!)
  const road = useRef<THREE.Group>(null!)

  const count = small ? 4096 : 9216
  const geo = useMemo(() => {
    const blank = new THREE.BufferGeometry()
    blank.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    const dust = new THREE.BufferGeometry()
    dust.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: small ? 180 : 420 }, (_, i) =>
      (Math.sin(i * 127.1 + 3.7) * 43758.5453 % 1) * (i % 3 === 2 ? 3 : 4.5)), 3))
    return {
      stone: buildStone(small ? 22 : 38, small ? 26 : 38),
      net: buildLines(networkEdges), lattice: buildLines(latticeEdges), slab: buildSlab(), blank, dust,
    }
  }, [small, count])
  const tex = useMemo(() => ({ rock: buildRockTexture(small ? 256 : 512), shapes: buildShapeTexture(count) }), [small, count])

  const time = useMemo(() => ({ value: 0 }), [])
  const mouse = useMemo(() => ({ value: new THREE.Vector3(0, 0, 2.4) }), [])
  const stoneU = useUniforms(() => ({
    uTime: time, uMouse: mouse, uRock: { value: tex.rock }, uCrack: { value: 0 }, uBurst: { value: 0 }, uShake: { value: 0 },
    uDissolve: { value: 0 }, uGlow: { value: 0 }, uLight: { value: 1 }, uSplit: { value: 0 },
  }))
  const pointsU = useUniforms(() => ({
    uTime: time, uShapes: { value: tex.shapes }, uA: { value: 0 }, uB: { value: 0 }, uRows: { value: count / TEX_W }, uMix: { value: 1 },
    uSize: { value: 1 }, uSplit: { value: 0 }, uPulse: { value: 0 }, uAlpha: { value: 0 }, uWarm: { value: 0 },
  }))
  const netU = useUniforms(() => ({ uTime: time, uShow: { value: 0 } }))
  const latticeU = useUniforms(() => ({ uTime: time, uShow: { value: 0 } }))
  const half = useMemo(() => ({ value: new THREE.Vector3(SLAB.w / 2, SLAB.h / 2, SLAB.d / 2) }), [])
  const slabU = useUniforms(() => ({ uTime: time, uMouse: mouse, uHalf: half, uShow: { value: 0 }, uLit: { value: 1 }, uMarks: { value: 1 } }))
  const roadU = useMemo(
    () => [0, 1, 2, 3].map(() => ({ uTime: time, uMouse: mouse, uHalf: half, uShow: { value: 1 }, uLit: { value: 0 }, uMarks: { value: 1 } })),
    [time, mouse, half]
  )
  const trackU = useUniforms(() => ({ uDone: { value: 0 }, uAlpha: { value: 0 } }))
  const haloU = useUniforms(() => ({ uColor: { value: new THREE.Color() }, uAlpha: { value: 0 } }))

  useEffect(() => {
    const update = () => { frames.current = measure((s) => SHAPES.indexOf(s)) }
    update()
    const watch = new ResizeObserver(update)
    watch.observe(document.body)
    window.addEventListener('resize', update)
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: 1 - (e.clientY / window.innerHeight) * 2 }
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      watch.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('pointermove', move)
    }
  }, [])

  const mat = useMemo(() => ({
    halo: material(haloU, sh.haloVert, sh.haloFrag, GLOW),
    stone: material(stoneU, sh.stoneVert, sh.stoneFrag, { side: THREE.DoubleSide }),
    slab: material(slabU, sh.slabVert, sh.slabFrag),
    net: material(netU, sh.linesVert, sh.linesFrag, GLOW),
    lattice: material(latticeU, sh.linesVert, sh.linesFrag, GLOW),
    points: material(pointsU, sh.pointsVert, sh.pointsFrag, GLOW),
    track: material(trackU, sh.trackVert, sh.trackFrag, GLOW),
    road: roadU.map((u) => material(u, sh.slabVert, sh.slabFrag)),
  }), [haloU, stoneU, slabU, netU, latticeU, pointsU, trackU, roadU])

  // Priority 1 takes over rendering, so nothing is drawn while the scene is empty.
  useFrame(({ gl, scene, camera, size }, dt) => {
    if (frames.current.length < 2) return
    const s = sample(frames.current, window.scrollY, live.current)
    const e = eased.current
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4)
    time.value += Math.min(dt, 0.1)
    e.x += (pointer.current.x - e.x) * k
    e.y += (pointer.current.y - e.y) * k
    e.quiz += (signals.quiz - e.quiz) * k
    e.done += (signals.quizDone - e.done) * k * 0.6
    signals.pulse = Math.max(0, signals.pulse - dt * 1.1)

    let { stone: whole, crack, glow, slab: rise, burst, shake, points: alpha, a, b, mix, warm } = s
    if (s.quiz > 0) {
      // Each answer opens the stone a little further; the report completes the milestone.
      const open = e.quiz * s.quiz
      crack = Math.max(crack, open); glow = Math.max(glow, open * 0.9); shake = Math.max(shake, open * 0.4)
      const d = e.done * s.quiz
      if (d > 0.01) {
        burst = Math.max(burst, Math.min(1, d * 1.6) * 0.7)
        whole = Math.min(whole, 1 - THREE.MathUtils.smoothstep(d, 0.25, 0.7))
        rise = Math.max(rise, THREE.MathUtils.smoothstep(d, 0.5, 1))
        alpha = Math.max(alpha, THREE.MathUtils.smoothstep(d, 0.2, 0.6) * 0.8)
        if (s.quiz > 0.99) { a = SHAPES.indexOf('shards'); b = SHAPES.indexOf('milestone'); mix = THREE.MathUtils.smoothstep(d, 0.3, 0.95); warm = 0.3 }
      }
    }

    const fit = Math.min(1, viewport.width / 3.3)
    group.current.position.set((s.x * viewport.width) / 2, (s.y * viewport.height) / 2 + Math.sin(time.value * 0.6) * 0.03, 0)
    group.current.scale.setScalar(s.scale * fit)
    const settle = Math.max(rise, s.split)
    group.current.rotation.set(-e.y * 0.16 * (1 - s.road), e.x * 0.28 * (1 - s.road) - rise * 0.42, 0)
    mouse.value.set(e.x * viewport.width * 0.5, e.y * viewport.height * 0.5, 1.7)

    stone.current.visible = whole > 0.005 && s.light > 0.02
    stone.current.rotation.y = s.split > 0.01 ? 0.25 : time.value * 0.09
    stone.current.rotation.z = 0.12 * (1 - s.split)
    stoneU.uCrack.value = crack; stoneU.uGlow.value = glow; stoneU.uBurst.value = burst; stoneU.uShake.value = shake
    stoneU.uDissolve.value = 1 - whole; stoneU.uLight.value = s.light; stoneU.uSplit.value = s.split

    points.current.visible = alpha > 0.005
    points.current.rotation.y = s.road > 0.01 || settle > 0.3 ? 0 : Math.sin(time.value * 0.22) * 0.32
    points.current.position.x = -s.road * signals.journey * 1.6
    points.current.position.y = small ? s.road * 0.76 : 0 // the ground meets the smaller milestones
    pointsU.uA.value = a; pointsU.uB.value = b; pointsU.uMix.value = mix; pointsU.uWarm.value = warm
    pointsU.uSplit.value = s.split; pointsU.uPulse.value = signals.pulse
    pointsU.uAlpha.value = alpha * 0.9
    pointsU.uSize.value = size.height * gl.getPixelRatio() * (small ? 0.042 : 0.034)

    net.current.visible = s.net > 0.01; netU.uShow.value = s.net
    lattice.current.visible = s.lattice > 0.01; latticeU.uShow.value = s.lattice
    net.current.rotation.y = lattice.current.rotation.y = points.current.rotation.y
    slab.current.visible = rise > 0.01; slabU.uShow.value = rise

    const warmth = Math.min(1, glow * whole * 1.2)
    haloU.uColor.value.setRGB(0.05 + warmth * 0.75, 0.2 + warmth * 0.12, 0.75 - warmth * 0.7)
    haloU.uAlpha.value = (whole * s.light * 0.10 + warmth * 0.34 + (s.net + s.lattice) * 0.14 + rise * 0.4) * (1 - s.road)
    halo.current.visible = haloU.uAlpha.value > 0.003
    halo.current.position.set(group.current.position.x * 1.3, group.current.position.y * 1.3, -2)

    road.current.visible = s.road > 0.01
    if (road.current.visible) {
      const gap = viewport.width, side = small ? 0 : gap * 0.22
      road.current.position.set(side - signals.journey * 3 * gap, (small ? 0.62 : 0.42) - (1 - s.road) * 1.6, 0)
      road.current.children.forEach((c, i) => {
        if (i < 4) {
          const lit = THREE.MathUtils.smoothstep(signals.journey * 3 - i, -0.45, 0.05)
          const u = roadU[i]
          u.uLit.value = lit; u.uMarks.value = lit
          const q = (small ? 0.5 : 0.62) * (0.62 + i * 0.13)
          c.position.set(i * gap, -1.05 * (small ? 0.62 : 1) + (SLAB.h / 2) * q, 0)
          c.scale.setScalar(q)
          c.rotation.y = -0.5 + (signals.journey * 3 - i) * 0.5 + e.x * 0.15
        }
      })
      const track = road.current.children[4]
      track.position.set(gap * 1.5, -1.06 * (small ? 0.62 : 1), 0)
      track.scale.set(gap * 3, 1, 1)
      trackU.uDone.value = signals.journey; trackU.uAlpha.value = s.road
    }

    const something = whole + alpha + rise + s.road > 0.01
    if (something || e.drew > 0) gl.render(scene, camera)
    if (something) { if (!e.drew) onReady(); e.drew = 1 } else e.drew = 0
  }, 1)

  return (
    <>
      <mesh ref={halo} position={[0, 0, -2]} scale={9} renderOrder={-1} material={mat.halo}><planeGeometry /></mesh>
      <points geometry={geo.dust}>
        <pointsMaterial size={0.014} color="#9fb2cc" transparent opacity={0.35} depthWrite={false} />
      </points>
      <group ref={group}>
        <mesh ref={stone} geometry={geo.stone} material={mat.stone} frustumCulled={false} />
        <mesh ref={slab} geometry={geo.slab} material={mat.slab} />
        <lineSegments ref={net} geometry={geo.net} material={mat.net} frustumCulled={false} />
        <lineSegments ref={lattice} geometry={geo.lattice} material={mat.lattice} frustumCulled={false} />
        <points ref={points} geometry={geo.blank} material={mat.points} frustumCulled={false} />
      </group>
      <group ref={road}>
        {mat.road.map((m, i) => <mesh key={i} geometry={geo.slab} material={m} />)}
        <mesh material={mat.track}><boxGeometry args={[1, 0.012, 0.012]} /></mesh>
      </group>
    </>
  )
}

export default function StoryCanvas({ keep, onReady, onTooSlow }: { keep: boolean; onReady: () => void; onTooSlow: () => void }) {
  const [small] = useState(() => window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches)
  const top = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75)
  const [dpr, setDpr] = useState(top)

  return (
    <Canvas
      dpr={dpr}
      camera={{ fov: 35, position: [0, 0, 6], near: 0.1, far: 30 }}
      gl={{ antialias: !small, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#08090D')}
    >
      {!keep && (
        // Trade sharpness for smoothness, and give up on 3D if that is not enough.
        <PerformanceMonitor
          bounds={() => [26, 50]}
          onChange={({ factor }) => setDpr(Math.round((0.7 + (top - 0.7) * factor) * 20) / 20)}
          iterations={6}
          step={0.34}
          onDecline={({ fps, factor }) => { if (factor < 0.05 && fps < 18) onTooSlow() }}
          factor={1}
        />
      )}
      <Scene small={small} onReady={onReady} />
    </Canvas>
  )
}
