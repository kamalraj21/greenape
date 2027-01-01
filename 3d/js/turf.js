// Bring the colour back. Gang blocks are drained of colour; every wall Greenape paints floods its block again.
// The colour lives in world space: one circle per wall, read by every street material through the shared fog code.
import { THREE, clamp, damp } from './core.js';
const V = THREE.Vector3, N = 5, FULL = 92, rnd = (a, b) => a + Math.random() * (b - a);
// One array for everybody: x, z, radius and front glow per wall, then the overall amount. Uniform cloning keeps typed arrays by reference.
const pack = new Float32Array((N + 1) * 4);
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u.fogColor) u.uTurf = { value: pack }; } THREE.UniformsLib.fog.uTurf = { value: pack };
const C = THREE.ShaderChunk;
C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n#ifndef VIVID\nvarying vec3 vTurf;\n#endif');
C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n#ifndef VIVID\nvTurf = mvPosition.xyz * mat3(viewMatrix) + cameraPosition;\n#endif');
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth;
#ifndef VIVID
  varying vec3 vTurf; uniform vec4 uTurf[${N + 1}];
  float tfH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float tfN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(tfH(i), tfH(i + vec2(1., 0.)), f.x), mix(tfH(i + vec2(0., 1.)), tfH(i + vec2(1., 1.)), f.x), f.y); }
  vec3 turf(vec3 c){ vec4 o = uTurf[${N}]; if (o.x < .004) return c;
    vec2 p = vTurf.xz; float d = 1e3, g = 0., k0 = 1., hy = (vTurf.y - 2.) * (vTurf.y - 2.);
    for (int i = 0; i < ${N}; i++) { vec4 s = uTurf[i]; if (s.z < .05) continue; vec2 v = p - s.xy; float q = sqrt(dot(v, v) + hy) - s.z; if (q < d) { d = q; k0 = clamp(s.z * .12, .1, 1.); } if (s.w > .01) g += s.w * exp(-abs(q + .8) * .62); }
    if (abs(d) < 6.) d += ((tfN(p * .33 + vTurf.y * .5) - .5) * 7. + (tfN(p * 1.3 + vTurf.y * 1.7) - .5) * 2.4) * k0;   // ragged edge, only worked out near one
    float on = smoothstep(.5, -.9, d), l = dot(c, vec3(.27, .60, .13));
    vec3 ink = c, pop = c; if (on < .99) { float red = smoothstep(.34, .16, max(c.g, c.b) / (c.r + 1e-4)) * smoothstep(.02, .12, c.r);
    ink = vec3(l) * vec3(.84, .91, 1.08) * .98; ink = mix(ink, c * .9, red * .62); }
    // painted blocks: richer colour, a wash of street-party hues on the buildings, and paint splashed on the pavement
    if (on > .01) { float hue = tfN(p * .055 + 3.) * 4.; vec3 w = hue < 1.3 ? vec3(1.25, .55, 1.15) : hue < 2. ? vec3(.5, 1.25, 1.2) : hue < 2.7 ? vec3(1.35, 1., .45) : vec3(.6, 1.35, .5);
    pop = max(mix(vec3(l), c, 1.30), 0.) * (1.14 + .40 * smoothstep(.5, 2., l)); pop = mix(pop, pop * .7 + l * w * .75, .42 * smoothstep(.25, 1.6, vTurf.y) * (1. - smoothstep(.6, 1.6, l)));
    if (vTurf.y < .22 && vTurf.y > .07) { float b = tfN(p * .9 + 20.) * .72 + tfN(p * 3.1) * .28, m = max(smoothstep(.60, .63, b), smoothstep(.80, .84, tfN(p * 6.5)) * smoothstep(.46, .58, b)) * smoothstep(70., 35., vFogDepth), h = tfN(p * .23 + 50.);   // paint on the pavement only: the road stays readable
      vec3 k = h < .36 ? vec3(.25, 1., .08) : h < .5 ? vec3(1., .08, .48) : h < .64 ? vec3(1., .5, .04) : vec3(.08, .6, 1.); pop = mix(pop, k * (.08 + l * 1.5), m * .8); } }
    c = mix(c, mix(ink, pop, on), o.x);
    if (g < .004) return c; return c + (l * 2.2 + .10) * g * mix(vec3(.30, 1.5, .14), vec3(1.5, .16, .9), smoothstep(.35, .65, tfN(p * .21 + 9.))) * o.x; }
