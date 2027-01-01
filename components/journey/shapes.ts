import * as THREE from 'three'

/**
 * Every era's stone is the same slab of points pushed into a new outline, so
 * any shape can turn into any other without a cut. Order: flint, wheel,
 * millstone, printing block, chip, milestone.
 */
type Shape = {
  /** Distance from the centre to the edge at angle a. */
  outline: (a: number) => number
  /** Half thickness at r (0 centre, 1 edge). */
  depth: (r: number) => number
  /** How far the height map pushes the front face out. */
  relief: number
}

const bisect = (inside: (x: number, y: number) => boolean) => (a: number) => {
  let lo = 0, hi = 3
  for (let i = 0; i < 18; i++) {
    const m = (lo + hi) / 2
    if (inside(Math.cos(a) * m, Math.sin(a) * m)) lo = m
    else hi = m
  }
  return lo
}

const bevel = (t: number, b: number, edge: number) => (r: number) => {
  const k = Math.max(0, (r - b) / (1 - b))
  return t * (edge + (1 - edge) * Math.sqrt(Math.max(0, 1 - k * k)))
}

export const MILESTONE_HALF = 0.74
const milestone = bisect((x, y) => (y > -1.2 && y < 0.44 && Math.abs(x) < MILESTONE_HALF) || x * x + (y - 0.44) ** 2 < MILESTONE_HALF ** 2)
const square = (half: number) => (a: number) => half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))

export const shapes: Shape[] = [
  {
    outline: (a) => {
      const y = Math.sin(a)
      const body = 1 / Math.sqrt((Math.cos(a) / 0.74) ** 2 + (y / (y > 0 ? 1.26 : 0.98)) ** 2)
      return body * (1 - 0.1 * Math.max(0, y) * Math.abs(Math.cos(a)) * 2) * (1 + 0.035 * Math.sin(a * 7 + 1) + 0.022 * Math.sin(a * 17) + 0.012 * Math.sin(a * 31 + 2))
    },
    depth: (r) => 0.05 + 0.36 * (1 - r ** 1.7),
    relief: 0.16,
  },
  { outline: () => 1.08, depth: bevel(0.17, 0.93, 0.7), relief: 0.02 },
  { outline: (a) => 1.14 * (1 + 0.006 * Math.sin(a * 23)), depth: bevel(0.27, 0.9, 0.7), relief: 0.015 },
  { outline: square(0.94), depth: bevel(0.34, 0.95, 0.85), relief: 0.012 },
  { outline: square(0.86), depth: bevel(0.13, 0.95, 0.75), relief: 0.01 },
  { outline: milestone, depth: bevel(0.25, 0.9, 0.62), relief: 0 },
]

/** Object space covered by a height map, centred on the stone. */
export const MAP_SIZE = 2.7

export type Body = { position: THREE.BufferAttribute; normal: THREE.BufferAttribute }

function topology(n: number) {
  const back = 24, rows = 6
  const pts: { x: number; y: number; side: number; row: number }[] = []
  const index: number[] = []
  const grid = (m: number, side: number) => {
    const base = pts.length
    for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) pts.push({ x: (i / m) * 2 - 1, y: (j / m) * 2 - 1, side, row: -1 })
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const a = base + j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1
      if (side > 0) index.push(a, b, d, a, d, c)
      else index.push(a, d, b, a, c, d)
    }
  }
  grid(n, 1)
  grid(back, -1)
  const base = pts.length, ring = 4 * n
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= ring; i++) {
    const k = i % ring, s = Math.floor(k / n), f = ((k % n) / n) * 2 - 1
    const [x, y] = s === 0 ? [f, -1] : s === 1 ? [1, f] : s === 2 ? [-f, 1] : [-1, -f]
    pts.push({ x, y, side: 0, row: 1 - (2 * r) / rows })
  }
  for (let r = 0; r < rows; r++) for (let i = 0; i < ring; i++) {
    const a = base + r * (ring + 1) + i, b = a + 1, c = a + ring + 1, d = c + 1
    index.push(a, d, b, a, c, d)
  }
  return { pts, index }
}

let cached: { n: number; top: ReturnType<typeof topology>; index: THREE.BufferAttribute; extra: THREE.BufferAttribute } | null = null

export function stoneTopology(n: number) {
  if (cached?.n === n) return cached
  const top = topology(n)
  // x: front-face mask, y: chip order (neighbours share a value so pieces leave in flakes)
  const extra = new Float32Array(top.pts.length * 2)
  top.pts.forEach((p, i) => {
    const a = Math.atan2(p.y, p.x), r = Math.max(Math.abs(p.x), Math.abs(p.y))
    const s = Math.sin(Math.round(a * 4.2) * 12.9898 + Math.round(r * 3) * 78.233) * 43758.5453
    extra[i * 2] = p.side > 0 ? 1 : 0
    extra[i * 2 + 1] = s - Math.floor(s)
  })
  cached = { n, top, index: new THREE.BufferAttribute(new Uint32Array(top.index), 1), extra: new THREE.BufferAttribute(extra, 2) }
  return cached
}

/** heights: red channel of the era's height map, 128 meaning level with the face. */
export function buildBody(i: number, n: number, heights: ImageData): Body {
  const { top, index } = stoneTopology(n)
  const s = shapes[i]
  const pos = new Float32Array(top.pts.length * 3)
  top.pts.forEach((p, k) => {
    const r = Math.max(Math.abs(p.x), Math.abs(p.y))
    const a = Math.atan2(p.y, p.x)
    const R = s.outline(a)
    pos[k * 3] = Math.cos(a) * R * r
    pos[k * 3 + 1] = Math.sin(a) * R * r
    pos[k * 3 + 2] = p.side === 0 ? s.depth(1) * p.row : p.side * s.depth(r)
  })
  const g = new THREE.BufferGeometry()
  const position = new THREE.BufferAttribute(pos, 3)
  g.setAttribute('position', position)
  g.setIndex(index)
  g.computeVertexNormals()
  const normal = g.getAttribute('normal') as THREE.BufferAttribute
  const S = heights.width
  top.pts.forEach((p, k) => {
    if (p.side <= 0) return
    const u = Math.round((pos[k * 3] / MAP_SIZE + 0.5) * S), v = Math.round((0.5 - pos[k * 3 + 1] / MAP_SIZE) * S)
    const h = heights.data[(Math.min(S - 1, Math.max(0, v)) * S + Math.min(S - 1, Math.max(0, u))) * 4] / 255 - 0.5
    pos[k * 3 + 2] += h * s.relief * 2
  })
  return { position, normal }
}

export function portalShape() {
  const s = new THREE.Shape()
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2, r = shapes[5].outline(a) * 0.995
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  return new THREE.ShapeGeometry(s)
}
