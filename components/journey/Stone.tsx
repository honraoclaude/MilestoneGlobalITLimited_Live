'use client'

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { eraKeys, loadEra } from './eras'
import { cssFont, rng } from './eras/types'
import { backdropMaterial, flatMaterial, makeUniforms, plainMaterial, raw, screenMaterial, stoneMaterial, type EraSkin } from './materials'
import { buildBody, MILESTONE_HALF, portalShape, stoneTopology, type Body } from './shapes'
import { emit, FLOUR_WORDS, HOLD, on, smooth, clamp01, world } from './world'
import { toolbox } from './Tools'

/** How the stone is held in each era. s: size, y: height (share of the view). */
const poses = [
  { rx: 0.04, ry: -0.42, rz: -0.16, s: 1, y: 0 },
  { rx: 0.06, ry: -0.5, rz: 0, s: 1, y: 0.02 },
  { rx: -1.02, ry: 0, rz: 0, s: 0.92, y: 0.05 },
  { rx: -0.14, ry: 0.42, rz: 0, s: 0.95, y: 0.02 },
  { rx: -0.5, ry: -0.42, rz: 0, s: 0.84, y: 0.055 },
  { rx: -0.02, ry: -0.34, rz: 0, s: 0.96, y: 0.005 },
]
/** Upright screens need the stone a little higher in the eras with more to press below it. */
const poseY = (i: number, wide: boolean) => poses[i].y + (wide ? 0 : [0, 0.01, 0.045, 0.02, 0.03, 0.075][i])
const debris = ['#c98a3e', '#eccb8c', '#f1e8d8', '#c9822b', '#c6ff3d', '#c6ff3d']
const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2

type Layout = { x: number; y: number; s: number; wide: boolean; viewH: number }
const layoutFor = (w: number, h: number): Layout => {
  const viewH = 2 * 8 * Math.tan((15 * Math.PI) / 180), viewW = (viewH * w) / h
  const wide = w > h
  return wide
    ? { wide, viewH, x: viewW * 0.22, y: 0, s: Math.min(1.28, viewW * 0.185) }
    : { wide, viewH, x: 0, y: -viewH * 0.055, s: Math.min(0.95, viewW * 0.34) }
}

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const c = el.getContext('2d', { willReadFrequently: true })!
  draw(c)
  const t = new THREE.CanvasTexture(el)
  t.anisotropy = 4
  return t
}

function drawArt(skin: EraSkin, w: number, h: number) {
  const k = Math.min(1, 1600 / Math.max(w, h)) * Math.min(1.5, window.devicePixelRatio)
  const W = Math.round(w * k), H = Math.round(h * k), l = layoutFor(w, h)
  const i = eraKeys.indexOf(skin.key as (typeof eraKeys)[number])
  const anchor = { x: W / 2 + (l.x / l.viewH) * H, y: H / 2 - (l.y / l.viewH + poseY(i, l.wide)) * H, r: (l.s * poses[i].s * 1.08 * H) / l.viewH }
  const old = skin.art.image as HTMLCanvasElement
  const resized = old.width !== W || old.height !== H
  old.width = W
  old.height = H
  const c = old.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, W, H)
  skin.era.art(c, W, H, anchor)
  if (resized) skin.art.dispose()
  skin.art.needsUpdate = true
}

const SPARKS = 90

