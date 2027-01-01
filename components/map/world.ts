import * as THREE from 'three'
import type { Place } from '@/lib/geo/place'
import { mapArea } from '@/lib/geo/project'
import { METRES, SIDE, type Land } from './land'
import { Face, noise, seeded, stoneGeometry, wrap, type Line } from './stone'

export type View = 'map' | 'old' | 'new' | 'road' | 'mile1' | 'mile2' | 'mile3'
/** The part of the canvas that is not behind the panel, in CSS pixels. */
export type Free = { left: number; top: number; right: number; bottom: number }
export type World = ReturnType<typeof createWorld>

const KM = 0.01 // map scene units in a kilometre
const night = new THREE.Color('#0F1B40')
const LONDON = [130, 280]

const waves = /* glsl */ `
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`

export function createWorld(canvas: HTMLCanvasElement, opt: {
  lights: Uint16Array; map: ImageBitmap; still: boolean; small: boolean; family: string
  onReady: () => void; onTooSlow: () => boolean
}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  let ratio = Math.min(devicePixelRatio, opt.small ? 1.5 : 1.75)
  renderer.setPixelRatio(ratio)
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.NoToneMapping
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 420)

  /* ── The whole country at night ── */
  const sky = new THREE.Scene()
  const mapTex = new THREE.Texture(opt.map)
  mapTex.flipY = false; mapTex.minFilter = THREE.LinearFilter; mapTex.generateMipmaps = false; mapTex.needsUpdate = true
  const shared = { map: { value: mapTex }, time: { value: 0 }, reveal: { value: opt.still ? 2000 : 0 }, px: { value: ratio }, near: { value: 0 } }
  const MW = mapArea.width * KM, MH = mapArea.height * KM
  const mapGeo = new THREE.PlaneGeometry(MW, MH, opt.small ? 260 : 400, opt.small ? 420 : 645).rotateX(-Math.PI / 2)
  mapGeo.translate((mapArea.left + mapArea.width / 2) * KM, 0, -(mapArea.top - mapArea.height / 2) * KM)
  const mapMat = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = vec2(uv.x, 1. - uv.y); float h = texture2D(map, vUv).r; vec3 p = position; p.y += h * h * .24; vW = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float near; varying vec2 vUv; varying vec3 vW;
      ${waves}
      float H(vec2 u){ float h = texture2D(map, u).r; return h * h * 1400.; }
      void main(){
        vec3 t = texture2D(map, vUv).rgb; vec2 e = vec2(1. / ${mapArea.width}., 1. / ${mapArea.height}.);
        float h = t.r * t.r * 1400.;
        float land = smoothstep(.42, .58, t.g);
        vec3 n = normalize(vec3(H(vUv - vec2(e.x, 0.)) - H(vUv + vec2(e.x, 0.)), 150., H(vUv - vec2(0., e.y)) - H(vUv + vec2(0., e.y))));
        float moon = clamp(dot(n, normalize(vec3(-.75, .62, -.35))), 0., 1.);
        vec3 col = mix(vec3(.15, .225, .47), vec3(.34, .38, .62), smoothstep(0., 700., h));
        col *= .42 + moon * 1.05;
        float w = fwidth(h / 100.); float c = abs(fract(h / 100. - .5) - .5) / max(w, 1e-4);
        col += (1. - smoothstep(0., 1.2, c)) * vec3(.07, .09, .15) * (1. - smoothstep(.35, .9, w)) * step(20., h);
        col = mix(col, vec3(.085, .125, .27), step(.5, t.b) * .999);
        // sea, with the ruled waterlines engravers drew around a coast
        float d = t.b * 63.; float gap = 2.2 + d * .055; float l = abs(fract(d / 5.5) - .5) * 5.5;
        vec3 sea = vec3(.0588, .1059, .251);
        sea += (1. - smoothstep(.0, .55, l)) * vec3(.07, .11, .2) * (1. - smoothstep(4., 46., d)) * step(.4, d);
        float coast = (1. - smoothstep(0., .5, abs(t.g - .5)));
        vec3 outc = mix(sea, col, land) + coast * vec3(.2, .25, .4) * .8 * (1. - step(.5, t.b) * .7);
        // fade the edges of the sheet into the night
        float f = smoothstep(0., .1, vUv.x) * smoothstep(0., .1, 1. - vUv.x) * smoothstep(0., .03, vUv.y) * smoothstep(0., .05, 1. - vUv.y);
        gl_FragColor = vec4(mix(vec3(.0588, .1059, .251), outc, f), 1.);
      }`,
  })
  sky.add(new THREE.Mesh(mapGeo, mapMat))

  const lightMat = (colour: string, size: number) => new THREE.ShaderMaterial({
    uniforms: { ...shared, tint: { value: new THREE.Color(colour).convertLinearToSRGB() }, size: { value: size } },
    transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */ `
      uniform sampler2D map; uniform float time, reveal, px, size; attribute vec2 km; varying float vA;
      void main(){
        float h = texture2D(map, vec2((km.x - ${mapArea.left}.) / ${mapArea.width}., (${mapArea.top}. - km.y) / ${mapArea.height}.)).r;
        vec4 mv = modelViewMatrix * vec4(km.x * ${KM}, h * h * .24 + .004, -km.y * ${KM}, 1.);
        float d = distance(km, vec2(${LONDON[0]}., ${LONDON[1]}.)); float seed = fract(sin(dot(km, vec2(12.9898, 78.233))) * 43758.5453);
        float on = smoothstep(0., 60., reveal - d - seed * 90.);
        float flash = on * (1. - smoothstep(60., 260., reveal - d - seed * 90.));
        vA = on * (.62 + .38 * sin(time * (.5 + seed) + seed * 40.)) + flash;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = px * size * (1. + flash * 1.2) * clamp(18. / -mv.z, .75, 7.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint; varying float vA;
      void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 5.) * .5 + smoothstep(.42, .12, r); gl_FragColor = vec4(tint * (1. + .25 * a), clamp(a * vA, 0., 1.)); }`,
  })
  const pointsAt = (km: Float32Array) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((km.length / 2) * 3), 3))
    g.setAttribute('km', new THREE.BufferAttribute(km, 2))
    return g
  }
  const km = new Float32Array(opt.lights.length)
  for (let i = 0; i < km.length; i += 2) { km[i] = opt.lights[i] / 80 + mapArea.left; km[i + 1] = opt.lights[i + 1] / 40 }
  const old = new THREE.Points(pointsAt(km), lightMat('#FFB940', opt.small ? 3 : 3.6))
  old.frustumCulled = false
  sky.add(old)
  const fresh = new THREE.Points(pointsAt(new Float32Array(0)), lightMat('#FFF7B8', opt.small ? 13 : 16))
  const mine = new THREE.Points(pointsAt(new Float32Array(0)), lightMat('#FFFFFF', opt.small ? 26 : 34))
  for (const p of [fresh, mine]) { p.frustumCulled = false; p.visible = false; sky.add(p) }

  /* ── The ground, at first light ── */
  const field = new THREE.Scene()
  const mist = new THREE.Color('#CFD8EA')
  field.fog = new THREE.Fog(mist, 45, 124)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: shared,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `varying vec3 vP; uniform float time; ${waves}
      void main(){ float y = max(vP.y, 0.); vec3 c = mix(vec3(.81,.847,.918), vec3(.99,.83,.70), smoothstep(0., .035, y) * (1. - smoothstep(.05, .2, y)) * .85);
        c = mix(c, vec3(.33,.51,.80), smoothstep(.06, .62, y));
        float k = fbm(vP.xz / (y + .16) * 1.5 + time * .006); c = mix(c, vec3(1., .94, .9), smoothstep(.52, .8, k) * smoothstep(.02, .2, y) * .75);
        gl_FragColor = vec4(c, 1.); }`,
  }))
  field.add(dome)
  field.add(new THREE.HemisphereLight('#C9DBFF', '#7C8A58', 1.5))
  const sun = new THREE.DirectionalLight('#FFD9A8', 3.1)
  sun.position.set(-7, 6.5, 6.5); sun.castShadow = true
  sun.shadow.mapSize.set(opt.small ? 1024 : 2048, opt.small ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -5, right: 7, top: 5, bottom: -5, near: 1, far: 26 })
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5
  field.add(sun)

  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  groundMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${waves}`).replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float r0 = length(vAt.xz);
      diffuseColor.rgb *= .78 + .44 * fbm(vAt.xz * .55) ;
      diffuseColor.rgb *= mix(.72 + .5 * vn(vAt.xz * 26.), 1., smoothstep(6., 22., r0));
      // contour lines every 10 metres, heavier every 50, as on a walker's map
      float m = vAt.y / ${(2.1 / METRES).toFixed(5)};
      float fw = fwidth(m / 10.); float a = abs(fract(m / 10. - .5) - .5) / max(fw, 1e-4);
      float fw5 = fwidth(m / 50.); float b = abs(fract(m / 50. - .5) - .5) / max(fw5, 1e-4);
      float ln = (1. - smoothstep(.4, 1.3, a)) * (1. - smoothstep(.25, .6, fw)) * .55 + (1. - smoothstep(.8, 2., b)) * (1. - smoothstep(.25, .6, fw5)) * .7;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .24, .09), clamp(ln, 0., .6) * smoothstep(8., 20., r0));`)
  }
  let ground: THREE.Mesh | null = null
  let lanterns: THREE.Points | null = null
  let roadMesh: THREE.Mesh | null = null
  let land: Land | null = null

  const grassN = opt.small ? 5000 : 14000
  const blade = new THREE.BufferGeometry()
  {
    const v: number[] = [], r = seeded(5)
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, x = (r() - 0.5) * 0.14, z = (r() - 0.5) * 0.14, h = 0.05 + r() * 0.085, w = 0.0042, lx = (r() - 0.5) * 0.09, lz = (r() - 0.5) * 0.09
      v.push(x - Math.cos(a) * w, -0.01, z - Math.sin(a) * w, x + Math.cos(a) * w, -0.01, z + Math.sin(a) * w, x + lx, h, z + lz)
    }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
    blade.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  }
  const grassMat = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide })
  grassMat.onBeforeCompile = (s) => {
    s.uniforms.time = shared.time
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 at = instanceMatrix[3].xz; transformed.xz += sin(time * 1.5 + at.x * 1.3 + at.y) * .22 * position.y;')
  }
  grassMat.onBeforeCompile = ((first) => (sh: Parameters<typeof first>[0], r: THREE.WebGLRenderer) => { first(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') })(grassMat.onBeforeCompile) // light both sides alike
  const grass = new THREE.InstancedMesh(blade, grassMat, grassN)
  grass.receiveShadow = true; grass.frustumCulled = false
  field.add(grass)

  const OLD_AT = new THREE.Vector3(-1.12, 0, -0.15), NEW_AT = new THREE.Vector3(0.95, 0, 0.1)
  const oldFace = new Face(1.3 / 0.82, { base: '#A9ABA6', letters: '#23241F', old: true }, opt.family, 11)
  const newFace = new Face(1.62 / 0.98, { base: '#F2F4F1', letters: '#12151D', old: false }, opt.family, 29)
  const solid = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o }
  const oldStone = solid(stoneGeometry(0.82, 1.3, 0.34, 0.032, 3), oldFace.material)
  const newStone = solid(stoneGeometry(0.98, 1.62, 0.36, 0.007, 8), newFace.material)
  oldStone.position.copy(OLD_AT); oldStone.rotation.set(-0.05, 0.2, 0.055)
  newStone.position.copy(NEW_AT); newStone.rotation.y = -0.14
  field.add(oldStone, newStone)

  // Soil thrown up as a stone breaks through
  const clodN = 90, clods = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: '#4A3826', roughness: 1 }), clodN)
  clods.castShadow = true; clods.frustumCulled = false; clods.count = 0
  field.add(clods)
  const clod = Array.from({ length: clodN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1 }))
  const rnd = seeded(77), dummy = new THREE.Object3D()
  let clodAge = Infinity
  const burst = (at: THREE.Vector3, w: number) => {
    clodAge = 0; clods.count = clodN
    for (const c of clod) {
      const a = rnd() * 6.283
      c.p.set(at.x + Math.cos(a) * w * 0.55, 0, at.z + Math.sin(a) * 0.24)
      c.v.set(Math.cos(a) * (0.3 + rnd() * 0.7), 0.8 + rnd() * 2, Math.sin(a) * (0.3 + rnd() * 0.8)); c.s = 0.4 + rnd() * rnd() * 1.6
    }
  }

  // Dust from the chisel
  const dustN = 70, dustGeo = new THREE.BufferGeometry(), dustPos = new Float32Array(dustN * 3), dustVel = new Float32Array(dustN * 3)
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.022, transparent: true, depthWrite: false }))
  dust.frustumCulled = false; dust.visible = false
  field.add(dust)
  let dustAge = Infinity
  const puff = () => {
    dustAge = 0; dust.visible = true
    for (let i = 0; i < dustN; i++) {
      dustPos.set([NEW_AT.x + (rnd() - 0.5) * 0.7, 0.85 + rnd() * 0.35, NEW_AT.z + 0.2], i * 3)
      dustVel.set([(rnd() - 0.5) * 0.5, rnd() * 0.4, 0.15 + rnd() * 0.4], i * 3)
    }
  }

  /* ── The road and its three markers ── */
  const roadU = { cut: { value: 0 }, time: shared.time }
  const roadMat = new THREE.ShaderMaterial({
    uniforms: { ...roadU, fogColor: { value: mist.clone().convertLinearToSRGB() } }, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: /* glsl */ `uniform float cut, time; uniform vec3 fogColor; varying vec2 vUv; varying float vD;
      void main(){ if (vUv.y > cut) discard; float e = abs(vUv.x - .5) * 2.;
        vec3 c = mix(vec3(.97, .96, .93), vec3(1., .835, 0.), smoothstep(.66, .74, e));
        float head = 1. - smoothstep(0., .06, cut - vUv.y); c = mix(c, vec3(1., .95, .6), head * step(cut, .995));
        c += .12 * exp(-40. * abs(fract(vUv.y * 2. - time * .12) - .5));
        gl_FragColor = vec4(mix(c, fogColor, smoothstep(45., 124., vD) * .7), 1. - smoothstep(.95, 1., e) * .6); }`,
  })
  const miles = [0.2, 0.43, 0.68]
  const mileScale = [1.15, 2.1, 3.7]
  const mileFaces = miles.map((_, i) => new Face(1.3 / 0.9, { base: '#F2F4F1', letters: '#12151D', old: false }, opt.family, 40 + i))
  const mileGeo = stoneGeometry(0.9, 1.3, 0.34, 0.008, 21)
  const mileStones = mileFaces.map((f, i) => {
    f.write([{ text: String(i + 1), size: 430 }, { text: i ? 'MILES' : 'MILE', size: 120, gap: 20 }], 0.1)
    const m = solid(mileGeo, f.material); m.castShadow = false; m.scale.setScalar(0.0001); m.visible = false; field.add(m); return m
  })
  const mileAt = miles.map(() => new THREE.Vector3())

  function buildLand(p: Place, l: Land) {
    land = l
    for (const o of [ground, lanterns, roadMesh]) if (o) { field.remove(o); o.geometry.dispose() }
    const g = new THREE.PlaneGeometry(SIDE, SIDE, l.cells, l.cells).rotateX(-Math.PI / 2)
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3)
    const meadow = new THREE.Color('#87A04F'), pasture = new THREE.Color('#9DB069'), heather = new THREE.Color('#8C7A9C'), scree = new THREE.Color('#A39C97'), water = new THREE.Color('#7FA6CF'), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) pos.setY(i, l.heights[i])
    g.computeVertexNormals()
    const base = p.lat > 54 ? 210 : 290
    for (let i = 0; i < pos.count; i++) {
      const m = (l.heights[i] / 2.1) * METRES, x = pos.getX(i), z = pos.getZ(i)
      c.lerpColors(meadow, pasture, noise(x * 0.09, 1, z * 0.09) * 0.5 + 0.5)
      c.lerp(heather, THREE.MathUtils.smoothstep(m + noise(x * 0.2, 4, z * 0.2) * 40, base * 0.45, base))
      c.lerp(scree, THREE.MathUtils.smoothstep(1 - g.attributes.normal.getY(i), 0.3, 0.6) * 0.6)
      if (l.water[i]) c.copy(water)
      c.toArray(col, i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    ground = new THREE.Mesh(g, groundMat); ground.receiveShadow = true
    field.add(ground)

    const sin = Math.sin(l.turn), cos = Math.cos(l.turn), lp: number[] = []
    for (const [e, n] of p.around) {
      const x = ((e * cos - n * sin) * 1000) / METRES, z = (-(e * sin + n * cos) * 1000) / METRES
      if (Math.hypot(x, z) > 14 && Math.abs(x) < SIDE / 2 && Math.abs(z) < SIDE / 2) lp.push(x, l.at(x, z) + 0.7, z)
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3))
    lanterns = new THREE.Points(lg, new THREE.PointsMaterial({ color: '#FFB52E', size: 1.5, map: glow, transparent: true, depthWrite: false, fog: false }))
    field.add(lanterns)

    // The road heads for the hills, swinging from side to side
    const way = new THREE.CatmullRomCurve3([[2.5, 7], [2.35, 2], [2.9, -4], [1.2, -13], [-5.5, -24], [-3, -38], [7, -53], [4, -74], [-8, -98]].map(([x, z]) => new THREE.Vector3(x, 0, z)))
    const N = 420, rp: number[] = [], uv: number[] = [], ix: number[] = []
    const at = new THREE.Vector3(), t = new THREE.Vector3()
    for (let i = 0; i <= N; i++) {
      way.getPointAt(i / N, at); way.getTangentAt(i / N, t)
      const wide = 0.42 + (i / N) * 1.5
      for (const s of [-1, 1]) {
        const x = at.x - t.z * s * wide, z = at.z + t.x * s * wide
        rp.push(x, Math.max(l.at(x, z), l.at(at.x, at.z)) + 0.02 + (i / N) * 0.3, z); uv.push(s * 0.5 + 0.5, i / N)
      }
      if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k) }
    }
    const rg = new THREE.BufferGeometry()
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(ix)
    roadMesh = new THREE.Mesh(rg, roadMat); field.add(roadMesh)
    miles.forEach((u, i) => {
      way.getPointAt(u, at); way.getTangentAt(u, t)
      const off = 0.42 + u * 1.5 + 0.75 * mileScale[i]
      mileAt[i].set(at.x - t.z * off, 0, at.z + t.x * off)
      mileAt[i].y = l.at(mileAt[i].x, mileAt[i].z) - 0.04
      mileStones[i].position.copy(mileAt[i]); mileStones[i].rotation.y = -mileAt[i].x * 0.02
    })

    const near = way.getSpacedPoints(160), gc = new THREE.Color(), straw = new THREE.Color('#C9C77E'), r = seeded(9)
    let placed = 0
    for (let tries = 0; placed < grassN && tries < grassN * 4; tries++) {
      const a = r() * 6.283, d = 0.3 + Math.pow(r(), 0.72) * 19, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.05 - 3
      if (z > 5.5 || near.some((q) => Math.hypot(q.x - x, q.z - z) < 0.56 + q.z * -0.014)) continue
      if (Math.hypot((x - OLD_AT.x) / 0.5, (z - OLD_AT.z) / 0.22) < 1 || Math.hypot((x - NEW_AT.x) / 0.6, (z - NEW_AT.z) / 0.24) < 1) continue
      dummy.position.set(x, l.at(x, z), z); dummy.rotation.set(0, r() * 6.283, 0); dummy.scale.setScalar(0.65 + r() * 0.9 + d * 0.03); dummy.updateMatrix()
      grass.setMatrixAt(placed, dummy.matrix)
      grass.setColorAt(placed++, gc.set('#7E9C48').lerp(straw, r() * 0.7))
    }
    grass.count = placed; grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1)
  }
  const glow = (() => {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), k = c.getContext('2d')!, g = k.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    k.fillStyle = g; k.fillRect(0, 0, 64, 64)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  })()

  /* ── Clouds, drawn over everything while the camera passes through them ── */
  const cloudU = { cover: { value: 0 }, zoom: { value: 1 }, aspect: { value: 1 }, dawn: { value: 0 } }
  const veil = new THREE.Scene(), veilCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  veil.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `uniform float cover, zoom, aspect, dawn; varying vec2 vUv; ${waves}
      void main(){ vec2 p = vUv * vec2(aspect, 1.); float k = 0.; 
        for (int i = 0; i < 3; i++) { float f = fract(zoom + float(i) / 3.); float s = mix(2.6, .5, f); k += fbm(p * s + float(i) * 11.3) * sin(f * 3.1416) * .82; }
        float a = smoothstep(1.02 - cover * 1.05, 1.42 - cover * 1.25, k + cover * .22);
        vec3 c = mix(vec3(.30, .38, .62), vec3(.90, .92, .97), dawn) * (.82 + .3 * k);
        gl_FragColor = vec4(c, a); }`,
  })))

  /* ── Camera ── */
  let view: View = 'map', where: 'sky' | 'field' = 'sky'
  let free: Free = { left: 0, top: 0, right: 1, bottom: 1 }, W = 1, H = 1
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), shift = new THREE.Vector2()
  const wantEye = new THREE.Vector3(), wantAim = new THREE.Vector3(), wantShift = new THREE.Vector2()
  const TAN = Math.tan((35 * Math.PI) / 360)
  const dirs = new THREE.Vector3()

  /** Places the camera so a box of the given size fills the free part of the canvas. */
  function frame(target: THREE.Vector3, up: number, side: number, w: number, h: number) {
    const fw = Math.max(40, free.right - free.left), fh = Math.max(40, free.bottom - free.top)
    const dist = Math.max((h * H) / fh, (w * H) / fw) / (2 * TAN)
    dirs.set(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up))
    wantAim.copy(target); wantEye.copy(target).addScaledVector(dirs, dist)
    wantShift.set(W / 2 - (free.left + free.right) / 2, H / 2 - (free.top + free.bottom) / 2)
  }
  const tmp = new THREE.Vector3()
  function aimAt(v: View) {
    if (v === 'map') return frame(tmp.set(0.1, 0, -6.75), 1.02, 0, 6.9, 10.9)
    if (v === 'old') return frame(tmp.set(-1.0, 0.72, 0), 0.07, -0.12, 2.1, 1.95)
    if (v === 'new') return frame(tmp.set(-0.05, 0.82, 0), 0.065, 0.1, 3.5, 2.1)
    if (v === 'road') return frame(tmp.set(0.4, 1 + mileAt[2].y * 0.45, -9), 0.17, 0.1, 9, 8 + Math.abs(mileAt[2].y) * 0.55)
    const i = +v.slice(4) - 1, s = mileScale[i]
    frame(tmp.set(mileAt[i].x + 0.5 * s, mileAt[i].y + 0.72 * s, mileAt[i].z), 0.16, 0.16, 2.9 * s, 2.3 * s)
  }
  function snap() { eye.copy(wantEye); aim.copy(wantAim); shift.copy(wantShift) }

  /* ── Flights between the map and the ground ── */
  type Flight = { t: number; down: boolean; from: THREE.Vector3; over: THREE.Vector3; swapped: boolean; done: () => void; swap: () => void }
  let flight: Flight | null = null
  let rise: { stone: THREE.Mesh; t: number; h: number } | null = null
  let oldUp = false, newUp = false, roadOn = false, clock = 0, raf = 0, last = 0, shown = true, lost = false
  const bury = (s: THREE.Mesh, h: number) => { s.position.y = -h * 1.06; s.visible = false }
  bury(oldStone, 1.3); bury(newStone, 1.62)
  const OUT = new THREE.Vector3(0, 30, 26)

  function raise(stone: THREE.Mesh, h: number) {
    stone.visible = true
    if (opt.still) { stone.position.y = -0.03; renderer.shadowMap.needsUpdate = true; return }
    rise = { stone, t: 0, h }
    burst(stone.position, h * 0.6)
  }

  function step(dt: number) {
    clock += dt; shared.time.value = opt.still ? 0 : clock
    if (shared.reveal.value < 1400) shared.reveal.value += dt * 430
    if (flight) {
      const f = flight; f.t += dt
      const swapAt = f.down ? 2.5 : 1.1, end = f.down ? 5.6 : 2.6
      cloudU.zoom.value += dt * (f.down ? 0.5 : -0.35)
      cloudU.cover.value = f.t < swapAt ? THREE.MathUtils.smoothstep(f.t, f.down ? 0.9 : 0.1, swapAt - 0.1) : 1 - THREE.MathUtils.smoothstep(f.t, swapAt + 0.1, swapAt + 1.5)
      cloudU.dawn.value = THREE.MathUtils.smoothstep(f.t, swapAt - 0.9, swapAt + 0.1) * (f.down ? 1 : -1) + (f.down ? 0 : 1)
      if (!f.swapped && f.t >= swapAt) { f.swapped = true; f.swap(); aimAt(view); if (f.down) { eye.copy(wantEye).add(OUT); aim.copy(wantAim); shift.copy(wantShift) } else snap() }
      if (f.down && !f.swapped) {
        const k = Math.pow(Math.min(1, f.t / swapAt), 2.1)
        aim.lerp(f.over, Math.min(1, dt * 3.2))
        eye.copy(f.from).lerp(tmp.copy(f.over).add(dirs.set(0, 0.55, 0.3)), k)
      } else if (f.down) {
        const k = 1 - Math.pow(1 - Math.min(1, (f.t - swapAt) / (end - swapAt)), 3.2)
        aimAt(view); aim.copy(wantAim); shift.copy(wantShift); eye.copy(wantEye).addScaledVector(OUT, 1 - k)
      }
      if (f.t >= end) { flight = null; cloudU.cover.value = 0; f.done() }
    } else {
      aimAt(view)
      if (opt.still) snap()
      else {
        const k = 1 - Math.exp(-dt * (view === 'map' ? 1.6 : 2.3))
        eye.lerp(wantEye, k); aim.lerp(wantAim, k); shift.lerp(wantShift, k)
        if (land && where === 'field') eye.y = Math.max(eye.y, land.at(eye.x, eye.z) + 0.35)
      }
    }
    if (rise) {
      rise.t += dt
      const k = Math.min(1, rise.t / 1.9), up = 1 - Math.pow(1 - k, 2.4)
      rise.stone.position.y = -rise.h * 1.06 * (1 - up) - 0.03 * up
      const base = rise.stone === oldStone ? OLD_AT.x : NEW_AT.x
      rise.stone.position.x = base + Math.sin(rise.t * 61) * 0.006 * (1 - k)
      renderer.shadowMap.needsUpdate = true
      if (k >= 1) rise = null
    }
    if (clodAge < 3) {
      clodAge += dt
      clod.forEach((c, i) => {
        if (c.p.y >= 0) { c.v.y -= 5.5 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < 0.012 && c.v.y < 0) { c.p.y = 0.012; c.v.set(0, 0, 0) } }
        dummy.position.copy(c.p); dummy.rotation.set(i, clodAge * 3 * (c.v.y ? 1 : 0) + i, 0); dummy.scale.setScalar(c.s); dummy.updateMatrix(); clods.setMatrixAt(i, dummy.matrix)
      })
      clods.instanceMatrix.needsUpdate = true; renderer.shadowMap.needsUpdate = true
    }
    if (dustAge < 1.2) {
      dustAge += dt
      for (let i = 0; i < dustN * 3; i++) { dustPos[i] += dustVel[i] * dt; if (i % 3 === 1) dustVel[i] -= 1.1 * dt }
      dustGeo.attributes.position.needsUpdate = true
      ;(dust.material as THREE.PointsMaterial).opacity = 1 - dustAge / 1.2
    } else dust.visible = false
    const go = roadOn ? 1 : 0
    roadU.cut.value = opt.still ? go : roadU.cut.value + Math.sign(go - roadU.cut.value) * Math.min(Math.abs(go - roadU.cut.value), dt * (go ? 0.36 : 3))
    if (roadMesh) roadMesh.visible = roadU.cut.value > 0.002
    mileStones.forEach((m, i) => {
      const k = THREE.MathUtils.clamp((roadU.cut.value - miles[i]) / 0.1, 0, 1)
      m.visible = k > 0; m.scale.setScalar(Math.max(0.0001, mileScale[i] * (1 - Math.pow(1 - k, 3))))
    })
  }

  function draw() {
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(aim)
    camera.near = where === 'sky' ? 0.02 : 0.1; camera.aspect = W / H
    camera.setViewOffset(W, H, shift.x, shift.y, W, H) // also updates the projection
    dome.position.copy(eye)
    renderer.setClearColor(where === 'sky' ? night : mist, 1); renderer.clear()
    renderer.render(where === 'sky' ? sky : field, camera)
    if (cloudU.cover.value > 0.001) renderer.render(veil, veilCam)
  }

  // Lower the sharpness, then give up, if this device cannot keep pace
  let frames = 0, spent = 0, lowered = 0
  function watch(ms: number) {
    if (ms > 400) return
    frames++; spent += ms
    if (frames < 45) return
    const mean = spent / frames; frames = spent = 0
    if (mean > 30 && lowered < 2) { lowered++; ratio = Math.max(0.8, ratio * 0.72); renderer.setPixelRatio(ratio); shared.px.value = ratio; renderer.setSize(W, H, false) }
    else if (mean > 110 && lowered >= 2 && opt.onTooSlow()) return
  }
  function loop(now: number) {
    raf = 0
    if (!shown || lost) return
    const ms = last ? now - last : 16
    last = now
    step(Math.min(ms, 60) / 1000); draw(); watch(ms)
    wake()
  }
  function wake() { if (!raf && shown && !lost) raf = requestAnimationFrame(loop) }
  const hide = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else { last = 0; wake() } }
  document.addEventListener('visibilitychange', hide)
  const onLost = (e: Event) => { e.preventDefault(); lost = true; opt.onTooSlow() }
  canvas.addEventListener('webglcontextlost', onLost)

  let started = false
  return {
    resize(w: number, h: number, f: Free) {
      const sized = w !== W || h !== H
      W = w; H = h; free = f
      if (sized) { renderer.setSize(w, h, false); cloudU.aspect.value = w / h }
      if (!started) { started = true; aimAt('map'); snap(); if (!opt.still) eye.multiplyScalar(1.12); renderer.compile(sky, camera); draw(); opt.onReady(); wake() }
    },
    setShown(s: boolean) { if (s !== shown) { shown = s; last = 0; wake() } },
    setView(v: View) { view = v },
    /** Approved new stones, and the visitor's own once they have sent it. */
    setFresh(list: { x: number; y: number }[], own: { x: number; y: number }[]) {
      for (const [p, at] of [[fresh, list], [mine, own]] as const) {
        p.geometry.dispose()
        p.geometry = pointsAt(new Float32Array(at.flatMap((s) => [s.x, s.y])))
        p.visible = at.length > 0
      }
    },
    /** Down through the clouds to a place. Resolves when the camera has landed. */
    dive(p: Place, l: Land) {
      return new Promise<void>((done) => {
        oldUp = newUp = roadOn = false
        const swap = () => {
          where = 'field'; view = 'old'; roadU.cut.value = 0; rise = null
          bury(oldStone, 1.3); bury(newStone, 1.62)
          buildLand(p, l); renderer.shadowMap.needsUpdate = true
        }
        if (opt.still) { swap(); done(); return }
        // From another place on the ground, go straight into cloud
        flight = { t: where === 'sky' ? 0 : 1.6, down: true, from: eye.clone(), over: where === 'sky' ? new THREE.Vector3(p.x * KM, 0.02, -p.y * KM) : aim.clone(), swapped: false, swap, done }
      })
    },
    /** Back up to the whole map. */
    climb() {
      return new Promise<void>((done) => {
        const swap = () => { where = 'sky'; view = 'map' }
        if (where === 'sky') { view = 'map'; done(); return }
        if (opt.still) { swap(); done(); return }
        flight = { t: 0, down: false, from: eye.clone(), over: aim.clone(), swapped: false, swap, done }
      })
    },
    raiseOld(town: string, distance: string) {
      if (oldUp) return
      oldUp = true
      const lines: Line[] = wrap(town.toUpperCase(), 11).slice(0, 3).map((text) => ({ text, size: 116 }))
      oldFace.write([...lines, { text: distance.toUpperCase(), size: 100, gap: 34 }], 0.2)
      raise(oldStone, 1.3)
    },
    raiseNew() { if (!newUp) { newUp = true; raise(newStone, 1.62) } },
    carve(name: string) {
      const lines = wrap(name.toUpperCase(), 12).slice(0, 4)
      const size = [0, 128, 118, 96, 80][lines.length]
      newFace.write([...lines.map((text) => ({ text, size })), { text: 'AI MILESTONE', size: 62, gap: 40 }, { text: '0 MILES', size: 104, gap: 6 }, { text: 'Your journey', size: 48, gap: 30 }, { text: 'starts here', size: 48 }], lines.length > 2 ? 0.13 : 0.19)
      if (name && newUp && !opt.still) puff()
    },
    setRoad(on: boolean) { roadOn = on },
    dispose() {
      cancelAnimationFrame(raf); shown = false
      document.removeEventListener('visibilitychange', hide); canvas.removeEventListener('webglcontextlost', onLost)
      for (const s of [sky, field, veil]) s.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mt = m.material; for (const x of Array.isArray(mt) ? mt : mt ? [mt] : []) x.dispose() })
      for (const f of [oldFace, newFace, ...mileFaces]) f.dispose()
      glow.dispose(); mapTex.dispose(); renderer.dispose()
    },
  }
}
