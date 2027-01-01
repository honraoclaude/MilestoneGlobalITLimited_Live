import { hm, type Era } from './types'

export const era: Era = {
  height(c) {
    c.fillStyle = hm(165); c.beginPath(); c.arc(0, 0, 1.35, 0, 7); c.fill()
    // furrows cut in eight "harps", the way real millstones are dressed
    c.strokeStyle = hm(70)
    c.lineWidth = 0.045
    for (let i = 0; i < 8; i++) {
      c.save()
      c.rotate((i * Math.PI) / 4)
      c.beginPath()
      c.moveTo(0.06, -0.24); c.lineTo(0.06, -1.3)
      c.moveTo(0.2, -0.44); c.lineTo(0.2, -1.3)
      c.moveTo(0.34, -0.66); c.lineTo(0.34, -1.3)
      c.moveTo(0.48, -0.9); c.lineTo(0.48, -1.3)
      c.stroke()
      c.restore()
    }
    c.strokeStyle = hm(190); c.lineWidth = 0.09; c.beginPath(); c.arc(0, 0, 1.08, 0, 7); c.stroke()
    c.fillStyle = hm(200); c.beginPath(); c.arc(0, 0, 0.3, 0, 7); c.fill()
    c.fillStyle = hm(0); c.beginPath(); c.arc(0, 0, 0.2, 0, 7); c.fill()
    c.fillStyle = hm(190); c.fillRect(-0.3, -0.05, 0.6, 0.1)
  },
  // red: tone to engrave, green: solid white line, blue: water
  art(c, w, h, a) {
    const wide = w > h
    const hz = h * (wide ? 0.66 : 0.72)
    const sky = c.createRadialGradient(a.x, hz, 0, a.x, hz, Math.max(w, h) * 0.75)
    sky.addColorStop(0, '#8a0000'); sky.addColorStop(0.45, '#3c0000'); sky.addColorStop(1, '#0c0000')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    const hill = (pts: number[][], tone: string) => {
      c.fillStyle = tone
      c.beginPath(); c.moveTo(pts[0][0] * w, pts[0][1] * h)
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
        c.bezierCurveTo((x0 + (x1 - x0) * 0.5) * w, y0 * h, (x0 + (x1 - x0) * 0.5) * w, y1 * h, x1 * w, y1 * h)
      }
      c.lineTo(w, h); c.lineTo(0, h); c.fill()
    }
    const z = hz / h
    hill([[0, z - 0.02], [0.3, z - 0.07], [0.62, z + 0.01], [1, z - 0.08]], '#2a0000')
    hill([[0, z + 0.05], [0.35, z], [0.7, z + 0.05], [1, z - 0.03]], '#500000')
    // the windmill tower
    const m = { x: w * (wide ? 0.9 : 0.83), y: h * (wide ? 0.3 : 0.47), k: h * (wide ? 0.0011 : 0.00062) }
    c.save()
    c.translate(m.x, m.y); c.scale(m.k, m.k)
    const bot = (hz - m.y) / m.k + 20
    const g = c.createLinearGradient(-90, 0, 90, 0)
    g.addColorStop(0, '#e60000'); g.addColorStop(0.5, '#800000'); g.addColorStop(1, '#180000')
    c.fillStyle = g
    c.beginPath(); c.moveTo(-46, 10); c.lineTo(46, 10); c.lineTo(88, bot); c.lineTo(-88, bot); c.fill()
    c.beginPath(); c.moveTo(-54, 12); c.quadraticCurveTo(0, -76, 54, 12); c.fill()
    c.strokeStyle = 'rgba(255,255,0,1)'; c.lineWidth = 4
    c.stroke(new Path2D(`M-54 12Q0 -76 54 12ZM-46 12L-88 ${bot}M46 12L88 ${bot}`))
    c.fillStyle = '#000'; c.fillRect(-14, 70, 28, 40); c.strokeRect(-14, 70, 28, 40)
    c.restore()
    // the mill race, flowing out from under the stone
    c.fillStyle = '#4600ff'
    c.beginPath()
    c.moveTo(w * 1.01, hz + h * 0.05)
    c.bezierCurveTo(w * 0.8, hz + h * 0.05, w * 0.72, hz + h * 0.13, w * 0.5, hz + h * 0.14)
    c.bezierCurveTo(w * 0.28, hz + h * 0.15, w * 0.2, hz + h * 0.2, -w * 0.01, hz + h * 0.2)
    c.lineTo(-w * 0.01, h); c.lineTo(w * 1.01, h); c.fill()
    // reeds on the bank
    c.strokeStyle = 'rgba(255,255,0,1)'
    c.lineWidth = Math.max(1.5, h / 420)
    for (let i = 0; i < 26; i++) {
      const x = w * (0.02 + i * 0.011 + Math.sin(i * 7) * 0.004), y = hz + h * 0.2
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.05, x + Math.sin(i * 3) * 14 + 5, y - h * (0.06 + 0.03 * Math.abs(Math.sin(i * 5)))); c.stroke()
    }
  },
  bg: /* glsl */ `
  float mill_sail(vec2 q,float s){
    float w=0.;
    for(int i=0;i<4;i++){
      float a=uTime*.45+float(i)*1.5708;
      vec2 r=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)/s;
      float stock=step(abs(r.x),.011)*step(0.,r.y)*step(r.y,.9);
      float in1=step(.0,r.x)*step(r.x,.17)*step(.16,r.y)*step(r.y,.88);
      float bars=max(step(.72,fract(r.y*16.)),step(.72,fract(r.x*17.6)));
      w=max(w,max(stock,in1*bars));
    }
    return w;
  }
  vec3 mill_bg(vec2 uv,vec2 p,sampler2D art){
    vec3 k=texture2D(art,uv).rgb;
    float wob=noise(p*3.)*.02+noise(p*18.)*.0025;
    float f=uRes.y/uDpr/7.;
    float water=step(.5,k.b);
    float y=mix(p.y+wob,p.y+.008*sin(p.x*26.+uTime*1.6)+.006*sin(p.x*61.-uTime*2.3),water);
    float line=abs(fract(y*f)-.5)*2.;
    float tone=mix(k.r*.92*(1.-.96*quiet(uv)),(.26+.34*noise(vec2(p.x*5.-uTime*.5,p.y*24.)))*(1.-.7*quiet(uv)),water);
    float aa=.16;
    tone*=1.-.55*uFlourGlow*smoothstep(.34,.14,length((p-uStoneP+vec2(0.,uStoneR*1.05))*vec2(.55,1.9)));
    float ink=smoothstep(1.-tone-aa,1.-tone+aa,line)*step(.05,tone);
    float cross2=abs(fract((p.x*.8+p.y)*f*.8+wob*9.)-.5)*2.;
    ink=max(ink,(1.-water)*smoothstep(1.3-tone,1.42-tone,cross2));
    ink=max(ink,smoothstep(.4,.6,k.g));
    bool wide=uRes.x>uRes.y;
    vec2 cap=wide?vec2(.9,.7):vec2(.83,.53);
    ink=max(ink,mill_sail((uv-cap)*vec2(uRes.x/uRes.y,1.),wide?.33:.15));
    ink*=.86+.14*noise(p*90.);
    return mix(vec3(.086,.086,.102),vec3(.945,.91,.847),ink*.9);
  }`,
  st: /* glsl */ `
  vec3 mill_st(vec3 n,vec3 o,vec4 h,float front){
    float d=clamp(dot(n,normalize(vec3(-.5,.75,.45))),-1.,1.)*.62+.3;
    d-=front*smoothstep(.45,.25,h.r)*.4;
    vec2 f=gl_FragCoord.xy/uDpr;
    f+=vec2(n.x,n.y)*9.;
    float a=abs(fract((f.y+f.x*.35)/5.5)-.5)*2.;
    float b=abs(fract((f.x-f.y*.45)/6.)-.5)*2.;
    float w=smoothstep(1.-d*1.05-.18,1.-d*1.05+.18,a);
    w=max(w,smoothstep(1.55-d-.15,1.55-d+.15,b));
    w*=step(.06,d);
    w=max(w,smoothstep(.8,.9,1.-abs(n.z))*step(.1,d));
    return mix(vec3(.086,.086,.102),vec3(.97,.94,.88),w);
  }`,
  bump: 1.3,
}