#endif`);
C.fog_fragment = C.fog_fragment + '\n#if defined( USE_FOG ) && ! defined( VIVID )\n\tgl_FragColor.rgb = turf( gl_FragColor.rgb );\n#endif';
// things that always keep their colour: characters, machines, murals and pick-ups
export const vivid = m => { (m.defines ??= {}).VIVID = ''; return m; };

export function makeTurf({ G, W, track, mix, add, snd, pop, buzz, low }) {
  const S = W.walls.map(() => ({ r: 0, v: 0, on: false, glow: 0 })), T = { all: false, lit: 0, amount: 0, here: 0 }, P = new V(), D = new V();
  const COL = [[.16, .75, .03], [.85, .03, .32], [.9, .38, .01], [.02, .45, .85]];
  const burst = w => { const n = low ? 46 : 90; for (let i = 0; i < n; i++) { const c = COL[i % 4], k = rnd(.7, 1.2); P.copy(w.c).addScaledVector(w.x, rnd(-.5, .5) * w.w); P.y += rnd(-1, 1.5); D.copy(w.n).multiplyScalar(rnd(2, 11)).addScaledVector(w.x, rnd(-7, 7)); D.y = rnd(2, 9); mix.emit(P, D.clone(), { life: rnd(.7, 1.6), size: rnd(.04, .14), grav: 9, drag: .6, floor: 1, r: c[0] * k, g: c[1] * k, b: c[2] * k, k: 2, spin: 6 }); } };
  T.snap = () => { W.walls.forEach((w, i) => { const s = S[i]; s.on = w.hit; s.r = w.hit ? FULL : 0; s.v = 0; s.glow = 0; }); T.all = W.walls.every(w => w.hit); if (T.all) S.forEach(s => s.r = 400); T.q = 0; T.amount = 0; T.here = 0; T.party = 0; };
  T.step = dt => {
    const live = G.mode !== 'menu', all = W.walls.every(w => w.hit); let lit = 0, here = 0;
    T.amount = damp(T.amount, live ? 1 : 0, live ? 1.5 : 6, dt); if (G.mode === 'menu') { T.all = all; }
    W.walls.forEach((w, i) => {
      const s = S[i]; if (w.hit) lit++;
      if (w.hit && !s.on) { s.on = true; s.glow = .5; s.v = 9; s.hold = G.mode === 'spray'; if (live && G.mode === 'spray') burst(w); }
      if (!w.hit && s.on) { s.on = false; s.v = 0; s.r = Math.min(s.r, FULL); }
      if (s.on) { const goal = all && T.all ? 400 : FULL; if (s.hold) { if (G.mode === 'spray') { s.r = damp(s.r, 8.5, 4, dt); } else { s.hold = false; s.glow = 1; T.wave?.(w); } }   // wait for him to ride off, then race down the street ahead of him
        else if (s.r < goal) { s.v = Math.min(s.v + 20 * dt, goal > FULL ? 90 : 46); s.r = Math.min(goal, s.r + s.v * dt); s.glow = s.r >= goal ? damp(s.glow, 0, 3, dt) : Math.max(damp(s.glow, .7, 1, dt), .7); } else s.glow = damp(s.glow, 0, 2.5, dt); }
      else { const leak = G.mode === 'spray' && G.wall === w ? 1.4 + 5.2 * clamp((w.cov || 0) / (w.cells || 1) / .78) : 0; if (leak) { s.r = damp(s.r, leak, 5, dt); s.glow = .10; } else { s.r = Math.max(0, s.r - Math.max(12, s.r * 1.5) * dt); s.glow = damp(s.glow, 0, 4, dt); } }
      pack.set([w.c.x, w.c.z, s.r, s.glow], i * 4); const q = Math.hypot(w.c.x - T.px, w.c.z - T.pz); if (q < s.r) here = 1;
    });
    // the last wall: the whole street at once
    if (all && !T.all && live && G.mode !== 'over') { if (G.mode === 'ride' && (T.q = (T.q || 0) + dt) > 1.2) { T.all = true; T.q = 0; S.forEach(s => { s.v = 40; s.glow = 1; s.hold = false; }); T.finale?.(); } } else if (!all) { T.all = false; T.q = 0; }
    T.lit = lit; T.here = damp(T.here, here, 2.2, dt); T.party = damp(T.party || 0, T.all && live ? 1 : 0, 1.6, dt); W.mood.value.set(T.amount, T.here, T.party); pack.set([T.amount, 0, 0, 0], N * 4); track.at(G.s, G.x, P); T.px = P.x; T.pz = P.z;
  };
  T.r = () => Math.max(...S.map(s => s.r)); return T;
}
