import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Plan } from '@/lib/live/plan'

/** Which part of the building a piece belongs to. `sign` and the glass light up when their idea is chosen. */
type Layer = 'stone' | 'paint' | 'dark' | 'door' | 'window' | 'upstairs' | 'sign'
export type Shop = Record<Layer, THREE.BufferGeometry | null> & { height: number; signAt: [number, number, number]; signSize: [number, number]; spots: Record<'door' | 'window' | 'sign' | 'upstairs', [number, number, number]> }

type Style = { roof: 'parapet' | 'gable' | 'pediment'; arch: boolean; awning: boolean; columns: boolean; roller: boolean; chimneys: number }
const styles: Record<Plan['building'], Style> = {
  shop: { roof: 'parapet', arch: false, awning: true, columns: false, roller: false, chimneys: 1 },
  cafe: { roof: 'gable', arch: true, awning: true, columns: false, roller: false, chimneys: 1 },
  pub: { roof: 'gable', arch: true, awning: false, columns: false, roller: false, chimneys: 2 },
  clinic: { roof: 'pediment', arch: false, awning: false, columns: true, roller: false, chimneys: 0 },
  office: { roof: 'parapet', arch: true, awning: false, columns: true, roller: false, chimneys: 0 },
  workshop: { roof: 'gable', arch: false, awning: false, columns: false, roller: true, chimneys: 0 },
  hotel: { roof: 'pediment', arch: true, awning: true, columns: true, roller: false, chimneys: 2 },
  home: { roof: 'gable', arch: false, awning: false, columns: false, roller: false, chimneys: 1 },
}

const W = 3.5, D = 2.1, GROUND = 1.55, FLOOR = 1.15, WALL = 0.22

