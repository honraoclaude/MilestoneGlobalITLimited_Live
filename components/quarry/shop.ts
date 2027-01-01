import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TradeId } from '@/lib/carve/trades'
import { cut, stone, type Stone } from './stone'

const defaults: Record<TradeId, string> = { cafe: '#B5483A', shop: '#2F6B8F', trade: '#D9902F', property: '#4B6B3C', clinic: '#2E8C86', office: '#3A4668', salon: '#A84B7B', other: '#53707A' }

export type Shop = { group: THREE.Group; anchors: THREE.Vector3[]; setPaint: (n: number) => void; dispose: () => void }

/** A text panel. The same drawing colours the stone and presses the letters into it. */
export function lettering(text: string, family: string, w: number, h: number, bg: string, ink: string, weight = 900) {
  const c = document.createElement('canvas')
  c.height = 256
  c.width = Math.min(2048, Math.round((256 * w) / h))
  const x = c.getContext('2d')!
  x.fillStyle = bg
  x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = ink
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  let size = 190
  do { x.font = `${weight} ${size}px ${family}`; size -= 6 } while (x.measureText(text).width > c.width * 0.92 && size > 30)
  x.fillText(text, c.width / 2, c.height * 0.53)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const readable = (hex: string) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.3 ? '#1B2B30' : '#F7F8F3' }

