// Rhythm: something new to react to every few seconds, never the same thing twice, with a breather now and then.
// Also the quick tags: small boards by the road that Greenape sprays without stopping.
import { THREE, clamp, part } from './core.js';
import { vivid } from './turf.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
const OPEN = [['rider', 'ramp', 'block'], ['crate', 'rider', 'squeeze'], ['ramp', 'rider', 'cart'], ['squeeze', 'rider', 'crate'], ['rider', 'cart', 'ramp']];
export const AHEAD = 84;
export function makeBeats({ A, G, F, fight, track, traffic, W, scene, snd, mix, pop, score, buzz, hero, jobs, arts, touch }) {
  const L = track.L, B = { t: 2, n: 0, last: '', q: [], log: {} }, gap = (a, b) => Math.abs(track.delta(a, b)), T1 = new V(), T2 = new V();
  // ---- things that can be dropped onto the road ahead
  const ramp = { s: L / 2, x: 0, len: 5.5, h: 1.25, w: 1.5, dyn: true, g: new THREE.Mesh(part(A, 'street', 'ramp').g, W.streetM) }; ramp.g.castShadow = true; scene.add(ramp.g);
  const pose = (m, s, x, turn = 0) => { track.at(s, x, m.position); m.rotation.y = track.heading(s) + turn; };
  pose(ramp.g, ramp.s, 0); W.ramps.push(ramp);
  const dyn = Object.fromEntries([['block', 'block'], ['block2', 'block'], ['cart', 'cart'], ['bat', 'bat'], ['bomb', 'bomb'], ['gun', 'gun']].map(([n, k]) => [n, fight.addCrate(k)]));
  const clearAt = (s, r = 17) => !W.quick.some(o => gap(o.s, s) < 11) && !traffic.some(o => !o.hit && o.dir > 0 && gap(o.s, s) < 9) && ![...W.walls, W.hide].some(w => gap(w.s, s) < r + 6) && !W.ramps.some(o => gap(o.s, s) < r) && !fight.crates.some(o => o.on && gap(o.s, s) < (/block|cart/.test(o.k) ? r : 9));
  const spot = () => { for (const d of [AHEAD, AHEAD + 12, AHEAD - 12, AHEAD + 24]) { const s = track.wrap(G.s + d); if (clearAt(s)) return s; } return null; };
  const spare = n => traffic.filter(c => { const d = track.delta(c.s, G.s); return d < -14 || d > 105; }).slice(0, n);
  const DO = {
    rider: () => { const e = fight.spawn(F.pool()); if (e && fight.brain.k > .4 && F.kos >= 5 && !fight.brain.corner && Math.random() < fight.brain.k * .6 && F.foes().filter(o => o.k !== 'cop').length < 2) fight.spawn(F.pool()); return !!e; },
    ramp: () => { if (gap(ramp.s, G.s) < 110 && track.delta(ramp.s, G.s) > -20) return false; const s = spot(); if (s == null) return false; ramp.s = s; ramp.x = clamp(G.x + rnd(-1.5, 1.5), -4.6, 4.6); pose(ramp.g, s, ramp.x); return true; },
    block: () => { const s = spot(); if (s == null) return false; fight.setCrate(dyn.block, s, clamp(G.x, -5, 5)); if (fight.lvl() > 2) fight.setCrate(dyn.block2, track.wrap(s + 1), clamp(G.x, -5, 5) + (G.x > 0 ? -3.4 : 3.4)); return true; },
    crate: () => { const s = spot(); if (s == null || F.item) return false; B.ct = G.t; const first = F.kos >= 2 && !(G.st?.gun > 1), q = Math.random(); fight.setCrate(dyn[first || q > .75 ? 'gun' : q < .4 ? 'bat' : 'bomb'], s, clamp(G.x + rnd(-3, 3), -5, 5)); return true; },
    cart: () => { const s = spot(); if (s == null) return false; fight.setCrate(dyn.cart, s, (G.x > 0 ? -1 : 1) * rnd(2, 5)); return true; },
    squeeze: () => { const c = spare(2); if (c.length < 2) return false; const wide = Math.random() < .5; c.forEach((o, i) => Object.assign(o, { sq: true, dir: -1, v: -10.5, s: track.wrap(G.s + 105 + i * (wide ? 16 : 1)), x: i ? -5.4 : -1.7, near: false, spin: 0, y: 0, sv: 0, vy: 0, hit: false })); return true; }
  };
  B.step = dt => {
    quick(dt); if (G.mode !== 'ride') return; if (F.lock) { B.t = Math.max(B.t, .9); return; } if (G.inv > 2) B.t = Math.max(B.t, 1.6);   // a breath after getting hurt
    if ((B.t -= dt) > 0) return; const live = F.foes().filter(e => e.k !== 'cop').length, max = F.crowd > 1 ? 0 : Math.min(2, (F.kos < 3 ? 1 : 2) + (F.raging > 0 ? 1 : 0)), near = G.nd < 30 && G.nd > -4, home = G.tags && G.hd < 26 && G.hd > 0;
    if ((near && !(G.nd > 18)) || home || (G.truce && G.nd < 55)) { B.t = .3; return; }
    // one big thing at a time: wait while something is still coming, and never drop an obstacle into a live fight
    const inFight = F.foes().some(e => gap(e.s, G.s) < 22), due = ahead(); B.id = inFight || (due > 0 && due < 36) ? 0 : (B.id || 0) + (B.t < 0 ? .35 : 0); if (due > 0 && due < 36) { B.t = .2; return; }
    let k = null, script = B.q[0]; if (inFight && script && script !== 'rider') script = null; const soft = inFight && B.r >= 2 && F.foes().length < 2; if (inFight && live >= max && !soft) { B.t = .3; return; } if (script) { if (script === 'rider' && live >= max) { B.t = .4; if (++B.w > 12) { B.q.shift(); B.w = 0; } return; } B.w = 0; k = B.q.shift(); }
    else if (soft) k = ['ramp', 'cart', F.item || G.t - (B.ct ?? -9) < 20 ? 'ramp' : 'crate'][Math.floor(Math.random() * 3)];   // these arrive about four seconds later, clear of his lane
    else if (inFight || (B.id > .9 * (B.slow > 1 ? 9 : 1) && live < max)) k = 'rider';
    else { const bag = []; const w = { rider: live >= max || F.offer || B.r >= 3 ? 0 : B.slow > 1 ? (live ? 0 : 2.5) : live ? 4 : 8, squeeze: 2, ramp: 2, block: 2, crate: F.item || G.t - (B.ct ?? -9) < 20 ? 0 : F.kos >= 2 && !(G.st?.gun > 1) ? 9 : 1.5, cart: 1 }; for (const q in w) if (q !== B.last || q === 'rider') for (let i = 0; i < w[q] * 2; i++) bag.push(q); k = bag[Math.floor(Math.random() * bag.length)]; }
    if (!DO[k]()) { B.t = .35; return; }
    B.id = 0; B.r = k === 'rider' ? (B.r || 0) + 1 : 0; B.last = k; B.log[k] = (B.log[k] || 0) + 1; B.n++; B.t = (B.slow || 1) * Math.max(1.4, 2.1 - fight.lvl() * .08) * rnd(.8, 1.2) + (B.n % 7 === 0 ? 2 : 0);
  };
  const ahead = () => { let m = 0; const T = s => { const d = track.delta(s, G.s); if (d > 2 && (!m || d < m)) m = d; }; W.ramps.forEach(o => T(o.s)); fight.crates.forEach(o => o.on && /block|cart/.test(o.k) && T(o.s)); traffic.forEach(o => { if (o.sq && o.dir < 0) T(o.s); }); return m; };
  B.rest = t => { B.t = Math.max(B.t, t); };   // open road after a fight
  B.wake = () => { if (B.q[0] !== 'rider') B.q.unshift('rider'); B.t = 1.3; };   // someone is waiting when he leaves a wall
  B.reset = () => { B.t = 1.4; B.id = 0; B.r = 0; B.n = 0; B.last = ''; B.q = OPEN[G.runs % OPEN.length].slice(); B.log = {}; B.w = 0; B.ct = -9; for (const q of tags) clean(q); G.quick = null; G.qn = 0; G.qm = 0; B.sp = 0; };

  // ---- quick tags
  const wood = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: .85 }), face = new THREE.PlaneGeometry(2.9, 1.45), tags = [];
  const ringM = () => { const m = W.walls[0].ring.material.clone(); m.uniforms.T = W.time; m.uniforms.c = { value: new THREE.Color(1, .15, .65) }; m.uniforms.k.value = .3; return m; };
  W.quick.forEach((o, i) => { const g = new THREE.Group(), art = arts[i % arts.length]; for (const [w, h, x, y] of [[3.05, 1.6, 0, 1.55], [.09, 1.6, -1.2, .4], [.09, 1.6, 1.2, .4]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .07).translate(x, y, -.05), wood); m.castShadow = true; g.add(m); }
    const ghost = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: art, transparent: true, opacity: .16, color: new THREE.Color(2, .5, 1.5), depthWrite: false })), done = new THREE.Mesh(face, new THREE.MeshStandardMaterial({ map: art, emissiveMap: art, emissive: '#fff', emissiveIntensity: .7, transparent: true, depthWrite: false })); vivid(ghost.material); vivid(done.material); for (const m of [ghost, done]) { m.position.set(0, 1.55, .005); g.add(m); }
    track.at(o.s, o.side * 11.5, g.position, .12); track.at(o.s - 9, o.side * 2, T1, .12); g.lookAt(T1); scene.add(g); const r = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 17).rotateX(-Math.PI / 2), ringM()); track.at(o.s - 7, o.side * 5.3, r.position, .035); r.rotation.y = track.heading(o.s - 7); scene.add(r); tags.push({ ...o, g, ghost, dn: done, r, i }); });
  const clean = q => { q.done = false; q.ghost.visible = true; q.dn.visible = false; q.dn.scale.setScalar(1); };
  tags.forEach(clean);
  function quick(dt) {
    let z = null; for (const q of tags) { const d = track.delta(q.s, G.s), vis = Math.abs(d) < 105; q.g.visible = vis; q.r.visible = vis && !q.done && G.mode !== 'spray'; if (d < -110 && q.done) clean(q); if (!q.done && d < 16 && d > -1.5 && q.side * G.x > 1.2 && G.mode === 'ride') z = q; }
    G.quick = z && !F.lock && !F.foes().some(e => e.st === 'wind' && gap(e.s, G.s) < 4) ? z : null;
    if (B.sp > 0) { B.sp -= dt; const S = hero.S, q = B.on; if (F.atk <= 0) { S.act = 'aim'; S.actSide = q.side > 0 ? -1 : 1; S.actK = 0; S.actW = clamp(B.sp * 6); S.actDir.set(-q.side * .8, .1, clamp(track.delta(q.s, G.s) / 8, -.5, .8)).normalize(); if (B.sp <= 0) S.act = null; }
      track.at(G.s + .5, G.x + q.side * .7, T1, 1.75 + G.y); q.g.getWorldPosition(T2); T2.y += 1.5; T2.sub(T1); const c = COL[q.i % COL.length]; for (let i = 0; i < 3; i++) mix.emit(T1, T2.clone().multiplyScalar(2.6).add(new V(rnd(-1, 1), rnd(-.6, .8), rnd(-1, 1))), { life: .36, size: .06, grow: 1.4, r: c.r, g: c.g, b: c.b, a: .4, k: 1 }); }
  }
  const COL = ['#7dff3a', '#6dff2f', '#ffb21a', '#cfe6ff', '#ff3b30'].map(c => new THREE.Color(c));
  B.spray = () => { const q = G.quick; if (!q || q.done) return false; q.done = true; q.ghost.visible = false; q.dn.visible = true; B.on = q; B.sp = .5; G.quick = null; G.qn++; G.nitro = Math.min(100, G.nitro + 14); fight.fill(8); snd.tone(500, 1500, .12, 'triangle', .1); snd.coin(G.qn); buzz(25); B.onTag?.();
    if (G.qn % 3 === 0) { G.qm++; G.mult++; pop(`3 quick tags! ×${G.mult}`, '#7dff3a', true); score(60); snd.win(); } else { score(40); pop(`Quick tag ${G.qn % 3}/3`, '#7dff3a'); } return true; };
  B.tags = tags; B.ramp = ramp; return B;
}
