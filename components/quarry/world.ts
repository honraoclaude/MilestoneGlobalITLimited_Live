import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { jobs } from '@/lib/carve/trades'
import { buildLand } from './land'
import { buildShop, lettering, type Shop } from './shop'
import { boulder, cut, seeded, stone } from './stone'
import { getStory, handedHours, MAX_HOURS, subscribe, type Story } from './store'

/** Camera positions. az is the angle round the subject, el the angle above it. */
const shots = {
  hero: { at: [0, 3.3, 0], az: 0.36, el: 0.13, dist: 20 },
  carved: { at: [0, 3, 0.4], az: 0.3, el: 0.11, dist: 18 },
  time: { at: [8.5, 1.6, 2.6], az: -0.14, el: 0.17, dist: 12.6 },
  glass: { at: [-10.5, 1.75, 3], az: 0.1, el: 0.1, dist: 11.8 },
  all: { at: [0.2, 2.1, 1.6], az: 0.04, el: 0.17, dist: 24 },
} as const
export type Shot = keyof typeof shots

const ROCK_TOP = 8.2
const ease = (t: number) => t * t * (3 - 2 * t)
const clamp = THREE.MathUtils.clamp

export function createWorld(canvas: HTMLCanvasElement, opts: { still: boolean; family: string; onReady: () => void; onTooSlow: () => boolean }) {
  const small = innerWidth < 800
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  let dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.75)

  const scene = new THREE.Scene()
  const haze = new THREE.Color('#DCE6E8')
  const fog = (scene.fog = new THREE.Fog(haze, 20, 75))
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256
  const sx = sky.getContext('2d')!, grad = sx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#7FB2C8'); grad.addColorStop(0.5, '#D3E3E8'); grad.addColorStop(1, '#E6EBE8')
  sx.fillStyle = grad; sx.fillRect(0, 0, 4, 256)
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace
  scene.background = skyTex
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.28
  pmrem.dispose()

  scene.add(new THREE.HemisphereLight('#D5E6EE', '#9FA39A', 0.85))
  const sun = new THREE.DirectionalLight('#FFF1DC', 3.3)
  sun.position.set(-11, 15, 13)
  sun.target.position.set(0, 0, 0)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1536 : 2560)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 2, far: 50 })
  sun.shadow.normalBias = 0.05
  sun.shadow.radius = 3
  scene.add(sun, sun.target)
  const camera = new THREE.PerspectiveCamera(33, 1, 0.5, 160)

  const land = buildLand(small)
  scene.add(land.group)

  // ── The rock ──
  const rock = new THREE.Mesh(boulder(7.4, 7.6, 6.4, small ? 44 : 64, 11, 20), stone({ color: '#DBDCD4', dark: '#8F948E', grain: 0.8, bump: 2.2, keep: 1, side: THREE.DoubleSide }))
  rock.geometry.translate(0, 3.5, -0.1)
  rock.castShadow = rock.receiveShadow = true
  scene.add(rock)
  cut.value = ROCK_TOP + 2

  // ── Survey marks, sprayed on by the quarry surveyor ──
  const mark = (label: string) => {
    const c = document.createElement('canvas'); c.width = c.height = 256
    const x = c.getContext('2d')!
    x.strokeStyle = x.fillStyle = '#FF4D78'; x.lineWidth = 20; x.lineCap = 'round'
    x.beginPath(); x.ellipse(128, 128, 98, 94, 0.2, 0.25, Math.PI * 2 + 0.05); x.stroke()
    x.font = `900 140px ${opts.family}`; x.textAlign = 'center'; x.textBaseline = 'middle'
    x.fillText(label, 128, 137)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }))
  }
  const marks = ['1', '2', '3'].map((n) => { const m = mark(n); m.scale.setScalar(0); scene.add(m); return m })

  // ── Flying chips and dust ──
  const CHIPS = small ? 130 : 260
  const chipGeo = new THREE.DodecahedronGeometry(1, 0); chipGeo.scale(1, 0.7, 0.85)
  const chips = new THREE.InstancedMesh(chipGeo, stone({ color: '#E2E3DC', dark: '#A9ACA5', flat: true }), CHIPS)
  chips.castShadow = true; chips.frustumCulled = false
  const chip = Array.from({ length: CHIPS }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), q: new THREE.Quaternion(), spin: new THREE.Vector3(), s: 0, life: 0 }))
  for (let i = 0; i < CHIPS; i++) chips.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0))
  let nextChip = 0
  const DUST = 90
  const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(240,238,228,.55)'); g.addColorStop(1, 'rgba(240,238,228,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()
  const dust = Array.from({ length: DUST }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), life: 0 } })
  let nextDust = 0
  scene.add(chips)
  const rnd = seeded(99)
  const burst = (y: number, n: number, power: number) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, c = chip[nextChip++ % CHIPS]
      c.p.set(Math.cos(a) * 3.5, clamp(y + (rnd() - 0.5) * 0.7, 0.3, 7), Math.sin(a) * 3)
      c.v.set(Math.cos(a) * (1.4 + rnd() * 2.6) * power, 1 + rnd() * 2.4 * power, Math.sin(a) * (1.4 + rnd() * 2.6) * power)
      c.spin.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(12)
      c.s = 0.07 + rnd() ** 3 * 0.26; c.life = 2.6 + rnd() * 1.6
    }
    for (let i = 0; i < n * 0.4; i++) {
      const a = rnd() * Math.PI * 2, d = dust[nextDust++ % DUST]
      d.s.position.set(Math.cos(a) * 3.3, clamp(y, 0.5, 7), Math.sin(a) * 2.9); d.v.set(Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7); d.life = 1; d.s.visible = true
    }
  }

  // ── Hours: one stone each ──
  const COUNT = jobs.length * MAX_HOURS
  const hourGeo = new RoundedBoxGeometry(0.5, 0.33, 0.46, 2, 0.035)
  const hourMat = stone({ color: '#FFFFFF', dark: '#CFCDC2', tooled: 0.7, grain: 2, bump: 0.4, rough: 0.75 })
  const hourMesh = new THREE.InstancedMesh(hourGeo, hourMat, COUNT)
  hourMesh.castShadow = hourMesh.receiveShadow = true; hourMesh.frustumCulled = false
  const paleStone = new THREE.Color('#E6E3D6'), teal = new THREE.Color('#1FA39B'), tmpC = new THREE.Color()
  type Hour = { on: boolean; given: boolean; from: THREE.Matrix4; to: THREE.Matrix4; t: number; delay: number; lift: number; tint: number }
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0)
  const hoursList: Hour[] = Array.from({ length: COUNT }, (_, i) => { hourMesh.setMatrixAt(i, hidden); hourMesh.setColorAt(i, paleStone); return { on: false, given: false, from: hidden.clone(), to: hidden.clone(), t: 1, delay: 0, lift: 0, tint: 0 } })
  scene.add(hourMesh)
  const pr = seeded(5)
  const pileAt = new THREE.Vector3(6.2, 0, 3.4), stoneAt = new THREE.Vector3(9.9, 0, 2.2)
  const pileSlots = (() => {
    const s: { p: THREE.Vector3; key: number; ry: number }[] = []
    for (let l = 0; l < 6; l++) { const n = 6 - l; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = (a - (n - 1) / 2) * 0.56, z = (b - (n - 1) / 2) * 0.54; s.push({ p: new THREE.Vector3(x + (pr() - 0.5) * 0.12, 0.165 + l * 0.33, z + (pr() - 0.5) * 0.12), key: Math.hypot(x, z) + l * 0.85, ry: (pr() - 0.5) * 0.7 }) } }
    return s.sort((a, b) => a.key - b.key)
  })()
  const capMat = new THREE.MeshStandardMaterial({ color: '#27A8A0', roughness: 0.28 })
  const cap = new THREE.Mesh(new THREE.BufferGeometry(), capMat)
  cap.castShadow = true; cap.visible = false
  const capFace = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5 }))
  cap.add(capFace)
  scene.add(cap)
  let capY = 0, capTarget = 0, capGrow = 0, lastN = -1
  const quat = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const at = (p: THREE.Vector3, ry: number, sx = 1) => new THREE.Matrix4().compose(p, quat.setFromAxisAngle(up, ry), new THREE.Vector3(sx, 1, 1))

  function layHours(s: Story) {
    const n = handedHours(s), cols = n <= 8 ? 2 : n <= 27 ? 3 : 4, deep = n > 32 ? 2 : 1, perRow = cols * deep
    let inPile = 0, inStone = 0, fresh = 0
    const last = Math.ceil(n / perRow) - 1, lastCount = n - last * perRow
    jobs.forEach((j, ji) => {
      for (let k = 0; k < MAX_HOURS; k++) {
        const h = hoursList[ji * MAX_HOURS + k], on = k < s.hours[j.id], given = on && s.handed[j.id]
        let to = hidden
        if (given) {
          const i = inStone++, row = Math.floor(i / perRow), c = i % perRow
          if (row === last && lastCount < perRow) { const w = (cols * 0.5) / lastCount; to = at(new THREE.Vector3((c - (lastCount - 1) / 2) * w, 0.165 + row * 0.33, 0).add(stoneAt), 0, w / 0.5) }
          else to = at(new THREE.Vector3(((c % cols) - (cols - 1) / 2) * 0.5, 0.165 + row * 0.33, deep > 1 ? (Math.floor(c / cols) - 0.5) * 0.46 : 0).add(stoneAt), 0)
        } else if (on) { const q = pileSlots[inPile++]; to = at(q.p.clone().add(pileAt), q.ry) }
        if (on !== h.on || given !== h.given || !h.to.equals(to)) {
          const idx = ji * MAX_HOURS + k
          hourMesh.getMatrixAt(idx, h.from)
          if (on && !h.on) { h.from.copy(to); h.from.elements[13] += 6; h.lift = 0; h.delay = fresh++ * 0.045 }
          else { h.lift = given !== h.given ? 2.2 : 0.2; h.delay = given !== h.given ? fresh++ * 0.05 : 0 }
          h.to.copy(to); h.t = 0; h.on = on; h.given = given
        }
      }
    })
    if (n !== lastN) {
      lastN = n
      capTarget = n ? (last + 1) * 0.33 : 0
      if (n) {
        const w = cols * 0.5 + 0.1, d = deep * 0.46 + 0.1, hgt = 0.62 + cols * 0.1
        const arch = new THREE.Shape(); arch.moveTo(-w / 2, 0); arch.lineTo(-w / 2, hgt * 0.45)
        arch.absellipse(0, hgt * 0.45, w / 2, hgt * 0.55, Math.PI, 0, true, 0); arch.lineTo(w / 2, 0)
        cap.geometry.dispose()
        cap.geometry = new THREE.ExtrudeGeometry(arch, { depth: d, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -d / 2)
        const m = capFace.material
        m.map?.dispose()
        m.map = lettering(`${n} ${n === 1 ? 'hour' : 'hours'}`, opts.family, w * 0.86, hgt * 0.6, '#27A8A0', '#F2FFFC'); m.needsUpdate = true
        capFace.scale.set(w * 0.86, hgt * 0.6, 1); capFace.position.set(0, hgt * 0.42, d / 2 + 0.032)
      }
    }
  }

  // ── The glass stone and the message passing through it ──
  const glassAt = new THREE.Vector3(-10.5, 0, 3)
  const glassGeo = boulder(3, 3.7, 2, 34, 31, 7); glassGeo.translate(0, 1.72, 0)
  const glassIn = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({ color: '#2FB3A9', transparent: true, opacity: 0.42, roughness: 0.1, side: THREE.BackSide, depthWrite: false }))
  const glassOut = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: '#BDF1EA', transparent: true, opacity: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 3, depthWrite: false }))
  // Glass is clearest face on and brightest at its edges
  glassOut.material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
      outgoingLight += vec3(.55,.95,.9)*rim*.9; diffuseColor.a = clamp(diffuseColor.a + rim*.85 + dot(reflectedLight.directSpecular, vec3(1.)), 0., 1.);
      #include <opaque_fragment>`)
  }
  for (const m of [glassIn, glassOut]) { m.position.copy(glassAt); scene.add(m) }
  glassIn.renderOrder = 1; glassOut.renderOrder = 4; glassOut.castShadow = false
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: '#0E8C86', emissive: '#19B5AB', emissiveIntensity: 0.8, flatShading: true }))
  core.position.copy(glassAt).add(new THREE.Vector3(0, 1.72, -0.1)); scene.add(core)
  const pedestal = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.3, 2.3, 2, 0.04), stone({ color: '#E4E5DE', dark: '#B3B6AF', tooled: 1 }))
  pedestal.position.copy(glassAt).setY(0.05); pedestal.receiveShadow = pedestal.castShadow = true; scene.add(pedestal)
  const cards = (['Name', 'Phone', 'Question', 'Past orders', 'Reply'] as const).map((label) => {
    const map = lettering(label, opts.family, 1.02, 0.32, label === 'Reply' ? '#0E7F7A' : '#FBFBF6', label === 'Reply' ? '#FFFFFF' : '#1B2B30', 800)
    const side = new THREE.MeshStandardMaterial({ color: '#D8D5C8', roughness: 0.8 }), face = new THREE.MeshStandardMaterial({ map, roughness: 0.7 })
    const m = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.32, 0.09, 2, 0.02), side)
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.29), face); f.position.z = 0.047; m.add(f)
    m.castShadow = true; m.renderOrder = 2; f.renderOrder = 2; scene.add(m)
    return { m, goal: new THREE.Vector3() }
  })
  function layGlass(g: Story['glass']) {
    const inside = [[-0.62, 2.72, 0.25], [0.5, 2.5, 0.2], [-0.55, 1.15, 0.35], [0.55, 0.85, 0.3]]
    const outside = [[-2.25, 2.7, 0.7], [-2.35, 2.2, 0.8], [0, 0, 0], [-2.3, 1.05, 0.75]]
    ;[!g.hide, !g.hide, true, g.history].forEach((isIn, i) => cards[i].goal.fromArray(isIn ? inside[i] : outside[i]).add(glassAt))
    cards[4].goal.fromArray(g.approve ? [2.2, 1.55, 0.7] : [3.1, 2.2, 1.1]).add(glassAt)
  }

  // ── State ──
  let shop: Shop | null = null, shopFor: Story['carving'] = null
  let carve = 0, paint = 0, working = false, strikeIn = 0, jolt = 0, settle = 1.5
  const CUT_TIME = 5.2
  const apply = () => {
    const s = getStory()
    working = s.phase === 'working'
    if (s.phase === 'carved' && s.carving !== shopFor) {
      if (shop) { scene.remove(shop.group); shop.dispose() }
      shopFor = s.carving
      shop = buildShop(s.carving!.trade, s.carving!.name, opts.family, s.carving!.colour)
      scene.add(shop.group)
      shop.anchors.forEach((a, i) => marks[i].position.copy(a))
      carve = opts.still ? 1 : 0.0001; paint = opts.still ? 1 : 0
    } else if (s.phase !== 'carved' && shop) {
      scene.remove(shop.group); shop.dispose(); shop = null; shopFor = null; carve = 0; paint = 0
    }
    layHours(s); layGlass(s.glass)
    settle = 1.5; wake()
  }

  // ── Camera ──
  let shot: Shot = 'hero', turn = 0
  const cam = { at: new THREE.Vector3().fromArray(shots.hero.at), az: shots.hero.az + 0.1, el: shots.hero.el, dist: shots.hero.dist + 1.5, ox: 0, oy: 0 }
  const goal = new THREE.Vector3(), pointer = { x: 0, y: 0 }
  let W = 1, H = 1
  const place = (dt: number) => {
    const s = shots[shot], portrait = W < 800, k = opts.still ? 1 : 1 - Math.exp(-dt * 2.3)
    goal.fromArray(s.at)
    const active = getStory().activeIdea
    let dist: number = s.dist
    if (shot === 'carved' && shop && active >= 0) { goal.lerp(shop.anchors[active], 0.42); dist *= 0.8 }
    const aspect = W / H
    if (portrait && shot === 'glass') dist *= 1.14
    if (portrait && shot === 'time') goal.x -= 0.75
    dist *= portrait ? clamp(0.94 / aspect, 1.25, 2.1) : clamp(1.72 / aspect, 0.96, 1.35)
    cam.at.lerp(goal, k)
    cam.az += (s.az + turn * 0.12 + pointer.x * 0.05 - cam.az) * k
    cam.el += (s.el + pointer.y * 0.02 - cam.el) * k
    cam.dist += (dist - cam.dist) * k
    cam.ox += ((portrait || shot === 'all' ? 0 : -0.2) - cam.ox) * k
    cam.oy += ((portrait ? (shot === 'hero' ? -0.29 : shot === 'all' ? 0.2 : 0.23) : shot === 'all' ? 0 : 0.02) - cam.oy) * k
    fog.near = cam.dist * 1.1; fog.far = cam.dist * 1.1 + 56
    const c = Math.cos(cam.el)
    camera.position.set(cam.at.x + Math.sin(cam.az) * c * cam.dist, cam.at.y + Math.sin(cam.el) * cam.dist, cam.at.z + Math.cos(cam.az) * c * cam.dist)
    if (jolt > 0.001) camera.position.y += Math.sin(jolt * 40) * jolt * 0.05
    camera.lookAt(cam.at)
    camera.setViewOffset(W, H, cam.ox * W, cam.oy * H, W, H)
  }

  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), p2 = new THREE.Vector3(), s2 = new THREE.Vector3(), q2 = new THREE.Quaternion(), dq = new THREE.Quaternion(), eul = new THREE.Euler()

  function step(dt: number, time: number): boolean {
    let moving = false
    if (working) {
      moving = true
      strikeIn -= dt
      if (strikeIn <= 0) { strikeIn = 0.62; jolt = opts.still ? 0 : 1; if (!opts.still) burst(1 + rnd() * 5, small ? 5 : 9, 0.8) }
    }
    jolt *= Math.exp(-dt * 7)
    if (shop && carve < 1) {
      moving = true
      carve = Math.min(1, carve + dt / CUT_TIME)
      burst(ROCK_TOP * (1 - ease(carve)), Math.random() < dt * 40 ? (small ? 2 : 4) : 0, 1)
    }
    cut.value = shop ? ROCK_TOP - ease(carve) * (ROCK_TOP + 1.2) : ROCK_TOP + 2
    rock.visible = cut.value > -0.9
    rock.castShadow = cut.value > 4
    if (shop) {
      if (carve > 0.9 && paint < 1) { paint = Math.min(1, paint + dt / 1.3); moving = true }
      shop.setPaint(ease(paint))
    }
    const active = getStory().activeIdea
    marks.forEach((m, i) => {
      const want = shop && paint > 0.6 && shot === 'carved' ? (active === i ? 0.86 : 0.56) : 0
      const now = m.scale.x + (want - m.scale.x) * (opts.still ? 1 : 1 - Math.exp(-dt * 8))
      if (Math.abs(now - want) > 0.004) moving = true
      m.scale.setScalar(now)
    })

    let chipsMoved = false
    chip.forEach((c, i) => {
      if (c.life <= 0) return
      chipsMoved = true
      c.life -= dt; c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt)
      if (c.p.y < c.s * 0.5 && c.v.y < 0) { c.p.y = c.s * 0.5; c.v.y *= -0.28; c.v.x *= 0.6; c.v.z *= 0.6; c.spin.multiplyScalar(0.55) }
      c.q.multiply(dq.setFromEuler(eul.set(c.spin.x * dt, c.spin.y * dt, c.spin.z * dt)))
      chips.setMatrixAt(i, m4.compose(c.p, c.q, s3.setScalar(c.life <= 0 ? 0 : c.s * Math.min(1, c.life * 2.5))))
    })
    if (chipsMoved) { chips.instanceMatrix.needsUpdate = true; moving = true }
    for (const d of dust) {
      if (d.life <= 0) continue
      d.life -= dt / 2.2; moving = true
      d.s.position.addScaledVector(d.v, dt); d.s.scale.setScalar(1 + (1 - d.life) * 3.2)
      d.s.material.opacity = Math.max(0, d.life) * 0.5; d.s.visible = d.life > 0
    }

    let hoursMoved = false
    hoursList.forEach((h, i) => {
      if (h.t >= 1) return
      hoursMoved = true
      if (opts.still) h.t = 1
      else if (h.delay > 0) { h.delay -= dt; if (!h.lift) return }
      else h.t = Math.min(1, h.t + dt / (h.lift > 1 ? 1.05 : 0.62))
      h.from.decompose(v3, quat, s3); h.to.decompose(p2, q2, s2)
      const e = h.lift ? ease(h.t) : h.t * h.t
      v3.lerp(p2, e); v3.y += Math.sin(Math.PI * h.t) * h.lift
      if (!h.lift && h.t > 0.86) v3.y += Math.sin(((h.t - 0.86) / 0.14) * Math.PI) * 0.07
      quat.slerp(q2, e); s3.lerp(s2, e)
      hourMesh.setMatrixAt(i, m4.compose(v3, quat, s3))
      h.tint += ((h.given ? 1 : 0) - h.tint) * (h.t >= 1 ? 1 : e)
      hourMesh.setColorAt(i, tmpC.copy(paleStone).lerp(teal, h.tint))
    })
    if (hoursMoved) { hourMesh.instanceMatrix.needsUpdate = true; if (hourMesh.instanceColor) hourMesh.instanceColor.needsUpdate = true; moving = true }
    const k = opts.still ? 1 : 1 - Math.exp(-dt * 5)
    capY += (capTarget - capY) * k; capGrow += ((capTarget ? 1 : 0) - capGrow) * k
    if (Math.abs(capTarget - capY) > 0.002 || Math.abs((capTarget ? 1 : 0) - capGrow) > 0.002) moving = true
    cap.visible = capGrow > 0.02 && lastN > 0
    cap.position.copy(stoneAt).setY(capY); cap.scale.setScalar(Math.max(0.001, capGrow))

    cards.forEach((c, i) => {
      const far = c.m.position.distanceTo(c.goal)
      if (far > 0.01) moving = true
      c.m.position.lerp(c.goal, opts.still || c.m.position.y === 0 ? 1 : 1 - Math.exp(-dt * 3.2))
      c.m.rotation.y = Math.sin(time * 0.5 + i) * (opts.still ? 0 : 0.07)
    })
    if (!opts.still) core.rotation.set(time * 0.3, time * 0.5, 0)
    return moving
  }

  // ── Loop ──
  let raf = 0, last = 0, shown = true, frames = 0, spent = 0, slow = 0, lost = 0, skip = false, first = true
  const frame = (now: number) => {
    raf = 0
    if (!shown || document.hidden) return
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    // Several frames in a row this slow would make the page itself hard to use
    if (last && !first) { const gap = now - last; if (gap > 250) { slow++; lost += gap } else slow = lost = 0; if (slow > 2 && lost > 2000 && opts.onTooSlow()) return }
    // Lower the resolution if this device is struggling
    if (last && !first) { spent += now - last; if (++frames === 40) { const avg = spent / frames; if (avg > 26 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.82); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false) } frames = spent = 0 } }
    last = now
    const moving = step(dt, now / 1000)
    settle = moving ? 0.4 : settle - dt
    place(dt)
    if (moving || settle > 0 || first) renderer.shadowMap.needsUpdate = true
    skip = !skip
    if (moving || settle > 0 || skip) renderer.render(scene, camera)
    if (first) { first = false; opts.onReady() }
    // With reduced motion, draw only when something changes
    if (!opts.still || moving || settle > 0) raf = requestAnimationFrame(frame)
    else last = 0
  }
  function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame) } }

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight
    camera.aspect = W / H
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false)
    settle = 1; wake()
  }
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !opts.still) { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 } }
  addEventListener('pointermove', onMove, { passive: true })
  const onVis = () => { if (!document.hidden) wake() }
  document.addEventListener('visibilitychange', onVis)
  const unsub = subscribe(apply)
  resize(); apply()
  if (opts.still) place(1)

  return {
    setShot(s: Shot, progress: number) { if (s !== shot) settle = 1; shot = s; turn = progress; if (opts.still) { settle = 0.2; wake() } },
    setShown(v: boolean) { if (v !== shown) { shown = v; if (v) wake() } },
    dispose() {
      cancelAnimationFrame(raf); raf = -1; unsub(); size.disconnect()
      removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis)
      shop?.dispose(); renderer.dispose()
    },
  }
}
export type World = ReturnType<typeof createWorld>