export function buildShop(trade: TradeId, name: string, family: string, colour?: string): Shop {
  const brand = colour ?? defaults[trade]
  const walls: THREE.BufferGeometry[] = [], painted: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], iron: THREE.BufferGeometry[] = []
  const put = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
    const n = g.index ? g.toNonIndexed() : g
    n.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))
    to.push(n)
  }
  /** x is the centre, y is the underside */
  const box = (to: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => put(to, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry)
  const tube = (to: THREE.BufferGeometry[], r: number, h: number, x: number, y: number, z: number, top = r, seg = 20) => put(to, new THREE.CylinderGeometry(top, r, h, seg), x, y + h / 2, z)

  const F = 1.7 // front face
  // Ground floor: piers, sill and a deep lintel leave a real recess for the window and door
  box(walls, 5, 5.05, 2.7, 0, 0, -0.35)
  for (const x of [-2.3, 2.3]) box(walls, 0.4, 2.5, 0.7, x, 0, 1.35)
  box(walls, 0.28, 2.5, 0.66, 0.72, 0, 1.33)
  box(walls, 2.7, 0.55, 0.6, -0.76, 0, 1.3)
  box(walls, 5, 0.34, 0.7, 0, 2.2, 1.35)
  box(walls, 5.24, 0.12, 0.92, 0, 3.02, 1.4)
  box(walls, 1.3, 0.14, 1, 1.48, 0, 1.55)
  // Upper floor
  box(walls, 5, 2.06, 0.66, 0, 3.1, 1.3)
  box(walls, 5.3, 0.16, 3.5, 0, 5.1, 0.12)
  box(walls, 5.14, 0.4, 3.3, 0, 5.24, 0.1)
  box(walls, 0.75, 0.95, 0.7, -1.9, 5.4, -0.8)
  for (const x of [-2.05, -1.75]) tube(walls, 0.11, 0.3, x, 6.34, -0.8, 0.09)
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(walls, i % 2 ? 0.34 : 0.52, 0.36, 0.1, s * (2.52 - (i % 2 ? 0.17 : 0.26)), 3.16 + i * 0.385, F - 0.03)
  const upstairs = trade === 'office' ? [-1.5, 0, 1.5] : [-1.15, 1.15]
  for (const x of upstairs) {
    box(walls, 1.3, 0.13, 0.3, x, 3.42, F)
    box(walls, 1.24, 0.2, 0.2, x, 4.74, F - 0.02)
    for (const s of [-0.5, 0.5]) box(walls, 0.13, 1.2, 0.16, x + s, 3.54, F - 0.02)
    box(glass, 0.9, 1.2, 0.04, x, 3.54, F - 0.05)
    box(walls, 0.9, 0.05, 0.1, x, 4.12, F - 0.02)
    box(walls, 0.045, 1.2, 0.09, x, 3.54, F - 0.02)
  }
  // Window and door
  if (trade === 'trade') {
    box(iron, 2.66, 1.65, 0.06, -0.76, 0.55, 1.12)
    for (let i = 0; i < 9; i++) box(painted, 2.66, 0.13, 0.07, -0.76, 0.58 + i * 0.18, 1.17)
  } else {
    box(glass, 2.7, 1.66, 0.04, -0.76, 0.55, 1.12)
    for (const x of [-1.64, -0.76, 0.12]) box(walls, 0.06, 1.66, 0.12, x, 0.55, 1.18)
    box(walls, 2.7, 0.06, 0.12, -0.76, 1.76, 1.18)
  }
  box(painted, 1.12, 2.06, 0.1, 1.48, 0.14, 1.1)
  box(glass, 0.72, 1.0, 0.05, 1.48, 0.98, 1.15)
  tube(iron, 0.05, 0.05, 1.9, 1.0, 1.2)

  const awning = (x: number, w: number) => {
    const n = Math.round(w / 0.27)
    for (let i = 0; i < n; i++) put(i % 2 ? walls : painted, new THREE.BoxGeometry(w / n, 0.05, 1.15), x - w / 2 + (i + 0.5) * (w / n), 2.28, 2.16, 0, 0.42)
    for (let i = 0; i < n; i++) box(i % 2 ? walls : painted, w / n, 0.17, 0.04, x - w / 2 + (i + 0.5) * (w / n), 1.9, 2.68)
  }
  const table = (x: number, z: number) => { tube(walls, 0.24, 0.05, x, 0, z); tube(walls, 0.045, 0.72, x, 0, z); tube(walls, 0.42, 0.06, x, 0.72, z); tube(painted, 0.07, 0.11, x + 0.1, 0.78, z, 0.09, 12) }
  const stool = (x: number, z: number) => { tube(walls, 0.18, 0.46, x, 0, z, 0.2) }
  const planter = (x: number) => { box(walls, 0.55, 0.5, 0.5, x, 0, 2.05); put(walls, new THREE.IcosahedronGeometry(0.36, 1), x, 0.82, 2.05) }

  if (trade === 'cafe') { awning(-0.76, 2.97); table(-1.7, 3.2); stool(-2.35, 3.3); stool(-1.1, 3.5); table(0.2, 3.5); stool(-0.4, 3.75); stool(0.75, 3.8) }
  if (trade === 'shop') {
    awning(-0.76, 2.97)
    for (const [x, z] of [[-1.8, 2.5], [-1, 2.55], [-0.2, 2.5]]) { box(walls, 0.66, 0.42, 0.5, x, 0, z); for (let i = 0; i < 6; i++) put(i % 2 ? painted : walls, new THREE.IcosahedronGeometry(0.12, 1), x - 0.2 + (i % 3) * 0.2, 0.48, z - 0.1 + Math.floor(i / 3) * 0.2) }
  }
  if (trade === 'trade') {
    // The van
    const x = -1.3, z = 3.5
    box(painted, 2.5, 1.15, 1.15, x - 0.35, 0.3, z); box(painted, 0.9, 0.62, 1.1, x + 1.2, 0.3, z)
    put(glass, new THREE.BoxGeometry(0.05, 0.6, 0.98), x + 1.05, 1.15, z, 0, 0, 0.5)
    for (const dx of [-1, 1.1]) for (const dz of [-0.55, 0.55]) put(iron, new THREE.CylinderGeometry(0.3, 0.3, 0.16, 20), x + dx, 0.3, z + dz, 0, Math.PI / 2)
    for (const dz of [-0.22, 0.22]) box(walls, 2.5, 0.06, 0.06, x - 0.3, 1.58, z + dz)
    for (let i = 0; i < 7; i++) box(walls, 0.05, 0.05, 0.44, x - 1.35 + i * 0.35, 1.58, z)
  }
  if (trade === 'property') {
    for (const [x, h] of [[-3.1, 2.3], [3.2, 2]]) { box(walls, 0.1, h, 0.1, x, 0, 2.5); box(painted, 0.95, 0.66, 0.08, x + 0.5, h - 0.72, 2.5); box(walls, 0.7, 0.07, 0.1, x + 0.5, h - 0.36, 2.52); box(walls, 0.45, 0.07, 0.1, x + 0.5, h - 0.54, 2.52) }
    for (let i = 0; i < 6; i++) box(walls, 0.52, 0.42, 0.04, -1.64 + (i % 3) * 0.88, 0.78 + Math.floor(i / 3) * 0.6, 1.24)
    planter(0.72)
  }
  if (trade === 'clinic') {
    box(painted, 2.1, 0.12, 1, 1.48, 2.06, 2); for (const x of [0.6, 2.36]) tube(walls, 0.06, 2.06, x, 0, 2.4)
    box(painted, 0.72, 0.24, 0.12, 0, 4.0, F + 0.06); box(painted, 0.24, 0.72, 0.12, 0, 3.76, F + 0.06)
    box(walls, 1.9, 0.1, 0.5, -1.1, 0.42, 2.4); for (const x of [-1.8, -0.4]) box(walls, 0.14, 0.42, 0.44, x, 0, 2.4)
    planter(-2.5)
  }
  if (trade === 'office') {
    for (const x of [-2.3, 0.72, 2.3]) { tube(walls, 0.24, 2.05, x, 0.14, 2.05, 0.19, 24); box(walls, 0.56, 0.16, 0.56, x, 0, 2.05); box(walls, 0.54, 0.14, 0.54, x, 2.16, 2.05) }
    box(walls, 5.2, 0.1, 1, 0, 2.28, 1.95)
    const ped = new THREE.Shape([new THREE.Vector2(-2.7, 0), new THREE.Vector2(2.7, 0), new THREE.Vector2(0, 1)])
    put(walls, new THREE.ExtrudeGeometry(ped, { depth: 0.7, bevelEnabled: false }), 0, 5.62, 1.1)
  }
  if (trade === 'salon') {
    awning(-0.76, 2.97)
    for (let i = 0; i < 8; i++) put(i % 2 ? walls : painted, new THREE.CylinderGeometry(0.13, 0.13, 0.15, 20), 2.3, 1 + i * 0.15, 1.95, 0, 0, 0)
    for (const y of [0.86, 2.14]) tube(iron, 0.17, 0.08, 2.3, y, 1.95)
    planter(-2.6)
  }
  if (trade === 'other') { planter(-2.5); planter(0.72); tube(walls, 0.05, 1.8, 2.5, 5.6, 0.9); box(painted, 1, 0.6, 0.04, 3.02, 6.75, 0.9) }

  const wall = stone({ color: '#ECEDE7', dark: '#BFC2BA', tooled: 1, grain: 1.6, bump: 0.35, keep: -1 })
  const paint: Stone = stone({ color: '#DFE0D8', dark: '#B5B8B0', tooled: 1, grain: 1.6, bump: 0.25, keep: -1, rough: 0.7 })
  paint.paintColor.value.set(brand)
  const dark = stone({ color: '#4B5A5E', dark: '#2E3B40', keep: -1, rough: 0.6, bump: 0.2 })
  const pane = stone({ color: '#5B6C6F', dark: '#3E4D52', keep: -1, rough: 0.22, bump: 0.05 })
  pane.emissive = new THREE.Color('#FFC67A')
  pane.emissiveIntensity = 0

  const group = new THREE.Group()
  const add = (list: THREE.BufferGeometry[], m: THREE.Material) => {
    if (!list.length) return
    const mesh = new THREE.Mesh(mergeGeometries(list), m)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  add(walls, wall); add(painted, paint); add(glass, pane); add(iron, dark)

  // The sign: first cut into bare stone, then painted in the business's colour
  const signW = 4.9, signH = 0.5
  const bare = lettering(name, family, signW, signH, '#E0E1DA', '#7F847E')
  const done = lettering(name, family, signW, signH, brand, readable(brand))
  const signs = [bare, done].map((map, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, 0.1), new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.8, transparent: i === 1, opacity: i === 1 ? 0 : 1 }))
    m.position.set(0, 2.78, 1.72 + i * 0.004)
    m.castShadow = i === 0
    m.receiveShadow = true
    group.add(m)
    return m
  })
  signs[0].visible = false

  return {
    group,
    anchors: [new THREE.Vector3(upstairs[0] + 0.72, 4.55, F + 0.14), new THREE.Vector3(1.9, 1.7, 1.5), new THREE.Vector3(-1.95, 0.75, trade === 'trade' ? 4.14 : 1.72)],
    setPaint: (n) => {
      signs[0].visible = cut.value < 2.5
      paint.paint.value = n
      signs[1].material.opacity = n
      signs[1].visible = n > 0
      pane.emissiveIntensity = n * 0.85
    },
    dispose: () => {
      group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
      bare.dispose(); done.dispose()
    },
  }
}
