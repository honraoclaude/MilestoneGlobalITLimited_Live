import { hm, type Era } from './types'

const BEIGE = '#d8c9a8', SHADE = '#a8946c', DARK = '#5d4c34', INK = '#16161a', AMBER = '#e0922e'

export const era: Era = {
  // green: circuit group 1 to 4, 5 is the die in the middle
  height(c) {
    c.fillStyle = hm(150); c.fillRect(-1.35, -1.35, 2.7, 2.7)
    c.fillStyle = hm(110); c.fillRect(-0.8, -0.8, 1.6, 1.6)
    c.lineWidth = 0.062
    c.lineJoin = 'miter'
    // five tracks per side, each side its own switch
    for (let s = 0; s < 4; s++) {
      c.save()
      c.rotate((s * Math.PI) / 2)
      c.strokeStyle = c.fillStyle = hm(215, s + 1)
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.27, t = i * 0.13, bend = -0.68 + Math.abs(i) * 0.09
        c.beginPath(); c.moveTo(x, -1.1); c.lineTo(x, bend); c.lineTo(t, bend); c.lineTo(t, -0.3); c.stroke()
        c.fillRect(x - 0.065, -0.84, 0.13, 0.11)
      }
      c.restore()
    }
    c.fillStyle = hm(60); c.fillRect(-0.4, -0.4, 0.8, 0.8)
    c.fillStyle = hm(235, 5); c.fillRect(-0.3, -0.3, 0.6, 0.6)
    c.fillStyle = hm(120, 5)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5) % 4) c.fillRect(-0.26 + i * 0.14, -0.26 + j * 0.14, 0.1, 0.1)
  },
  // plain colour, pixelated later with the rest of the picture
  art(c, w, h, a) {
    const wide = w > h, q = Math.max(3, Math.round(h / 190)) // one chunky pixel
    const b = (x: number, y: number, bw: number, bh: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x) * q, Math.round(y) * q, bw * q, bh * q) }
    c.fillStyle = INK
    c.fillRect(0, 0, w, h)
    const W = w / q, H = h / q, floor = Math.round(H * (wide ? 0.82 : 0.72))
    // a low sun in dithered bands
    const sx = a.x / q, sy = a.y / q, r = (a.r / q) * 1.45
    for (let y = -r; y < r; y++) {
      if (y > r * 0.1 && Math.floor(y) % 7 < Math.floor((y / r) * 6)) continue
      const half = Math.sqrt(r * r - y * y)
      b(sx - half, sy + y, Math.round(half * 2), 1, y < -r * 0.35 ? '#8a5520' : y < r * 0.2 ? '#6f441b' : '#553516')
    }
    for (let i = 0; i < 70; i++) b((i * 97) % W, (i * 53) % (floor - 8), 1, 1, i % 3 ? DARK : SHADE)
    b(0, floor, Math.ceil(W), Math.ceil(H - floor) + 1, '#2c2419')
    b(0, floor, Math.ceil(W), 1, AMBER)
    for (let i = 1; i < 6; i++) b(0, floor + i * i * 0.9 + 1, Math.ceil(W), 1, '#4a3a24')
    for (let i = -16; i <= 16; i++) for (let y = 1; y < H - floor; y++) b(sx + i * (6 + y * 0.75), floor + y, 1, 1, '#4a3a24')
    const computer = (x: number, lines: number) => {
      const y = floor - 33
      b(x, y, 34, 24, BEIGE); b(x + 31, y, 3, 24, SHADE); b(x, y + 22, 34, 2, SHADE)
      b(x + 4, y + 3, 25, 16, DARK); b(x + 5, y + 4, 23, 14, INK)
      for (let i = 0; i < lines; i++) b(x + 7, y + 6 + i * 3, 6 + ((i * 7 + x) % 11), 1, AMBER)
      b(x + 26, y + 20, 2, 1, AMBER)
      b(x + 8, y + 24, 18, 2, SHADE)
      b(x - 2, y + 26, 38, 8, BEIGE); b(x - 2, y + 32, 38, 2, SHADE); b(x + 20, y + 28, 13, 2, DARK); b(x + 1, y + 28, 5, 1, SHADE)
      b(x - 4, y + 36, 42, 5, BEIGE); b(x - 4, y + 40, 42, 1, SHADE)
      for (let i = 0; i < 12; i++) { b(x - 2 + i * 3, y + 37, 2, 1, SHADE); b(x - 1 + i * 3, y + 39, 2, 1, SHADE) }
    }
    if (wide) { computer(Math.round(W * 0.9 - 17), 4); computer(Math.round(W * 0.47), 3) }
    else { computer(Math.round(W * 0.06), 3); computer(Math.round(W * 0.92 - 34), 4) }
  },
  bg: /* glsl */ `
  vec3 chip_bg(vec2 uv,vec2 p,sampler2D art){ return texture2D(art,uv).rgb; }`,
  st: /* glsl */ `
  vec3 chip_st(vec3 n,vec3 o,vec4 h,float front){
    float d=floor(clamp(dot(n,normalize(vec3(-.4,.7,.6)))*.5+.55,0.,1.)*4.)/4.;
    vec3 c=mix(vec3(.13,.11,.09),vec3(.3,.245,.18),d);
    float g=floor(h.g*255./30.+.5);
    float lit=0.;
    lit+=uCircuit.x*step(.5,g)*step(g,1.5);
    lit+=uCircuit.y*step(1.5,g)*step(g,2.5);
    lit+=uCircuit.z*step(2.5,g)*step(g,3.5);
    lit+=uCircuit.w*step(3.5,g)*step(g,4.5);
    float all=uCircuit.x*uCircuit.y*uCircuit.z*uCircuit.w;
    lit+=all*step(4.5,g);
    float track=front*step(.5,g);
    float run=step(.55,fract(max(abs(o.x),abs(o.y))*3.+uTime*.9));
    vec3 on=mix(vec3(.93,.58,.16),vec3(1.,.86,.5),run);
    c=mix(c,mix(vec3(.62,.52,.36),on,lit),track);
    // on the way to today, lime floods the tracks
    c=mix(c,vec3(.776,1.,.239),uFlood*max(track,smoothstep(.55,1.,uFlood)));
    return c;
  }`,
  bump: 0.8,
}
