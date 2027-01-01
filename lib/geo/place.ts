import raw from './sectors.json'
import marks from './waymarkers.json'
import { compass, project } from './project'
import { toSector } from './postcode'

type Row = [number, number, number] // latitude, longitude, index into towns
const sectors = raw.sectors as unknown as Record<string, Row>

/** One waymarker: x, y in map kilometres, and its entry on a national heritage list. Built by scripts/waymarkers.py. */
export type Mark = { x: number; y: number; kind: 'england' | 'scotland' | 'wales' | 'northern-ireland'; url: string; name: string; listed?: string; date?: string }
const all = marks as Mark[]

export type Place = {
  area: string
  town: string | null
  lat: number
  lon: number
  x: number
  y: number
  nearest: Mark & { miles: number; direction: string }
  /** Other waymarkers within 6 km, as kilometres east and north of the area's centre. */
  around: [number, number][]
}

export function findArea(postcode: string) {
  const area = toSector(postcode)
  if (!area) return null
  let row = sectors[area]
  if (!row && !area.includes(' ')) {
    const rows = Object.keys(sectors).filter((k) => k.startsWith(`${area} `)).map((k) => sectors[k])
    if (rows.length) row = [rows.reduce((t, r) => t + r[0], 0) / rows.length, rows.reduce((t, r) => t + r[1], 0) / rows.length, rows[0][2]]
  }
  // Sectors newer than our list, and the whole of Northern Ireland, fall back to the district.
  row ??= sectors[area.split(' ')[0]]
  if (!row) return null
  const [x, y] = project(row[0], row[1])
  const town = raw.towns[row[2]]?.split(/ [/-] /)[0].replace(/^City of (?=Westminster)/, '') ?? null
  return { area, town, lat: row[0], lon: row[1], x, y }
}

export function findPlace(postcode: string): Place | null {
  const a = findArea(postcode)
  if (!a) return null
  let best = all[0], bestD = Infinity
  const around: [number, number][] = []
  for (const m of all) {
    const d = Math.hypot(m.x - a.x, m.y - a.y)
    if (d < bestD) { bestD = d; best = m }
    if (d < 6) around.push([+(m.x - a.x).toFixed(2), +(m.y - a.y).toFixed(2)])
  }
  return { ...a, nearest: { ...best, miles: bestD / 1.609344, direction: compass(best.x - a.x, best.y - a.y) }, around }
}
