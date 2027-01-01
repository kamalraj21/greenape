// Shared helpers: random numbers, the street's centre line and shader patches.
import * as THREE from 'three';
export { THREE };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Street cross-section, metres from the centre line.
export const ROAD = 10.2, WALK = 14.4, KERB = 0.14, LANE = 7.2;

// ---------- centre line: a closed loop, sampled once a metre ----------
export class Track {
  constructor() {
    const r = rng(5), pts = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, k = 1 + (r() - .5) * .16; pts.push(new THREE.Vector3(Math.cos(a) * 150 * k, 0, Math.sin(a) * 100 * k)); }
    const c = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); c.arcLengthDivisions = 1200;
    this.L = Math.round(c.getLength()); this.n = this.L;
    this.p = []; this.t = []; this.r = []; this.k = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.n; i++) { const u = i / this.n; this.p.push(c.getPointAt(u)); const t = c.getTangentAt(u).normalize(); this.t.push(t); this.r.push(new THREE.Vector3().crossVectors(t, up)); }
    for (let i = 0; i < this.n; i++) { const a = this.t[(i + this.n - 3) % this.n], b = this.t[(i + 3) % this.n]; this.k.push(Math.asin(clamp(a.x * b.z - a.z * b.x, -1, 1)) / 6); }
  }
  wrap(s) { return ((s % this.L) + this.L) % this.L; }
  delta(a, b) { let d = this.wrap(a - b); return d > this.L / 2 ? d - this.L : d; }   // a - b, shortest way
  at(s, x, out = new THREE.Vector3(), y = 0) {
    s = this.wrap(s); const i = Math.floor(s) % this.n, j = (i + 1) % this.n, f = s - Math.floor(s);
    out.lerpVectors(this.p[i], this.p[j], f); out.x += lerp(this.r[i].x, this.r[j].x, f) * x; out.z += lerp(this.r[i].z, this.r[j].z, f) * x; out.y = y; return out;
  }
  heading(s) { s = this.wrap(s); const i = Math.floor(s) % this.n, j = (i + 1) % this.n, f = s - Math.floor(s); return Math.atan2(lerp(this.t[i].x, this.t[j].x, f), lerp(this.t[i].z, this.t[j].z, f)); }
  curve(s) { return this.k[Math.floor(this.wrap(s)) % this.n]; }
}

// ---------- shader patches ----------
// Baked neon light: attribute aL (per vertex or per instance) is added to the lit surface.
export function baked(m, key = '') {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev && prev(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse += vL * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'baked' + key; return m;
}

// Character surface: tileable relief in the rest pose, a coloured comic rim, an optional vest patch and an optional baked face.
export const rim = { uRimL: { value: new THREE.Color(1, .1, .6) }, uRimR: { value: new THREE.Color(.1, .7, 1) }, uFlash: { value: 0 } };
export const life = { uSway: { value: new THREE.Vector3() }, uTm: { value: 0 }, uHead: { value: new THREE.Matrix3() }, uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0 } };
const HEAD = `vec3 toHead(vec3 p){ p-=vec3(0.,1.665,.085); return vec3(p.x,p.y*.98007+p.z*.19867,-p.y*.19867+p.z*.98007); }
      vec3 fromHead(vec3 n){ return vec3(n.x,n.y*.98007-n.z*.19867,n.y*.19867+n.z*.98007); }`;
const RIM = (pw, amt) => `{ float f = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), float(${pw.toFixed(1)}));
        float sd = dot(normal, vWR) * .5 + .5; outgoingLight += mix(uRimL, uRimR, sd) * f * float(${amt.toFixed(2)}) * (.25 + diffuseColor.rgb * 2.2); outgoingLight = mix(outgoingLight, vec3(1.6, .1, .08), uFlash * .6); }`;
