import * as THREE from 'three'
import { fbm3, mulberry32 } from './noise'

type V3 = [number, number, number]

const rand = mulberry32(41)
const randomDir = (r: () => number): V3 => {
  const z = r() * 2 - 1
  const a = r() * Math.PI * 2
  const s = Math.sqrt(1 - z * z)
  return [Math.cos(a) * s, z, Math.sin(a) * s]
}

// Flat cuts that give the boulder its cleaved, geological faces.
const CUTS = Array.from({ length: 16 }, () => ({ n: randomDir(rand), d: 0.84 + rand() * 0.24 }))

/** Distance from the centre to the stone's surface in a direction. */
export function stoneRadius(x: number, y: number, z: number) {
  let sum = Math.exp(-14 * 1.24)
  for (const { n, d } of CUTS) {
    const dot = x * n[0] + y * n[1] + z * n[2]
    if (dot > 0.25) sum += Math.exp((-14 * d) / dot)
  }
  const cleaved = -Math.log(sum) / 14
  return cleaved + fbm3(x * 2.1 + 7, y * 2.1, z * 2.1, 5) * 0.16 + fbm3(x * 9, y * 9 + 3, z * 9, 3) * 0.035
}

const normalise = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2])
  return [v[0] / l, v[1] / l, v[2] / l]
}

const APEX = 0.34 // fragments are hollowed out below this fraction of the radius

/**
 * Builds the stone already divided into fragments. Seeds sit on a sphere, so
 * each fragment is a wedge that points at the centre and the pieces fit
 * together exactly until the shader pushes them apart.
 */
export function buildStone(detail: number, pieces: number) {
  const r = mulberry32(97)
  const seeds: V3[] = Array.from({ length: pieces }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / pieces
    const a = i * 2.39996 + r() * 0.9
    const s = Math.sqrt(1 - y * y)
    return normalise([Math.cos(a) * s + (r() - 0.5) * 0.3, y + (r() - 0.5) * 0.3, Math.sin(a) * s + (r() - 0.5) * 0.3])
  })
  const seedRand = seeds.map((): V3 => [r(), r(), r()])

  const ico = new THREE.IcosahedronGeometry(1, detail).getAttribute('position')

  // Vertices repeat between triangles, so cache the expensive noise by position.
  type Vert = { p: V3; n: V3; f: Float32Array }
  const cache = new Map<string, Vert>()
  const surface = (d: V3): V3 => {
    const q = stoneRadius(d[0], d[1], d[2])
    return [d[0] * q * 1.1, d[1] * q, d[2] * q]
  }
  const vert = (i: number): Vert => {
    const d = normalise([ico.getX(i), ico.getY(i), ico.getZ(i)])
    const key = `${d[0].toFixed(4)},${d[1].toFixed(4)},${d[2].toFixed(4)}`
    const hit = cache.get(key)
    if (hit) return hit
    const p = surface(d)
    const t = normalise(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]])
    const b: V3 = [d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]]
    const e = 0.014
    const pt = surface(normalise([d[0] + t[0] * e, d[1] + t[1] * e, d[2] + t[2] * e]))
    const pb = surface(normalise([d[0] + b[0] * e, d[1] + b[1] * e, d[2] + b[2] * e]))
    const u: V3 = [pt[0] - p[0], pt[1] - p[1], pt[2] - p[2]]
    const v: V3 = [pb[0] - p[0], pb[1] - p[1], pb[2] - p[2]]
    let n = normalise([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]])
    if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) n = [-n[0], -n[1], -n[2]]
    // Warp the lookup so cracks wander like real fractures.
    const w: V3 = [
      d[0] + fbm3(d[0] * 3.2, d[1] * 3.2, d[2] * 3.2, 4) * 0.34,
      d[1] + fbm3(d[0] * 3.2 + 19, d[1] * 3.2, d[2] * 3.2, 4) * 0.34,
      d[2] + fbm3(d[0] * 3.2, d[1] * 3.2 + 31, d[2] * 3.2, 4) * 0.34,
    ]
    const f = new Float32Array(pieces)
    for (let s = 0; s < pieces; s++) f[s] = w[0] * seeds[s][0] + w[1] * seeds[s][1] + w[2] * seeds[s][2]
    const made = { p, n, f }
    cache.set(key, made)
    return made
  }

  const pos: number[] = [], nor: number[] = [], seed: number[] = [], rnd: number[] = [], info: number[] = []
  const push = (p: V3, n: V3, s: number, edge: number, wall: number) => {
    pos.push(...p); nor.push(...n); seed.push(...seeds[s]); rnd.push(...seedRand[s]); info.push(edge, wall)
  }
  const lerpVert = (a: Vert, b: Vert, t: number): Vert => {
    const f = new Float32Array(pieces)
    for (let s = 0; s < pieces; s++) f[s] = a.f[s] + (b.f[s] - a.f[s]) * t
    const l = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]
    return { p: l(a.p, b.p), n: normalise(l(a.n, b.n)), f }
  }
  const nearest = (f: Float32Array) => {
    let best = 0
    for (let s = 1; s < pieces; s++) if (f[s] > f[best]) best = s
    return best
  }
  const edgeOf = (v: Vert, s: number) => {
    let second = -9
    for (let k = 0; k < pieces; k++) if (k !== s && v.f[k] > second) second = v.f[k]
    return Math.max(0, v.f[s] - second)
  }

  for (let i = 0; i < ico.count; i += 3) {
    const tri = [vert(i), vert(i + 1), vert(i + 2)]
    const owners = new Set(tri.map((v) => nearest(v.f)))
    if (owners.size === 1) {
      const s = owners.values().next().value as number
      for (const v of tri) push(v.p, v.n, s, edgeOf(v, s), 0)
      continue
    }
    const near = new Set(owners)
    for (const v of tri) {
      const limit = v.f[nearest(v.f)] - 0.12
      for (let s = 0; s < pieces; s++) if (v.f[s] > limit) near.add(s)
    }
    for (const s of near) {
      // Clip the triangle to fragment s, remembering which sides are fractures.
      let poly = tri.map((v) => ({ v, cut: -1 })) // cut: the neighbour across the side that starts here
      for (const o of near) {
        if (o === s || !poly.length) continue
        const out: typeof poly = []
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length]
          const da = a.v.f[s] - a.v.f[o], db = b.v.f[s] - b.v.f[o]
          if (da >= 0) out.push(a)
          if (da >= 0 !== db >= 0) {
            const m = lerpVert(a.v, b.v, da / (da - db))
            out.push({ v: m, cut: da >= 0 ? o : a.cut })
          }
        }
        poly = out
      }
      if (poly.length < 3) continue
      for (let k = 1; k < poly.length - 1; k++)
        for (const v of [poly[0].v, poly[k].v, poly[k + 1].v]) push(v.p, v.n, s, edgeOf(v, s), 0)
      for (let k = 0; k < poly.length; k++) {
        if (poly[k].cut < 0) continue
        const a = poly[k].v.p, b = poly[(k + 1) % poly.length].v.p
        const c: V3 = [b[0] * APEX, b[1] * APEX, b[2] * APEX], d: V3 = [a[0] * APEX, a[1] * APEX, a[2] * APEX]
        // Share one normal per fracture face, so it reads as a broken plane and not a fan
        const q = seeds[s], o = seeds[poly[k].cut]
        const n = normalise([o[0] - q[0], o[1] - q[1], o[2] - q[2]])
        push(a, n, s, 0, 0.001); push(b, n, s, 0, 0.001); push(c, n, s, 0, 1)
        push(a, n, s, 0, 0.001); push(c, n, s, 0, 1); push(d, n, s, 0, 1)
        // Inner cap
        const tip: V3 = [q[0] * APEX * 0.9, q[1] * APEX * 0.9, q[2] * APEX * 0.9]
        const inward: V3 = [-q[0], -q[1], -q[2]]
        push(d, inward, s, 0, 1); push(c, inward, s, 0, 1); push(tip, inward, s, 0, 1)
      }
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 3))
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 3))
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2))
  return g
}

