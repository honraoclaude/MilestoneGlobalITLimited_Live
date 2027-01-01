import { hm, type Era } from './types'

export const era: Era = {
  height(c) {
    const disc = (r: number, v: number) => { c.fillStyle = hm(v); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill() }
    disc(1.3, 150)
    disc(0.9, 120)
    disc(0.84, 40)
    // six carved spokes, tapering to the rim
    c.fillStyle = hm(190)
    for (let i = 0; i < 6; i++) {
      c.save()
      c.rotate((i * Math.PI) / 3 + 0.12)
      c.beginPath()
      c.moveTo(-0.17, 0); c.lineTo(-0.09, -0.88); c.lineTo(0.09, -0.88); c.lineTo(0.17, 0)
      c.fill()
      c.fillStyle = hm(120)
      c.fillRect(-0.018, -0.78, 0.036, 0.5)
      c.fillStyle = hm(190)
      c.restore()
    }
    disc(0.32, 235)
    disc(0.25, 150)
    disc(0.13, 30)
    // pegs round the rim
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      c.fillStyle = hm(235)
      c.beginPath(); c.arc(Math.cos(a) * 0.985, Math.sin(a) * 0.985, 0.036, 0, 7); c.fill()
    }
  },
  // red: depth of carving
  art(c, w, h, a) {
    const R = Math.hypot(w, h)
    c.fillStyle = '#500000'
    c.fillRect(0, 0, w, h)
    const horizon = h * (w > h ? 0.8 : 0.77)
    // the sun's rays, centred behind the wheel
    c.save()
    c.beginPath(); c.rect(0, 0, w, horizon); c.clip()
    const rays = 22
    for (let i = 0; i < rays; i++) {
      const t = (i / rays) * Math.PI * 2
      c.fillStyle = '#8c0000'
      c.beginPath()
      c.moveTo(a.x + Math.cos(t) * a.r * 1.5, a.y + Math.sin(t) * a.r * 1.5)
      c.lineTo(a.x + Math.cos(t - 0.07) * R, a.y + Math.sin(t - 0.07) * R)
      c.lineTo(a.x + Math.cos(t + 0.07) * R, a.y + Math.sin(t + 0.07) * R)
      c.fill()
    }
    for (const [r, v] of [[1.5, '#a80000'], [1.36, '#500000'], [1.27, '#a80000']] as const) {
      c.fillStyle = v
      c.beginPath(); c.arc(a.x, a.y, a.r * r, 0, 7); c.fill()
    }
    c.restore()
    // stepped hills and a ground line for the cart
    const hills = (base: number, amp: number, n: number, v: string, off: number) => {
      c.fillStyle = v
      c.beginPath(); c.moveTo(0, h)
      for (let x = 0; x <= w; x += w / 120) c.lineTo(x, base - Math.abs(Math.sin((x / w) * Math.PI * n + off)) * amp)
      c.lineTo(w, h); c.fill()
    }
    hills(horizon, h * 0.07, 3, '#a00000', 0.6)
    hills(horizon + h * 0.03, h * 0.045, 4, '#c00000', 1.9)
    c.fillStyle = '#e00000'
    c.fillRect(0, horizon + h * 0.03, w, h)
    c.fillStyle = '#a00000'
    const step = Math.max(26, w / 40)
    for (let x = -step; x < w + step; x += step) {
      c.beginPath(); c.moveTo(x, h * 0.985); c.lineTo(x + step / 2, horizon + h * 0.1); c.lineTo(x + step, h * 0.985); c.fill()
    }
  },
  bg: /* glsl */ `
  vec3 wheel_bg(vec2 uv,vec2 p,sampler2D art){
    vec2 px=vec2(1.6/uRes.y*uRes.y/uRes.x,1.6/uRes.y);
    float h=texture2D(art,uv).r;
    float gx=texture2D(art,uv+vec2(px.x,0.)).r-texture2D(art,uv-vec2(px.x,0.)).r;
    float gy=texture2D(art,uv+vec2(0.,px.y)).r-texture2D(art,uv-vec2(0.,px.y)).r;
    float shade=0.;
    vec2 dir=vec2(-.62*uRes.y/uRes.x,.78);
    for(int i=1;i<9;i++){ float f=float(i); shade=max(shade,step(h+.012*f+.02,texture2D(art,uv+dir*f*.0038).r)); }
    float grain=fbm(p*9.)*.6+noise(p*210.)*.4;
    vec3 c=mix(vec3(.74,.45,.13),vec3(.88,.62,.25),h);
    c*=.9+.2*grain;
    c+=clamp(dot(vec2(gx,gy),vec2(.7,-.7)),-.5,.5)*vec3(1.2,.95,.55)*-1.;
    c=mix(c,vec3(.47,.22,.08)*(.9+.2*grain),shade*.82*(1.-.8*quiet(uv)));
    c=mix(c,vec3(.89,.64,.27)*(.94+.12*grain),.72*quiet(uv));
    // sunshine pools around the wheel
    return c*(1.08-.22*length(p-uStoneP));
  }`,
  st: /* glsl */ `
  vec3 wheel_st(vec3 n,vec3 o,vec4 h,float front){
    float grain=fbm(o.xy*7.+o.z*3.);
    float d=dot(n,normalize(vec3(-.6,.7,.5)));
    vec3 c=mix(vec3(.36,.16,.06),vec3(.79,.47,.18),smoothstep(.16,.22,d+(grain-.5)*.1));
    c=mix(c,vec3(.98,.84,.56),smoothstep(.55,.64,d+(grain-.5)*.12));
    c=mix(c,vec3(.3,.13,.05),front*smoothstep(.36,.14,h.r)*.55);
    return c*(.86+.28*grain);
  }`,
  bump: 1.7,
}
