// The lock-up: a rider grabs Greenape and the two bikes wrestle, handlebar to handlebar.
// Both bikes are bodies with weight, sideways speed and grip, tied together by their arms. A shove is worth the momentum you bring:
// leaning on him does little, swinging away and slamming back does a lot. Balance runs from -1 (Greenape thrown) to +1 (the rider thrown).
import { THREE, clamp, damp, LANE } from './core.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
const MASS = { rat: .85, hyena: .92, boar: 1.25, cop: 1.1 }, LINE = { rat: ['Got you!', 'Come here!'], boar: ['Off the road!', 'Hold still!'], hyena: ['Dance with me!', 'Hee hee, got you!'] };
const TOUCH = 1.20, SLACK = 1.60, ARMS = 44, GRIP = 3.0;
export function makeLock(c) {
  const { G, F, hero, track, traffic, W, snd, pop, buzz, score, hurt, hitFx, sparks, jolt, ko, fling, say, fill, comboUp, streak, damageFx, boot, parkedBy, aimPt } = c, T1 = new V(), T2 = new V(), HP1 = new V(), HP2 = new V(), IM = new THREE.Matrix4();
  const K = { n: 0, won: 0, lost: 0, tm: 0 }; F.lock = null; F.lockT = -9; F.lk = K;
  const road = m => !G.truce && (G.nd > m || G.nd < -4 || !G.next) && !(G.tags && G.hd < m && G.hd > 0);
  K.can = e => !F.lock && e.tough && e.k !== 'cop' && (e.lks || 0) < (e.boss ? 3 : e.rv ? 2 : 1) && !e.flee && F.t - F.lockT > (e.boss ? 8 : 5) && F.frenzy <= 0 && !(F.raging > 0) && !F.stunt && !F.fly() && G.mode === 'ride' && G.y < .05 && !G.can && road(30) && !W.ramps.some(r => { const d = track.delta(r.s, G.s); return d > -4 && d < 45; }) && G.inv < 1.4 && Math.abs(track.delta(e.s, G.s)) < 2.6 && Math.abs(e.x - G.x) < 3.4 && ['ride', 'stun', 'wind'].includes(e.st);
  K.start = e => {
    const side = Math.sign(e.x - G.x || 1); e.lks = (e.lks || 0) + 1; e.st = 'lock'; e.tt = 0; e.w = 0; e.it = e.rig.S.item; e.rig.S.item = null; F.tell = null; G.lunge = null; F.kick = 0; hero.S.kick = hero.S.kk = hero.S.cham = 0; K.n++;
    F.lock = { e, side, b: 0, t: 0, vG: G.vx * .4, vE: 0, ph: 'rest', pt: 0, need: rnd(.75, 1.0), cd: 0, jab: 0, kerb: 0, att: 0, trap: 0, m: (MASS[e.k] || 1) * (e.boss ? 1.25 : 1) };
    if (F.style === 'brawl') F.lock.b = .15; if (F.ch) { F.lock.b += .13 * F.ch; F.ch = 0; }   // a charged fist starts him off balance
    hero.S.P.kick({ cr: -side * 9, cy: side * 6, st: 12, br: side * 3 }); e.rig.S.P.kick({ cr: side * 7, st: 10 }); snd.shot('clank', .7, .9); snd.crash(.3); G.shake = Math.max(G.shake, .4); buzz(40); pop('Lock-up!', '#ffc21a', true); if (LINE[e.k]) say(e, LINE[e.k][K.n % 2], 1.3, true); trap();
  };
  // something to shove him into: a car in the lanes on his side, far enough off to see it coming
  function trap() {
    const L = F.lock, x = (G.x + L.e.x) / 2 + L.side * 2.1, lane = [-5.5, -1.9, 1.9, 5.5].reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), away = x < 0, d0 = away ? 118 : 88; L.trap = 0;
    if (traffic.some(t => !t.hit && Math.abs(t.x - lane) < 1 && track.delta(t.s, G.s) > 25 && track.delta(t.s, G.s) < 100)) return;
    const q = traffic.find(t => { const d = track.delta(t.s, G.s); return d < -14 || d > 112; }); if (!q) return; const s = track.wrap(G.s + d0); if (W.ramps.some(r => Math.abs(track.delta(r.s, s)) < 20)) return;
    Object.assign(q, { sq: false, dir: away ? -1 : 1, v: away ? -10 : 5.5, s, x: lane, near: false, ps: false, hk: false, spin: 0, y: 0, sv: 0, vy: 0, up: 0, fl: 0, fw: 0, hit: false }); q.fx.zero();
  }
  K.end = (next = 'ride', cd = 1.4) => { const L = F.lock; if (!L) return; if (globalThis.LOG) globalThis.LOG(new Error().stack.split('\n').slice(2, 4).map(q => q.trim().split(' ')[1]).join('<')); const e = L.e, S = e.rig.S; F.lock = null; F.lockT = F.t; K.tm += L.t; S.item = e.it; S.hitP = null; S.act = null; S.sw = 0; if (F.tell === e) F.tell = null; if (e.st === 'lock') { e.st = next; e.tt = 0; e.cd = cd; e.vx = L.side * 3; e.w = 0; } G.vx = L.vG * .5; if (hero.S.act === 'aim' && !(F.atk > 0)) hero.S.act = null; if (!(F.atk > 0)) hero.S.hitP = null; };
  K.win = why => { const L = F.lock; if (!L) return; const e = L.e, s = L.side; K.won++; K.end('ride', 9); G.slow = .34; streak(); fill(18); score(70, why || 'Thrown off', '#7dff3a'); boot(e, s); };
  function lose() { const L = F.lock, s = L.side, e = L.e; K.lost++; K.end('ride', 2); e.v = G.v; G.lunge = { x: clamp(G.x - s * 3.4, -LANE, LANE), t: .32 }; if (G.inv > 0) G.inv = 0; hurt('Thrown!'); }
  const bal = v => { const L = F.lock; if (!L) return; L.b = clamp(L.b + v, -1, 1); if (L.b >= 1) K.win(); else if (L.b <= -1) lose(); };
  // a blow while locked. Hitting as he winds up stops him cold; mashing fades fast.
  K.hit = (n, far) => {
    const L = F.lock, e = L.e, s = L.side, wind = (L.ph === 'pull' || L.ph === 'punch') && e.w > .30 && F.cl, big = wind || far || n > 1;
    e.flash = 1; damageFx(e, s, big ? 1.1 : .6, big); L.vE += s * (big ? 3.2 : L.jab < 2 ? 1.6 : .3) / L.m; comboUp(); fill(5); if (wind) { rest(1.05); pop('Counter!', '#7dff3a'); score(25); snd.tone(300, 1200, .16, 'triangle', .14); G.slow = Math.max(G.slow || 0, .16); L.hot = 1.3; bal(.24); } else { L.jab++; bal((far ? .24 : n > 1 ? .12 : .07) * [1, .6, .25, .05][Math.min(3, L.jab - 1)]); } return true;
  };
  function rest(t) { const L = F.lock; L.ph = 'rest'; L.pt = 0; L.need = t; L.e.w = 0; }
  function clash(u) {
    const L = F.lock, e = L.e, s = L.side, pw = clamp(G.v / 20, .7, 1.5), pG = (L.st * s > .2 ? Math.max(0, L.vG * s) : 0) * pw, pE = Math.max(0, -L.vE * s) * L.m, db0 = clamp((pG * .045 - pE * (.034 + Math.min(.016, c.lvl() * .002)) * (G.runs < 4 ? .6 : 1)) * (L.t > 3.5 ? 1.7 : 1), -.36, L.t > 3.5 ? .38 : .26), k = clamp(u / 9), vm = (L.vG + L.vE * L.m) / (1 + L.m); let db = db0;
    L.cd = .16; L.jab = 0; L.vG = vm - s * u * .22; L.vE = vm + s * u * .22 / L.m; track.at(G.s + .3, (G.x + e.x) / 2, T1, 1.0); if (k > .35) hitFx(T1, k > .7); sparks(T1, 8 + 22 * k, [4, 2, .6], 6); snd.strike('kick', k > .55, s * .2); if (k > .5) snd.shot('clank', .5 * k, rnd(.85, 1.1)); G.shake = Math.max(G.shake, .2 + .5 * k); G.kick = (db > 0 ? s : -s) * k; G.stop = .03 + .05 * k; buzz(15 + 40 * k);
    jolt(e.rig, s, db > 0 ? .4 + k * .8 : .25); jolt(hero, -s, db < 0 ? .4 + k * .8 : .25); if (db > .05) { L.hot = 1.3; if (F.ch) { db = Math.min(.5, db * (1 + .3 * F.ch)); F.ch = 0; } } if (db > .12) { score(12); fill(5); G.punch = Math.max(G.punch || 0, .6 * k); } if (L.ph === 'slam') rest(rnd(.75, 1.15) - Math.min(.3, c.lvl() * .03)); bal(db);
  }
  // sideways physics for both bikes, in small steps. st is the player's steering.
  K.steer = (st, dt) => {
    if (F.lock.e.st !== 'lock') { K.end(); return; } const L = F.lock, e = L.e, s = L.side, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; L.st = st;
    L.arm = clamp((L.arm ?? 1) + (st * s > .25 ? -1.5 : 1.7) * dt, .30, 1); const sG = st * s > 0 ? st * L.arm : st;   // arms tire when he only leans; swinging away rests them
    for (let i = 0; i < n && F.lock; i++) {
      const gap = (e.x - G.x) * s, pull = gap > SLACK ? (gap - SLACK) * ARMS : 0, aE = L.ph === 'pull' ? s * 34 : L.ph === 'slam' ? -s * (46 + Math.min(8, c.lvl())) : clamp((1.42 - gap) * 14, -8, 8) * s - clamp(e.x * .5, -2, 2);
      L.vG += (sG * 40 + s * pull - L.vG * GRIP) * h; L.vE += (aE - s * pull / L.m - L.vE * GRIP) * h; G.x += L.vG * h; e.x += L.vE * h; L.cd -= h;
      const g2 = (e.x - G.x) * s; if (g2 < TOUCH) { const u = (L.vG - L.vE) * s, f = (TOUCH - g2) / 2; G.x -= s * f; e.x += s * f; if (u > 1.7 && L.cd <= 0) { clash(u); if (!F.lock) return; } else if (u > 0) { const vm = (L.vG + L.vE * L.m) / (1 + L.m); L.vG = L.vE = vm; if (st * s > .3) { bal(.02 * h); if (!F.lock) return; } } }
      // the kerb hurts whoever is pushed into it
      if (e.x * s > LANE && s * e.x > 0) { const v = L.vE * s; e.x = s * LANE; if (v > 2.6 && L.kerb <= 0) { L.kerb = .7; if (parkedBy(e) && L.t > 2 && L.b > .22) { const x = e; K.won++; K.end(); x.hp = x.boss ? x.hp : 0; ko(x, -s * .5, 'Parked him', false, 90); return; } track.at(e.s, e.x, T1, .3); sparks(T1, 26, [4, 2, .5], 7); snd.crash(.45); jolt(e.rig, -s, .8); pop('Kerbed!', '#7dff3a'); bal(.08); if (!F.lock) return; } L.vE = Math.min(L.vE * s, 0) * s; }
      if (-s * G.x > LANE) { const v = -L.vG * s; G.x = -s * LANE; if (v > 2.6 && L.kerb <= 0) { L.kerb = .7; track.at(G.s, G.x, T1, .3); sparks(T1, 26, [4, 2, .5], 7); snd.crash(.45); jolt(hero, s, .7); G.shake = Math.max(G.shake, .5); bal(-.10); if (!F.lock) return; } L.vG = -Math.min(-L.vG * s, 0) * s; }
    }
    L.kerb -= dt; L.hot = (L.hot || 0) - dt; G.vx = L.vG;
  };
  K.step = dt => {
    const L = F.lock; if (!L) return; const e = L.e, s = L.side, S = e.rig.S, H = hero.S; L.t += dt; L.pt += dt; L.trap += dt; e.flash = damp(e.flash, 0, 15, dt);
    if (G.mode !== 'ride' || !e.on || F.raging > 0) { K.end(); return; }
    if (G.y > .45) { K.end('stun'); e.open = 2.4; e.hits = 0; pop('Tore loose', '#7dff3a', true); return; }   // a ramp breaks the hold, and leaves him open to an air slam
    const d = track.delta(e.s, G.s); e.v = clamp(G.v + (.35 - d) * 5, 2, 60); e.s = track.wrap(e.s + e.v * dt); if (L.trap > 4.6) trap();
    if (L.t > 8.5) { if (L.b > .4) { K.win(); return; } if (L.b < -.4) { lose(); return; } if (L.b > .1) { K.end('stun'); e.open = 2.2; e.hits = 0; pop('Broke free', '#7dff3a'); } else K.end('ride', 1.6); return; }
    // nobody gets blindsided mid-wrestle: a car in Greenape's path drifts over to the rider's side, where it is a chance instead
    for (const t of traffic) if (!t.hit) { const g = track.delta(t.s, G.s); if (g > -2 && g < (t.dir < 0 ? 55 : 26) && (t.x - G.x) * s < 1.9 && (t.x - G.x) * s > -2.3) t.x = clamp(t.x + ((t.x - G.x) * s > -.9 ? s : -s) * dt * 8, -7.4, 7.4); }
    for (const t of traffic) if (!t.hit && Math.abs(track.delta(t.s, e.s)) < 3.0 && Math.abs(t.x - e.x) < 1.45 && Math.abs(t.x - e.x) < Math.abs(t.x - G.x)) { if (!(L.hot > 0 && L.b > .2 && L.t > 2)) { t.x += (Math.sign(t.x - e.x) || s) * dt * 14; continue; } K.won++; K.end(); G.inv = Math.max(G.inv, .8); fling(t); ko(e, s, 'Into traffic', false, 110); streak(); return; }
    if (L.ph === 'rest' && L.pt > L.need) { L.ph = ++L.att % 3 === 0 ? 'punch' : 'pull'; L.pt = 0; L.need = L.ph === 'punch' ? .72 : .58; snd.tone(520, 520, .07, 'square', .07); snd.tone(760, 760, .09, 'square', .07, .12); }
    else if (L.ph === 'pull' && L.pt > L.need) { L.ph = 'slam'; L.pt = 0; L.vE -= s * 2; snd.whoosh(.7); }
    else if (L.ph === 'slam' && L.pt > .55) rest(.7);
    else if (L.ph === 'punch' && L.pt > L.need) { rest(.9); L.sw = .3; if (G.duck > .35) { pop('Ducked', '#7dff3a'); score(20, 'Dodged'); L.b = Math.min(.95, L.b + .16); e.rig.S.P.kick({ cr: -s * 12, cy: s * 10 }); } else { jolt(hero, -s, 1.0, 'back'); track.at(G.s, G.x, T1, 1.5); hitFx(T1); snd.strike('', false, -s * .2); G.shake = Math.max(G.shake, .5); G.kick = -s * .7; buzz(35); bal(-.26); if (!F.lock) return; } }
    L.sw = (L.sw || 0) - dt; e.w = L.ph === 'pull' || L.ph === 'punch' ? clamp(L.pt / L.need) : 0; F.tell = e.w > 0 ? e : null; e.high = L.ph === 'punch';
    // both riders hang on to each other, and the bikes lean into the wrestle
    const gap = Math.abs(e.x - G.x), kn = clamp(1.5 - gap * .5, 0, 1), rub = gap < 1.34; if (rub && Math.random() < dt * 26) { track.at(G.s - .2, (G.x + e.x) / 2, T1, .55); sparks(T1, 3, [4, 2, .5], 3); }
    if (!(F.atk > 0)) { H.act = 'aim'; H.actK = 0; H.actW = damp(H.actW || 0, 1, 14, dt); H.actSide = s > 0 ? -1 : 1; H.hitP = aimPt(e, s, 1.42, .22, HP1); const q = clamp(L.vG * s / 7, -1, 1); H.P.aim({ ox: s * -.10 * (1 + q), cr: s * (.20 + .34 * q), cy: -s * .28, cp: .14, br: s * .16 * q, hr: s * .1, sq: .04 }); H.jaw = Math.max(H.jaw || 0, .5); }
    S.actSide = s > 0 ? 1 : -1; S.reach = gap; S.look = damp(S.look, S.actSide * .9, 8, dt); S.yaw = damp(S.yaw, S.actSide * .35, 8, dt); S.actW = damp(S.actW || 0, 1, 14, dt); S.jaw = .8;
    IM.copy(e.rig.tilt.matrixWorld).invert(); track.at(G.s, G.x + s * .22, HP2, 1.42 + G.y); HP2.applyMatrix4(IM); T2.copy(HP2).sub(T1.set(S.actSide * .25, 1.4, 0)).normalize(); S.actDir.copy(T2);
    if (L.sw > 0) { S.act = 'jab'; S.actK = .46; S.hitP = HP2; S.sw = 1; S.P.aim({ ox: -s * .28, cr: s * .55, cy: -s * .5 }, 34, .6); } else if (L.ph === 'punch') { S.act = 'jab'; S.actK = .24 * e.w; S.hitP = null; S.sw = 0; S.P.aim({ ox: s * .14 * e.w, cr: -s * .34 * e.w, cy: s * .75 * e.w, oy: .1 * e.w }); }
    else { S.act = 'aim'; S.actK = 0; S.hitP = HP2; S.sw = 0; const q = L.ph === 'pull' ? -e.w : L.ph === 'slam' ? 1 : .1; S.P.aim({ ox: -s * .2 * q, cr: s * .5 * q, cy: s * .2, cp: .12 }); }
    e.roll = damp(e.roll, clamp(L.vE * .055 + L.b * s * .22, -.6, .6), 10, dt); e.yaw = 0; if (L.b > .55 && Math.random() < dt * 5) S.P.kick({ st: 10, cr: s * 5 }); if (L.b < -.55 && Math.random() < dt * 5) H.P.kick({ st: 10, cr: -s * 5 });
  };
  // brushing a car while wrestling costs balance, not a heart
  K.bump = t => { const L = F.lock; if (L.bt > F.t) return; L.bt = F.t + .8; t.hit = true; t.fx.kick({ sq: 8, sx: 5, y: 5 }); t.sv = 0; track.at(G.s, (G.x + t.x) / 2, T1, .7); sparks(T1, 24, [4, 2, .5], 7); snd.crash(.5); jolt(hero, Math.sign(G.x - t.x || 1), .8); G.shake = Math.max(G.shake, .5); buzz(40); bal(-.22); };
  K.hud = () => { const L = F.lock; return L ? { t: L.b >= .45 ? 'He is slipping' : L.b <= -.45 ? 'You are slipping' : 'Lock-up', k: (L.b + 1) / 2, c: L.b >= 0 ? '#7dff3a' : '#ff5a4a' } : null; };
  return K;
}
