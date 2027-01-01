import * as THREE from 'three'

/** Small seeded random numbers, so a stone looks the same each time it is drawn. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

const ease = (t: number) => t * t * (3 - 2 * t)
/** Smooth 3D value noise, roughly -1 to 1. */
export function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const u = ease(x - xi), v = ease(y - yi), w = ease(z - zi)
  const h = (a: number, b: number, c: number) => {
    let n = Math.imul(xi + a, 374761393) ^ Math.imul(yi + b, 668265263) ^ Math.imul(zi + c, 2147483647)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w)
}

/** A round-headed slab standing on y = 0. `wear` is how far its surface has weathered, in metres. */
export function stoneGeometry(w: number, h: number, d: number, wear: number, seed: number) {
  const g = new THREE.BoxGeometry(2, 1, 2, 36, 56, 10)
  const p = g.attributes.position
  const r = w / 2
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i)
    const y = (p.getY(i) + 0.5) * h
    // soften the corners of the plan from a square towards a squircle
    const k = Math.pow(Math.pow(Math.abs(x), 9) + Math.pow(Math.abs(z), 9), 1 / 9) / Math.max(Math.abs(x), Math.abs(z), 1e-6) || 1
    x /= k; z /= k
    const up = Math.max(0, (y - (h - r)) / r)
    const px = x * r * Math.sqrt(Math.max(0, 1 - up * up))
    const pz = z * (d / 2) * (1 - 0.25 * Math.pow(up, 6))
    const n = noise(px * 3 + seed, y * 3, pz * 3) * 0.5 + noise(px * 9, y * 9 + seed, pz * 9) * 0.3 + noise(px * 26, y * 26, pz * 26 + seed) * 0.2
    const edge = Math.max(Math.abs(x), 0.25)
    p.setXYZ(i, px + Math.sign(x) * n * wear * edge, y + up * n * wear, pz + Math.sign(z) * n * wear)
  }
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(g.attributes.normal.getX(i)) > 0.5 ? (p.getX(i) > 0 ? 0.96 : 0.04) + p.getZ(i) * 0.2 : p.getX(i) / w + 0.5, p.getY(i) / h)
  // Smooth across the box's seams, which have doubled points
  g.computeVertexNormals()
  const sum = new Map<string, THREE.Vector3>()
  const key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`
  const nrm = g.attributes.normal
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) ?? new THREE.Vector3(); v.x += nrm.getX(i); v.y += nrm.getY(i); v.z += nrm.getZ(i); sum.set(k, v) }
  for (let i = 0; i < p.count; i++) { const v = sum.get(key(i))!.clone().normalize(); nrm.setXYZ(i, v.x, v.y, v.z) }
  return g
}

export type Line = { text: string; size: number; gap?: number }

/** The face of a stone: two canvases, one for colour and one for how deep the letters are cut. */
export class Face {
  readonly w = 720
  readonly h: number
  private stone: HTMLCanvasElement
  private grain: HTMLCanvasElement
  private colour: HTMLCanvasElement
  private depth: HTMLCanvasElement
  readonly material: THREE.MeshStandardMaterial

  constructor(aspect: number, private look: { base: string; letters: string; old: boolean }, private family: string, seed: number) {
    this.h = Math.round(this.w * aspect)
    const canvas = () => Object.assign(document.createElement('canvas'), { width: this.w, height: this.h })
    this.stone = canvas(); this.grain = canvas(); this.colour = canvas(); this.depth = canvas()
    const rnd = seeded(seed)
    const s = this.stone.getContext('2d')!, g = this.grain.getContext('2d')!
    s.fillStyle = look.base; s.fillRect(0, 0, this.w, this.h)
    g.fillStyle = '#a0a0a0'; g.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 5200; i++) {
      const x = rnd() * this.w, y = rnd() * this.h, r = 0.6 + rnd() * rnd() * 5
      s.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.16})` : `rgba(40,42,48,${rnd() * (look.old ? 0.2 : 0.1)})`
      s.beginPath(); s.arc(x, y, r, 0, 7); s.fill()
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.13})`
      g.beginPath(); g.arc(x, y, r * 1.2, 0, 7); g.fill()
    }
    if (look.old) {
      // Lichen, damp at the foot, and paint that has mostly gone
      for (let i = 0; i < 60; i++) {
        const x = rnd() * this.w, y = rnd() * this.h, r = 12 + rnd() * rnd() * 70, c = rnd() > 0.55 ? '214,178,70' : '214,222,206'
        for (let j = 0; j < 34; j++) { s.fillStyle = `rgba(${c},${0.12 + rnd() * 0.3})`; s.beginPath(); s.arc(x + (rnd() - 0.5) * r * 2, y + (rnd() - 0.5) * r * 1.6, r * 0.05 + rnd() * r * 0.2, 0, 7); s.fill() }
      }
      const damp = s.createLinearGradient(0, this.h, 0, this.h * 0.62)
      damp.addColorStop(0, 'rgba(58,72,48,0.75)'); damp.addColorStop(1, 'rgba(58,72,48,0)')
      s.fillStyle = damp; s.fillRect(0, 0, this.w, this.h)
    }
    const tex = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
    this.material = new THREE.MeshStandardMaterial({ map: tex(this.colour, true), bumpMap: tex(this.depth, false), bumpScale: look.old ? 3 : 5, roughness: 0.92 })
    this.write([])
  }

  /** `top` is where the first line starts, as a share of the stone's height. */
  write(lines: Line[], top = 0.2) {
    const c = this.colour.getContext('2d')!, d = this.depth.getContext('2d')!
    c.drawImage(this.stone, 0, 0); d.drawImage(this.grain, 0, 0)
    let y = top * this.h
    for (const l of lines) {
      let size = l.size
      const font = () => `700 ${size}px ${this.family}`
      c.font = font()
      const wide = c.measureText(l.text).width, room = this.w * 0.8
      if (wide > room) size *= room / wide
      y += size + (l.gap ?? 0)
      for (const k of [c, d]) { k.font = font(); k.textAlign = 'center'; k.textBaseline = 'alphabetic' }
      d.filter = 'blur(1.5px)'; d.fillStyle = '#000'; d.fillText(l.text, this.w / 2, y); d.filter = 'none'
      c.globalAlpha = this.look.old ? 0.72 : 1
      c.fillStyle = this.look.letters; c.fillText(l.text, this.w / 2, y)
      c.globalAlpha = 1
      y += size * 0.16
    }
    this.material.map!.needsUpdate = true; this.material.bumpMap!.needsUpdate = true
  }

  dispose() { this.material.map?.dispose(); this.material.bumpMap?.dispose(); this.material.dispose() }
}

/** Breaks words over lines of a sensible length for a stone. */
export function wrap(text: string, max: number): string[] {
  const out: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const last = out[out.length - 1]
    if (last !== undefined && (last + ' ' + word).length <= max) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}
