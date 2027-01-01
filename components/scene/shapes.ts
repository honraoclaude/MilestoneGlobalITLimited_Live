import * as THREE from 'three'
import { mulberry32, noise3 } from './noise'
import { stoneRadius } from './stoneGeometry'

// Every form the particles can take. The order is the row order in the texture.
export const SHAPES = [
  'stone', 'shards', 'network', 'lattice', 'milestone',
  'consulting', 'automation', 'agents', 'experience', 'insight', 'ground',
] as const
export type Shape = (typeof SHAPES)[number]

type P = [number, number, number]
type Edge = [P, P]

export const SLAB = { w: 1.16, h: 2.5, d: 0.4 }

const r = mulberry32(2024)
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const jitter = (p: P, s: number): P => [p[0] + (r() - 0.5) * s, p[1] + (r() - 0.5) * s, p[2] + (r() - 0.5) * s]
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const tilt = (p: P, ax: number): P => [p[0], p[1] * Math.cos(ax) - p[2] * Math.sin(ax), p[1] * Math.sin(ax) + p[2] * Math.cos(ax)]
const fib = (i: number, n: number): P => {
  const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996323, s = Math.sqrt(1 - y * y)
  return [Math.cos(a) * s, y, Math.sin(a) * s]
}

const NODES: P[] = Array.from({ length: 84 }, (_, i) => {
  const d = fib(i, 84), k = 0.55 + 0.95 * Math.cbrt(r())
  return [d[0] * k * 1.25, d[1] * k * 0.95, d[2] * k]
})