export default function Stone({ lite }: { lite: boolean }) {
  const { gl, size, camera } = useThree()
  const sizeRef = useRef(size)
  sizeRef.current = size

  const kit = useMemo(() => {
    const n = lite ? 64 : 120
    const u = makeUniforms()
    const scene = new THREE.Scene()
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    backdrop.frustumCulled = false
    backdrop.renderOrder = -10
    backdrop.visible = false
    const mover = new THREE.Group(), hinge = new THREE.Group(), stone = new THREE.Mesh()
    stone.frustumCulled = false
    stone.visible = false
    hinge.add(stone)
    // the chip's legs, which grow out of the finished stone and fold away again
    const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.085, 0.22, 0.05), flatMaterial('#e0d3b4'), 28)
    pins.frustumCulled = false
    const at = new THREE.Object3D()
    for (let i = 0; i < 28; i++) {
      const a = (Math.floor(i / 7) * Math.PI) / 2, x = ((i % 7) - 3) * 0.225
      at.position.set(Math.cos(a) * x - Math.sin(a) * 0.94, Math.sin(a) * x + Math.cos(a) * 0.94, 0)
      at.rotation.z = a
      at.updateMatrix()
      pins.setMatrixAt(i, at.matrix)
    }
    stone.add(pins)
    mover.add(hinge)
    const portal = new THREE.Mesh(portalShape(), plainMaterial('#F1E8D8'))
    portal.position.z = -0.27
    portal.visible = false
    mover.add(portal)
    scene.add(backdrop, mover)

    const chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.09, 0), flatMaterial(debris[0]), lite ? 36 : 80)
    chips.frustumCulled = false
    const r = rng(5)
    const chipSeeds = Array.from({ length: chips.count }, () => ({ a: r() * 6.283, v: 0.6 + r() * 1.5, d: r() * 0.45, s: 0.4 + r() * 1.3, z: r() * 1.6, spin: r() * 9 }))
    scene.add(chips)

    const sparkGeo = new THREE.BufferGeometry()
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(99), 3))
    sparkGeo.setAttribute('life', new THREE.BufferAttribute(new Float32Array(SPARKS), 1))
    const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
      uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float life; varying float vL; uniform float uPx; void main(){ vL=life; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*(1.5+5.*life); }',
      fragmentShader: 'varying float vL; void main(){ if(vL<=0.) discard; float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(1.,.5,.12),vec3(1.,.95,.75),vL),smoothstep(.5,.1,d)*min(1.,vL*2.)); }',
    }))
    sparks.frustumCulled = false
    const sparkV = new Float32Array(SPARKS * 3)
    scene.add(sparks)

    const grains = lite ? 1500 : 3200
    const flourGeo = new THREE.BufferGeometry()
    flourGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(grains * 3), 3))
    const seeds = new Float32Array(grains * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = r()
    flourGeo.setAttribute('seed', new THREE.BufferAttribute(seeds, 3))
    const flour = new THREE.Points(flourGeo, new THREE.ShaderMaterial({
      uniforms: { uFill: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uPx: { value: 2 } },
      transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `attribute vec3 seed; uniform float uFill,uPx; uniform vec3 uFrom,uTo; varying float vA;
        void main(){
          float g=clamp((min(uFill,1.)*1.3-seed.x)/.3,0.,1.), out1=clamp(uFill-1.,0.,1.);
          float a=seed.y*6.283;
          vec2 from=uFrom.xy+vec2(cos(a)*1.12,-abs(sin(a))*.52-.1)*uFrom.z;
          vec2 to=uTo.xy+position.xy*uTo.z;
          vec2 p=vec2(mix(from.x,to.x,smoothstep(.0,.9,g)),mix(from.y,to.y,g*g));
          p+=vec2(seed.z-.5,-seed.x)*out1*out1*1.1;
          vA=step(.001,g)*(1.-out1);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,.4,1.); gl_PointSize=uPx*(.7+seed.z*.7);
        }`,
      fragmentShader: 'varying float vA; void main(){ if(vA<=0.||length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(.97,.94,.88,vA); }',
    }))
    flour.frustumCulled = false
    flour.visible = false
    scene.add(flour)

    const screen = screenMaterial()
    const screenScene = new THREE.Scene()
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), screen)
    quad.frustumCulled = false
    screenScene.add(quad)
    const target = new THREE.WebGLRenderTarget(4, 4, { samples: lite ? 0 : 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })

    // the process section borrows the finished milestone, cut in dark stone
    const pu = makeUniforms()
    pu.uDark.value = 1
    pu.uGlint.value = 0
    const processScene = new THREE.Scene()
    const processStone = new THREE.Mesh()
    processStone.frustumCulled = false
    processScene.add(processStone)
    return {
      n, u, scene, backdrop, mover, hinge, stone, pins, portal, chips, chipSeeds, sparks, sparkV, flour, grains, screen, screenScene, target,
      pu, processScene, processStone,
      skins: [] as EraSkin[], bodies: [] as Body[],
      segments: [] as { geo: THREE.BufferGeometry; stone: THREE.Material; backdrop: THREE.Material }[],
      loading: new Map<number, Promise<void>>(), flourPhase: 'idle' as 'idle' | 'pour' | 'settled' | 'clear', word: -1, turned: 0, lastSpin: 0, started: false,
    }
  }, [lite])

  useEffect(() => {
    let dead = false
    const S = lite ? 512 : 1024
    const loadSkin = (i: number) => {
      if (!kit.loading.has(i)) kit.loading.set(i, (async () => {
        const era = await loadEra[i]()
        // printing and milling draw real type into their artwork
        if (i === 2 || i === 3) await document.fonts.load(`40px ${cssFont(i === 3 ? '--font-print' : '--font-mill')}`, 'Mg&!?R').catch(() => null)
        const height = canvasTexture(S, S, (c) => {
          c.fillStyle = 'rgb(128,0,0)'
          c.fillRect(0, 0, S, S)
          c.setTransform(S / 2.7, 0, 0, S / 2.7, S / 2, S / 2)
          era.height(c)
        })
        height.generateMipmaps = i !== 4
        if (i === 4) height.minFilter = THREE.LinearFilter
        const data = (height.image as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, S, S)
        const art = canvasTexture(2, 2, () => {})
        if (i === 4) { art.minFilter = art.magFilter = THREE.NearestFilter; art.generateMipmaps = false }
        const skin: EraSkin = { key: eraKeys[i], era, height, art }
        drawArt(skin, sizeRef.current.width, sizeRef.current.height)
        kit.skins[i] = skin
        kit.bodies[i] = buildBody(i, kit.n, data)
      })())
      return kit.loading.get(i)!
    }
    const segment = async (i: number) => {
      if (kit.segments[i]) return
      const j = Math.min(5, i + 1)
      await Promise.all([loadSkin(i), loadSkin(j)])
      if (dead || kit.segments[i]) return
      const top = stoneTopology(kit.n), geo = new THREE.BufferGeometry()
      geo.setIndex(top.index)
      geo.setAttribute('extra', top.extra)
      geo.setAttribute('position', kit.bodies[i].position)
      geo.setAttribute('normal', kit.bodies[i].normal)
      geo.setAttribute('posB', kit.bodies[j].position)
      geo.setAttribute('norB', kit.bodies[j].normal)
      const seg = { geo, stone: stoneMaterial(kit.u, kit.skins[i], kit.skins[j]), backdrop: backdropMaterial(kit.u, kit.skins[i], kit.skins[j]) }
      // compile out of sight so a new era never stalls the scroll
      const warm = new THREE.Scene()
      warm.add(new THREE.Mesh(geo, seg.stone), new THREE.Mesh(new THREE.PlaneGeometry(2, 2), seg.backdrop))
      await gl.compileAsync(warm, camera).catch(() => null)
      if (dead) return
      kit.segments[i] = seg
      if (i === 5) {
        kit.processStone.geometry = geo
        kit.processStone.material = stoneMaterial(kit.pu, kit.skins[5], kit.skins[5])
      }
    }
    ;(async () => {
      const first = Math.min(5, Math.floor(world.p))
      await segment(first)
      if (dead) return
      emit('mode', '3d')
      // then the rest, nearest first, giving the browser a breath between each
      for (const i of [0, 1, 2, 3, 4, 5].sort((a, b) => Math.abs(a - first - 0.4) - Math.abs(b - first - 0.4))) {
        await segment(i)
        if (dead) return
        await new Promise((r) => setTimeout(r, 60))
      }
    })()
    return () => { dead = true }
  }, [kit, gl, camera, lite])

  useEffect(() => {
    const id = setTimeout(() => kit.skins.forEach((s) => s && drawArt(s, size.width, size.height)), 120)
    return () => clearTimeout(id)
  }, [kit, size])

  // sparks fly when the flint is struck
  useEffect(() => on('strike', () => {
    const pos = kit.sparks.geometry.getAttribute('position') as THREE.BufferAttribute, life = kit.sparks.geometry.getAttribute('life') as THREE.BufferAttribute
    const m = kit.mover.position
    for (let i = 0; i < SPARKS; i++) {
      const a = Math.random() * 6.283, v = 1 + Math.random() * 3.6
      pos.setXYZ(i, m.x - 0.25, m.y + 0.35, 0.8)
      kit.sparkV.set([Math.cos(a) * v, Math.sin(a) * v + 1.2, Math.random() * 1.5], i * 3)
      life.setX(i, 0.5 + Math.random() * 0.5)
    }
    pos.needsUpdate = life.needsUpdate = true
  }), [kit])

  function pourWord(i: number) {
    const W = 720, H = 130
    const el = document.createElement('canvas')
    el.width = W
    el.height = H
    const c = el.getContext('2d', { willReadFrequently: true })!
    c.font = `118px ${cssFont('--font-mill')}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(FLOUR_WORDS[i], W / 2, H / 2 + 4, W - 10)
    const d = c.getImageData(0, 0, W, H).data, pts: number[] = []
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 120) pts.push(x / W - 0.5, (H / 2 - y) / W)
    const pos = kit.flour.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let k = 0; k < kit.grains; k++) {
      const q = Math.floor(Math.random() * (pts.length / 2)) * 2
      pos.setXYZ(k, pts[q] + (Math.random() - 0.5) * 0.003, pts[q + 1] + (Math.random() - 0.5) * 0.003, 0)
    }
    pos.needsUpdate = true
  }

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const view = useMemo(() => new THREE.PerspectiveCamera(30, 1, 0.1, 40), [])
  const panelCam = useMemo(() => { const c = new THREE.PerspectiveCamera(30, 1, 0.1, 40); c.position.z = 8; return c }, [])
  const smoothed = useRef({ px: 0, py: 0, step: 0, tool: [0, 0, 0, 0, 0] })

  useFrame((state, dtRaw) => {
    const dt = Math.min(0.05, dtRaw), now = state.clock.elapsedTime
    const w = size.width, h = size.height, sm = smoothed.current
    const ease = 1 - Math.exp(-dt * 6)
    sm.px += (world.px - sm.px) * ease
    sm.py += (world.py - sm.py) * ease
    gl.setScissorTest(false)
    gl.setViewport(0, 0, w, h)

    const story = document.getElementById('journey')
    const storyOn = !!story && story.getBoundingClientRect().bottom > 0
    // behind the page for the journey, in front of it (and see-through) for the 3D panels further down
    const stage = gl.domElement.closest<HTMLElement>('.stage')
    if (stage) stage.style.zIndex = storyOn ? '0' : '20'
    if (storyOn) drawStory(now, dt, w, h)
    else {
      gl.setClearColor(0, 0)
      gl.clear()
      panel('tools-stage', w, h, (cam) => { toolbox().update(now, dt, cam.aspect); gl.render(toolbox().scene, cam) })
      panel('process-stage', w, h, (cam) => {
        if (!kit.segments[5]) return
        sm.step += (world.step - sm.step) * ease
        kit.pu.uTime.value = now
        kit.pu.uDpr.value = gl.getPixelRatio()
        kit.pu.uMarks.value = sm.step
        kit.processStone.rotation.set(-sm.py * 0.12, -0.34 + sm.px * 0.35, 0)
        kit.processStone.scale.setScalar(Math.min(1.5, cam.aspect * 2))
        gl.render(kit.processScene, cam)
      })
    }
  }, 1)

  /** Draws a second scene into the part of the one canvas that sits behind an element. */
  function panel(id: string, w: number, h: number, draw: (cam: THREE.PerspectiveCamera) => void) {
    const r = document.getElementById(id)?.getBoundingClientRect()
    if (!r || r.bottom < 0 || r.top > h || !r.width) return
    gl.setViewport(r.left, h - r.bottom, r.width, r.height)
    gl.setScissor(r.left, h - r.bottom, r.width, r.height)
    gl.setScissorTest(true)
    panelCam.aspect = r.width / r.height
    panelCam.updateProjectionMatrix()
    draw(panelCam)
    gl.setScissorTest(false)
  }

  function drawStory(now: number, dt: number, w: number, h: number) {
    const { u } = kit, p = Math.min(5.9999, Math.max(0, world.p))
    let seg = Math.floor(p)
    const f = p - seg
    let t = seg < 5 ? clamp01((f - HOLD) / (1 - HOLD)) : 0
    const door = seg === 5 ? clamp01((f - 0.4) / 0.3) : 0
    if (!kit.segments[seg]) {
      // not here yet: hold on the nearest era that is
      const near = [1, 2, 3, 4, 5].flatMap((d) => [seg - d, seg + d]).find((i) => kit.segments[i])
      if (near === undefined) return
      t = near < seg ? 1 : 0
      seg = near
    }
    const s = kit.segments[seg]
    kit.stone.geometry = s.geo
    kit.stone.material = s.stone
    kit.backdrop.material = s.backdrop
    kit.stone.visible = kit.backdrop.visible = true

    const e = t * t * (3 - 2 * t), A = poses[seg], B = poses[Math.min(5, seg + 1)]
    const l = layoutFor(w, h), L = (a: number, b: number) => a + (b - a) * e

    // spinning by hand, with a slow idle turn while an era is held
    const holdW = t === 0 && (seg === 1 || seg === 2) ? 1 : 0
    world.spinV *= Math.exp(-dt * (holdW ? 0.75 : 9))
    world.spin += (world.spinV + holdW * (seg === 1 ? -0.22 : -0.12)) * dt
    const spinShare = seg === 0 ? e : seg === 1 ? 1 : seg === 2 ? 1 - e : 0
    const roll = seg === 0 ? -smooth(0.3, 1, t) * Math.PI * 4 : 0

    world.spark *= Math.exp(-dt * 3.2)
    world.press = Math.max(0, world.press - dt * 1.9)
    const thump = Math.sin(clamp01(1 - world.press) * Math.PI) * (world.press > 0 ? 1 : 0)

    const centre = smooth(0, 0.35, door), zoom = 1 + smooth(0.3, 1, door) ** 2 * 11
    const size1 = l.s * L(A.s, B.s) * zoom * (seg === 3 ? 1 - Math.sin(e * Math.PI) * 0.22 : 1)
    const y = (l.y + L(poseY(seg, l.wide), poseY(Math.min(5, seg + 1), l.wide)) * l.viewH) * (1 - centre) + (seg === 0 ? Math.abs(Math.sin(roll)) * 0.14 : 0)
    kit.mover.position.set(l.x * (1 - centre), y + Math.sin(now * 0.9) * 0.018 * (1 - door), -thump * 0.9)
    kit.mover.scale.setScalar(size1)
    const follow = seg === 5 ? 1 - door : 0.14
    kit.mover.rotation.set(
      L(A.rx, B.rx) * (1 - centre) - sm().py * (seg === 5 ? 0.3 : 0.14) * follow - thump * 0.25,
      L(A.ry, B.ry) * (1 - centre) + sm().px * 0.6 * follow,
      0,
    )
    kit.stone.rotation.z = L(A.rz, B.rz) + roll + wrap(world.spin) * spinShare
    // the milestone swings on its left edge
    const swing = smooth(0.18, 0.72, door) * 1.9
    kit.hinge.position.set(-MILESTONE_HALF, 0, 0)
    kit.hinge.rotation.y = -swing
    kit.stone.position.x = MILESTONE_HALF
    kit.portal.visible = door > 0.12

    const dpr = gl.getPixelRatio()
    u.uTime.value = now
    u.uRes.value.set(w * dpr, h * dpr)
    u.uDpr.value = dpr
    u.uT.value = clamp01(t / 0.8)
    u.uJag.value = seg === 0 ? 1.1 : seg === 2 ? 0.8 : seg === 4 ? 0.25 : 0
    u.uReveal.value = t <= 0.12 ? 0 : ((t - 0.12) / 0.62) ** 1.5 * (w / h + 1.1)
    u.uStoneP.value.set(kit.mover.position.x / l.viewH, kit.mover.position.y / l.viewH)
    u.uStoneR.value = (size1 * 1.08) / l.viewH
    u.uFire.value += (Math.min(1, world.strikes / 3) - u.uFire.value) * (1 - Math.exp(-dt * 3))
    u.uSpark.value = world.spark
    const c = u.uCircuit.value, k = 1 - Math.exp(-dt * 9)
    c.set(...(c.toArray().map((v, i) => v + (world.circuits[i] - v) * k) as [number, number, number, number]))
    u.uFlood.value = seg === 4 ? smooth(0.02, 0.5, t) : 0
    u.uDoor.value = door
    u.uGlint.value = seg === 5 ? 0 : seg === 4 ? 1 - e : 1

    const legs = seg === 3 ? smooth(0.78, 1, t) : seg === 4 ? 1 - smooth(0, 0.2, t) : 0
    kit.pins.visible = legs > 0
    kit.pins.scale.setScalar(0.8 + legs * 0.2)

    chips(seg, t, size1)
    flySparks(dt, dpr, h)
    pour(seg, t, dt, l, dpr, size1)

    // pixels creep in as the block becomes a chip, and clear as the chip becomes a milestone
    const px = seg === 3 ? smooth(0.4, 0.85, t) : seg === 4 ? 1 - smooth(0.3, 0.7, t) : 0
    view.aspect = w / h
    view.position.z = 8
    view.updateProjectionMatrix()
    if (px > 0.01) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr)
      if (kit.target.width !== W || kit.target.height !== H) kit.target.setSize(W, H)
      gl.setRenderTarget(kit.target)
      gl.render(kit.scene, view)
      gl.setRenderTarget(null)
      kit.screen.uniforms.pic.value = kit.target.texture
      kit.screen.uniforms.uRes.value.set(W, H)
      kit.screen.uniforms.uSize.value = Math.max(1, Math.round(1 + px * (Math.max(3, Math.round(h / 190)) * dpr - 1)))
      kit.screen.uniforms.uAmt.value = px
      gl.render(kit.screenScene, view)
    } else gl.render(kit.scene, view)
  }

  function sm() { return smoothed.current }

  function chips(seg: number, t: number, s: number) {
    const on = t > 0 && t < 1 && seg < 5
    kit.chips.visible = on
    if (!on) return
    ;(kit.chips.material as THREE.ShaderMaterial).uniforms.col.value = raw(debris[seg])
    const share = [1, 0.35, 1, 0.3, 0.8][seg]
    kit.chipSeeds.forEach((c, i) => {
      const life = i / kit.chipSeeds.length < share ? clamp01((t - c.d) / 0.5) : 0
      const r = 0.85 * s + life * c.v
      dummy.position.set(kit.mover.position.x + Math.cos(c.a) * r, kit.mover.position.y + Math.sin(c.a) * r - life * life * 1.5, 0.3 + life * c.z)
      dummy.rotation.set(c.spin + life * 7, c.spin * 2 + life * 5, 0)
      dummy.scale.setScalar(life > 0 && life < 1 ? c.s * Math.sin(life * Math.PI) ** 0.5 : 0)
      dummy.updateMatrix()
      kit.chips.setMatrixAt(i, dummy.matrix)
    })
    kit.chips.instanceMatrix.needsUpdate = true
  }

  function flySparks(dt: number, dpr: number, h: number) {
    const pos = kit.sparks.geometry.getAttribute('position') as THREE.BufferAttribute, life = kit.sparks.geometry.getAttribute('life') as THREE.BufferAttribute
    let any = false
    for (let i = 0; i < SPARKS; i++) {
      const left = life.getX(i)
      if (left <= 0) continue
      any = true
      life.setX(i, left - dt * 0.85)
      kit.sparkV[i * 3 + 1] -= dt * 5.5
      pos.setXYZ(i, pos.getX(i) + kit.sparkV[i * 3] * dt, pos.getY(i) + kit.sparkV[i * 3 + 1] * dt, pos.getZ(i) + kit.sparkV[i * 3 + 2] * dt)
    }
    kit.sparks.visible = any
    ;(kit.sparks.material as THREE.ShaderMaterial).uniforms.uPx.value = (dpr * h) / 900
    if (any) pos.needsUpdate = life.needsUpdate = true
  }

  function pour(seg: number, t: number, dt: number, l: Layout, dpr: number, s: number) {
    const mat = kit.flour.material as THREE.ShaderMaterial, fill = mat.uniforms.uFill
    const here = seg === 2 && t === 0
    if (here) kit.turned += Math.abs(world.spin - kit.lastSpin) > 0.004 ? Math.abs(world.spin - kit.lastSpin) : 0
    kit.lastSpin = world.spin
    if (kit.flourPhase === 'idle' || kit.flourPhase === 'settled') {
      if (kit.turned > 1.3 && here) kit.flourPhase = kit.flourPhase === 'idle' ? 'pour' : 'clear'
      if (kit.flourPhase === 'pour') next()
    }
    if (kit.flourPhase === 'clear') {
      fill.value += dt * 1.6
      if (fill.value >= 2) { kit.flourPhase = 'pour'; next() }
    } else if (kit.flourPhase === 'pour') {
      fill.value = Math.min(1, fill.value + dt * 0.42)
      if (fill.value >= 1) { kit.flourPhase = 'settled'; kit.turned = 0 }
    }
    function next() {
      kit.word = (kit.word + 1) % FLOUR_WORDS.length
      pourWord(kit.word)
      fill.value = 0
      kit.turned = 0
      emit('flour', FLOUR_WORDS[kit.word])
    }
    kit.flour.visible = seg === 2 && t < 0.35 && kit.flourPhase !== 'idle'
    if (seg !== 2 && kit.word >= 0 && kit.flourPhase !== 'idle') { kit.flourPhase = 'idle'; kit.turned = 0; fill.value = 0 }
    kit.u.uFlourGlow.value += ((kit.flour.visible ? 1 : 0) - kit.u.uFlourGlow.value) * (1 - Math.exp(-dt * 4))
    mat.uniforms.uFrom.value.set(kit.mover.position.x, kit.mover.position.y, s)
    mat.uniforms.uTo.value.set(kit.mover.position.x, kit.mover.position.y - s * (l.wide ? 1.1 : 1.0), l.wide ? 3.1 : 1.8)
    mat.uniforms.uPx.value = dpr * (l.wide ? 3.1 : 1.9)
    mat.opacity = 1 - t
  }

  return null
}
