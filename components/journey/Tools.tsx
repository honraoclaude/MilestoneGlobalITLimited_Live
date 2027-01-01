'use client'

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { world } from './world'

const INK = '#1d1d22', BONE = '#F1E8D8', OCHRE = '#C9822B', LIME = '#C6FF3D', STEEL = '#b9b2a4'

type Part = [THREE.BufferGeometry, string, [number, number, number]?, [number, number, number]?]
const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r)
const cyl = (a: number, b: number, h: number, n = 40) => new THREE.CylinderGeometry(a, b, h, n)
const turn = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48)

const face: [number, number, number] = [Math.PI / 2, 0, 0]
/** compass, drill, radio, bell, spirit level: in the order the services are listed */
const parts = (): Part[][] => [
  [
    [cyl(0.5, 0.5, 0.16, 64), OCHRE, , face], [new THREE.TorusGeometry(0.5, 0.055, 16, 64), INK, [0, 0, 0.08]], [cyl(0.43, 0.43, 0.02, 64), BONE, [0, 0, 0.085], face],
    [new THREE.ConeGeometry(0.075, 0.36, 4), LIME, [0.09, 0.15, 0.13], [0, 0, -0.55]], [new THREE.ConeGeometry(0.075, 0.36, 4), INK, [-0.09, -0.15, 0.13], [0, 0, Math.PI - 0.55]], [new THREE.SphereGeometry(0.05), OCHRE, [0, 0, 0.14]],
    ...[0, 1, 2, 3].map((i): Part => [box(0.03, 0.09, 0.02, 0.008), INK, [Math.sin((i * Math.PI) / 2) * 0.36, Math.cos((i * Math.PI) / 2) * 0.36, 0.1], [0, 0, (-i * Math.PI) / 2]]),
    [cyl(0.06, 0.06, 0.14), INK, [0, 0.6, 0]], [new THREE.TorusGeometry(0.11, 0.03, 12, 32), INK, [0, 0.74, 0]],
  ],
  [
    [box(0.78, 0.34, 0.32, 0.12), OCHRE, [0.02, 0.36, 0]], [cyl(0.13, 0.15, 0.2), INK, [-0.46, 0.36, 0], [0, 0, Math.PI / 2]], [cyl(0.07, 0.12, 0.14), STEEL, [-0.62, 0.36, 0], [0, 0, Math.PI / 2]],
    [cyl(0.028, 0.028, 0.36, 12), STEEL, [-0.84, 0.36, 0], [0, 0, Math.PI / 2]], [new THREE.ConeGeometry(0.03, 0.08, 12), STEEL, [-1.06, 0.36, 0], [0, 0, Math.PI / 2]],
    [box(0.24, 0.6, 0.24, 0.08), INK, [0.16, -0.06, 0], [0, 0, 0.14]], [box(0.07, 0.17, 0.12, 0.03), LIME, [0.0, 0.09, 0]], [box(0.5, 0.2, 0.34, 0.06), INK, [0.14, -0.46, 0]], [box(0.3, 0.05, 0.35, 0.02), LIME, [0.14, -0.43, 0.004]],
    [box(0.2, 0.05, 0.33, 0.02), INK, [0.2, 0.36, 0]],
  ],
  [
    [box(0.52, 0.94, 0.24, 0.09), INK, [0, -0.05, 0]], [cyl(0.03, 0.045, 0.56, 16), INK, [0.16, 0.66, 0]], [new THREE.SphereGeometry(0.05), OCHRE, [0.16, 0.95, 0]], [cyl(0.06, 0.06, 0.1, 20), OCHRE, [-0.1, 0.46, 0]],
    [box(0.38, 0.22, 0.03, 0.015), LIME, [0, 0.22, 0.12]], ...[0, 1, 2, 3, 4].map((i): Part => [box(0.34, 0.025, 0.03, 0.01), BONE, [0, -0.06 - i * 0.065, 0.12]]),
    [box(0.07, 0.3, 0.1, 0.03), OCHRE, [-0.28, 0.1, 0]], [cyl(0.045, 0.045, 0.04, 20), OCHRE, [0.14, -0.43, 0.12], face], [cyl(0.045, 0.045, 0.04, 20), BONE, [0, -0.43, 0.12], face],
  ],
  [
    [turn([...Array.from({ length: 17 }, (_, i) => [Math.sin((i / 16) * 1.5) * 0.47, Math.cos((i / 16) * 1.5) * 0.47 - 0.11]), [0.53, -0.15], [0.52, -0.18], [0, -0.18]]), OCHRE], [turn([[0, -0.2], [0.58, -0.2], [0.6, -0.24], [0.6, -0.34], [0.56, -0.38], [0, -0.38]]), INK],
    [cyl(0.035, 0.035, 0.14), INK, [0, 0.42, 0]], [new THREE.SphereGeometry(0.085, 24, 16), LIME, [0, 0.52, 0]],
  ],
  [
    [box(0.38, 1.5, 0.2, 0.04), OCHRE], [box(0.3, 1.38, 0.22, 0.03), BONE], [box(0.2, 0.34, 0.24, 0.03), INK, [0, 0.02, 0]],
    [cyl(0.075, 0.075, 0.3, 24), LIME, [0, 0.02, 0.06]], [new THREE.SphereGeometry(0.055, 20, 14), BONE, [0, 0.045, 0.1]],
    [new THREE.TorusGeometry(0.1, 0.035, 12, 32), INK, [0, 0.5, 0.1]], [cyl(0.07, 0.07, 0.08, 24), LIME, [0, 0.5, 0.1], face], [new THREE.TorusGeometry(0.1, 0.035, 12, 32), INK, [0, -0.48, 0.1]], [cyl(0.07, 0.07, 0.08, 24), LIME, [0, -0.48, 0.1], face],
  ],
]