export function buildShop(plan: Pick<Plan, 'building' | 'storeys' | 'props'>): Shop {
  const s = styles[plan.building]
  const layers: Record<Layer, THREE.BufferGeometry[]> = { stone: [], paint: [], dark: [], door: [], window: [], upstairs: [], sign: [] }
  const put = (layer: Layer, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
    const flat = g.index ? g.toNonIndexed() : g
    for (const k of Object.keys(flat.attributes)) if (k !== 'position' && k !== 'normal') flat.deleteAttribute(k)
    flat.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z))
    layers[layer].push(flat)
  }
  const box = (w: number, h: number, d: number, r = 0.025) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1))
  const cyl = (top: number, bottom: number, h: number, n = 20) => new THREE.CylinderGeometry(top, bottom, h, n)
  const front = D / 2

  /** A wall with real openings cut through it. */
  type Hole = { x: number; y: number; w: number; h: number; arch: boolean; layer: 'door' | 'window' | 'upstairs' }
  const opening = (h: Hole) => {
    const p = new THREE.Path(), l = h.x - h.w / 2, r = h.x + h.w / 2, top = h.y + h.h
    p.moveTo(l, h.y); p.lineTo(r, h.y)
    if (h.arch) { p.lineTo(r, top - h.w / 2); p.absarc(h.x, top - h.w / 2, h.w / 2, 0, Math.PI, false) } else { p.lineTo(r, top); p.lineTo(l, top) }
    p.lineTo(l, h.y)
    return p
  }
  const wall = (y: number, h: number, holes: Hole[]) => {
    const shape = new THREE.Shape([new THREE.Vector2(-W / 2, y), new THREE.Vector2(W / 2, y), new THREE.Vector2(W / 2, y + h), new THREE.Vector2(-W / 2, y + h)])
    shape.holes.push(...holes.map(opening))
    put('stone', new THREE.ExtrudeGeometry(shape, { depth: WALL, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 18 }), 0, 0, front - WALL)
    put('stone', box(W, h, D - WALL - 0.3), 0, y + h / 2, -WALL / 2 - 0.15)
    for (const o of holes) {
      put(o.layer, new THREE.PlaneGeometry(o.w + 0.1, o.h + 0.06), o.x, o.y + o.h / 2, front - WALL + 0.015)
      const bar = (w: number, hh: number, x: number, yy: number) => put('stone', box(w, hh, 0.06, 0.01), x, yy, front - WALL + 0.05)
      if (o.layer !== 'door') {
        const cols = Math.max(2, Math.round(o.w / 0.42))
        for (let i = 1; i < cols; i++) bar(0.035, o.h, o.x - o.w / 2 + (o.w * i) / cols, o.y + o.h / 2)
        bar(o.w, 0.035, o.x, o.y + o.h * 0.64)
        put('stone', box(o.w + 0.2, 0.07, 0.16), o.x, o.y - 0.035, front + 0.05)
      }
      if (!o.arch && o.layer === 'upstairs') put('stone', box(o.w + 0.16, 0.1, 0.08), o.x, o.y + o.h + 0.08, front + 0.03)
      if (o.arch) put('stone', new THREE.TorusGeometry(o.w / 2 + 0.04, 0.035, 8, 28, Math.PI), o.x, o.y + o.h - o.w / 2, front + 0.01)
    }
  }

  // Ground floor
  const base = 0.12
  put('stone', box(W + 0.3, base, D + 0.45, 0.03), 0, base / 2, 0.08)
  const centred = s.columns || plan.building === 'pub'
  const doorX = centred ? 0 : s.roller ? 1.2 : -1.12
  const door: Hole = { x: doorX, y: base, w: 0.66, h: 1.24, arch: s.arch, layer: 'door' }
  const windows: Hole[] = centred
    ? [-1.12, 1.12].map((x) => ({ x, y: base + 0.3, w: 0.8, h: 0.92, arch: s.arch, layer: 'window' }))
    : s.roller ? [{ x: -0.42, y: base, w: 2.1, h: 1.16, arch: false, layer: 'window' }]
    : plan.building === 'home' ? [{ x: 0.5, y: base + 0.34, w: 1.1, h: 0.82, arch: false, layer: 'window' }]
    : s.arch ? [-0.02, 1.1].map((x) => ({ x, y: base + 0.26, w: 0.92, h: 0.98, arch: true, layer: 'window' }))
    : [{ x: 0.52, y: base + 0.26, w: 1.9, h: 0.94, arch: false, layer: 'window' }]
  wall(base, GROUND - base, [door, ...windows])
  put('paint', box(0.56, 0.98, 0.05), doorX, base + 0.5, front - WALL + 0.06)
  put('stone', box(0.34, 0.34, 0.04), doorX, base + 0.3, front - WALL + 0.09)
  put('door', box(0.34, 0.34, 0.02), doorX, base + 0.74, front - WALL + 0.085)
  put('dark', new THREE.SphereGeometry(0.03, 12, 10), doorX + 0.2, base + 0.5, front - WALL + 0.11)
  put('stone', box(0.9, 0.07, 0.34), doorX, 0.035 + base, front + 0.12)
  for (const x of [-W / 2 + 0.07, W / 2 - 0.07]) {
    put('stone', box(0.2, GROUND - base, 0.12), x, base + (GROUND - base) / 2, front + 0.05)
    put('stone', box(0.28, 0.1, 0.18), x, GROUND - 0.03, front + 0.06)
  }
  if (s.columns) for (const x of [-0.56, 0.56]) {
    put('stone', cyl(0.085, 0.1, 1.3, 24), x, base + 0.68, front + 0.26)
    put('stone', box(0.28, 0.07, 0.28), x, base + 1.35, front + 0.26); put('stone', box(0.28, 0.07, 0.28), x, base + 0.035, front + 0.26)
  }

  // Fascia, with the name cut into it
  const signH = 0.4, signY = GROUND + signH / 2
  put('stone', box(W + 0.06, signH, D), 0, signY, 0.02)
  put('sign', box(W - 0.2, signH - 0.1, 0.06, 0.015), 0, signY, front + 0.02)
  put('stone', box(W + 0.26, 0.1, D + 0.24), 0, GROUND + signH + 0.05, 0.03)
  if (s.columns) put('stone', box(1.5, 0.12, 0.5), 0, GROUND + 0.02, front + 0.16)

  if (s.awning) {
    const aw = centred ? 1.3 : 2.05, ax = centred ? 0 : 0.52, n = Math.round(aw / 0.17)
    for (let i = 0; i < n; i++) {
      const x = ax - aw / 2 + (aw * (i + 0.5)) / n, layer = i % 2 ? 'stone' : 'paint'
      put(layer, box(aw / n, 0.035, 0.62, 0.008), x, GROUND - 0.1, front + 0.3, 0, 0.42)
      put(layer, new THREE.CylinderGeometry(aw / n / 2, aw / n / 2, 0.03, 14, 1, false, 0, Math.PI), x, GROUND - 0.22, front + 0.58, 0, Math.PI / 2, 0)
    }
  }

  // Upper floors
  let y = GROUND + signH + 0.1
  for (let f = 1; f < plan.storeys; f++) {
    wall(y, FLOOR, [-1.1, 0, 1.1].map((x) => ({ x, y: y + 0.24, w: 0.5, h: 0.68, arch: s.arch, layer: 'upstairs' })))
    for (const side of [-1, 1]) for (let q = 0; q < 5; q++) put('stone', box(q % 2 ? 0.16 : 0.24, 0.19, 0.05, 0.015), side * (W / 2 - (q % 2 ? 0.07 : 0.11)), y + 0.13 + q * 0.225, front + 0.02)
    y += FLOOR
    put('stone', box(W + 0.14, 0.08, D + 0.12), 0, y, 0.02)
    y += 0.04
  }

  // Roof, always with a window in it so "upstairs" exists even on a one-storey building
  const gableShape = (w: number, h: number) => new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)])
  let atticY = y + 0.42
  if (s.roof === 'parapet') {
    put('stone', box(W, 0.5, 0.2), 0, y + 0.25, front - 0.1)
    put('stone', box(W, 0.4, D - 0.3), 0, y + 0.1, -0.1)
    put('stone', box(W + 0.16, 0.08, 0.32), 0, y + 0.53, front - 0.1)
    put('stone', new THREE.ExtrudeGeometry(new THREE.Shape().absarc(0, 0, 0.62, 0, Math.PI, false), { depth: 0.24, bevelEnabled: false, curveSegments: 30 }), 0, y + 0.52, front - 0.225)
    atticY = y + 0.84
    y += 1.2
  } else {
    const h = s.roof === 'gable' ? 1.25 : 0.85
    put('stone', new THREE.ExtrudeGeometry(gableShape(W - 0.1, h), { depth: D - 0.1, bevelEnabled: false }), 0, y, -D / 2 + 0.05)
    const slope = Math.atan2(h, W / 2), len = Math.hypot(W / 2, h)
    for (const side of [-1, 1]) for (let r = 0; r < 7; r++) {
      const t = (r + 0.5) / 7
      put('dark', box(len / 7 + 0.07, 0.05, D + 0.22, 0.012), side * (W / 2 + 0.06) * (1 - t), y + h * t + 0.05, 0.02, 0, 0, -side * (slope - 0.07))
    }
    put('stone', cyl(0.05, 0.05, D + 0.26, 12), 0, y + h + 0.05, 0.02, 0, Math.PI / 2)
    atticY = y + h * 0.42
    y += h + 0.1
  }
  const round = s.roof === 'parapet' ? 0.2 : 0.24
  put('upstairs', new THREE.CircleGeometry(round, 30), 0, atticY, front + 0.025)
  put('stone', new THREE.TorusGeometry(round + 0.02, 0.045, 10, 36), 0, atticY, front + 0.02)
  put('stone', box(round * 2, 0.03, 0.04, 0.008), 0, atticY, front + 0.03); put('stone', box(0.03, round * 2, 0.04, 0.008), 0, atticY, front + 0.03)
  for (let c = 0; c < s.chimneys; c++) {
    const x = c ? -1.15 : 1.15
    put('stone', box(0.4, 1.1, 0.5), x, y - 0.55, -0.45); put('stone', box(0.5, 0.09, 0.6), x, y, -0.45)
    for (const dz of [-0.12, 0.12]) put('paint', cyl(0.07, 0.09, 0.24, 14), x, y + 0.15, -0.45 + dz)
  }

  // Two things on the pavement
  const pavement: [number, number][] = [[1.5, front + 0.62], [-0.15, front + 0.72]]
  plan.props.slice(0, 2).forEach((kind, i) => {
    const [x, z] = pavement[i]
    const P = (layer: Layer, g: THREE.BufferGeometry, dx: number, dy: number, dz = 0, ry = 0, rx = 0, rz = 0) => put(layer, g, x + dx, dy, z + dz, ry, rx, rz)
    const crate = () => { P('stone', box(0.62, 0.05, 0.4), 0, 0.03); P('stone', box(0.62, 0.24, 0.04), 0, 0.14, 0.19); P('stone', box(0.62, 0.24, 0.04), 0, 0.14, -0.19); P('stone', box(0.04, 0.24, 0.4), 0.3, 0.14); P('stone', box(0.04, 0.24, 0.4), -0.3, 0.14) }
    const ball = (r: number) => new THREE.SphereGeometry(r, 14, 10)
    switch (kind) {
      case 'cups':
        P('stone', cyl(0.3, 0.3, 0.05, 30), 0, 0.5); P('stone', cyl(0.035, 0.045, 0.48, 12), 0, 0.25); P('stone', cyl(0.16, 0.2, 0.05, 24), 0, 0.025)
        for (const d of [-0.1, 0.12]) { P('paint', cyl(0.07, 0.05, 0.1, 18), d, 0.58, d); P('paint', new THREE.TorusGeometry(0.035, 0.012, 8, 14), d + 0.075, 0.58, d) }
        for (const d of [-0.45, 0.45]) { P('stone', cyl(0.14, 0.12, 0.28, 18), d, 0.14, 0.06) }
        break
      case 'bread':
        crate()
        for (const [dx, r] of [[-0.18, 0.3], [0, -0.2], [0.18, 0.1]]) { const g = new THREE.CapsuleGeometry(0.08, 0.22, 6, 14); P('paint', g, dx, 0.27, 0, r, Math.PI / 2) }
        break
      case 'flowers': case 'plants':
        for (const [dx, h] of [[-0.24, 0.5], [0.05, 0.72], [0.3, 0.42]]) {
          P('stone', cyl(0.12, 0.085, 0.2, 18), dx, 0.1)
          for (let k = 0; k < 6; k++) { const a = k * 1.05; if (kind === 'flowers') { P('dark', cyl(0.01, 0.01, h - 0.2, 6), dx + Math.cos(a) * 0.05, h / 2 + 0.05, Math.sin(a) * 0.05); P('paint', ball(0.058), dx + Math.cos(a) * 0.1, h * (0.86 + (k % 3) * 0.07), Math.sin(a) * 0.1) } else { const g = new THREE.SphereGeometry(0.16, 12, 8); g.scale(0.3, 1, 0.12); P('dark', g, dx + Math.cos(a) * 0.07, h * 0.72, Math.sin(a) * 0.07, -a, 0, -0.45) } }
        }
        break
      case 'books': case 'ledgers':
        for (let k = 0; k < 6; k++) P(k % 2 ? 'stone' : 'paint', box(0.44 - (k % 3) * 0.04, 0.085, 0.32, 0.012), (k % 2) * 0.03, 0.045 + k * 0.088, 0, (k % 3) * 0.2 - 0.15)
        break
      case 'tools':
        P('stone', box(0.6, 0.26, 0.28), 0, 0.13); P('paint', box(0.62, 0.05, 0.3), 0, 0.27); P('dark', new THREE.TorusGeometry(0.14, 0.022, 8, 20, Math.PI), 0, 0.29)
        P('dark', box(0.05, 0.56, 0.04), 0.48, 0.29, 0, 0, 0, -0.16); P('dark', box(0.26, 0.09, 0.09), 0.52, 0.57, 0, 0, 0, -0.16)
        break
      case 'parcels':
        for (const [w, dx, dy, r] of [[0.46, 0, 0.17, 0.1], [0.32, 0.03, 0.46, -0.25], [0.3, 0.44, 0.12, 0.4]]) { P('stone', box(w, w * 0.75, w * 0.8), dx, dy, 0, r); P('paint', box(w * 1.02, w * 0.77, 0.05, 0.005), dx, dy, 0, r) }
        break
      case 'bottles':
        crate()
        for (let k = 0; k < 8; k++) { const dx = -0.21 + (k % 4) * 0.14, dz = k < 4 ? -0.08 : 0.08; P('paint', cyl(0.05, 0.05, 0.26, 14), dx, 0.19, dz); P('paint', cyl(0.018, 0.048, 0.1, 14), dx, 0.37, dz); P('dark', cyl(0.02, 0.02, 0.05, 10), dx, 0.44, dz) }
        break
      case 'tyres':
        for (let k = 0; k < 3; k++) P('dark', new THREE.TorusGeometry(0.2, 0.085, 12, 28), 0, 0.085 + k * 0.165, 0, 0, Math.PI / 2)
    }
  })

  const merged = Object.fromEntries(Object.entries(layers).map(([k, g]) => [k, g.length ? mergeGeometries(g) : null])) as Record<Layer, THREE.BufferGeometry | null>
  const w = windows[windows.length - 1]
  return {
    ...merged, height: y, signAt: [0, signY, front + 0.052], signSize: [W - 0.3, signH - 0.1],
    spots: { door: [doorX, 0.8, front], window: [w.x, w.y + w.h / 2, front], sign: [0, signY, front], upstairs: [0, plan.storeys > 1 ? GROUND + signH + 0.7 : atticY, front] },
  }
}