/** Tileable rock detail: slope in RG, height in B, hairline veins in A. */
export function buildRockTexture(size: number) {
  const height = new Float32Array(size * size)
  const vein = new Float32Array(size * size)
  const tile = (x: number, y: number, freq: number, oct: number, off: number) => {
    let sum = 0, amp = 0.5, f = freq
    for (let i = 0; i < oct; i++) {
      const fx = (x / size) * f, fy = (y / size) * f
      const xi = Math.floor(fx), yi = Math.floor(fy)
      const u = fx - xi, v = fy - yi
      const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v)
      const h = (a: number, b: number) => lattice[(((b % f) * 131 + (a % f) * 17 + i * 977 + off) * 7919) % lattice.length]
      const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * su
      const bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * su
      sum += amp * (top + (bot - top) * sv)
      amp *= 0.55
      f *= 2
    }
    return sum
  }
  const r = mulberry32(5)
  const lattice = Float32Array.from({ length: 65521 }, () => r() * 2 - 1)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      height[i] = tile(x, y, 8, 5, 0)
      vein[i] = 1 - Math.min(1, Math.abs(tile(x, y, 4, 4, 4001)) * 9)
    }
  const data = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]
  const byte = (v: number) => Math.max(0, Math.min(255, v * 127.5 + 127.5))
  const slope = size / 110
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      data[i * 4] = byte((at(x - 1, y) - at(x + 1, y)) * slope)
      data[i * 4 + 1] = byte((at(x, y - 1) - at(x, y + 1)) * slope)
      data[i * 4 + 2] = byte(height[i])
      data[i * 4 + 3] = Math.max(0, vein[i]) * 255
    }
  const t = new THREE.DataTexture(data, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
