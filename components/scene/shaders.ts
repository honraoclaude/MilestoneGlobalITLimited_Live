const finish = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

export const stoneVert = /* glsl */ `
  attribute vec3 aSeed; attribute vec3 aRand; attribute vec2 aInfo;
  uniform float uTime, uCrack, uBurst, uShake, uDissolve;
  varying vec3 vObj, vON, vN, vW; varying vec2 vInfo; varying float vPiece;

  mat3 turn(vec3 k, float a) {
    float c = cos(a), s = sin(a), t = 1.0 - c;
    return mat3(t*k.x*k.x+c, t*k.x*k.y+s*k.z, t*k.x*k.z-s*k.y,
                t*k.x*k.y-s*k.z, t*k.y*k.y+c, t*k.y*k.z+s*k.x,
                t*k.x*k.z+s*k.y, t*k.y*k.z-s*k.x, t*k.z*k.z+c);
  }

  void main() {
    vObj = position; vON = normal; vInfo = aInfo; vPiece = aRand.x;
    vec3 c = aSeed * 0.72;
    float b = uBurst * (0.55 + aRand.x * 1.0);
    mat3 m = turn(normalize(aRand - 0.5 + 0.01), b * (aRand.y * 3.2 + 0.6) + uBurst * uTime * (aRand.z - 0.5) * 0.35);
    float size = 1.0 - smoothstep(aRand.z * 0.5, aRand.z * 0.5 + 0.5, uDissolve);
    vec3 p = m * (position - c) * size + c;
    p += aSeed * (uCrack * 0.022 + b * 1.55);
    p += uShake * 0.007 * sin(uTime * (38.0 + aRand * 24.0) + aRand.yzx * 40.0);
    p.y += uBurst * 0.06 * sin(uTime * 0.7 + aRand.x * 20.0);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vW = w.xyz;
    vN = mat3(modelMatrix) * (m * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

export const stoneFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uRock;
  uniform float uCrack, uGlow, uBurst, uLight, uSplit, uTime;
  uniform vec3 uMouse;
  varying vec3 vObj, vON, vN, vW; varying vec2 vInfo; varying float vPiece;

  vec3 ggx(vec3 n, vec3 v, vec3 l, vec3 col, vec3 alb, float rough) {
    vec3 h = normalize(v + l);
    float nl = max(dot(n, l), 0.0), nh = max(dot(n, h), 0.0), a = rough * rough;
    float d = nh * nh * (a * a - 1.0) + 1.0;
    float spec = a * a / (3.14159 * d * d) * 0.045;
    return (alb + spec) * col * nl;
  }

  void main() {
    // In the About scene the right side of the stone has already become data.
    float cut = 0.0;
    if (uSplit > 0.001) {
      float e = vObj.x + (texture2D(uRock, vObj.yz * 0.45).b - 0.5) * 0.7 - mix(1.7, 0.0, uSplit);
      if (e > 0.0) discard;
      cut = smoothstep(-0.1, 0.0, e);
    }
    vec3 n0 = normalize(vN);
    vec3 bw = pow(abs(normalize(vON)), vec3(3.0)); bw /= bw.x + bw.y + bw.z;
    vec4 ax = texture2D(uRock, vObj.zy * 0.5), ay = texture2D(uRock, vObj.xz * 0.5), az = texture2D(uRock, vObj.xy * 0.5);
    vec4 fx = texture2D(uRock, vObj.zy * 2.4 + 0.3), fy = texture2D(uRock, vObj.xz * 2.4 + 0.3), fz = texture2D(uRock, vObj.xy * 2.4 + 0.3);
    vec4 a = ax * bw.x + ay * bw.y + az * bw.z;
    vec4 f = fx * bw.x + fy * bw.y + fz * bw.z;
    vec2 sx = (ax.rg - 0.5) * 1.5 + (fx.rg - 0.5) * 1.2, sy = (ay.rg - 0.5) * 1.5 + (fy.rg - 0.5) * 1.2, sz = (az.rg - 0.5) * 1.5 + (fz.rg - 0.5) * 1.2;
    vec3 n = normalize(n0 + vec3(0.0, sx.y, sx.x) * bw.x + vec3(sy.x, 0.0, sy.y) * bw.y + vec3(sz.x, sz.y, 0.0) * bw.z);

    float strata = smoothstep(0.35, 0.75, sin(vObj.y * 9.0 + vObj.x * 2.5 + a.b * 7.0) * 0.5 + 0.5);
    vec3 alb = mix(vec3(0.030, 0.033, 0.040), vec3(0.098, 0.100, 0.108), a.b * 0.8 + f.b * 0.35 - 0.12);
    alb = mix(alb, vec3(0.105, 0.088, 0.070), strata * 0.35);
    alb *= 0.55 + 0.75 * f.b;
    alb += pow(f.a, 6.0) * a.b * 0.05;
    float ao = mix(0.45, 1.0, smoothstep(0.25, 0.6, a.b));
    float rough = mix(0.62, 0.95, f.b);

    vec3 v = normalize(cameraPosition - vW);
    vec3 col = vec3(0.0);
    col += ggx(n, v, normalize(vec3(-0.75, 0.95, 0.55)), vec3(2.9, 2.75, 2.55), alb, rough);
    col += ggx(n, v, normalize(vec3(0.95, 0.05, -0.55)), vec3(0.9, 2.2, 4.6), alb, rough);
    vec3 ml = uMouse - vW; float md = dot(ml, ml);
    col += ggx(n, v, normalize(ml), vec3(6.0, 4.9, 3.4) * 0.8 / (1.0 + md), alb, rough);
    col += alb * vec3(0.16, 0.2, 0.3) * (0.5 + 0.5 * n.y);
    col *= ao;

    vec3 gold = vec3(1.0, 0.36, 0.055);
    float flick = 0.88 + 0.12 * sin(uTime * 1.7 + vPiece * 20.0);
    if (vInfo.y > 0.0) {
      float deep = vInfo.y;
      float shut = 1.0 - smoothstep(0.02, 0.4, uBurst); // inside a closed crack only the inner light shows
      col = col * 0.7 * (1.0 - 0.94 * shut);
      col += gold * uGlow * flick * ((0.03 + 0.62 * pow(deep, 1.5)) * (0.45 + 1.1 * f.b) + shut * (1.1 + deep * 3.0));
    } else {
      float when = smoothstep(a.b * 0.45, a.b * 0.45 + 0.4, uCrack * 1.2 - 0.12 + (vObj.y * 0.12));
      float w = 0.002 + 0.008 * when;
      float line = (1.0 - smoothstep(w * 0.35, w, vInfo.x)) * when;
      float vein = smoothstep(0.88, 1.0, a.a) * when * smoothstep(0.35, 0.0, vInfo.x) * 0.8;
      col = mix(col, vec3(0.002), max(line, vein * 0.7));
      col += gold * uGlow * flick * (line * 2.3 + vein * 0.45 + exp(-vInfo.x * 34.0) * 0.07 * when);
    }
    if (uSplit > 0.001 && !gl_FrontFacing) col = vec3(0.006, 0.008, 0.012) + gold * 0.16 * a.b;
    col += mix(gold, vec3(0.1, 0.75, 1.0), 0.55) * cut * 0.5;
    gl_FragColor = vec4(mix(vec3(0.0024, 0.0027, 0.0040), col, uLight), 1.0);
    ${finish}
  }
`