const rest = [0.35, -0.9, 0, 0, 0.12]
const fit = [0.88, 0.86, 0.78, 1, 0.86]

function build() {
  const scene = new THREE.Scene(), rig = new THREE.Group()
  scene.add(rig, new THREE.HemisphereLight('#fff6e4', '#a8702a', 2.1))
  const key = new THREE.DirectionalLight('#ffffff', 2.6)
  key.position.set(-3, 5, 6)
  const back = new THREE.DirectionalLight('#C6FF3D', 1.1)
  back.position.set(4, 1, -3)
  scene.add(key, back)
  const mats = new Map<string, THREE.Material>()
  const mat = (c: string) => {
    if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: c === LIME ? 0.35 : 0.55, metalness: 0, side: THREE.DoubleSide, emissive: c === LIME ? LIME : '#000', emissiveIntensity: 0.25 }))
    return mats.get(c)!
  }
  const add = (to: THREE.Group, [g, c, p, r]: Part) => {
    const m = new THREE.Mesh(g, mat(c))
    if (p) m.position.set(...p)
    if (r) m.rotation.set(...r)
    to.add(m)
  }
  const tools = parts().map((list) => {
    const g = new THREE.Group()
    list.forEach((p) => add(g, p))
    rig.add(g)
    return g
  })
  const chest = new THREE.Group()
  ;([
    [box(4.9, 0.95, 0.12, 0.05), INK, [0, -1.58, 0.45]], [box(4.9, 1.1, 0.12, 0.05), '#121216', [0, -1.5, -0.55]], [box(0.12, 1.0, 1.1, 0.05), INK, [-2.39, -1.55, -0.05]], [box(0.12, 1.0, 1.1, 0.05), INK, [2.39, -1.55, -0.05]],
    [box(0.5, 0.34, 0.08, 0.04), BONE, [0, -1.42, 0.53]], [cyl(0.05, 0.05, 0.06, 20), INK, [0, -1.42, 0.58], face],
    [box(0.34, 0.4, 0.08, 0.04), OCHRE, [-2.1, -1.5, 0.53]], [box(0.34, 0.4, 0.08, 0.04), OCHRE, [2.1, -1.5, 0.53]],
  ] as Part[]).forEach((p) => add(chest, p))
  rig.add(chest)
  const lift = [0, 0, 0, 0, 0]
  let ry = 0, rx = 0
  return {
    scene,
    update(now: number, dt: number, aspect: number) {
      const k = 1 - Math.exp(-dt * 7)
      rig.scale.setScalar(Math.min(1, (aspect * 4.287) / 5.15))
      rig.position.y = -0.02 - (1 - rig.scale.x) * 1.1
      ry += (world.toolRy - ry) * k
      rx += (world.toolRx - rx) * k
      tools.forEach((g, i) => {
        lift[i] += ((world.tool === i ? 1 : 0) - lift[i]) * k
        const l = lift[i], slot = (i - 2) * 0.9
        const grow = fit[i] * (0.72 + l * 0.98)
        g.position.set(slot * (1 - l), -1.02 + l * 1.5 + Math.sin(l * Math.PI) * 0.35 + Math.sin(now * 1.2) * 0.03 * l, -0.05 + l * 1.1)
        g.scale.setScalar(grow)
        g.rotation.set(rx * l + 0.08 * l, rest[i] * (1 - l) + (ry - 0.45 + Math.sin(now * 0.6) * 0.12) * l, (i === 1 ? 0.35 : 0.12 * (i - 2)) * (1 - l))
      })
    },
  }
}
let made: ReturnType<typeof build> | null = null
/** Built the first time the toolbox comes into view. */
export const toolbox = () => (made ??= build())
