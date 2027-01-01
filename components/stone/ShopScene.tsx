'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Plan } from '@/lib/live/plan'
import { buildShop, type Shop } from './buildShop'
import { canvasTexture, carvedFont, damp, facet, facetPlanes, fitText, seeded, stone } from './stone'
import StoneCanvas, { type SceneProps } from './StoneCanvas'

/** How far the mason has got: an untouched boulder, a squared block, then the finished building. */
export type Stage = 'rough' | 'opening' | 'read' | 'thinking' | 'done'
const DRESSED: Record<Stage, number> = { rough: 0, opening: 0.3, read: 0.65, thinking: 1, done: 1 }

const BLOCK = new THREE.Vector3(2.05, 2.25, 1.45) // half sizes
const CHIPS = 150

function makeBlock() {
  const g = new THREE.BoxGeometry(2, 2, 2, 44, 48, 36)
  const p = g.attributes.position
  const planes = facetPlanes(30, new THREE.Vector3(1.12, 1.02, 1.12), 11, 0.2)
  const neat = new Float32Array(p.count * 3)
  const v = new THREE.Vector3(), b = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    b.fromBufferAttribute(p, i)
    neat.set([b.x * BLOCK.x, (b.y + 1) * BLOCK.y, b.z * BLOCK.z], i * 3)
    // Push the cube most of the way to a ball, then break flat faces off it
    v.copy(b).normalize().multiplyScalar(1.34).lerp(b, 0.34)
    facet(v, planes)
    const grit = Math.sin(v.x * 9 + v.y * 5) * Math.sin(v.y * 11 + v.z * 7) * 0.012
    v.multiplyScalar(1 + grit)
    p.setXYZ(i, v.x * BLOCK.x * 1.02, Math.max(0, (v.y + 0.98) * BLOCK.y * 0.98), v.z * BLOCK.z * 1.06)
  }
  g.setAttribute('aNeat', new THREE.BufferAttribute(neat, 3))
  return g
}

