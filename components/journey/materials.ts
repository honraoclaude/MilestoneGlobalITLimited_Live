import * as THREE from 'three'
import { MAP_SIZE } from './shapes'
import type { Era } from './eras/types'

/** '#rrggbb' as the exact screen colour (these shaders write display colours directly). */
export const raw = (hex: string) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))

/** One set of uniforms, shared by every era so a value only has to be set once. */
export const makeUniforms = () => ({
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uDpr: { value: 1 },
  uT: { value: 0 },
  uJag: { value: 0 },
  uReveal: { value: 0 },
  uStoneP: { value: new THREE.Vector2() },
  uStoneR: { value: 0.3 },
  uFire: { value: 0 },
  uSpark: { value: 0 },
  uFlourGlow: { value: 0 },
  uCircuit: { value: new THREE.Vector4() },
  uFlood: { value: 0 },
  uDoor: { value: 0 },
  uDark: { value: 0 },
  uMarks: { value: 0 },
  uGlint: { value: 1 },
})
export type Uniforms = ReturnType<typeof makeUniforms>

const common = /* glsl */ `
precision highp float;
uniform float uTime,uDpr,uT,uReveal,uStoneR,uFire,uSpark,uFlourGlow,uFlood,uDoor,uDark,uMarks,uGlint;
uniform vec2 uRes,uStoneP;
uniform vec4 uCircuit;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
// calmer scenery wherever the words sit
float quiet(vec2 uv){ return uRes.x>uRes.y?smoothstep(.62,.42,uv.x)*smoothstep(.16,.26,uv.y):max(smoothstep(.58,.7,uv.y),smoothstep(.28,.2,uv.y)); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.28+noise(p*4.3+13.)*.17; }
`

export type EraSkin = { key: string; era: Era; height: THREE.Texture; art: THREE.Texture }

export function backdropMaterial(u: Uniforms, a: EraSkin, b: EraSkin) {
  const same = a === b
  return new THREE.ShaderMaterial({
    uniforms: { ...u, artA: { value: a.art }, artB: { value: b.art } },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `${common}
      uniform sampler2D artA,artB; varying vec2 vUv;
      ${a.era.bg}
      ${same ? '' : b.era.bg}
      void main(){
        vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
        vec3 c;
        ${same
          ? `c=${a.key}_bg(vUv,p,artA);`
          : `float d=length(p-uStoneP)+(noise(p*7.)+noise(p*24.)*.45)*.2;
             float k=uReveal<=0.?0.:1.-smoothstep(uReveal-.012,uReveal+.012,d);
             c=k<1.?${a.key}_bg(vUv,p,artA):vec3(0.);
             if(k>0.) c=mix(c,${b.key}_bg(vUv,p,artB),k);`}
        gl_FragColor=vec4(c,1.);
      }`,
  })
}

