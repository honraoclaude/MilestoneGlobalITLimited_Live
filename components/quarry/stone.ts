import * as THREE from 'three'

/** Every stone in the quarry uses this one procedural surface, so nothing has to be downloaded. */
type Opts = {
  color: string; dark: string
  /** noise scale; higher is finer */ grain?: number
  /** chisel lines left on cut stone */ tooled?: number
  /** sedimentary bands across quarry walls */ strata?: number
  bump?: number
  rough?: number
  /** which side of the cutting line survives: 1 keeps below it (the rock), -1 keeps above it (the shop) */ keep?: 1 | -1
  flat?: boolean; vertexColors?: boolean; side?: THREE.Side
}

export const cut = { value: 99 } // height of the cutting line, shared by rock and shop

const noise = /* glsl */ `
varying vec3 vP;
uniform float uCut;
float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
// value noise with its slope, so bumps are smooth at any resolution
vec4 nd(vec3 p){ vec3 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), du=6.*f*(1.-f);
  float a=h31(i), b=h31(i+vec3(1,0,0)), c=h31(i+vec3(0,1,0)), d=h31(i+vec3(1,1,0)), e=h31(i+vec3(0,0,1)), g=h31(i+vec3(1,0,1)), h=h31(i+vec3(0,1,1)), k=h31(i+vec3(1,1,1));
  float k1=b-a, k2=c-a, k3=e-a, k4=a-b-c+d, k5=a-c-e+h, k6=a-b-e+g, k7=-a+b+c-d+e-g-h+k;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
    du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z, k2+k5*u.z+k4*u.x+k7*u.z*u.x, k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
float vn(vec3 p){ return nd(p).x; }
vec4 fbm(vec3 p){ vec4 a=nd(p), b=nd(p*2.03+7.), c=nd(p*4.1+3.), d=nd(p*8.3+1.);
  return vec4(a.x*.5+b.x*.27+c.x*.15+d.x*.08, a.yzw*.5+b.yzw*.55+c.yzw*.615+d.yzw*.66); }`

export function stone(o: Opts) {
  const paint = { value: 0 }
  const paintColor = { value: new THREE.Color(o.color) }
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: o.rough ?? 0.92, flatShading: !!o.flat, vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide })
  const f = (n: number) => n.toFixed(3)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCut: cut, uPaint: paint, uPaintColor: paintColor, uA: { value: new THREE.Color(o.color) }, uB: { value: new THREE.Color(o.dark) } })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = transformed;\n#ifdef USE_INSTANCING\nvP += vec3(float(gl_InstanceID)*1.73);\n#endif')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${noise}\nuniform vec3 uA, uB, uPaintColor; uniform float uPaint; vec3 gSlope;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 b4 = fbm(vP*${f((o.grain ?? 1) * 0.55)}), f4 = fbm(vP*${f((o.grain ?? 1) * 5)});
        float big = b4.x, fine = f4.x;
        ${o.keep ? `float edge = (vP.y - uCut - (fbm(vP*1.1).x-.5)*1.5)*${f(o.keep)}; if (edge > 0.) discard;` : ''}
        vec3 st = mix(uB, uA, smoothstep(.3,.68, big*.62+fine*.42));
        ${o.strata ? `float band = vn(vec3(vP.x*.05, vP.y*2.1+big*1.4, vP.z*.05)); st *= mix(1., .84+.26*band, ${f(o.strata)});` : ''}
        st *= .93 + .14*step(.83, vn(vP*${f((o.grain ?? 1) * 17)}));
        gSlope = f4.yzw*${f(0.2 * (o.bump ?? 1))} + b4.yzw*${f(0.12 * (o.bump ?? 1))};
        ${o.tooled ? `gSlope += vec3(1.,.55,.8)*cos((vP.x+vP.y*.55+vP.z*.8)*46.+fine*9.)*${f(0.13 * o.tooled)};` : ''}
        ${o.keep === 1 ? 'st = mix(vec3(.93,.92,.87), st, smoothstep(0., .5, -edge));' : ''}
        diffuseColor.rgb *= mix(st, uPaintColor*(.82+.3*fine), uPaint*smoothstep(.1,.3,fine+uPaint*.35));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 slope = (viewMatrix*vec4(gSlope,0.)).xyz;
        normal = normalize(normal - (slope - normal*dot(slope, normal)));`)
  }
  m.customProgramCacheKey = () => JSON.stringify({ ...o, color: 0, dark: 0 })
  return Object.assign(m, { paint, paintColor })
}
export type Stone = ReturnType<typeof stone>

/** Small repeatable random numbers, so the quarry looks the same on every visit. */
export function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000 }
}

/** A boulder: a rounded block with flat faces sliced off it. */
export function boulder(w: number, h: number, d: number, detail: number, seed: number, cuts = 16) {
  const r = seeded(seed)
  const g = new THREE.BoxGeometry(2, 2, 2, detail, detail, detail)
  const planes = Array.from({ length: cuts }, () => ({ n: new THREE.Vector3(r() - 0.5, r() * 0.9 - 0.25, r() - 0.5).normalize(), at: 0.86 + r() * 0.24 }))
  const p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    v.multiplyScalar(1 / Math.pow(v.x ** 8 + v.y ** 8 + v.z ** 8, 1 / 8))
    for (const c of planes) { const over = v.dot(c.n) - c.at; if (over > 0) v.addScaledVector(c.n, -over) }
    v.addScaledVector(v.clone().normalize(), 0.022 * (Math.sin(v.x * 9 + seed) * Math.cos(v.z * 8) + Math.sin(v.y * 11 + v.x * 4)))
    p.setXYZ(i, (v.x * w) / 2, (v.y * h) / 2, (v.z * d) / 2)
  }
  g.computeVertexNormals()
  return g
}
