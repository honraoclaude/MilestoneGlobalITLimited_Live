import { hm, type Era } from './types'

/** Four numerals, one per step of the process, cut beneath the maker's mark. */
export const era: Era = {
  height(c) {
    c.fillStyle = hm(160); c.fillRect(-1.35, -1.35, 2.7, 2.7)
    c.strokeStyle = hm(110); c.lineWidth = 0.02
    c.beginPath(); c.moveTo(-0.58, 1.06); c.lineTo(-0.58, -0.44); c.arc(0, -0.44, 0.58, Math.PI, 0); c.lineTo(0.58, 1.06); c.closePath(); c.stroke()
    // the mark: a stone with a step cut into it
    c.fillStyle = hm(20, 0, 1)
    c.fill(new Path2D('M-.3 -.36V-.72L-.16 -.86L0 -.7L.16 -.86L.3 -.72V-.36H.14V-.62L0 -.48L-.14 -.62V-.36Z'))
    const cut = (g: number, y: number, strokes: number[][]) => {
      c.strokeStyle = hm(20, g, 1); c.lineWidth = 0.062; c.lineCap = 'butt'
      c.beginPath()
      for (const [x0, y0, x1, y1] of strokes) { c.moveTo(x0, y + y0); c.lineTo(x1, y + y1) }
      c.stroke()
      c.fillStyle = hm(20, g, 1)
      for (const [x0, y0, x1, y1] of strokes) { c.fillRect(x0 - 0.055, y + y0 - 0.014, 0.11, 0.028); if (y1 !== y0) c.fillRect(x1 - 0.055, y + y1 - 0.014, 0.11, 0.028) }
    }
    const T = 0, B = 0.22
    cut(1, -0.2, [[0, T, 0, B]])
    cut(2, 0.12, [[-0.08, T, -0.08, B], [0.08, T, 0.08, B]])
    cut(3, 0.44, [[-0.15, T, -0.15, B], [0, T, 0, B], [0.15, T, 0.15, B]])
    cut(4, 0.76, [[-0.17, T, -0.17, B], [0, T, 0.1, B], [0.2, T, 0.1, B]])
  },
  art() {},
  bg: /* glsl */ `
  vec3 milestone_bg(vec2 uv,vec2 p,sampler2D art){
    vec3 lime=vec3(.776,1.,.239);
    vec2 q=p-uStoneP;
    float floorY=q.y+.33;
    vec3 c=mix(lime,vec3(.88,1.,.55),smoothstep(.9,.0,length(q*vec2(.9,1.1)))*.75);
    float sh=exp(-pow(length((q-vec2(.07,-uStoneR*1.17))*vec2(1.,5.5))/(uStoneR*.85),2.)*1.6);
    c=mix(c,vec3(.5,.69,.1),sh*.75*(1.-uDoor));
    return c;
  }`,
  st: /* glsl */ `
  vec3 milestone_st(vec3 n,vec3 o,vec4 h,float front){
    float key=max(0.,dot(n,normalize(vec3(-.45,.65,.62))));
    float fill=n.z*.5+.5, up=n.y*.5+.5;
    vec3 bone=mix(vec3(.945,.91,.847),vec3(.16,.16,.185),uDark);
    vec3 c=bone*(.42+.2*fill+.52*key);
    c+=vec3(.776,1.,.239)*pow(1.-up,2.)*mix(.2,.1,uDark);
    c+=vec3(.776,1.,.239)*pow(1.-abs(n.z),3.)*.25;
    float groove=front*smoothstep(.4,.6,h.b);
    float g=floor(h.g*255./30.+.5);
    float lit=step(.5,g)*step(g,uMarks+.25);
    c=mix(c,mix(vec3(.086,.086,.102),vec3(.05,.05,.06),uDark),groove);
    c=mix(c,vec3(.776,1.,.239),smoothstep(.75,.95,h.b)*front*lit*uDark);
    float speck=noise(o.xy*70.+o.z*40.);
    return c*(.965+.06*speck);
  }`,
  bump: 1.1,
}
