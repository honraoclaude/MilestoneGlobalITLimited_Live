// Deterministic noise helpers, so the stone looks identical on every visit.

export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const fade = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Value noise in [-1, 1]. */
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi)
  const plane = (k: number) =>
    mix(
      mix(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), u),
      mix(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), u),
      v
    )
  return mix(plane(0), plane(1), w) * 2 - 1
}

export function fbm3(x: number, y: number, z: number, octaves: number) {
  let sum = 0, amp = 0.5, f = 1
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * f, y * f, z * f)
    amp *= 0.5
    f *= 2.03
  }
  return sum
}
