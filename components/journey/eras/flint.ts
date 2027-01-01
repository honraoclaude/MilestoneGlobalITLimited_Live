import { hm, rng, type Era } from './types'

const aurochs = 'M20 78C30 60 48 52 66 54C80 40 108 30 140 38C180 50 220 46 250 62C274 74 278 100 268 122L274 186L258 186L250 142C244 134 236 132 228 136L234 188L218 188L208 140C180 152 142 152 118 138L112 188L98 188L95 138L82 186L70 184L77 126C66 116 62 104 58 96C46 102 30 96 20 78Z'
const horse = 'M14 70C24 54 40 44 56 30C62 22 70 20 78 26C90 36 104 48 124 50C160 58 196 46 224 56C244 62 250 84 244 104L256 180L246 181L232 124C226 118 220 118 214 122L214 182L203 182L198 124C170 134 136 132 114 122L108 180L97 180L98 120L82 176L72 173L84 112C72 100 68 86 66 74C52 84 30 88 14 70Z'
const deer = 'M30 66C40 54 52 50 64 48C72 52 80 66 94 72C124 78 156 68 182 78C198 84 202 98 198 112L208 180L199 181L188 126L184 180L175 180L172 126C150 134 124 132 106 124L102 180L93 180L94 120L82 178L73 177L82 108C72 98 68 84 62 74C52 80 38 78 30 66Z'

