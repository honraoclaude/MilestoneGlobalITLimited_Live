import * as THREE from 'three'
import { boulder, seeded, stone } from './stone'

/** The quarry itself: stepped walls, floor, lagoon, spare blocks and an old derrick crane. */
export function buildLand(small: boolean) {
  const g = new THREE.Group()
  const wallMat = stone({ color: '#DCDDD5', dark: '#A2A69F', strata: 1, grain: 0.42, bump: 0.9, flat: true, vertexColors: true })

  // Distance from the middle to the first wall, by direction. The camera side is left open.
  const edge = (a: number) => {
    const front = Math.max(0, Math.sin(a)) // +z
    const blocky = Math.round(Math.sin(a * 7.3) * 1.4 + Math.sin(a * 17) * 0.9) * 0.55
    return 15 + Math.abs(Math.cos(a)) * 5.5 + front * 34 + blocky
  }
  const rows: [number, number, number][] = [[0, 0, 0]] // extra radius, height, grass
  const r = seeded(7)
  let h = 0, out = 0
  const benches = 3
  for (let b = 0; b < benches; b++) {
    const rise = 2.1 + r() * 0.7, run = 2.1 + r() * 1.5
    for (let i = 1; i <= 4; i++) rows.push([out + i * 0.07, h + (rise * i) / 4, 0])
    h += rise; out += 0.28
    rows.push([out + run * 0.5, h + 0.05, b === benches - 1 ? 1 : 0.15], [out + run, h + 0.1, b === benches - 1 ? 1 : 0])
    out += run
  }
  rows.push([out + 12, h + 2.2, 1], [out + 40, h + 5, 1])
  const A = small ? 130 : 220
  const pos: number[] = [], col: number[] = [], idx: number[] = []
  const stoneC = new THREE.Color('#ffffff'), grass = new THREE.Color('#7FA05E'), c = new THREE.Color()
  for (let i = 0; i <= A; i++) {
    const a = (i / A) * Math.PI * 2, base = edge(a)
    rows.forEach(([dr, y, gr], j) => {
      const wob = y > 0 ? Math.round(Math.sin(a * 11 + Math.floor(y) * 2.4) * 2) * 0.28 : 0
      const R = base + dr + wob
      const low = 1 - Math.max(0, Math.sin(a)) * 0.9 // the walls fall away towards the viewer
      pos.push(Math.cos(a) * R, j === 0 ? -0.02 : y * low + Math.sin(a * 23 + j) * 0.07, Math.sin(a) * R)
      c.copy(stoneC).lerp(grass, gr)
      col.push(c.r, c.g, c.b)
    })
  }
  const n = rows.length
  for (let i = 0; i < A; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1) }
  const wg = new THREE.BufferGeometry()
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  wg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  wg.setIndex(idx)
  wg.computeVertexNormals()
  const walls = new THREE.Mesh(wg, wallMat)
  walls.receiveShadow = true
  g.add(walls)

  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), stone({ color: '#CDCEC6', dark: '#A9ACA5', grain: 0.9, bump: 0.8 }))
  floor.position.y = -0.01
  floor.receiveShadow = true
  g.add(floor)

  // Flooded corner. Old quarries fill with turquoise water, which is where the site's accent colour comes from.
  const shape = new THREE.Shape()
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, R = 1 + Math.sin(a * 3) * 0.1 + Math.sin(a * 5 + 1) * 0.06; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 9 * R, Math.sin(a) * 3.6 * R) }
  const water = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2FA9A3', roughness: 0.12, metalness: 0.1 }))
  water.position.set(-7.5, 0.03, -8.5)
  water.receiveShadow = true
  g.add(water)

  const block = stone({ color: '#E4E5DE', dark: '#B3B6AF', tooled: 1, grain: 1.2, bump: 0.7 })
  const rock = stone({ color: '#D5D6CE', dark: '#9A9E98', grain: 1, bump: 1.5 })
  const solid = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry: number) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.y = ry; k.castShadow = k.receiveShadow = true; g.add(k) }
  for (const [x, y, z, w, hh, d, ry] of [[6.4, 0.7, -7, 3, 1.4, 1.8, 0.2], [9.2, 0.7, -6.6, 2.2, 1.4, 1.8, -0.1], [7.2, 2.05, -7, 2.6, 1.3, 1.7, 0.05], [12.6, 0.6, -3.4, 2, 1.2, 2.4, 0.5], [-13.2, 0.6, 0.5, 2.4, 1.2, 1.6, 1.1]]) solid(boulder(w, hh, d, 10, 3 + x, 3), block, x, y, z, ry)
  for (let i = 0; i < 16; i++) { const a = r() * Math.PI - Math.PI, R = 9 + r() * 4, s = 0.25 + r() * 0.7; const x = Math.cos(a) * R * 1.25, z = Math.sin(a) * R * 0.8; if (Math.hypot((x + 7) / 10, (z + 7.4) / 4.6) > 1) solid(boulder(s * 1.4, s, s * 1.1, 6, 20 + i, 9), rock, x, s * 0.35, z, r() * 6) }

  const timber = new THREE.MeshStandardMaterial({ color: '#4A4F4B', roughness: 0.9 })
  const pole = (a: THREE.Vector3, b: THREE.Vector3, t: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(t, t, a.distanceTo(b), 7), timber); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; g.add(m) }
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  const mast = V(11.5, 0, -8.6), top = V(11.5, 8.6, -8.6), tip = V(6.6, 9.8, -6.9)
  pole(mast, top, 0.14); pole(V(11.5, 0.5, -8.6), tip, 0.11); pole(top, tip, 0.03); pole(tip, V(6.6, 2.9, -6.9), 0.025)
  pole(top, V(16, 2.4, -11.5), 0.08); pole(top, V(12, 5, -14), 0.08)

  return { group: g, water }
}
