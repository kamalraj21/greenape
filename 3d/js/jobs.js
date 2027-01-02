// Jobs give every run a goal beyond the walls: hunt a cult boss, rob the Tallow's cash van, or survive an ambush.
// One job at a time. Finishing one pays REP and adds 1 to the multiplier. Failing costs nothing.
import { THREE, clamp, damp, LANE, part, skinned } from './core.js';
import { emblem, CULT } from './cult.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
export const BOSS = { rat: { name: 'Saint Gnash', line: 'You smell expensive.' }, boar: { name: 'Father Wick', line: 'I will render you, ape.' }, hyena: { name: 'Mama Grin', line: 'Give Mama your face.' } };
export function makeVan(A) {   // Astra's Vault
  const g = new THREE.Group(), body = new THREE.Group(), P7 = part(A, 'vault'), m7 = skinned(A, 'vault', { glow: 3, lift: .2 }), wheels = [], doors = []; g.add(body);
  for (const n in P7) { const m = new THREE.Mesh(P7[n].g, m7); m.position.copy(P7[n].p); m.castShadow = true; if (/^wheel/.test(n)) { g.add(m); wheels.push(m); } else { body.add(m); if (/^door/.test(n)) doors[P7[n].p.x > 0 ? 1 : 0] = m; } }
  for (const s of [-1, 1]) { const e = emblem('boar'), m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshStandardMaterial({ map: e, transparent: true, emissiveMap: e, emissive: '#fff', emissiveIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(s * 1.03, 1.5, .1); m.rotation.y = s * Math.PI / 2; body.add(m); }
  const beacon = new THREE.MeshBasicMaterial({ color: '#222' });
  g.visible = false; return { g, body, doors, wheels, beacon };
}
export function makeJobs({ G, F, fight, track, traffic, scene, snd, mix, add, pop, score, sparks, buzz, dir, W, A }) {
  const van = makeVan(A); scene.add(van.g); const T1 = new V(), T2 = new V();
  const J = { job: null, n: 0, wait: 8, done: 0, van: Object.assign(van, { on: false, s: 0, x: 0, v: 0, hp: 0, tt: 0, flash: 0, open: 0, spin: 0, isVan: true }) }; F.van = J.van;
  const v = J.van;
  J.auto = true; J.begin = (type, k, hp) => { if (J.job) J.job = null; if (type === 'van' && v.on) { v.on = false; v.g.visible = false; } start(type, k, hp); };
  function start(want, who, hp) {
    const type = want || ['ambush', 'boss', 'van'][(G.runs + J.n++) % 3]; J.job = { type, t: 0, k0: F.kos, hold: 0 }; snd.tone(220, 330, .16, 'square', .06); snd.tone(330, 440, .22, 'square', .06, .16);
    if (type === 'boss') { J.job.k = who || ['rat', 'boar', 'hyena'][(G.runs + J.n) % 3]; J.job.hp = J.job.max = hp || 9; pop('Bounty: ' + BOSS[J.job.k].name, CULT[J.job.k].col, true); boss(); }
    else if (type === 'van') { Object.assign(v, { on: true, s: track.wrap(G.s + 75), x: G.x > 0 ? -1.4 : 1.4, v: 20, seen: 0, hp: hp || (G.st?.van > 1 ? 8 : 6), max: hp || (G.st?.van > 1 ? 8 : 6), tt: 0, open: 0, spin: 0, sv: 0, y: 0, vy: 0, roll: 0, st: 'run' }); pop('Rob the cash van', '#ffcf5a', true); }
    else { J.job.need = 6; J.job.len = 55; pop('Ambush! Drop 6', '#ff5a4a', true); F.next = 0; }
  }
  function boss() { const e = fight.spawn(J.job.k, -26, true); if (!e) return; e.boss = true; e.hp = J.job.hp; e.rig.g.scale.multiplyScalar(1.2); J.job.e = e; if (J.job.hp === J.job.max) { fight.say(e, BOSS[e.k].line, 2.2, true); setTimeout(() => J.onBoss?.(), 3200); } }
  function win(n, why) { const j = J.job; J.job = null; J.onDone?.(j.type, true); J.done++; J.wait = 13; G.jobs++; G.mult = 1 + G.tags + G.jobs + (G.qm || 0); G.bag += n; pop(`${why} +${n}`, '#7dff3a', true); snd.win(); G.flash = .7; buzz([50, 40, 90]); fight.fill(30); }
  function fail(why) { const j = J.job; J.job = null; J.onDone?.(j?.type, false); J.wait = 10; pop(why, '#cfe6ff'); }
  J.hitVan = n => {
    if (!v.on || v.st !== 'run') return; v.hp -= n; v.flash = 1; v.sway = .3 * Math.sign(v.x - G.x || 1); v.open = clamp(1 - v.hp / v.max); track.at(v.s - 2.2, v.x, T1, 1.4); for (let i = 0; i < 12; i++) { const k = rnd(.7, 1); mix.emit(T1, T2.set(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)).add(vel(new V(), v.v * .8)).clone(), { life: rnd(.7, 1.4), size: rnd(.10, .2), grav: 5, floor: 1, r: .8 * k, g: .74 * k, b: .52 * k, k: 2, spin: 8 }); }
    G.stop = .045; G.shake = Math.max(G.shake, .45); snd.crash(.4); snd.coin(G.bn = (G.bn || 0) + 1); score(35, 'Loose cash', '#ffcf5a'); fight.comboUp(); fight.fill(7); buzz(30);
    if (v.hp <= 0) { v.st = 'wreck'; v.tt = 0; v.vy = 5.5; v.sv = rnd(2, 4) * (Math.random() < .5 ? -1 : 1); v.vx = Math.sign(v.x - G.x || 1) * 5; track.at(v.s, v.x, T1, 1); sparks(T1, 70, [4, 2, .5], 9); G.shake = 1; G.slow = .2; snd.crash(1); snd.thump(1); dir.cool = 0; dir.play('blast', { size: 1.75, side: Math.sign(v.x - G.x || 1), pos: o => track.at(v.s, v.x, o, v.y) }); win(500, 'Van cracked'); }
  };
  const vel = (o, k) => { const t = track.t[Math.floor(track.wrap(v.s)) % track.n]; return o.set(t.x * k, 0, t.z * k); };
  J.reset = () => { J.job = null; J.n = 0; J.wait = 7; J.done = 0; v.on = false; v.g.visible = false; G.jobs = 0; };
  J.step = dt => {
    const ride = G.mode === 'ride', j = J.job; F.crowd = j ? (j.type === 'ambush' ? 2 : 1) : 0;
    if (v.on) stepVan(dt); if (!ride) return;
    if (!j) { if (J.auto && (J.wait -= dt) < 0 && !F.lock && !F.rv && !F.offer && !F.gang.some(e => e.on && e.k === 'cop') && F.raging <= 0 && !v.on && (G.nd > 45 || G.nd < 0)) start(); return; }
    j.t += dt;
    if (j.type === 'boss') { const e = j.e; if (e?.on && e.boss) { j.hp = e.hp; if (e.st === 'ko') win(600, 'Bounty'); } else if ((j.hold += dt) > 2.5) { j.hold = 0; boss(); } }
    else if (j.type === 'ambush') { F.next = Math.min(F.next, .8); if (F.kos - j.k0 >= j.need) win(450, 'Ambush broken'); else if (j.t > j.len) fail('They lost interest'); }
    else if (!v.on) J.job = null; else if (v.st === 'run' && j.t > 60) { v.st = 'flee'; fail('The van got away'); }
  };
  function stepVan(dt) {
    let d = track.delta(v.s, G.s); v.tt += dt; v.flash = damp(v.flash, 0, 8, dt); v.sway = damp(v.sway || 0, 0, 5, dt);
    if (v.st === 'wreck') { v.vy -= 14 * dt; v.y += v.vy * dt; if (v.y < 0) { v.y = 0; if (v.vy < -2) { track.at(v.s, v.x, T1, .3); sparks(T1, 30); G.shake = Math.max(G.shake, .4); snd.crash(.5); } v.vy = Math.abs(v.vy) > 3 ? -v.vy * .3 : 0; } v.x = clamp(v.x + v.vx * dt, -8.6, 8.6); v.vx *= Math.exp(-2 * dt); v.spin += v.sv * dt; v.sv *= Math.exp(-1.2 * dt); v.roll = damp(v.roll, Math.sign(v.vx || 1) * -1.55, 3, dt); v.v = damp(v.v, 0, 1.4, dt); if (Math.random() < .5) mix.emit(track.at(v.s, v.x, T1, 1), new V(rnd(-.5, .5), rnd(1, 2), rnd(-.5, .5)), { life: 1.6, size: .9, grow: 1.6, r: .1, g: .1, b: .12, a: .45, k: 1, spin: 1 }); if (v.tt > 5 || d < -60) { v.on = false; v.g.visible = false; } }
    else if (G.mode === 'spray') { v.v = 6; if (d > 45) v.v = 0; }
    else { const flee = v.st === 'flee'; v.v = damp(v.v, clamp(flee ? 48 : G.v + (3.2 - d) * .55, 8, 48), 2, dt); const lx = Math.sin(v.tt * .45) * 3.8; if (!flee && Math.abs(d) < 12 && Math.abs(lx - G.x) < 2.6) v.tx = clamp(G.x + (v.x > G.x ? 1 : -1) * 2.7, -6, 6); else v.tx = lx; if (Math.abs(v.tx - G.x) < 2.2 && Math.abs(d) < 5) v.tx = G.x > 0 ? G.x - 2.9 : G.x + 2.9; v.x = damp(v.x, v.tx, 1.8, dt); if (flee && d > 130) { v.on = false; v.g.visible = false; } if (d < -40) v.s = track.wrap(G.s - 38);
      for (const t of traffic) { const g = track.delta(t.s, v.s); if (Math.abs(g) < 16 && Math.abs(t.x - v.x) < 2.3 && !t.hit) t.x += (Math.sign(t.x - v.x) || 1) * dt * 8; } }
    v.s = track.wrap(v.s + v.v * dt); d = track.delta(v.s, G.s);
    if (G.mode === 'ride' && Math.abs(d) < 3.3 && Math.abs(v.x - G.x) < 1.6 && G.y < 1.8 && v.y < 1) { if (Math.random() < dt * 20) { track.at(G.s, (G.x + v.x) / 2, T1, .7); sparks(T1, 4, [3, 1.5, .4], 3); } }
  }
  J.view = dt => { if (!v.on) return; const d = track.delta(v.s, G.s); v.g.visible = Math.abs(d) < 160; track.at(v.s, v.x, v.g.position, v.y || 0); v.g.position.y += Math.abs(Math.sin(v.roll || 0)) * .9; v.g.rotation.set(0, track.heading(v.s) + (v.spin || 0) - clamp(((v.tx ?? v.x) - v.x) * .04, -.1, .1), v.roll || 0, 'YXZ'); v.body.rotation.z = (v.sway || 0) * .3 + Math.sin(W.time.value * 17) * .004; v.body.scale.setScalar(1 + v.flash * .02); v.doors.forEach((h, i) => { const s = i ? 1 : -1, a = v.st === 'wreck' ? 2.2 : v.open * 1.5 * (.8 + .2 * Math.sin(W.time.value * 11 + i)); h.rotation.y = damp(h.rotation.y, -s * a, 10, dt); }); for (const w of v.wheels) w.rotation.x += v.v * dt / .4; const b = (W.time.value * 2) % 1 < .5; v.beacon.color.setRGB(b ? 6 : .3, b ? 3 : .15, .05); };
  J.hud = () => { const j = J.job; if (!j) return null; if (j.type === 'boss') return { t: BOSS[j.k].name, k: clamp(j.hp / j.max), c: CULT[j.k].col }; if (j.type === 'van') return { t: 'Cash van', k: clamp(v.hp / v.max), c: '#ffcf5a' }; return { t: `Ambush ${Math.min(j.need, F.kos - j.k0)}/${j.need}`, k: clamp(1 - j.t / j.len), c: '#ff5a4a' }; };
  return J;
}
