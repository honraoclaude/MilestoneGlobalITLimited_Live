import * as THREE from 'three'

const NOISE = /* glsl */ `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.55+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.17; }
`

type Look = {
  color: string; dark: string
  /** Size of the grain. Bigger numbers mean finer grain. */
  grain?: number
  /** Dark flecks, as in granite. 0 to 1. */
  fleck?: number
  /** Long wandering lines, as in marble. 0 to 1. */
  vein?: number
  bump?: number; roughness?: number
}

type Patch = { uniforms?: Record<string, THREE.IUniform>; vertexHead?: string; vertex?: string; fragmentHead?: string; fragment?: string }

/** Solid stone: the pattern runs through the block, so every cut face shows it. */
export function stone({ color, dark, grain = 3, fleck = 0, vein = 0, bump = 0.02, roughness = 0.86 }: Look, patch: Patch = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDark: { value: new THREE.Color(dark) }, uGrain: { value: grain }, uFleck: { value: fleck }, uVein: { value: vein }, uBump: { value: bump } }, patch.uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRock; varying vec3 vRockN;\n${patch.vertexHead ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRock = position; vRockN = normal;\n${patch.vertex ?? ''}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRock; varying vec3 vRockN; uniform vec3 uDark; uniform float uGrain,uFleck,uVein,uBump;\n${NOISE}\n${patch.fragmentHead ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 rp = vRock*uGrain;
        float rTone = fbm(rp), rFine = n3(rp*9.);
        float rVein = pow(1.-abs(2.*fbm(vRock*1.3+vec3(0.,vRock.x*.6,3.))-1.), 14.);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDark, clamp((rTone-.44)*.75,0.,.3) + rFine*.05);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDark, smoothstep(.66,.74,n3(rp*14.))*uFleck);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDark, rVein*uVein);
        ${patch.fragment ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hgt = (rTone*1.5 + rFine*.5)*uBump*(1. - smoothstep(6.,16.,length(vViewPosition))*.5);
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx);
          float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2);
          normal=normalize(abs(det)*normal-g); }`)
  }
  // Materials with different patches must not share one compiled program
  m.customProgramCacheKey = () => (patch.fragment ?? '') + (patch.vertex ?? '')
  return m
}

/** Cheap repeatable randomness, so the same stone looks the same on every visit. */
export function seeded(seed: number) {
  let t = seed
  return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
}

/** Roughens a shape by cutting flat facets off it, the way stone actually breaks. */
export function facet(v: THREE.Vector3, planes: { n: THREE.Vector3; d: number }[]) {
  for (const { n, d } of planes) { const over = v.dot(n) - d; if (over > 0) v.addScaledVector(n, -over * 0.92) }
  return v
}

export function facetPlanes(count: number, reach: THREE.Vector3, seed: number, slack = 0.12) {
  const r = seeded(seed)
  return Array.from({ length: count }, () => {
    const n = new THREE.Vector3(r() * 2 - 1, r() * 1.6 - 0.8, r() * 2 - 1).normalize()
    return { n, d: new THREE.Vector3(n.x * reach.x, n.y * reach.y, n.z * reach.z).length() * (0.9 + r() * slack) }
  })
}

/** A water-worn pebble. */
export function pebble(w: number, h: number, d: number, seed: number, detail = 5, cuts = 7) {
  const g = new THREE.IcosahedronGeometry(1, detail * 4)
  const planes = facetPlanes(cuts, new THREE.Vector3(1, 1, 1), seed, 0.14)
  const p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    facet(v.fromBufferAttribute(p, i), planes)
    p.setXYZ(i, v.x * w, v.y * h, v.z * d)
  }
  g.computeVertexNormals()
  return g
}

export const damp = THREE.MathUtils.damp

/** Draws text or a sketch on a canvas and hands it to the scene as a texture. */
export function canvasTexture(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return { canvas, ctx: canvas.getContext('2d')!, tex }
}

/** The headline font, as a canvas font string. Call once fonts have loaded. */
export const carvedFont = (px: number, weight = 900) =>
  `${weight} ${px}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif'}`

/** Fits text on one line of the given width. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, px: number) {
  ctx.font = carvedFont(px)
  const wide = ctx.measureText(text).width
  if (wide > max) ctx.font = carvedFont(Math.floor((px * max) / wide))
  ctx.fillText(text, x, y)
}
