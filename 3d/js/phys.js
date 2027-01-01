// Solid things. Every vehicle on the street is a box with weight; one solver keeps them apart and passes the blow on.
// Positions are street coordinates: s along the road, x across it, y up. It runs after everyone has moved, twice a frame,
// so nothing can jump through anything. What a contact means (a crash, a scrape, a takedown) is decided in one place, below.
import { THREE, clamp, LANE } from './core.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
const BOX = { ape: [1.05, .38], rider: [1.05, .38], car: [2.15, .93], cop: [2.2, .95], van: [2.6, 1.05], parked: [2.15, .92] }, ROOF = { car: 1.16, cop: 1.28 }, MASS = { rat: .8, hyena: .95, boar: 1.5, cop: 1.2 };
export function makePhys(c) {
  const { G, F, W, track, traffic, cops, fight, hero, snd, sparks, buzz, pop, score, hurt, wreck, mix } = c, T1 = new V(), P = { n: {}, on: true }, mem = new Map(), cool = new Map(), B = []; let now = 0, used = 0;
  const tally = k => { P.n[k] = (P.n[k] || 0) + 1; };
  const body = (o, k, im) => { const b = B[used] ??= {}; used++; let m = mem.get(o); if (!m) mem.set(o, m = { s: o.s, x: o.x, px: 0, vy: 0 }); b.o = o; b.k = k; b.im = im; b.m = m; const q = Math.abs(Math.sin(o.spin && k !== 'ape' && k !== 'rider' ? o.spin : 0)), [l, w] = BOX[k]; const q2 = Math.sqrt(1 - q * q); b.hl = l * q2 + w * q; b.hw = w * q2 + l * q * .85; b.y = o.y || 0; return b; };
  // the knock a blow leaves behind: a sideways slide that the tyres scrub off
  const push = (b, vx) => { b.m.px = clamp(b.m.px + vx, -13, 13); };
  const ready = (a, b, t = .35) => { const k = a.o === G ? b.o : a.o, q = cool.get(k) || 0; if (now < q) return false; cool.set(k, now + t); return true; };
  P.reset = () => { mem.clear(); cool.clear(); P.n = {}; };
  P.shove = (o, vx) => { const m = mem.get(o); if (m) m.px += vx; };

  function gather() {
    used = 0; const ride = G.mode === 'ride' || G.mode === 'leave'; P.ape = null;
    if (ride) P.ape = body(G, 'ape', F.raging > 0 ? .02 : .62);
    for (const e of F.gang) if (e.on && !['ko', 'shove', 'lock'].includes(e.st)) body(e, 'rider', 1 / ((MASS[e.k] || 1) * (e.boss ? 2.2 : e.tough ? 1.25 : 1)));
    for (const t of traffic) if (!(t.up > 0) && Math.abs(track.delta(t.s, G.s)) < 130) body(t, 'car', t.hit ? .22 : .16);
    for (const q of cops) if (q.on && !(q.up > 0)) body(q, 'cop', q.st === 'wreck' ? .22 : .14);
    if (F.van?.on && !(F.van.y > .9)) body(F.van, 'van', .07);
    const n = used; for (const p of W.parked) { const d = track.delta(p.s, G.s); if (d > -45 && d < 60) body(p, 'parked', 0); } return n;
  }
  P.step = dt => {
    now += dt; if (G.mode === 'menu' || G.mode === 'over' || dt <= 0) return; const n = gather();
    // speeds come from how far each body really moved, whoever moved it
    for (let i = 0; i < used; i++) { const b = B[i], m = b.m, o = b.o, ds = track.delta(o.s, m.s), dx = o.x - m.x; const jump = Math.abs(ds) > 3 || Math.abs(dx) > 2 || m.t !== undefined && now - m.t > dt * 3; b.vs = jump ? (o.v || 0) : ds / dt; b.vx = jump ? 0 : clamp(dx / dt, -16, 16); b.os = jump ? null : m.s; b.ox = m.x; if (jump) m.px = 0; m.t = now;
      if (Math.abs(m.px) > .02) { o.x += m.px * dt; m.px *= Math.exp(-3.6 * dt); if (b.k !== 'ape') o.x = clamp(o.x, -8.3, 8.3); }
      if (i < n && b.k !== 'ape' && b.k !== 'van') ground(b, dt); }
    for (let it = 0; it < 2; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < used; j++) { const a = B[i], b = B[j]; const ds = track.delta(b.o.s, a.o.s); if (Math.abs(ds) < a.hl + b.hl && Math.abs(b.o.x - a.o.x) < a.hw + b.hw) touch(a, b, ds, it, dt); }
    for (let i = 0; i < used; i++) { const b = B[i]; b.m.s = b.o.s; b.m.x = b.o.x; }
  };
  // ramps lift everyone, not only Greenape, and roadblocks break for whoever hits them
  function ground(b, dt) {
    const o = b.o, m = b.m; if (o.up > 0 || o.st === 'wreck') return; let on = false;
    for (const r of W.ramps) { const d = track.delta(o.s, r.s) * (b.vs < 0 ? -1 : 1); if (Math.abs(d) < r.len / 2 + .4 && Math.abs(o.x - r.x) < r.w + b.hw * .6) { const h = clamp(d / r.len + .5) * r.h; if ((o.y || 0) <= h + .12) { o.y = h; m.vy = Math.min(5.2, Math.abs(b.vs) * .19); on = true; if (!m.air) m.air = 1; } } }
    if (!on && (o.y > 0 || m.air)) { m.vy -= 17 * dt; o.y = (o.y || 0) + m.vy * dt; if (o.y <= 0) { o.y = 0; if (m.air && m.vy < -2) { o.fx?.kick({ sq: 7, y: -4 }); o.rig?.S.P.kick({ sq: 7, cp: 6, oy: -4 }); if (Math.abs(track.delta(o.s, G.s)) < 25) snd.crash(.25); } m.air = 0; m.vy = 0; } }
    if (Math.abs(track.delta(o.s, G.s)) < 60) for (const q of fight.crates) if (q.on && (q.k === 'block' || q.k === 'cart') && Math.abs(track.delta(q.s, o.s)) < b.hl + .4 && Math.abs(q.x - o.x) < b.hw + 1 && (o.y || 0) < .8) { fight.smash(q); o.fx?.kick({ sq: 5, rx: 2 }); tally('smash'); }
  }
  function touch(a, b, ds, it, dt) {
    const A = a.o, O = b.o, ape = a.k === 'ape', car = b.k !== 'rider' && b.k !== 'ape', dx = O.x - A.x, px = a.hw + b.hw - Math.abs(dx), ps = a.hl + b.hl - Math.abs(ds), sx = Math.sign(dx || 1), ss = Math.sign(ds || 1);
    if (ape) {
      if (b.k === 'rider' && (F.stunt || F.raging > 0 || O.st === 'stun' && O.tt < .15)) return;
      if (F.raging > 0 && car && b.k !== 'parked' && b.k !== 'van') return;   // Rage has its own rule: everything flies
      if (F.lock && b.k === 'car') return; if (b.k === 'cop' && (O.st === 'brake' || O.st === 'ram') && G.y < .95) return;   // these two strikes judge their own hit
      const roof = ROOF[b.k]; if (car && G.y > (b.k === 'van' ? 2.1 : b.k === 'parked' ? 1 : roof + .02)) return;
      if (roof && G.y > .62 && (G.vy < 0 || G.y > .9)) { if (G.vy < 0) bounce(b, roof); return; }   // over the bonnet: land on the roof and spring off
      if (b.k === 'rider' && Math.abs(G.y - (O.y || 0)) > .9) return;
    } else if (Math.abs((A.y || 0) - (O.y || 0)) > .9) return;
    // which side did they meet on? whichever one still had daylight a moment ago
    const wasX = a.os == null || b.os == null ? null : Math.abs(b.ox - a.ox) >= a.hw + b.hw - .03, wasS = a.os == null || b.os == null ? null : Math.abs(track.delta(b.os, a.os)) >= a.hl + b.hl - .05;
    let side = wasX === wasS || wasX == null ? px < ps * .6 : wasX; const im = a.im + b.im; if (im <= 0) return; const ka = a.im / im, kb = b.im / im;
    const vn = side ? (a.vx - b.vx) * sx : (a.vs - b.vs) * ss;   // closing speed on that side
    // clipping a corner slides you off it instead of stopping you dead
    const clip = !side && px < .46; if (clip) side = true;
    if (it === 0) meet(a, b, { side, clip, vn, sx, ss, px, ps });
    if (side) { A.x -= sx * px * ka; O.x += sx * px * kb; if (it === 0 && vn > 0 && !clip) { const j = 1.3 * vn / im; push(a, -sx * j * a.im); push(b, sx * j * b.im); } else if (clip && it === 0) { push(a, -sx * 3 * ka); push(b, sx * 3 * kb); } if (ape && G.vx * sx > 0) G.vx *= .35; }
    else { const k = ape && !(G.inv > 0) ? 1 : .6; A.s = track.wrap(A.s - ss * ps * ka * k); O.s = track.wrap(O.s + ss * ps * kb * k); if (it === 0 && vn > 0) { const j = 1.1 * vn / im; A.v = (A.v || 0) - ss * j * a.im; if (b.k !== 'parked') O.v = (O.v || 0) + ss * j * b.im; if (ape) G.v = Math.max(2, G.v); }
      if (ape || b.k === 'rider' || a.k === 'rider') { const q = -sx * 4.5 * dt * 2; if (a.im > b.im) A.x += q; else O.x -= q; } }   // never stay stuck behind something: slide round it
  }
  const edge = (a, b, h = .7) => track.at(a.o.s + track.delta(b.o.s, a.o.s) * .4, (a.o.x + b.o.x) / 2, T1, h);
  function grind(a, b, k) { if (Math.random() < .45 * k) { edge(a, b, .55); sparks(T1, 3, [4, 2, .5], 3.5); } }
  // ---- what it means
  function meet(a, b, h) {
    const A = a.o, O = b.o, near = Math.abs(track.delta(O.s, G.s)) < 32, hard = h.vn;
    if (a.k === 'ape') {
      if (b.k === 'rider') { if (!h.side) return; const slam = Math.abs(a.vx) * (1 + .5 * G.boost); if (slam > 6.2 && G.lunge == null && ready(a, b, 1.1)) barge(a, b, h, slam); else if (hard > 1.5 && ready(a, b)) { edge(a, b); sparks(T1, 5, [4, 2, .5], 3); snd.shot('clank', .35, rnd(.95, 1.2), h.sx * .3); hero.S.P.kick({ st: 5, br: h.sx * 1.5 }); O.rig.S.P.kick({ st: 6, br: -h.sx * 2 }); tally('bikes'); } return; }
      if (!h.side) { if (hard > 5.5 && b.k !== 'van') { tally('crash'); O.fx?.kick({ sq: 8, sx: 5, y: 6, rx: 2 }); if (b.k === 'car') { O.hit = true; O.sv = 0; } hero.S.P.kick({ cp: 10, bp: -5 }); if (G.inv <= 0) { hurt('Crunch!'); G.v = Math.max(4, Math.min(G.v, (O.v || 0) + 2)); } } else if (hard > 2 && ready(a, b)) { edge(a, b); sparks(T1, 8); snd.crash(.35); hero.S.P.kick({ cp: 6, bp: -3 }); tally('tap'); } return; }
      // sideways: a scrape, or a takedown if Greenape brings enough speed
      const mine = a.vx * h.sx > 2, slam = mine ? Math.abs(a.vx) * (1 + .7 * G.boost) + 1.5 * F.ch : 0;
      if (b.k === 'cop' && O.st !== 'wreck' && O.st !== 'paid' && slam > 7 && ready(a, b, .8)) { O.dent = (O.dent || 0) + (slam > 12.5 ? 3 : 1); push(b, h.sx * Math.min(8, slam * .55)); O.fx.kick({ sx: -9, rz: -h.sx * 5, y: 4, sq: 4 }); hero.S.P.kick({ cr: -h.sx * 10, ox: -h.sx * 3, br: h.sx * 4, st: 10 }); edge(a, b); sparks(T1, 26, [4, 2, .5], 7); snd.crash(.6); G.shake = Math.max(G.shake, .55); G.punch = .6; buzz(40); if (F.ch && slam > 12.5) F.ch = 0; tally('slam'); if (O.st === 'aim' || O.st === 'box' || O.st === 'pass') { O.st = 'back'; O.tt = 0; O.vx = 0; } if (O.dent >= 3) { wreck(O); O.fw = h.sx * 7; score(80, 'Takedown', '#7dff3a'); fight.comboUp(2); fight.fill(12); tally('takedown'); } else score(25, 'Side slam', '#7dff3a'); return; }
      grind(a, b, 1); if (ready(a, b, .5)) { edge(a, b); sparks(T1, 14, [4, 2, .5], 5); snd.crash(h.clip ? .5 : .38); O.fx?.kick({ sx: -3, rz: -h.sx * 2, sq: 2 }); hero.S.P.kick({ cr: h.sx * 6, br: -h.sx * 3.5, st: 12 }); G.v *= h.clip ? .80 : .94; G.shake = Math.max(G.shake, .32); buzz(20); if (b.k === 'car') O.near = true; tally('scrape'); } return;
    }
    const both = a.k + b.k;
    if (a.k === 'rider' && (b.k === 'car' || b.k === 'cop')) { const sent = F.t - (A.bgT ?? -9) < .9; if (b.k === 'car' && !O.hit && ((!h.side && hard > 7) || sent) && F.t > 5) { fight.fling(O); fight.ko(A, h.side ? -h.sx : Math.sign(A.x - O.x) || 1, sent ? 'Into traffic' : 'Traffic took him', Math.abs(track.delta(A.s, G.s)) > 4.5, sent ? 90 : 0); tally('riderCar'); return; } if (sent && O.st !== 'wreck') { wreck(O); fight.ko(A, -h.sx, 'Two for one', false, 90); return; } }
    if (b.k === 'cop' && a.k === 'car' && !h.side && hard > 10 && O.st !== 'wreck' && !A.hit) { A.hit = true; A.fx.kick({ sq: 9, y: 6 }); wreck(O); tally('copCar'); return; }
    if (b.k === 'parked' && a.k === 'cop' && A.st !== 'wreck' && Math.abs(a.m.px) > 3.5) { wreck(A); score(60, 'Parked him', '#7dff3a'); tally('copParked'); return; }
    if (near) { grind(a, b, .5); if (hard > 2.2 && ready(a, b, .5)) { edge(a, b); sparks(T1, 10, [4, 2, .5], 5); snd.crash(Math.min(.5, .15 + hard * .04)); for (const q of [a, b]) { q.o.fx?.kick(h.side ? { sx: -3, rz: (q === a ? 1 : -1) * h.sx * 2.5, y: 2 } : { sq: 5, rx: 2, y: 2 }); q.o.rig?.S.P.kick({ st: 8, br: (q === a ? 1 : -1) * h.sx * 3 }); } tally(both); } }
  }
  // handlebar to handlebar at speed: he gets shoved, and whatever is on his far side finishes the job
  function barge(a, b, h, slam) {
    const O = b.o, big = G.boost > .5 || F.ch > 0 || F.frenzy > 0; tally('barge'); edge(a, b, 1.1); sparks(T1, 16, [4, 2, .5], 6); snd.strike('kick', true, h.sx * .3); snd.shot('clank', .5, .9); G.shake = Math.max(G.shake, .5); G.punch = .6; buzz(35); hero.S.P.kick({ cr: -h.sx * 11, ox: h.sx * 4, br: h.sx * 4, st: 9 }); fight.jolt(O.rig, h.sx, 1.0); push(b, h.sx * Math.min(8.5, slam * .8)); O.bgT = F.t;
    if (O.k === 'cop' && !O.mad) return; if (big || O.st !== 'wind') { if (F.tell === O) F.tell = null; O.st = 'stun'; O.tt = 0; O.vx = h.sx * 3; if (big) { O.open = 1.5; O.hits = 0; } } fight.comboUp(1); score(20, 'Shoulder barge', '#7dff3a');
  }
  function bounce(b, roof) {
    const O = b.o; G.y = roof; G.vy = 6.4 + Math.min(1.6, Math.max(0, -G.vy) * .15); G.air = Math.max(G.air || 0, .1); O.fx?.kick({ sq: 13, y: -7, rx: 2 }); hero.S.P.kick({ oy: 7, cp: -5, sq: 9, bp: 3 }); G.shake = Math.max(G.shake, .4); G.punch = .5; snd.crash(.45); snd.thump(.7); buzz(30); track.at(G.s, G.x, T1, roof); sparks(T1, 16, [4, 2, .5], 5); G.nitro = Math.min(100, G.nitro + 12); O.near = true; O.ho = 1; G.tricks = G.tricks || 0; tally('roof');
    if (b.k === 'cop') { O.dent = (O.dent || 0) + 1; if (O.dent >= 3) { wreck(O); score(80, 'Flattened', '#7dff3a'); return; } } score(50, 'Roof bounce', '#7dff3a'); fight.fill(6);
  }
  return P;
}