export const era: Era = {
  height(c) {
    // flake scars: each seed is a shallow tilted dish
    const rand = rng(77), N = 300
    const seeds = Array.from({ length: 46 }, () => {
      const a = rand() * 6.283, r = Math.sqrt(rand()) * 1.35
      const x = Math.cos(a) * r * 0.75, y = Math.sin(a) * r
      return { x, y, tx: x * 0.55 + (rand() - 0.5) * 0.9, ty: y * 0.35 + (rand() - 0.5) * 0.9, h: rand() * 0.25 }
    })
    const img = new ImageData(N, N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N - 0.5) * 2.7, y = (j / N - 0.5) * 2.7
      let best = 9, s = seeds[0]
      for (const q of seeds) {
        const d = (q.x - x) ** 2 + (q.y - y) ** 2
        if (d < best) { best = d; s = q }
      }
      const v = 0.5 + s.h - 0.12 - (x - s.x) * s.tx - (y - s.y) * s.ty + Math.sin(Math.sqrt(best) * 60) * 0.008
      const k = (j * N + i) * 4
      img.data[k] = Math.max(0, Math.min(255, v * 255))
      img.data[k + 3] = 255
    }
    const tmp = document.createElement('canvas')
    tmp.width = tmp.height = N
    tmp.getContext('2d')!.putImageData(img, 0, 0)
    c.imageSmoothingQuality = 'high'
    c.drawImage(tmp, -1.35, -1.35, 2.7, 2.7)
  },
  // red: ochre pigment, green: charcoal, blue: pale pigment
  art(c, w, h, a) {
    const wide = w > h, u = Math.min(w, h * 1.5) / 1000
    c.globalCompositeOperation = 'lighter'
    const beast = (d: string, x: number, y: number, s: number, col: string, flip = 1, extra?: () => void) => {
      c.save()
      c.translate(x, y)
      c.scale(s * flip, s)
      c.fillStyle = col
      c.fill(new Path2D(d))
      c.strokeStyle = '#0c0'
      c.lineWidth = 5
      c.lineJoin = c.lineCap = 'round'
      c.stroke(new Path2D(d))
      extra?.()
      c.restore()
    }
    const horns = () => { c.lineWidth = 6; c.stroke(new Path2D('M60 54C50 40 38 34 22 38M70 50C68 34 58 22 42 20')) }
    const antlers = () => { c.lineWidth = 4; c.stroke(new Path2D('M60 48C58 30 44 20 28 16M58 36L40 36M52 26L48 8M66 48C72 32 72 18 62 2M70 30L86 18M71 22L60 16')) }
    const mane = () => { c.lineWidth = 9; c.stroke(new Path2D('M70 22C84 30 96 44 112 48')) }
    if (wide) {
      beast(aurochs, a.x - 480 * u, a.y - 330 * u, 1.35 * u, '#b00', 1, horns)
      beast(horse, a.x + 440 * u, a.y - 300 * u, 1.15 * u, '#800', -1, mane)
      beast(deer, a.x + 110 * u, a.y + 120 * u, 0.95 * u, '#a00', 1, antlers)
      beast(horse, a.x - 400 * u, a.y + 130 * u, 0.85 * u, '#700', 1, mane)
      beast(deer, w * 0.06, h * 0.72, 0.7 * u, '#500', 1, antlers)
    } else {
      beast(aurochs, w * 0.02, a.y - h * 0.2, 0.9 * u, '#b00', 1, horns)
      beast(horse, w * 0.99, a.y - h * 0.19, 0.8 * u, '#800', -1, mane)
      beast(deer, w * 0.66, a.y + h * 0.1, 0.8 * u, '#a00', 1, antlers)
      beast(horse, w * 0.01, a.y + h * 0.1, 0.8 * u, '#700', 1, mane)
    }
    // dots and a tally, marks that really do turn up next to cave animals
    c.fillStyle = '#c00'
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(a.x + (wide ? 250 : 30) * u + i * 25 * u, a.y - (wide ? 350 : 330) * u + Math.sin(i) * 5 * u, 7.5 * u, 0, 7); c.fill() }
    c.strokeStyle = '#00c'
    c.lineWidth = 7 * u
    c.lineCap = 'round'
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(a.x + (300 + i * 20) * u, a.y + 40 * u); c.lineTo(a.x + (304 + i * 20) * u, a.y + 82 * u); c.stroke() }
  },
  bg: /* glsl */ `
  float flint_light(vec2 p){
    float fl=.9+.1*noise(vec2(uTime*3.2,1.))+.05*sin(uTime*7.3);
    float d=length((p-uStoneP)*vec2(.8,1.)-vec2(0.,-.18));
    float fire=(.62+.62*uFire)*fl/(1.+d*d*(5.2-2.9*uFire));
    return fire+uSpark*1.25/(1.+d*d*2.2);
  }
  vec3 flint_bg(vec2 uv,vec2 p,sampler2D art){
    float a=fbm(p*2.3+3.), b=fbm(p*7.+a*3.), g=noise(p*130.);
    float ridge=fbm(p*2.3+vec2(.03,.05)+3.)-a;
    vec3 rock=mix(vec3(.33,.2,.12),vec3(.75,.5,.27),a*.75+b*.4);
    rock*=1.+ridge*5.;
    rock*=.9+.16*g;
    vec3 k=texture2D(art,uv+(vec2(noise(p*26.),noise(p*26.+9.))-.5)*.004).rgb;
    float wear=.25+b*.55+g*.3;
    rock=mix(rock,vec3(.58,.19,.07),smoothstep(wear*.5,wear*.5+.3,k.r)*.85);
    rock=mix(rock,vec3(.07,.05,.045),smoothstep(wear*.7,wear*.7+.3,k.g)*.9);
    rock=mix(rock,vec3(.95,.88,.74),smoothstep(wear*.6,wear*.6+.3,k.b)*.9);
    float l=flint_light(p); l=mix(l,min(l,.5)*.8,quiet(uv));
    return rock*l*vec3(1.18,.96,.72)+vec3(.11,.075,.055)*(.5+a*.5);
  }`,
  st: /* glsl */ `
  vec3 flint_st(vec3 n,vec3 o,vec4 h,float front){
    float grain=noise(o.xy*9.+o.z*5.), fine=noise(gl_FragCoord.xy*.45/uDpr);
    float d=dot(n,normalize(vec3(-.55,.5,.68)))+(grain-.5)*.34+(fine-.5)*.16;
    vec3 c=mix(vec3(.17,.11,.085),vec3(.5,.29,.13),smoothstep(.02,.2,d));
    c=mix(c,vec3(.8,.53,.2),smoothstep(.4,.52,d));
    c=mix(c,vec3(.97,.87,.68),smoothstep(.74,.86,d));
    float rim=1.-abs(n.z);
    c=mix(c,vec3(.96,.72,.4),smoothstep(.62,.95,rim)*.55);
    return c*(.66+.28*uFire+.9*uSpark+.05*sin(uTime*7.3));
  }`,
  bump: 1.5,
}