const VWR = 'vWR = normalize(mat3(viewMatrix) * mat3(modelMatrix) * vec3(-1.,0.,0.));';
export function surface(m, { tex, scale = 6, amount = .5, patch, front, face, eye, emb, rimPow = 3, rimAmt = .55, key, tint, chop, back, u, lift = 0 }) {
  (m.defines ??= {}).VIVID = '';   // keeps its colour in a drained block (turf.js)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, rim, life, { uDet: { value: tex || null }, uPatch: { value: patch || null }, uFront: { value: front || null }, uFC: { value: face?.c || null }, uFN: { value: face?.n || null }, uTint: { value: tint || null }, uEmb: { value: emb || back?.[0] || null } }, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP, vRN, vWR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP = position; vRN = normal; ' + VWR);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      vec3 gPatch = vec3(0.); float gFace = 0.; vec2 gFU = vec2(0.);
      varying vec3 vRP, vRN, vWR; uniform sampler2D uEmb, uDet, uPatch, uFront, uFC, uFN; uniform vec3 uRimL, uRimR; uniform float uFlash, uBlink; uniform vec3 uTint; uniform vec2 uGaze; uniform mat3 normalMatrix, uHead;
      ${HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${patch ? `{ vec2 u = vec2(-vRP.x / .56 + .5, (vRP.y - 1.005) / .49); float k = smoothstep(-.10, -.40, vRN.z);
        if (vRN.z < -.10 && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec4 p = texture2D(uPatch, u); diffuseColor.rgb = mix(diffuseColor.rgb, p.rgb * .8, p.a * k); gPatch = p.rgb * p.a * k * .30; }
        vec2 f = vec2(vRP.x / .74 + .5, (vRP.y - .95) / .66); float kf = smoothstep(.05, .35, vRN.z); vec4 q = texture2D(uFront, f); diffuseColor.rgb = mix(diffuseColor.rgb, q.rgb * .85, q.a * kf); gPatch += q.rgb * q.a * kf * .16; }` : ''}
      ${emb ? `{ vec2 u = vec2(-vRP.x / .40 + .5, (vRP.y - 1.05) / .40), f = vec2((vRP.x - .115) / .15 + .5, (vRP.y - 1.33) / .15 + .5); float bk = step(vRN.z, -.15) * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5), fr = step(.2, vRN.z) * step(abs(f.x - .5), .5) * step(abs(f.y - .5), .5) * step(vRP.y, 1.5);
        vec4 e = texture2D(uEmb, bk > .5 ? u : f); float k = e.a * max(bk, fr) * .92; diffuseColor.rgb = mix(diffuseColor.rgb, e.rgb * .85, k); gPatch += e.rgb * k * .22; }` : ''}
      ${back ? `{ vec2 u = vec2(-vRP.x, vRP.y - float(${back[1].toFixed(3)})) / float(${back[2].toFixed(3)}) + .5; vec4 e = texture2D(uEmb, u); float k = e.a * step(vRN.z, -.15) * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5) * .92; diffuseColor.rgb = mix(diffuseColor.rgb, e.rgb * .85, k); gPatch += e.rgb * k * .10; }` : ''}
      ${chop ? `{ float q = texture2D(roughnessMap, vRoughnessMapUv).r, kp = smoothstep(.30, .45, q) * (1. - smoothstep(.58, .75, q)) * ${chop.keep ? '0.' : '1.'}, l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, uTint * clamp(l / float(${(chop.ref || .013).toFixed(3)}), .55, 1.6), kp); gPatch += diffuseColor.rgb * smoothstep(.80, .97, q) * float(${(chop.glow ?? 5).toFixed(2)}); }` : ''}
      ${tint && !chop ? 'diffuseColor.rgb = mix(vec3(.014,.012,.016), uTint, smoothstep(.04, .30, diffuseColor.r));' : ''}
      ${face ? `{ vec3 h = toHead(vRP); if (h.z > .02 && vRP.y > 1.4) { gFU = vec2((h.x + .135) / .27, (h.y + .165) / .29); vec4 f = texture2D(uFC, gFU); gFace = f.a * step(abs(gFU.x - .5), .5) * step(abs(gFU.y - .5), .5); diffuseColor.rgb = mix(diffuseColor.rgb, f.rgb, gFace); gPatch += f.rgb * gFace * .60;  gPatch += vec3(1.,.03,.42) * smoothstep(.45, .8, f.r - f.g) * gFace * .22; } }` : ''}
      ${eye ? `{ vec3 h = toHead(vRP); float sx = h.x > 0. ? 1. : -1.; vec3 e = h - vec3(sx * .0415, .0230 + (sx < 0. ? .0030 : 0.), .1270); vec2 g = e.xy - uGaze * .0095 - vec2(-sx * .0012, -.0012); float r = length(g) * .88, a = atan(g.y, g.x);
        vec3 c = mix(vec3(.62, .50, .36), vec3(.34, .10, .05), smoothstep(.008, .019, length(e.xy))); float fib = .5 + .5 * sin(a * 34. + sin(a * 9.) * 3.);
        vec3 iris = mix(vec3(1., .62, .04), vec3(.85, .16, .01), smoothstep(.0035, .0098, r)) * (.65 + .5 * fib); iris *= 1. - .85 * smoothstep(.0082, .0100, r);
        c = mix(iris, c, smoothstep(.0098, .0106, r)); c *= smoothstep(.0034, .0044, r); gPatch = iris * (1. - smoothstep(.0085, .0100, r)) * smoothstep(.0036, .0046, r) * .55;
        c *= .35 + .65 * smoothstep(.0085, .0005, e.y); float lid = smoothstep(-.0006, .0004, e.y - mix(.0036 + .20 * (abs(h.x) - .0415), -.020, uBlink)); c *= .55 + .45 * smoothstep(.0036, -.0010, e.y); c = mix(c, vec3(.060, .045, .025), lid); gPatch *= 1. - lid; diffuseColor.rgb = c; }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${face ? 'roughnessFactor = mix(roughnessFactor, .46, gFace);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${tex ? `{ vec3 w = pow(abs(normalize(vRN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vRP * float(${scale.toFixed(1)});
        vec2 a = texture2D(uDet, q.zy).xy - .5, b = texture2D(uDet, q.xz).xy - .5, c = texture2D(uDet, q.xy).xy - .5;
        vec3 o = vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z;
        normal = normalize(normal + normalMatrix * o * float(${(amount * 2).toFixed(2)}) * (1. - gFace)); }` : ''}
      ${face ? 'if (gFace > .01) { vec3 n = texture2D(uFN, gFU).xyz * 2. - 1.; normal = normalize(mix(normal, normalize(normalMatrix * (uHead * fromHead(n))), gFace)); }' : ''}`)
      .replace('#include <opaque_fragment>', RIM(rimPow, rimAmt).replace('outgoingLight = mix', `outgoingLight += gPatch + diffuseColor.rgb * float(${lift.toFixed(2)}); outgoingLight = mix`) + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'surf' + key + lift; return m;
}
// Groomed fur. Shells: thin layers pushed out along the hair direction, each keeping only the strands that reach it.
// Strands: real geometry for the outline and the mohawk. Both bend with uSway, so hair lags and flutters.
export function fur(m, { shells = 0, stiff = 1, rimAmt = .7, soft, lift = 0, lo = .20, hi = 1.55 }) {
  (m.defines ??= {}).VIVID = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, rim, life);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 _flow; attribute float _len; ${shells ? 'attribute float aSh; varying float vH, vLen; varying vec3 vB, vFl;' : ''} varying vec3 vWR; uniform vec3 uSway; uniform float uTm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${VWR} float fl = sin(uTm * 17. + position.z * 23. + position.y * 9.) * .5 + sin(uTm * 29. + position.x * 31.) * .3;
      ${shells ? 'vH = aSh; vLen = _len; vB = position; vFl = _flow; transformed += normal * _len * aSh * (1. - .32 * aSh) * .80 + _flow * _len * aSh * aSh * .85 + uSway * (1. + .25 * fl) * _len * aSh * aSh * .55;'
      : `{ float q = _len * _len * ${(stiff).toFixed(2)}; transformed += (uSway * (1. + .22 * fl) + vec3(fl * .10 * length(uSway), 0., 0.)) * q; }`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWR; uniform vec3 uRimL, uRimR; uniform float uFlash; ${shells ? 'varying float vH, vLen; varying vec3 vB, vFl; vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${shells ? `{ vec3 w = vB * 235.; w += .55 * sin(vB.yzx * 97.) ; vec3 c = floor(w), f = fract(w) - .5; vec3 r = h3(c); vec3 o = f - (r - .5) * .45; o -= vFl * dot(o, vFl);
        float reach = .55 + .45 * r.z, k = vH / reach, d = length(o) / mix(.62, .10, k); if (vH > 0.) { if (k > 1. || vLen < .0022) discard; ${soft ? 'diffuseColor.a = clamp((1. - d) / max(fwidth(d), .001) + .5, 0., 1.); if (diffuseColor.a < .05) discard;' : 'if (d > 1.) discard;'} }
        float cl = sin(vB.x * 61. + sin(vB.y * 43.) * 2.) * sin(vB.z * 57. + vB.y * 22.); diffuseColor.rgb *= mix(float(${lo.toFixed(2)}), float(${hi.toFixed(2)}), vH * vH * .55 + vH * .45) * (.78 + .5 * r.x) * (1. + .16 * cl); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, .60), r.y * .32 * vH); }` : ''}`)
      .replace('#include <opaque_fragment>', RIM(2, rimAmt).replace('outgoingLight = mix', `outgoingLight += diffuseColor.rgb * float(${lift.toFixed(2)}); outgoingLight = mix`) + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fur' + shells + stiff + !!soft + lift + lo; return m;
}

// Astra's models share one layout: <name>.glb with named parts, and tex/<name>_{c,n,m}.webp. Red channel of m: 255 = lamps, 128 = paint that may be recoloured.
export function part(A, f, n) { const k = A[f].userData.parts ??= (() => { const o = {}; A[f].updateMatrixWorld(true); A[f].traverse(q => { if (q.isMesh) o[q.name] = { g: q.geometry, p: q.getWorldPosition(new THREE.Vector3()) }; }); return o; })(); return n ? k[n] : k; }
export function skinned(A, f, o = {}, std = {}) { return surface(new THREE.MeshStandardMaterial({ map: A[f + '_c'], normalMap: A[f + '_n'], roughnessMap: A[f + '_m'], metalnessMap: A[f + '_m'], roughness: 1, metalness: 1, envMapIntensity: 1.3, ...std }), { key: f + (o.key || ''), chop: { keep: !o.tint, glow: o.glow ?? 5 }, tint: o.tint || new THREE.Color(1, 1, 1), rimAmt: o.rim ?? .4, lift: o.lift ?? .15, back: o.back, u: o.u || { uFlash: { value: 0 } } }); }