export const pointsVert = /* glsl */ `
  uniform sampler2D uShapes;
  uniform int uA, uB, uRows;
  uniform float uMix, uTime, uSize, uSplit, uPulse, uAlpha;
  varying float vSeed, vA, vHeat;

  vec4 form(int s) {
    int i = gl_VertexID;
    return texelFetch(uShapes, ivec2(i % ${128}, i / ${128} + s * uRows), 0);
  }

  void main() {
    vec4 a = form(uA), b = form(uB);
    vSeed = a.w;
    float t = smoothstep(vSeed * 0.45, vSeed * 0.45 + 0.55, uMix);
    vec3 p = mix(a.xyz, b.xyz, t);
    float fly = sin(t * 3.14159);
    vec3 q = p * 1.7 + uTime * 0.12;
    p += fly * 0.55 * vec3(sin(q.y * 2.1 + vSeed * 6.0), cos(q.z * 1.9 + vSeed * 9.0), sin(q.x * 2.3));
    p += 0.012 * vec3(sin(uTime * 0.9 + vSeed * 50.0), cos(uTime * 0.8 + vSeed * 80.0), sin(uTime + vSeed * 30.0));
    float ring = exp(-pow((length(p) - (1.0 - uPulse) * 2.4) * 4.0, 2.0)) * step(0.01, uPulse) * uPulse;
    p *= 1.0 + ring * 0.07;
    vHeat = fly * 0.5 + ring;
    vA = uAlpha;
    if (uSplit > 0.001) vA *= smoothstep(-0.25, 0.45, p.x + (vSeed - 0.5) * 0.7);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + pow(vSeed, 6.0) * 2.6) * (1.0 + ring) / -mv.z;
  }
`

export const pointsFrag = /* glsl */ `
  precision highp float;
  uniform float uWarm, uTime;
  varying float vSeed, vA, vHeat;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, d); a = a * a + smoothstep(0.35, 0.0, d);
    vec3 cool = mix(vec3(0.056, 0.258, 1.0), vec3(0.06, 0.78, 1.0), fract(vSeed * 7.3));
    vec3 warm = mix(vec3(0.69, 0.30, 0.06), vec3(1.0, 0.58, 0.20), fract(vSeed * 3.1));
    vec3 c = mix(cool, warm, step(fract(vSeed * 13.7), uWarm)) * (1.0 + vHeat);
    float tw = 0.75 + 0.25 * sin(uTime * 1.6 + vSeed * 90.0);
    gl_FragColor = vec4(c, a * vA * tw * 0.85);
    ${finish}
  }
`