export function stoneMaterial(u: Uniforms, a: EraSkin, b: EraSkin) {
  const same = a === b
  return new THREE.ShaderMaterial({
    uniforms: { ...u, mapA: { value: a.height }, mapB: { value: b.height } },
    vertexShader: /* glsl */ `
      attribute vec3 posB,norB; attribute vec2 extra;
      uniform float uT,uJag;
      varying vec3 vN,vX,vY,vO,vV; varying vec2 vUa,vUb; varying float vFront,vT;
      void main(){
        float t=clamp(uT*(1.+uJag)-extra.y*uJag,0.,1.); t=t*t*(3.-2.*t);
        vec3 p=mix(position,posB,t), n=normalize(mix(normal,norB,t)+1e-4);
        float mid=t*(1.-t)*4.;
        p+=n*mid*(extra.y-.5)*.16*min(1.,uJag);
        vN=normalMatrix*n; vX=normalMatrix*vec3(1.,0.,0.); vY=normalMatrix*vec3(0.,1.,0.);
        vO=p; vT=t; vFront=extra.x;
        vUa=position.xy/${MAP_SIZE.toFixed(2)}+.5; vUb=posB.xy/${MAP_SIZE.toFixed(2)}+.5;
        vec4 mv=modelViewMatrix*vec4(p,1.); vV=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `${common}
      uniform sampler2D mapA,mapB;
      uniform float uJag;
      varying vec3 vN,vX,vY,vO,vV; varying vec2 vUa,vUb; varying float vFront,vT;
      ${a.era.st}
      ${same ? '' : b.era.st}
      vec2 slope(sampler2D m,vec2 uv){
        float e=1./512.;
        return vec2(texture2D(m,uv+vec2(e,0.)).r-texture2D(m,uv-vec2(e,0.)).r, texture2D(m,uv+vec2(0.,e)).r-texture2D(m,uv-vec2(0.,e)).r);
      }
      void main(){
        vec3 n=normalize(vN);
        vec3 facet=normalize(cross(dFdx(vV),dFdy(vV)));
        n=normalize(mix(n,facet,uJag>0.?vT*(1.-vT)*3.:0.));
        float k=smoothstep(.3,.7,vT);
        vec2 s=mix(slope(mapA,vUa)*${a.era.bump.toFixed(2)},slope(mapB,vUb)*${b.era.bump.toFixed(2)},k)*vFront;
        n=normalize(n-normalize(vX)*s.x*2.2-normalize(vY)*s.y*2.2);
        vec3 c;
        ${same
          ? `c=${a.key}_st(n,vO,texture2D(mapA,vUa),vFront);`
          : `c=k<1.?${a.key}_st(n,vO,texture2D(mapA,vUa),vFront):vec3(0.);
             if(k>0.) c=mix(c,${b.key}_st(n,vO,texture2D(mapB,vUb),vFront),k);`}
        // the one thing that never changes: a thread of lime deep in the stone
        float vein=abs(vO.y*.35+vO.x*.9-.17+(noise(vO.xy*6.)-.5)*.26);
        float here=smoothstep(.5,.0,length(vO.xy-vec2(.2,-.1)));
        c=mix(c,vec3(.776,1.,.239),uGlint*vFront*here*smoothstep(.022,.004,vein)*(.34+.2*sin(uTime*1.4)));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}

/** Squares the picture into pixels with scan lines for the silicon era. */
export const screenMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { pic: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2() }, uSize: { value: 1 }, uAmt: { value: 0 } },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D pic; uniform vec2 uRes; uniform float uSize,uAmt; varying vec2 vUv;
      void main(){
        vec2 q=(floor(vUv*uRes/uSize)+.5)*uSize/uRes;
        vec3 c=texture2D(pic,q).rgb;
        vec3 lv=vec3(10.);
        c=mix(c,floor(c*lv+.5)/lv,uAmt);
        float s=fract(vUv.y*uRes.y/uSize);
        c*=1.-uAmt*.2*smoothstep(.5,.95,s);
        vec2 e=vUv*2.-1.;
        c*=1.-uAmt*.3*dot(e*e,e*e)*.5;
        gl_FragColor=vec4(c,1.);
      }`,
  })

export const flatMaterial = (hex: string) =>
  new THREE.ShaderMaterial({
    uniforms: { col: { value: raw(hex) } },
    vertexShader: `varying vec3 vN; void main(){
      vec4 p=vec4(position,1.); vec3 n=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
      #endif
      vN=normalize(normalMatrix*n); gl_Position=projectionMatrix*modelViewMatrix*p; }`,
    fragmentShader: 'uniform vec3 col; varying vec3 vN; void main(){ gl_FragColor=vec4(col*(.55+.45*step(.1,dot(vN,normalize(vec3(-.5,.7,.5))))),1.); }',
  })

export const plainMaterial = (hex: string) =>
  new THREE.ShaderMaterial({
    uniforms: { col: { value: raw(hex) } },
    vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor=vec4(col,1.); }',
  })
