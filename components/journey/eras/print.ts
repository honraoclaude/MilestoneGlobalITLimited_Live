import { cssFont, hm, type Era } from './types'

export const era: Era = {
  height(c) {
    c.fillStyle = hm(70); c.fillRect(-1.35, -1.35, 2.7, 2.7)
    const raised = hm(215, 0, 1)
    // the border and a mirrored letter: type is cut back to front so it prints the right way round
    c.strokeStyle = raised; c.lineWidth = 0.075
    c.strokeRect(-0.8, -0.8, 1.6, 1.6)
    c.lineWidth = 0.022
    c.strokeRect(-0.7, -0.7, 1.4, 1.4)
    c.fillStyle = raised
    c.save()
    c.scale(-1, 1)
    c.scale(0.01, 0.01)
    c.font = `92px ${cssFont('--font-print')}`
    c.textAlign = 'center'
    c.fillText('M', 0, 22)
    c.restore()
    for (let i = 0; i < 5; i++) c.fillRect(-0.58, 0.36 + i * 0.062, 1.16 - (i % 3) * 0.2, 0.026)
    for (const x of [-0.5, 0, 0.5]) { c.save(); c.translate(x, -0.57); c.rotate(Math.PI / 4); c.fillRect(-0.045, -0.045, 0.09, 0.09); c.restore() }
  },
  // red: ochre plate, green: ink plate
  art(c, w, h, a) {
    const f = cssFont('--font-print'), u = h / 900
    c.globalCompositeOperation = 'lighter'
    const wide = w > h
    const put = (t: string, x: number, y: number, s: number, col: string, r = 0) => {
      c.save(); c.translate(x, y); c.rotate(r); c.font = `${s * u}px ${f}`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0); c.restore()
    }
    const O = '#f00', K = '#0f0'
    if (wide) {
      put('g', a.x + a.r * 1.5, a.y - a.r * 1.25, 620, O, 0.1)
      put('&', a.x - a.r * 1.25, a.y + a.r * 1.3, 430, O, -0.12)
      put('!', a.x + a.r * 1.75, a.y + a.r * 1.0, 420, K, 0.12)
      put('R', a.x - a.r * 0.95, a.y - a.r * 1.5, 230, K, -0.08)
      put('?', a.x + a.r * 0.45, a.y + a.r * 1.62, 210, K, -0.2)
    } else {
      put('g', w * 0.9, a.y - a.r * 0.9, 300, O, 0.1)
      put('&', w * 0.08, a.y + a.r * 1.1, 260, O, -0.12)
      put('!', w * 0.95, a.y + a.r * 1.1, 230, K, 0.12)
      put('R', w * 0.06, a.y - a.r * 1.0, 130, K, -0.08)
    }
    c.fillStyle = K
    c.fillRect(0, h - 15 * u, w, 15 * u)
    c.fillStyle = O
    c.fillRect(0, h - 34 * u, w, 11 * u)
  },
  bg: /* glsl */ `
  vec3 print_bg(vec2 uv,vec2 p,sampler2D art){
    float fib=noise(p*vec2(40.,160.))*.5+noise(p*300.)*.5;
    vec3 c=vec3(.945,.91,.847)*(.965+.05*fib);
    float salt=smoothstep(.2,.42,noise(p*190.)+fbm(p*6.)*.35);
    float o=texture2D(art,uv+vec2(.0045,-.0035)).r;
    float k=texture2D(art,uv).g;
    c=mix(c,vec3(.79,.51,.17),smoothstep(.4,.6,o)*(.8+.2*salt));
    c=mix(c,c*vec3(.1,.1,.115),smoothstep(.4,.6,k)*(.72+.28*salt));
    return c;
  }`,
  st: /* glsl */ `
  vec3 print_st(vec3 n,vec3 o,vec4 h,float front){
    float d=dot(n,normalize(vec3(-.45,.6,.66)));
    vec2 f=gl_FragCoord.xy/uDpr;
    vec2 g=mat2(.707,-.707,.707,.707)*f/6.;
    float dotd=length(fract(g)-.5);
    float salt=smoothstep(.15,.4,noise(f*.55)+.15);
    vec3 c=mix(vec3(.79,.51,.17),vec3(.97,.86,.62),smoothstep(.62,.72,d));
    float tone=clamp(1.-d*1.15,0.,1.);
    c=mix(c,vec3(.1,.09,.1),smoothstep(dotd-.06,dotd+.06,tone*.72-.08)*.92);
    float inked=front*smoothstep(.4,.6,h.b);
    c=mix(c,vec3(.095,.095,.11),inked*(.86+.14*salt));
    c=mix(c,vec3(.5,.33,.2),inked*smoothstep(.78,.9,d)*.35);
    return c;
  }`,
  bump: 1.5,
}
