// Body motion: every rider and vehicle moves on springs, so blows whip through hips, chest, head and bike instead of stopping at the arm.
import { THREE, clamp } from './core.js';
const V = THREE.Vector3;
export class Springs {   // named channels with a target, a stiffness and a looseness
  constructor(def) { this.c = {}; for (const k in def) this.c[k] = { x: 0, v: 0, t: 0, w: def[k][0], z: def[k][1], m: def[k][2] ?? 9 }; }
  aim(t, w = 0, z = .55) { for (const k in this.c) { const c = this.c[k]; c.t = t?.[k] || 0; c.fw = w; c.fz = z; } }
  kick(o, m = 1) { for (const k in o) if (this.c[k]) this.c[k].v += o[k] * m; }
  step(dt) { if (dt <= 0) return; const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; for (const k in this.c) { const c = this.c[k], w = c.fw || c.w, z = c.fw ? c.fz : c.z; for (let i = 0; i < n; i++) { c.v += ((c.t - c.x) * w * w - 2 * z * w * c.v) * h; c.x += c.v * h; } if (Math.abs(c.x) > c.m) { c.x = Math.sign(c.x) * c.m; c.v *= -.2; } } }
  get(k) { return this.c[k].x; }
  zero() { for (const k in this.c) Object.assign(this.c[k], { x: 0, v: 0, t: 0, fw: 0 }); }
}
// ox oy oz hips, cp cy cr chest, hp hy hr head, sq squash, br bp by bike roll, pitch and hop, st handlebar shake, bz stretch along the road
export const bodySprings = () => new Springs({ ox: [17, .34, .5], oy: [19, .32, .5], oz: [17, .4, .4], cp: [15, .32, 1.1], cy: [15, .32, 1.5], cr: [14, .30, 1.15], hp: [19, .22, 1.0], hy: [18, .24, 1.3], hr: [18, .22, 1.0], sq: [27, .24, .38], br: [12, .26, .75], bp: [13, .32, .6], by: [17, .3, .6], st: [30, .10, .7], bz: [17, .36, .35] });
// Greenape's fist moves. hit = when the blow lands, body keys = [time, hips, chest and head], s = side of the target (+1 left of the bike)
export const MOVES = {
  jab: { dur: .40, hit: .40, grow: .55, back: 5, body: [[0, {}], [.05, { ox: -.13, oy: -.03, cr: .30, cy: .75, hy: .1, cp: -.05 }], [.28, { ox: .34, oy: .12, cr: -.62, cy: -.30, hr: .30, hy: .5, cp: .10 }], [.62, { ox: .06, cr: -.12, cy: .1 }], [1, {}]] },
  back: { dur: .42, hit: .42, grow: .55, back: 6, body: [[0, {}], [.04, { ox: -.10, oy: -.02, cr: .20, cy: -1.0, hy: .9, cp: .16 }], [.27, { ox: .30, oy: .14, cr: -.46, cy: .85, hy: -.2, cp: -.12 }], [.66, { ox: .05, cy: .25 }], [1, {}]] },
  slam: { dur: .54, hit: .50, grow: .75, back: 9, two: true, body: [[0, {}], [.04, { ox: -.10, oy: .46, oz: .02, cr: .20, cp: -.55, cy: .3, hp: .3, sq: -.12 }], [.40, { ox: .36, oy: .04, cr: -.80, cp: .55, cy: .35, hp: -.3, sq: .14 }], [.72, { ox: .10, cr: -.2, cp: .2 }], [1, {}]] },
  upper: { dur: .50, hit: .44, grow: .75, back: 7, body: [[0, {}], [.04, { ox: .04, oy: -.17, cr: -.38, cp: .42, cy: .55, hp: -.3, sq: .16 }], [.30, { ox: .26, oy: .50, cr: -.10, cp: -.42, cy: -.35, hp: .1, sq: -.15 }], [.70, { oy: .12, cp: -.1 }], [1, {}]] },
  bat: { dur: .50, hit: .47, grow: .30, back: 7, body: [[0, {}], [.05, { ox: -.14, oy: .22, cr: .32, cy: -.95, hy: .9, cp: -.16 }], [.33, { ox: .34, oy: .10, cr: -.55, cy: .95, hy: -.3, cp: .22 }], [.72, { ox: .05, cy: .35, cr: -.1 }], [1, {}]] },
  lash: { dur: .50, hit: .47, grow: .20, back: 4, body: [[0, {}], [.05, { ox: -.14, oy: .20, cr: .34, cy: .7, cp: -.30 }], [.33, { ox: .24, oy: .06, cr: -.45, cy: -.30, cp: .34 }], [.72, { cp: .1 }], [1, {}]] },
  throw: { dur: .46, hit: .47, grow: .30, back: 4, body: [[0, {}], [.05, { oy: .20, oz: -.10, cp: -.42, cy: .85 }], [.32, { oy: .10, oz: .16, cp: .48, cy: -.45 }], [.72, { cp: .1 }], [1, {}]] },
  aim: { dur: .46, hit: .42, grow: .12, back: 3, body: [[0, {}], [.05, { oy: .06, ox: -.05, cy: .25, cr: .05 }], [1, {}]] }
};
const FLIP = { ox: 1, cy: 1, cr: 1, hy: 1, hr: 1 };
export function bodyAt(mv, k, s, out = {}) { const B = mv.body; let i = 0; while (i < B.length - 1 && k >= B[i + 1][0]) i++; for (const n in out) delete out[n]; const t = B[i][1]; for (const n in t) out[n] = t[n] * (FLIP[n] ? s : 1); return out; }
// ---- cars: suspension, dents of squash and stretch, and barrel rolls that turn about the middle of the car
export const carSprings = () => new Springs({ sq: [21, .22, .42], sx: [21, .24, .4], rz: [13, .22, .5], rx: [13, .26, .35], y: [16, .3, .5] });
export function carFly(c, dt, land) {   // c.y, c.vy, c.fl roll angle, c.fw roll speed
  c.fl ??= 0; if (!(c.up > 0)) return; c.up -= dt; c.vy -= 17 * dt; c.y += c.vy * dt; c.fl += c.fw * dt; if (c.y <= 0) { const hard = -c.vy; c.y = 0; if (hard > 2.2) { c.vy = hard * .46; c.fw *= .62; c.fx.kick({ sq: hard * .85, rx: hard * .12 * (Math.random() < .5 ? -1 : 1), rz: hard * .10 * Math.sign(c.fw || 1) }); land?.(c, hard); } else c.vy = 0; }
  if (c.y <= 0 && c.vy === 0) { const g = Math.round(c.fl / Math.PI) * Math.PI; c.fl += (g - c.fl) * (1 - Math.exp(-7 * dt)); }
}
export function carPose(g, c, dt) {   // after position and heading are set
  const f = c.fx, S = Math.abs(Math.sin(c.fl || 0)), C = Math.cos(c.fl || 0); f.step(dt); const q = f.get('sq'), x = f.get('sx'); g.position.y += (c.fl ? .95 * S + .62 * Math.abs(C) - .62 * C : 0) + f.get('y') * .5; g.rotation.order = 'YXZ'; g.rotation.z += c.fl || 0; g.scale.set(1 + q * .45 - x, 1 - q + x * .5, 1 + q * .35 + x * .3); const b = g.userData.body; b.rotation.z = f.get('rz'); b.rotation.x = f.get('rx');
}