function Block({ stage, chalk, still, onOpen }: { stage: Stage; chalk: string; still: boolean; onOpen: (shown: boolean) => void }) {
  const mesh = useRef<THREE.Mesh>(null), chips = useRef<THREE.InstancedMesh>(null)
  const now = useRef({ dress: 0, cut: 0, open: false })
  const geometry = useMemo(makeBlock, [])
  const drawing = useMemo(() => canvasTexture(1024, 1024), [])
  const uniforms = useMemo(() => ({ uDress: { value: 0 }, uCut: { value: 0 }, uChalk: { value: drawing.tex } }), [drawing])
  const material = useMemo(() => {
    const field = `float cutAt(vec3 p){ return clamp((${(BLOCK.y * 2).toFixed(2)}-p.y)/${(BLOCK.y * 2).toFixed(2)}*.72 + (fbm(floor(p*3.2)+p*.5)-.3)*.62, 0.02, .98); }`
    const m = stone({ color: '#EFD29A', dark: '#B27F42', grain: 1.7, bump: 0.035 }, {
      uniforms,
      vertexHead: 'attribute vec3 aNeat; uniform float uDress;',
      // Each part of the boulder is squared off at its own moment
      vertex: 'float turnAt = fract(sin(dot(floor(aNeat*1.6),vec3(12.9,78.2,37.7)))*43758.5)*.55; transformed = mix(position, aNeat, smoothstep(turnAt, turnAt+.45, uDress)); vRock = transformed;',
      fragmentHead: `uniform float uCut,uDress; uniform sampler2D uChalk; ${field}`,
      fragment: `float cf = cutAt(vRock); if (uCut > 0. && cf < uCut) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.97,.95,.9), smoothstep(.05,.0,cf-uCut)*step(.001,uCut)*.8);
        float tool = sin((vRock.x+vRock.y)*46.)*.5+.5; diffuseColor.rgb *= 1.-tool*.09*uDress;
        vec2 cuv = vec2(vRock.x/${(BLOCK.x * 2).toFixed(2)}+.5, vRock.y/${(BLOCK.y * 2).toFixed(2)});
        if (vRock.z > 0.) { vec4 ch = texture2D(uChalk, cuv); diffuseColor.rgb = mix(diffuseColor.rgb, ch.rgb, ch.a*(.72+.28*n3(vRock*40.))*smoothstep(.1,.5,vRockN.z)); }`,
    })
    m.side = THREE.DoubleSide
    m.flatShading = true
    return m
  }, [uniforms])

  // The visitor's own words, chalked on the stone, then the mason's setting-out lines
  useEffect(() => {
    let gone = false
    const draw = () => {
      if (gone) return
      const { ctx, tex } = drawing
      ctx.clearRect(0, 0, 1024, 1024)
      ctx.fillStyle = ctx.strokeStyle = '#1C46D6'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      if (stage === 'rough' || stage === 'opening') fitText(ctx, chalk, 500, 500, 690, 160)
      else {
        ctx.lineWidth = 7; ctx.lineCap = 'round'
        const line = (...p: number[]) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke() }
        line(60, 965, 965, 965); line(512, 40, 512, 985); line(95, 1000, 95, 470, 930, 470, 930, 1000)
        line(180, 965, 180, 690, 340, 690, 340, 965); line(420, 890, 420, 690, 860, 690, 860, 890, 420, 890); line(95, 590, 930, 590)
        if (stage === 'thinking' || stage === 'done') { line(95, 470, 512, 120, 930, 470); for (const x of [210, 460, 710]) line(x, 440, x, 330, x + 105, 330, x + 105, 440, x, 440) }
        fitText(ctx, chalk, 512, 532, 760, 84)
      }
      tex.needsUpdate = true
    }
    document.fonts.load(carvedFont(80)).then(draw, draw)
    return () => { gone = true }
  }, [chalk, stage, drawing])

  const flying = useMemo(() => Array.from({ length: CHIPS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 0 })), [])
  const rand = useMemo(() => seeded(5), [])
  const chipGeometry = useMemo(() => new THREE.TetrahedronGeometry(0.1, 0), [])
  const chipMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#EFD29A', roughness: 0.9, flatShading: true }), [])
  const o = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, step) => {
    const dt = Math.min(step, 0.05), n = now.current
    const wasDress = n.dress, wasCut = n.cut
    if (still) { n.dress = DRESSED[stage]; n.cut = stage === 'done' ? 1 : 0 } else {
      n.dress = damp(n.dress, DRESSED[stage], stage === 'rough' ? 5 : 1.5, dt)
      n.cut = stage === 'done' ? Math.min(1, n.cut + dt / 2.6) : 0
    }
    uniforms.uDress.value = n.dress; uniforms.uCut.value = n.cut
    if (mesh.current) mesh.current.visible = n.cut < 1
    if (n.cut > 0 !== n.open) { n.open = n.cut > 0; onOpen(n.open) }

    const rate = still ? 0 : (n.cut > wasCut ? 95 : 0) + Math.max(0, n.dress - wasDress) / dt * 70 + (stage === 'thinking' ? 5 : 0)
    let spawn = Math.floor(rate * dt + rand())
    flying.forEach((c, i) => {
      if (c.life <= 0 && spawn > 0) {
        spawn--
        const side = rand() * 2 - 1
        c.life = 1.5; c.s = 0.35 + rand() * 1.1
        c.p.set(side * BLOCK.x, n.cut > 0 ? Math.max(0.2, BLOCK.y * 2 * (1 - n.cut) + rand() * 0.6) : 0.3 + rand() * BLOCK.y * 1.8, BLOCK.z * (0.7 + rand() * 0.4))
        c.v.set(side * 1.3 + rand() - 0.5, 1 + rand() * 1.8, 0.7 + rand() * 1.7); c.r.set(rand() * 6, rand() * 6, rand() * 6)
      }
      if (c.life > 0) {
        c.life -= dt; c.v.y -= 9 * dt; c.p.addScaledVector(c.v, dt)
        if (c.p.y < 0.05) { c.p.y = 0.05; c.v.multiplyScalar(0.35); c.v.y *= -1; c.r.multiplyScalar(0.5) }
        o.position.copy(c.p); o.rotation.set(c.r.x * c.life, c.r.y * c.life, c.r.z * c.life); o.scale.setScalar(c.s * Math.min(1, Math.max(0, c.life) * 3))
      } else o.scale.setScalar(0)
      o.updateMatrix(); chips.current?.setMatrixAt(i, o.matrix)
    })
    if (chips.current) chips.current.instanceMatrix.needsUpdate = true
  })
  return <>
    <mesh ref={mesh} geometry={geometry} material={material} castShadow receiveShadow />
    <instancedMesh ref={chips} args={[chipGeometry, chipMaterial, CHIPS]} castShadow frustumCulled={false} />
  </>
}

