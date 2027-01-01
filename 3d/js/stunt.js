// Stunt attacks. No new buttons: jump then hit, nitro then hit, brake and kick.
import { THREE, clamp, damp, smooth, LANE } from './core.js';
import { MOVES } from './body.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
export function makeStunt(c) {
  const { G, F, hero, track, snd, pop, buzz, mix, hitFx, sparks, damage, boot1, foes, fill, comboUp, aimPt, onStunt } = c, T1 = new V(), HP = new V(), K = { n: { slam: 0, wheel: 0, swing: 0 } }; F.stunt = null; F.stc = 0; F.nitT = 9; F.sn = K.n;
  const pickE = (a, b, w) => { let r = null, rv = 1e9; for (const e of foes()) { if (e.st === 'shove' || e.st === 'lock' || (e.k === 'cop' && !e.mad)) continue; const d = track.delta(e.s, G.s), dx = Math.abs(e.x - G.x); if (d > a && d < b && dx < w && Math.abs(d) + dx < rv) { rv = Math.abs(d) + dx; r = e; } } return r; };
  const begin = (k, e, o = {}) => { F.atk = 0; F.kick = 0; hero.S.kick = hero.S.kk = hero.S.cham = 0; F.buf = 0; F.stunt = { k, e, side: e ? Math.sign(e.x - G.x || 1) : 1, t: 0, hit: 0, ...o }; F.tgt = e; F.stc = F.style === 'dare' ? 1.0 : 1.7; K.n[k]++; G.lunge = null; G.inv = Math.max(G.inv, .35); };
  K.hit = () => {   // called on a press of HIT; true if it became a stunt
    if (F.stunt || F.lock || F.stc > 0 || F.raging > 0 || G.mode !== 'ride') return !!F.stunt;
    if (G.y > .40) { const e = pickE(-4.5, 11, 5.6); if (!e) return false; const full = !!G.trick || (G.tricks || 0) > 0 || !!G.big; begin('slam', e, { full, hang: .11 }); if (G.trick) G.trick = null; G.vy = Math.max(G.vy, 1.5); snd.whoosh(.55); hero.S.P.kick({ oy: 6, cp: -8, sq: -6 }); return true; }
    if (F.nitT < .75 && G.nitro > 8) { const e = pickE(-1.5, 9, 4.8); if (!e) return false; begin('wheel', e); G.nitro = Math.max(0, G.nitro - 12); snd.tone(90, 300, .35, 'sawtooth', .1); snd.whoosh(.6); return true; }
    return false;
  };
  K.kick = () => { if (F.stunt) return true; if (F.lock || F.stc > 0 || F.raging > 0 || G.mode !== 'ride' || !(G.duck > .35) || G.y > .05) return false; const e = pickE(-4.2, 3.6, 4.8); if (!e) return false; begin('swing', e); snd.shot('skid', .6, 1.15); snd.whoosh(.8); return true; };
  const open = e => { e.open = 1.6; e.hits = 0; if (F.tell === e) F.tell = null; }, ring = (n, col, sp) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; mix.emit(T1, new V(Math.cos(a) * sp, rnd(.3, 1.2), Math.sin(a) * sp + 0).add(c.carry(new V())), { life: rnd(.35, .6), size: rnd(.3, .55), grow: 1.8, r: .42, g: .40, b: .40, a: .34, k: 1 }); } sparks(T1, n, col, 7); };
  function done(name, pts) { F.stunt = null; Object.assign(hero.S, { act: null, two: false, grow: 0, sw: 0, hitP: null }); hero.S.P.aim(null); G.wz = 0; F.cd = .12; if (name) { onStunt?.(name, pts); } }
  K.stop = () => { if (F.stunt) done(); G.sy = 0; G.wz = 0; };
  K.step = dt => {
    F.stc -= dt; F.nitT = G.boost > .55 ? 0 : F.nitT + dt; const q = F.stunt; if (!q) { G.wz = 0; return; } const S = hero.S, e = q.e, live = e?.on && e.st !== 'ko'; q.t += dt; G.inv = Math.max(G.inv, .2);
    if (G.mode !== 'ride' || q.t > 1.3) { K.stop(); return; }
    if (q.k === 'slam') {   // hang, then drop on him with both fists
      const up = q.t < q.hang; S.act = 'slam'; S.two = true; S.actW = 1; S.actSide = q.side > 0 ? -1 : 1; S.actK = up ? .24 + .08 * q.t / q.hang : G.y > .55 ? .34 : .50; S.grow = .55; S.sw = !up; S.actDir.set(S.actSide * .5, -.6, .5).normalize(); S.hitP = !up && live ? aimPt(e, q.side, 1.5, .2, HP) : null; S.P.aim(up ? { oy: .5, cp: -.6, hp: .3, sq: -.14 } : { oy: .10, cp: .6, hp: -.2, sq: .06, bp: -.25 }, 38, .6);
      if (!up) { G.vy = Math.min(G.vy, -17); } else G.vy = Math.max(G.vy, .5); if (live) { G.x = damp(G.x, clamp(e.x - q.side * 1.05, -LANE, LANE), 15, dt); const d = track.delta(e.s, G.s); e.s = track.wrap(e.s - (d - .5) * (1 - Math.exp(-11 * dt))); e.v = G.v; }
      if (!up && G.y <= .05) { G.shake = Math.max(G.shake, .85); G.punch = 1; buzz(70); snd.thump(1); snd.crash(.5); track.at(G.s + .4, G.x, T1, .15); ring(18, [4, 2, .5], 6); S.P.kick({ sq: 15, cp: 9, by: -5 }); F.mt = F.t; F.mk = 'slam'; let n = 0; if (live && Math.abs(track.delta(e.s, G.s)) < 4.5 && !c.reads(e, 'stunt')) { open(e); damage(e, (q.full ? 4 : 2) + (F.style === 'dare' ? 1 : 0), q.side); n++; } for (const o of foes()) if (o !== e && Math.abs(track.delta(o.s, G.s)) < 5 && Math.abs(o.x - G.x) < 4.8) { damage(o, 1, Math.sign(o.x - G.x || 1), true); n++; } done(q.full ? 'Meteor slam' : 'Air slam', n ? (q.full ? 90 : 45) : 0); }
    } else if (q.k === 'wheel') {   // front wheel up, then down on him
      const T = .30; if (live) { G.x = damp(G.x, clamp(e.x - q.side * (q.t < T ? 1.5 : .75), -LANE, LANE), 12, dt); const d = track.delta(e.s, G.s); e.s = track.wrap(e.s - (d - 1.35) * (1 - Math.exp(-9 * dt))); e.v = G.v; }
      if (q.t < T) { G.wz = smooth(0, T * .8, q.t) * .95; S.P.aim({ cp: .35, oz: -.12, oy: .16, hp: -.2 }, 30, .6); } else { G.wz = Math.max(0, .95 * (1 - (q.t - T) / .09)); S.P.aim({ cp: .5, oy: .05, oz: .08 }, 36, .6); }
      if (!q.hit && q.t > T + .08) { q.hit = 1; G.shake = Math.max(G.shake, .8); G.punch = 1; buzz(60); snd.thump(1); snd.shot('clank', .8, .8); track.at(G.s + 1.2, G.x, T1, .3); ring(12, [4, 2, .5], 6); S.P.kick({ sq: 11, by: -4, bp: -4, cp: 8 }); F.mt = F.t; F.mk = 'slam'; const ok = live && Math.abs(track.delta(e.s, G.s)) < 5 && !c.reads(e, 'stunt'); if (ok) { open(e); damage(e, F.style === 'dare' ? 3 : 2, q.side); } q.ok = ok; }
      if (q.t > T + .24) done('Wheelie smash', q.ok ? 50 : 0);
    } else {   // nose down, the whole bike pivots on the front wheel and the back wheel sweeps round
      const T = .56, k = clamp(q.t / T), a = k * k * (3 - 2 * k); G.sy = q.side * a * Math.PI * 2; G.wz = -.30 * Math.sin(k * Math.PI); S.P.aim({ ox: -q.side * .1, cr: q.side * .4 * Math.sin(k * Math.PI), cp: .3, oy: -.04 }, 30, .6); G.v = Math.max(9, G.v - 7 * dt); if (live && q.hit < 1) { G.x = damp(G.x, clamp(e.x - q.side * 1.75, -LANE, LANE), 12, dt); const d = track.delta(e.s, G.s); e.s = track.wrap(e.s - (d - .3) * (1 - Math.exp(-10 * dt))); e.v = G.v; }
      if (Math.random() < dt * 60) { hero.tilt.updateWorldMatrix(true, false); T1.set(0, .15, -.9).applyMatrix4(hero.tilt.matrixWorld); mix.emit(T1, new V(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), { life: .5, size: .4, grow: 1.4, r: .5, g: .48, b: .5, a: .3, k: 1 }); }
      const sweep = s => { for (const o of foes()) if (Math.sign(o.x - G.x || 1) === s && Math.abs(track.delta(o.s, G.s)) < 4 && Math.abs(o.x - G.x) < 4 && !(o.k === 'cop' && !o.mad) && !c.reads(o, 'stunt')) { boot1(o, s); q.n = (q.n || 0) + 1; } }; if (q.hit < 1 && a > .22) { q.hit = 1; sweep(q.side); } else if (q.hit < 2 && a > .72) { q.hit = 2; sweep(-q.side); }
      if (k >= 1) { G.sy = 0; done('Tail whip', q.n ? 40 * q.n : 0); }
    }
  };
  return K;
}
