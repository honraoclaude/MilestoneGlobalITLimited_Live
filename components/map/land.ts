import type { Place } from '@/lib/geo/place'

/** Side of the square of land around the visitor, in scene units, and what one unit stands for. */
export const SIDE = 240
export const METRES = 50
const CELLS = 192
const LIFT = 2.1 // hills are drawn about twice as tall as life, or most of England would look flat

export type Land = {
  cells: number
  /** Heights in scene units, row by row, turned so the biggest hills stand behind the stones. */
  heights: Float32Array
  water: Uint8Array
  /** How far the view is turned from north, in radians clockwise. */
  turn: number
  at: (x: number, z: number) => number
}

async function tile(x: number, y: number): Promise<Uint8ClampedArray | null> {
  try {
    const res = await fetch(`/api/land/${x}/${y}`)
    if (!res.ok) return null
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 })
    const k = c.getContext('2d', { willReadFrequently: true })!
    k.drawImage(bmp, 0, 0)
    return k.getImageData(0, 0, 256, 256).data
  } catch { return null }
}

/** Real heights around a place. If they cannot be fetched, the land comes back flat rather than made up. */
export async function loadLand(p: Pick<Place, 'lat' | 'lon'>): Promise<Land> {
  const n = 2048 * 256
  const reach = (SIDE / 2) * METRES * 1.42
  const kx = 111320 * Math.cos((p.lat * Math.PI) / 180), ky = 111320
  const px = (lon: number) => ((lon + 180) / 360) * n
  const py = (lat: number) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n
  const x0 = Math.floor(px(p.lon - reach / kx) / 256), x1 = Math.floor(px(p.lon + reach / kx) / 256)
  const y0 = Math.floor(py(p.lat + reach / ky) / 256), y1 = Math.floor(py(p.lat - reach / ky) / 256)
  const jobs: Promise<[string, Uint8ClampedArray | null]>[] = []
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(tile(x, y).then((t) => [`${x}/${y}`, t]))
  const tiles = new Map(await Promise.all(jobs))
  const pixel = (x: number, y: number) => {
    const t = tiles.get(`${x >> 8}/${y >> 8}`)
    if (!t) return 0
    const i = ((y & 255) * 256 + (x & 255)) * 4
    return t[i] * 256 + t[i + 1] + t[i + 2] / 256 - 32768
  }
  /** Metres above sea level at a point given in metres east and north of the centre. */
  const metres = (e: number, nn: number) => {
    const x = px(p.lon + e / kx) - 0.5, y = py(p.lat + nn / ky) - 0.5
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi
    return (pixel(xi, yi) * (1 - u) + pixel(xi + 1, yi) * u) * (1 - v) + (pixel(xi, yi + 1) * (1 - u) + pixel(xi + 1, yi + 1) * u) * v
  }
  const base = Math.max(0, metres(0, 0))
  // Look towards whichever side has the tallest skyline
  let turn = 0, best = -Infinity
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    let score = 0
    for (let s = -2; s <= 2; s++) for (let r = 25; r <= 95; r += 7) {
      const b = a + s * 0.14, m = r * METRES
      score += (Math.max(0, metres(Math.sin(b) * m, Math.cos(b) * m)) - base) / r
    }
    if (score > best) { best = score; turn = a }
  }
  const row = CELLS + 1, heights = new Float32Array(row * row), water = new Uint8Array(row * row)
  const sin = Math.sin(turn), cos = Math.cos(turn)
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) {
    const x = (i / CELLS - 0.5) * SIDE, z = (j / CELLS - 0.5) * SIDE
    const m = metres((x * cos - z * sin) * METRES, (-x * sin - z * cos) * METRES)
    const k = Math.min(1, Math.max(0, (Math.hypot(x, z) - 7) / 38))
    heights[j * row + i] = ((Math.max(0, m) - base) / METRES) * LIFT * k * k * (3 - 2 * k)
    water[j * row + i] = m <= 0.3 && k > 0.2 && tiles.size ? 1 : 0
  }
  const at = (x: number, z: number) => {
    const u = Math.min(CELLS - 0.001, Math.max(0, (x / SIDE + 0.5) * CELLS)), v = Math.min(CELLS - 0.001, Math.max(0, (z / SIDE + 0.5) * CELLS))
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * row + i
    return (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) + (heights[k + row] * (1 - a) + heights[k + row + 1] * a) * b
  }
  return { cells: CELLS, heights, water, turn, at }
}