function Building({ plan, colour, lit, still }: { plan: Plan; colour: string | null; lit: keyof Shop['spots'] | null; still: boolean }) {
  const shop = useMemo(() => buildShop(plan), [plan])
  useEffect(() => () => { for (const g of Object.values(shop)) if (g instanceof THREE.BufferGeometry) g.dispose() }, [shop])
  const mats = useMemo(() => {
    const paint = new THREE.Color(colour ?? '#8E2F2B')
    const glass = () => new THREE.MeshStandardMaterial({ color: '#1b2a33', roughness: 0.16, emissive: '#FFC46B', emissiveIntensity: 0.05 })
    return {
      stone: stone({ color: '#EFD29A', dark: '#B27F42', grain: 2.2, bump: 0.01 }),
      paint: stone({ color: `#${paint.getHexString()}`, dark: `#${paint.clone().multiplyScalar(0.45).getHexString()}`, grain: 3, bump: 0.014, roughness: 0.7 }),
      dark: stone({ color: '#4A5661', dark: '#252E36', grain: 3, bump: 0.02, roughness: 0.7 }),
      sign: stone({ color: '#F0DFB6', dark: '#B3925D', grain: 2, bump: 0.01 }),
      door: glass(), window: glass(), upstairs: glass(),
    }
  }, [colour])
  const name = useMemo(() => canvasTexture(2048, 190), [])
  useEffect(() => {
    let gone = false
    const draw = () => {
      if (gone) return
      const { ctx, tex } = name
      ctx.clearRect(0, 0, 2048, 190); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      // Light lower edge, dark upper edge: reads as letters cut into the stone
      for (const [dy, c] of [[4, '#FFF6DD'], [-3, '#3b2c17'], [0, '#1D2B33']] as const) { ctx.fillStyle = c; fitText(ctx, plan.name, 1024, 102 + dy, 1900, 168) }
      tex.needsUpdate = true
    }
    document.fonts.load(carvedFont(80)).then(draw, draw)
    return () => { gone = true }
  }, [plan.name, name])
  const lamp = useRef<THREE.PointLight>(null)
  useFrame((_, dt) => {
    for (const k of ['door', 'window', 'upstairs'] as const) mats[k].emissiveIntensity = damp(mats[k].emissiveIntensity, lit === k ? 1.9 : 0.05, still ? 99 : 6, dt)
    mats.sign.emissive.set('#FFB84D'); mats.sign.emissiveIntensity = damp(mats.sign.emissiveIntensity, lit === 'sign' ? 0.5 : 0, still ? 99 : 6, dt)
    if (lamp.current) lamp.current.intensity = damp(lamp.current.intensity, lit ? 5 : 0, still ? 99 : 6, dt)
  })
  const at = lit ? shop.spots[lit] : shop.spots.window
  const scale = Math.min(1.12, 4.45 / shop.height)
  return (
    <group scale={scale}>
      {(['stone', 'paint', 'dark', 'sign', 'door', 'window', 'upstairs'] as const).map((k) => shop[k] && <mesh key={k} geometry={shop[k]!} material={mats[k]} castShadow receiveShadow />)}
      <mesh position={shop.signAt}><planeGeometry args={shop.signSize} /><meshStandardMaterial map={name.tex} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} /></mesh>
      <pointLight ref={lamp} position={[at[0], at[1], at[2] + 0.7]} color="#FFC46B" intensity={0} distance={3.2} />
    </group>
  )
}

export default function ShopScene({ stage, chalk, plan, colour, lit, ...rest }: SceneProps & { stage: Stage; chalk: string; plan: Plan | null; colour: string | null; lit: keyof Shop['spots'] | null }) {
  const [open, setOpen] = useState(false)
  return (
    <StoneCanvas {...rest} position={[1.9, 3.1, 11.5]} target={[0, 2.05, 0]} width={5.3}>
      <group rotation-y={-0.2}>
        <Block stage={stage} chalk={chalk} still={rest.still} onOpen={setOpen} />
        {plan && open && <Building plan={plan} colour={colour} lit={lit} still={rest.still} />}
      </group>
    </StoneCanvas>
  )
}