export const linesVert = /* glsl */ `
  attribute vec2 aInfo; uniform float uShow; varying vec2 vI; varying float vOn;
  void main() {
    vI = aInfo;
    vOn = smoothstep(0.0, 0.25, uShow * 1.25 - (position.y + 1.5) / 3.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const linesFrag = /* glsl */ `
  precision highp float;
  uniform float uTime, uShow; varying vec2 vI; varying float vOn;
  void main() {
    float head = fract(uTime * (0.16 + vI.y * 0.2) + vI.y * 7.0);
    float pulse = exp(-pow((vI.x - head) * 9.0, 2.0));
    vec3 c = mix(vec3(0.056, 0.258, 1.0), vec3(0.10, 0.80, 1.0), pulse);
    gl_FragColor = vec4(c * (1.0 + pulse * 1.5), (0.30 + pulse * 0.7) * vOn * min(1.0, uShow * 1.5));
    ${finish}
  }
`

export const slabVert = /* glsl */ `
  varying vec3 vP, vN, vW;
  void main() {
    vP = position; vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

// Dark glass with an inscription of light. uShow fills it from the base up.
export const slabFrag = /* glsl */ `
  precision highp float;
  uniform float uShow, uLit, uTime; uniform vec3 uHalf; uniform vec3 uMouse; uniform float uMarks;
  varying vec3 vP, vN, vW;

  float outline(vec2 p) {
    float R = uHalf.x; vec2 q = vec2(abs(p.x), p.y);
    float top = uHalf.y - R;
    float side = q.y > top ? R - length(vec2(q.x, q.y - top)) : R - q.x;
    return min(side, p.y + uHalf.y);
  }

  void main() {
    float h = (vP.y + uHalf.y) / (2.0 * uHalf.y);
    float front = uShow * 1.15 - h;
    if (front < 0.0) discard;
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    bool face = abs(vP.z) > uHalf.z - 0.005;
    float o = outline(vP.xy);
    float rim = face ? exp(-o * 34.0) + exp(-o * 7.0) * 0.16 : 0.45 + 0.55 * exp(-(uHalf.z - abs(vP.z)) * 40.0);

    // Inscription: short horizontal strokes that light in turn
    float row = floor((vP.y + uHalf.y) / 0.15), ly = fract((vP.y + uHalf.y) / 0.15);
    float len = 0.25 + 0.75 * fract(sin(row * 12.9898) * 43758.5453);
    float stroke = face && o > 0.13 ? smoothstep(0.44, 0.47, ly) * smoothstep(0.56, 0.53, ly) * step(abs(vP.x), uHalf.x * 0.72 * len) : 0.0;
    stroke *= 0.35 + 0.65 * smoothstep(0.6, 1.0, sin(uTime * 0.9 - row * 0.55) * 0.5 + 0.5);
    stroke *= uMarks;

    vec3 cyan = vec3(0.06, 0.78, 1.0), blue = vec3(0.056, 0.258, 1.0), gold = vec3(1.0, 0.50, 0.13);
    gold = vec3(1.0, 0.40, 0.07);
    vec3 edge = mix(gold, mix(blue, cyan, h), smoothstep(0.0, 0.55, h));
    vec3 ml = uMouse - vW;
    vec3 r = reflect(-v, n);
    vec3 col = vec3(0.004, 0.006, 0.011) + blue * fres * 0.35;
    col += vec3(0.5, 0.65, 0.9) * pow(max(dot(r, normalize(vec3(-0.6, 0.8, 0.5))), 0.0), 18.0) * 0.5;
    col += vec3(0.9, 0.7, 0.45) * pow(max(dot(r, normalize(ml)), 0.0), 12.0) * 0.08;
    col += uLit * (edge * rim * 1.25 + mix(cyan, vec3(0.8, 0.95, 1.0), 0.3) * stroke * 1.5 + gold * exp(-h * 9.0) * 0.12);
    col += (1.0 - uLit) * vec3(0.06, 0.07, 0.09) * rim;
    col += cyan * exp(-front * 26.0) * 2.2 * step(uShow, 0.995);
    gl_FragColor = vec4(col, 1.0);
    ${finish}
  }
`

export const haloFrag = /* glsl */ `
  precision highp float;
  uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.4) * uAlpha;
    // A little noise hides banding in the dark gradients
    a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * step(0.002, a);
    gl_FragColor = vec4(uColor, a);
    ${finish}
  }
`

export const haloVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

// The road between milestones: lit as far as the visitor has travelled
export const trackVert = /* glsl */ `
  varying float vT;
  void main() { vT = position.x + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

export const trackFrag = /* glsl */ `
  precision highp float;
  uniform float uDone, uAlpha; varying float vT;
  void main() {
    float on = smoothstep(0.004, -0.004, vT - uDone);
    vec3 c = mix(vec3(0.06, 0.07, 0.09), mix(vec3(1.0, 0.50, 0.13), vec3(0.06, 0.78, 1.0), vT), on);
    c += vec3(0.6, 0.9, 1.0) * exp(-pow((vT - uDone) * 90.0, 2.0)) * 2.0;
    gl_FragColor = vec4(c, uAlpha);
    ${finish}
  }
`
