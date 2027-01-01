/** Transverse Mercator, as on British paper maps: kilometres east and north of 49°N 2°W. */
const R = 6371 * 0.9996
const rad = Math.PI / 180

export function project(lat: number, lon: number): [number, number] {
  const dl = (lon + 2) * rad
  const b = Math.cos(lat * rad) * Math.sin(dl)
  return [R * Math.atanh(b), R * (Math.atan2(Math.tan(lat * rad), Math.cos(dl)) - 49 * rad)]
}

/** The area covered by public/map/uk.webp, in the same kilometres. One pixel is one kilometre. */
export const mapArea = { left: -440, top: 1330, width: 800, height: 1290 }

const points = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
/** Compass word for a direction given as kilometres east and north. */
export const compass = (east: number, north: number) => points[Math.round(Math.atan2(east, north) / (Math.PI / 4) + 8) % 8]