export const networkEdges: Edge[] = (() => {
  const seen = new Set<string>(), out: Edge[] = []
  NODES.forEach((a, i) => {
    NODES.map((b, j) => ({ j, d: dist(a, b) }))
      .filter((n) => n.j !== i)
      .sort((m, n) => m.d - n.d)
      .slice(0, 4)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`
        if (!seen.has(key)) { seen.add(key); out.push([a, NODES[j]]) }
      })
  })
  return out
})()

// A braced tower whose floors turn as they rise, around the space the milestone will fill.
export const latticeEdges: Edge[] = (() => {
  const out: Edge[] = [], floors = 9
  const ring = (l: number): P[] => {
    const t = l / (floors - 1), half = 1.05 - 0.42 * t, turn = t * 0.9
    return [0, 1, 2, 3].map((k) => {
      const a = Math.PI / 4 + (k * Math.PI) / 2 + turn
      return [Math.cos(a) * half * 1.25, -1.35 + t * 2.75, Math.sin(a) * half * 1.25]
    })
  }
  for (let l = 0; l < floors; l++) {
    const a = ring(l)
    a.forEach((p, k) => {
      const q = a[(k + 1) % 4]
      out.push([p, q], [lerp(p, q, 0.5), lerp(a[(k + 2) % 4], a[(k + 3) % 4], 0.5)])
      if (l < floors - 1) {
        const b = ring(l + 1)
        out.push([p, b[k]], [lerp(p, q, 0.5), b[k]], [lerp(p, q, 0.5), b[(k + 1) % 4]])
      }
    })
  }
  return out
})()

const alongEdges = (edges: Edge[], spread: number) => () => {
  const [a, b] = edges[Math.floor(r() * edges.length)]
  return jitter(lerp(a, b, r()), spread)
}

/** A point on the outline of the round-topped milestone slab, t in [0, 1]. */
export function slabOutline(t: number): [number, number] {
  const R = SLAB.w / 2, side = SLAB.h - R, arc = Math.PI * R, total = side * 2 + arc + SLAB.w
  let s = t * total
  const base = -SLAB.h / 2
  if (s < side) return [-R, base + s]
  s -= side
  if (s < arc) { const a = Math.PI - s / R; return [Math.cos(a) * R, base + side + Math.sin(a) * R] }
  s -= arc
  if (s < side) return [R, base + side - s]
  return [R - (s - side), base]
}

const makers: Record<Shape, (i: number, n: number) => P> = {
  stone: (i, n) => {
    const d = fib(i, n), q = stoneRadius(...d) * 1.01
    return [d[0] * q * 1.1, d[1] * q, d[2] * q]
  },
  shards: (i, n) => {
    const d = fib(i, n), k = 1.5 + 1.5 * r() + noise3(d[0] * 3, d[1] * 3, d[2] * 3) * 0.5
    return [d[0] * k * 1.3, d[1] * k * 0.9, d[2] * k]
  },
  network: (i) => {
    if (i < 1400) return jitter(NODES[i % NODES.length], 0.07 * Math.cbrt(r()))
    return alongEdges(networkEdges, 0.02)()
  },
  lattice: () => alongEdges(latticeEdges, 0.015)(),
  milestone: () => {
    const k = r()
    const [x, y] = slabOutline(r())
    const z = SLAB.d / 2
    if (k < 0.5) return jitter([x, y, r() < 0.5 ? z : -z], 0.012)
    if (k < 0.65) return [x, y, (r() * 2 - 1) * z]
    // Rows of light across the faces, like an inscription
    const row = Math.floor(r() * 15), yy = -SLAB.h / 2 + 0.2 + row * 0.15
    return [(r() * 2 - 1) * SLAB.w * 0.36, yy, r() < 0.5 ? z : -z]
  },
  // Radar rings with a few rising beams: finding where the value is
  consulting: () => {
    const k = r()
    if (k < 0.66) {
      const ring = Math.floor(r() * 6), a = r() * Math.PI * 2, rad = 0.28 + ring * 0.26
      return tilt(jitter([Math.cos(a) * rad, -0.35, Math.sin(a) * rad], 0.015), 0.42)
    }
    const s = Math.floor(r() * 5), a = [0.5, 1.7, 2.9, 4.3, 5.4][s], rad = [1.05, 0.55, 1.3, 0.8, 1.58][s], h = [1.3, 0.7, 0.9, 1.75, 0.6][s]
    return tilt(jitter([Math.cos(a) * rad, -0.35 + Math.pow(r(), 0.7) * h, Math.sin(a) * rad], 0.035), 0.42)
  },
  // Three linked loops: systems that hand work to one another
  automation: (i) => {
    const loop = i % 3, a = r() * Math.PI * 2, b = r() * Math.PI * 2, R = 0.72, q = 0.12
    const ring: P = [(R + q * Math.cos(b)) * Math.cos(a), (R + q * Math.cos(b)) * Math.sin(a), q * Math.sin(b)]
    const c = Math.cos(loop * 1.2 - 1.2), s = Math.sin(loop * 1.2 - 1.2)
    return [ring[0] + (loop - 1) * 0.92, ring[1] * c - ring[2] * s, ring[1] * s + ring[2] * c]
  },
  // A bright core with attendants in orbit
  agents: (i, n) => {
    const k = i / n
    if (k < 0.42) { const d = fib(i, n * 0.42); const q = 0.62 + noise3(d[0] * 4, d[1] * 4, d[2] * 4) * 0.06; return [d[0] * q, d[1] * q, d[2] * q] }
    const orbit = i % 3, rad = 1.02 + orbit * 0.27
    const a = k < 0.78 ? r() * Math.PI * 2 : orbit * 2.1 + 0.6
    const p: P = [Math.cos(a) * rad, 0, Math.sin(a) * rad]
    const q = tilt(k < 0.78 ? jitter(p, 0.012) : jitter(p, 0.2 * Math.cbrt(r())), 0.35 + orbit * 0.5)
    const c = Math.cos(orbit * 0.9), s = Math.sin(orbit * 0.9)
    return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]
  },
  // Two speech forms in conversation
  experience: (i) => {
    const left = i % 2 === 0, w = left ? 0.92 : 0.78, h = left ? 0.52 : 0.44, cut = 0.26
    const ox = left ? -0.52 : 0.62, oy = left ? 0.42 : -0.5, oz = left ? -0.2 : 0.3
    let x: number, y: number
    if (r() < 0.6) {
      const a = r() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      const e = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -1 / 5)
      x = c * e * w; y = s * e * h
      if (s < 0 && Math.abs(x - (left ? -0.4 : 0.34)) < 0.14) y -= cut * (1 - Math.abs(x - (left ? -0.4 : 0.34)) / 0.14)
    } else {
      const row = Math.floor(r() * 3)
      x = -w * 0.68 + r() * w * [1.35, 1.1, 0.75][row]; y = h * 0.42 - row * h * 0.42
    }
    return jitter([ox + x, oy + y, oz + (r() - 0.5) * 0.16], 0.012)
  },
  // Columns of figures that rise into a trend
  insight: () => {
    const c = Math.floor(r() * 7), d = Math.floor(r() * 3)
    const h = 0.3 + c * 0.23 + [0.1, -0.08, 0.16, 0, 0.2, -0.05, 0.12][(c + d * 2) % 7]
    const x0 = -1.3 + c * 0.42, z0 = -0.5 + d * 0.5, half = 0.13
    const k = r(), sx = r() < 0.5 ? -half : half, sz = r() < 0.5 ? -half : half
    if (k < 0.55) return [x0 + sx, -0.95 + r() * h, z0 + sz]
    if (k < 0.85) return r() < 0.5 ? [x0 + sx, -0.95 + h, z0 + (r() * 2 - 1) * half] : [x0 + (r() * 2 - 1) * half, -0.95 + h, z0 + sz]
    return [x0 + (r() * 2 - 1) * half, -0.95 + h, z0 + (r() * 2 - 1) * half]
  },
  ground: () => {
    const x = (r() * 2 - 1) * 6, z = -4 + r() * 5.4
    return [Math.round(x * 9) / 9, -0.82 + noise3(x * 0.8, 1, z * 0.8) * 0.13, Math.round(z * 9) / 9]
  },
}

export const TEX_W = 128

/** Packs every form into one float texture; the shader blends between rows. */
export function buildShapeTexture(count: number) {
  const data = new Float32Array(count * SHAPES.length * 4)
  SHAPES.forEach((name, s) => {
    for (let i = 0; i < count; i++) {
      const p = makers[name](i, count)
      data.set([p[0], p[1], p[2], r()], (s * count + i) * 4)
    }
  })
  const t = new THREE.DataTexture(data, TEX_W, (count / TEX_W) * SHAPES.length, THREE.RGBAFormat, THREE.FloatType)
  t.needsUpdate = true
  return t
}

export function buildLines(edges: Edge[]) {
  const pos: number[] = [], info: number[] = []
  for (const [a, b] of edges) {
    const s = r()
    pos.push(...a, ...b)
    info.push(0, s, 1, s)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2))
  return g
}

export function buildSlab() {
  const R = SLAB.w / 2, y = -SLAB.h / 2
  const s = new THREE.Shape()
  s.moveTo(-R, y); s.lineTo(R, y); s.lineTo(R, y + SLAB.h - R)
  s.absarc(0, y + SLAB.h - R, R, 0, Math.PI, false)
  s.lineTo(-R, y)
  const g = new THREE.ExtrudeGeometry(s, { depth: SLAB.d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 32 })
  g.translate(0, 0, -SLAB.d / 2)
  return g
}
