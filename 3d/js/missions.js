// Missions and free roam. Night Run (the original score chase) is untouched: this file only acts when M.mode is 'mission' or 'roam'.
// A mission is a list of stages played one after another, plus two bonus goals. Finishing pays REP and a part for the garage.
import { THREE, clamp, LANE } from './core.js';
import { CULT, emblem } from './cult.js';
import { BOSS } from './jobs.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], GOLD = '#ffcf5a';
// stage kinds: paint (k gang, n walls), cops, roof, ko, van, cash, boss, hold (seconds), home
export const MISSIONS = [
  { t: 'Paint over the Gnaw', k: 'rat', rep: 4000, say: 'My walls. My colours.', d: 'The Gnaw drained these blocks. Repaint 3 walls to bring them back.', go: [{ t: 'paint', k: 'rat', n: 3 }], b: [{ e: 'hurt', max: 1, d: 'Lose 1 heart at most' }, { e: 'quick', n: 2, d: 'Spray 2 quick boards' }] },
  { t: 'Tip the cops', k: 'cop', rep: 5000, say: 'Here is your tip.', d: 'Topple 4 patrol cars.', tip: 'Slam into them on nitro, or make them miss', go: [{ t: 'cops', n: 4, heat: 3 }], b: [{ e: 'takedown', n: 1, d: 'Do a Takedown' }, { e: 'time', max: 90, d: 'Finish in 1:30' }] },
  { t: 'Piggy bank', k: 'boar', rep: 7000, say: 'I smell money. And pork.', d: 'Crack the cash van, grab the bags, get home.', go: [{ t: 'van', hp: 12 }, { t: 'cash', n: 6, heat: 1 }, { t: 'home', heat: 2 }], b: [{ e: 'hurt', max: 2, d: 'Lose 2 hearts at most' }, { e: 'time', max: 150, d: 'Finish in 2:30' }] },
  { t: 'Roof hopper', k: 'cop', rep: 7000, say: 'Cars are just low ramps.', d: 'Bounce off 5 roofs.', tip: 'Jump just before a car and land on it', go: [{ t: 'roof', n: 5 }], b: [{ e: 'flip', n: 2, d: 'Land 2 flips' }, { e: 'hurt', max: 1, d: 'Lose 1 heart at most' }] },
  { t: 'Saint Gnash wants a word', k: 'rat', rep: 10000, say: 'Come out, little saint.', d: 'Repaint 2 of his walls, drop 4 of his boys, then beat him.', go: [{ t: 'paint', k: 'rat', n: 2 }, { t: 'ko', n: 4 }, { t: 'boss', k: 'rat', hp: 20 }], b: [{ e: 'hurt', max: 2, d: 'Lose 2 hearts at most' }, { e: 'perfect', n: 2, d: '2 perfect dodges' }] },
  { t: 'Wipe that grin off', k: 'hyena', rep: 11000, say: 'Smile for the spray can.', d: 'Repaint 3 Grin walls, then drop 5 riders.', go: [{ t: 'paint', k: 'hyena', n: 3, heat: 1 }, { t: 'ko', n: 5 }], b: [{ e: 'traffic', n: 2, d: 'Knock 2 riders into something' }, { e: 'hurt', max: 2, d: 'Lose 2 hearts at most' }] },
  { t: 'Most wanted', k: 'cop', rep: 13000, say: 'They brought everyone. Cute.', d: 'Last 75 seconds at full heat, then get home.', go: [{ t: 'hold', n: 75, heat: 3 }, { t: 'home', heat: 3 }], b: [{ e: 'cop', n: 3, d: 'Wreck 3 patrol cars' }, { e: 'hurt', max: 2, d: 'Lose 2 hearts at most' }] },
  { t: 'Snuff out Father Wick', k: 'boar', rep: 16000, say: 'Lights out, father.', d: 'Repaint 3 Tallow walls, then beat him.', go: [{ t: 'paint', k: 'boar', n: 3, heat: 1 }, { t: 'boss', k: 'boar', hp: 26 }], b: [{ e: 'stunt', n: 2, d: '2 stunt attacks' }, { e: 'time', max: 210, d: 'Finish in 3:30' }] },
  { t: 'The big heist', k: 'boar', rep: 20000, say: 'Bigger van. Bigger pockets.', d: 'Crack the van, grab 9 bags, topple 3 patrol cars, get home.', go: [{ t: 'van', heat: 2, hp: 18 }, { t: 'cash', n: 9, heat: 2 }, { t: 'cops', n: 3, heat: 3 }, { t: 'home', heat: 3 }], b: [{ e: 'takedown', n: 1, d: 'Do a Takedown' }, { e: 'hurt', max: 2, d: 'Lose 2 hearts at most' }] },
  { t: 'The whole street', k: 'hyena', rep: 30000, say: 'All of it. Tonight.', d: 'Repaint all 5 walls, beat Mama Grin, ride home.', go: [{ t: 'paint', k: 'mix', n: 5, heat: 2 }, { t: 'boss', k: 'hyena', hp: 32 }, { t: 'home', heat: 3 }], b: [{ e: 'hurt', max: 3, d: 'Lose 3 hearts at most' }, { e: 'perfect', n: 4, d: '4 perfect dodges' }] }
];
const WHY = [['roof', /^(Roof bounce|Flattened|Hood hop)/], ['takedown', /^Takedown/], ['cop', /^Cop wrecked/], ['traffic', /^(Into|Two for|Parked him|Bowling|Special|Ramped|Traffic took)/], ['stunt', /(slam|smash|whip)$/], ['flip', /^(Backflip|Barrel roll|No hands)/]];
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function makeMissions(c) {
  const { G, F, W, track, scene, store, snd, pop, score, buzz, mix, sparks, fight, jobs, beats, cops, traffic, spawnCop, setWall, ART, hero, end, $ } = c, T1 = new V(), M = { mode: 'night', cur: null, i: -1 };
  const save = store.get('mis', { st: [], parts: 0, got: 0 }); M.save = save; const put = () => store.set('mis', save); M.stars = i => save.st[i] || 0; M.open = i => i === 0 || M.stars(i - 1) > 0; M.next = () => { const i = MISSIONS.findIndex((m, i) => !M.stars(i)); return i < 0 ? -1 : i; };

  // ---- gang murals: their emblem and name, sprayed in their colour
  M.mural = (w, k) => {
    w.gang = k; const g = w.g, C = CULT[k]; g.save(); g.clearRect(0, 0, 1024, 512); g.globalAlpha = .9; g.fillStyle = C.cloth; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = .9 + .1 * Math.sin(i * 2.7) * Math.sin(i * 1.3); g.lineTo(512 + Math.cos(a) * 486 * r, 256 + Math.sin(a) * 232 * r); } g.fill(); g.globalAlpha = .96; g.drawImage(emblem(k).image, 72, 66, 380, 380); g.fillStyle = C.col; g.textAlign = 'center'; g.textBaseline = 'middle'; const [a, b] = C.name.split(' '); g.save(); g.translate(690, 250); g.rotate(-.07); g.font = '84px "Permanent Marker"'; g.fillText(a, -60, -82); g.font = '150px "Permanent Marker"'; g.fillText(b, 20, 34, 440); g.restore(); for (let i = 0; i < 16; i++) { const x = rnd(110, 930), y = rnd(300, 400); g.globalAlpha = rnd(.4, .8); g.fillRect(x, y, rnd(3, 7), rnd(30, 105)); } g.restore(); w.t.needsUpdate = true;
  };
  const close = w => { w.done = w.hit = true; };
  const foeWall = (w, k) => { setWall(w, (w.i + G.runs) % 5, true); M.mural(w, k); w.hit = false; };

  // ---- cash bags that fall out of the van
  const bags = []; { const g = new THREE.LatheGeometry([[0, 0], [.34, .02], [.44, .22], [.40, .48], [.22, .68], [.13, .76], [.22, .90], [0, .88]].map(p => new THREE.Vector2(...p)), 14), cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#c9a25a'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1d5a22'; x.font = '800 74px "Barlow Condensed"'; x.textAlign = 'center'; for (const q of [32, 96, 160, 224]) x.fillText('$', q, 92); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .55, roughness: .8 }); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(g, m); o.scale.setScalar(1.25); o.visible = false; scene.add(o); bags.push({ m: o, on: false, s: 0, x: 0 }); } }
  const dropBags = n => { let x = clamp(G.x, -4, 4); const live = bags.filter(b => b.on).length; let s = G.s + 26; for (const b of bags) if (!b.on && n-- > live) { b.on = true; s += rnd(8, 12); x = clamp(x + rnd(-4, 4), -5.4, 5.4); b.s = track.wrap(s); b.x = x; b.m.visible = true; } };
  const hideBags = () => bags.forEach(b => { b.on = false; b.m.visible = false; });

  // ---- the marker that starts the next mission in free roam
  const src = W.walls[0].ring, ring = new THREE.Mesh(new THREE.PlaneGeometry(6, 9).rotateX(-Math.PI / 2), src.material.clone()), beam = new THREE.Mesh(W.walls[0].beam.geometry, W.walls[0].beam.material.clone()); { const col = { value: new THREE.Color(1, .62, .12) }; ring.material.uniforms.T = W.time; ring.material.uniforms.c = col; beam.material.uniforms.c = col; ring.layers.set(1); beam.layers.set(2); scene.add(ring, beam); } const mark = { on: false, s: 0, x: 0, cool: 0 };
  function placeMark() { const far = s => [...W.walls, W.hide].every(w => Math.abs(track.delta(w.s, s)) > 26); let s = G.s + 130; for (let k = 0; k < 40 && !far(s); k++) s += 7; mark.s = track.wrap(s); mark.x = 0; mark.on = M.next() >= 0; track.at(mark.s, 0, ring.position, .04); ring.rotation.y = track.heading(mark.s); beam.position.copy(ring.position); }

  // ---- starting and leaving modes
  M.night = () => { M.mode = 'night'; M.cur = null; M.i = -1; };
  M.begin = () => {   // called from reset(), after the street has been laid out
    hideBags(); mark.on = false; jobs.auto = M.mode === 'night'; beats.slow = 1; for (const w of W.walls) w.gang = null;
    if (M.mode === 'mission') { const m = MISSIONS[M.i]; M.cur = { m, n: -1, t: 0, ev: {}, c: 0, wait: .8, hurt: 0, done: false }; W.walls.forEach(close); fight.say(null, m.say, 2.2, true); }
    else if (M.mode === 'roam') { M.cur = null; M.r = { t: 0, crime: 99, war: 45, job: 30, own: 0, said: 0 }; beats.slow = 1.7; turfWalls(); mark.cool = 0; placeMark(); const back = M.back; M.back = 0; if (!back) setTimeout(() => { if (M.mode === 'roam') { pop('Free roam', '#7dff3a', true); fight.brain.tip = 'Paint gang walls to bring the colour back'; fight.brain.tipT = 5; } }, 1100); }
  };
  const TXT = { paint: q => q.k === 'mix' ? `Repaint ${q.n} gang walls` : `Repaint ${q.n > 1 ? q.n + ' ' : ''}${CULT[q.k].name.replace('The ', '')} wall${q.n > 1 ? 's' : ''}`, cops: q => `Topple ${q.n} patrol cars`, roof: q => `Bounce off ${q.n} roofs`, ko: q => `Drop ${q.n} riders`, van: () => 'Crack the cash van', cash: q => `Grab ${q.n} cash bags`, boss: q => `Beat ${BOSS[q.k].name}`, hold: q => `Last ${q.n} seconds`, home: () => 'Get to the hideout' };
  function stage() {
    const C = M.cur; if (!C || C.done || G.mode === 'over' || G.mode === 'menu') return; C.n++; C.c = 0; C.wait = 0; const q = C.m.go[C.n]; if (!q) { C.done = true; snd.win(); G.slow = .5; G.flash = .7; end(true); return; }
    C.q = q; if (q.heat != null) G.heat = q.heat; pop(TXT[q.t](q), GOLD, true); snd.tone(330, 440, .16, 'square', .06); snd.tone(440, 660, .24, 'square', .06, .16); if (C.n === 0 && C.m.tip) { fight.brain.tip = C.m.tip; fight.brain.tipT = 6; }
    if (q.t === 'paint') { const ks = ['rat', 'boar', 'hyena']; W.walls.forEach((w, i) => foeWall(w, q.k === 'mix' ? ks[i % 3] : q.k)); } else W.walls.forEach(w => { w.done = true; });
    if (q.t === 'van') jobs.begin('van', null, q.hp); if (q.t === 'boss') jobs.begin('boss', q.k, q.hp); if (q.t === 'cash') dropBags(q.n); if (q.t !== 'cash') hideBags();
  }
  const hit = (n = 1) => { const C = M.cur, q = C?.q; if (!q || C.done || C.wait > 0) return; C.c += n; if (C.c >= (q.n || 1)) { C.wait = .9; buzz([30, 30, 60]); } else if (q.t !== 'hold') { pop(`${Math.floor(C.c)} of ${q.n}`, GOLD, true); } };

  // ---- everything that happens on the street reports here
  M.on = (e, a) => {
    if (M.mode === 'night') return; const C = M.cur, q = C?.q; if (C) C.ev[e] = (C.ev[e] || 0) + 1;
    if (C && q) { if (e === 'wall' && q.t === 'paint' || e === 'cop' && q.t === 'cops' || e === 'roof' && q.t === 'roof' || e === 'ko' && q.t === 'ko' || e === 'bag' && q.t === 'cash' || e === 'home' && q.t === 'home') hit(); if (e === 'hurt') C.hurt++; }
    if (M.mode === 'roam') { const r = M.r; if (e === 'wall') claim(a); if (e === 'cop') crime(1); if (e === 'home') bank(); }
  };
  M.note = why => { if (M.mode === 'night' || !why) return; for (const [k, r] of WHY) if (r.test(why)) { M.on(k); if (k === 'takedown') continue; } };
  M.jobDone = (type, ok) => { const C = M.cur; if (!C?.q || C.done) return; if (C.q.t === type) { if (ok) hit(); else { C.again = 3; pop('It got away. Here it comes again', GOLD); } } };

  // ---- free roam
  const KS = ['rat', 'boar', 'hyena']; let turf = store.get('turf', null); if (!Array.isArray(turf) || turf.length !== 5) turf = ['rat', 'boar', 'hyena', 'rat', 'hyena']; const own = () => turf.filter(t => t === 'ape').length;
  function turfWalls() { W.walls.forEach((w, i) => { if (turf[i] === 'ape') { setWall(w, c.city[i] ?? i); close(w); } else foeWall(w, turf[i]); }); }
  const crime = n => { M.r.crime = 0; G.heat = Math.min(3, G.heat + n); };
  function claim(w) { turf[w.i] = 'ape'; store.set('turf', turf); crime(G.heat < 2 ? 1 : 0); G.tags = Math.min(2, G.tags); G.mult = 1; const n = own(); if (n === 5) { const v = store.get('owned', 0) ? 1500 : 6000; store.set('owned', 1); G.bag += v; setTimeout(() => pop(`The street is yours! +${v.toLocaleString()}`, '#7dff3a', true), 900); snd.win(); M.r.war = 30; } else setTimeout(() => pop(`Your street: ${n} of 5`, '#7dff3a'), 2600); }
  function bank() { const r = M.r; if (G.t - (r.bt ?? -99) < 12) return; r.bt = G.t; const n = Math.round(G.bag); G.bag = 0; G.rep += n; store.set('rep', G.rep); G.hp = G.maxHp; G.heat = 0; r.crime = 99; for (const q of cops) if (q.on && q.st !== 'wreck') q.st = 'paid'; c.gar.draw(); pop(n ? `Banked ${n.toLocaleString()}, patched up` : 'Patched up', '#7dff3a', true); snd.win(); }
  M.revive = () => { const lost = Math.round(G.bag * .25), keep = G.bag - lost; M.back = 1; c.restart(); G.bag = keep; G.s = track.wrap(W.hide.s + 12); G.x = 2; placeMark(); setTimeout(() => pop(lost ? `Patched up. Lost ${lost.toLocaleString()} REP` : 'Patched up', '#ffcf5a', true), 500); };

  M.step = dt => {
    if (M.mode === 'night' || G.mode === 'menu' || G.mode === 'over') return; const ride = G.mode === 'ride' || G.mode === 'leave', C = M.cur;
    // riding into the hideout
    if (G.mode === 'ride' && Math.abs(track.delta(W.hide.s, G.s)) < 6 && W.hide.side * G.x > 4.2 && !F.lock && G.t > 4) M.on('home');
    for (const b of bags) if (b.on) { const d = track.delta(b.s, G.s); b.m.visible = Math.abs(d) < 120; track.at(b.s, b.x, b.m.position, .12 + .1 * Math.sin(W.time.value * 4 + b.x)); b.m.rotation.y = W.time.value * 1.8; if (ride && Math.abs(d) < 1.6 && Math.abs(b.x - G.x) < 1.5 && G.y < 1.3) { b.on = false; b.m.visible = false; track.at(b.s, b.x, T1, .8); for (let i = 0; i < 16; i++) { const k = rnd(.7, 1); mix.emit(T1, new V(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)), { life: rnd(.5, 1.1), size: rnd(.1, .2), grav: 6, floor: 1, r: .55 * k, g: .8 * k, b: .45 * k, k: 2, spin: 8 }); } G.bag += 150; snd.coin(6); snd.coin(9); buzz(20); M.on('bag'); } else if (d < -6) { b.on = false; b.m.visible = false; } }
    if (C && !C.done) {
      C.t += dt; const q = C.q; if (C.wait > 0) { if ((C.wait -= dt) <= 0) stage(); } else if (q) {
        {
          if (q.heat != null) G.heat = G.mode === 'spray' ? G.heat : q.heat; else if (q.t !== 'hold') G.heat = 0;
          if (q.t === 'hold' && G.mode === 'ride') { C.c += dt; if (C.c >= q.n) hit(0); }
          if (q.t === 'paint' && ride && W.walls.every(w => w.done) && C.c < q.n) W.walls.forEach(w => foeWall(w, q.k));
          if (q.t === 'cash' && !bags.some(b => b.on)) dropBags(Math.max(3, q.n - C.c));
          if (C.again > 0 && (C.again -= dt) <= 0) jobs.begin(q.t, q.k, q.hp);
        }
      }
    }
    if (M.mode === 'roam') {
      const r = M.r; r.t += dt; r.crime += dt; r.war -= dt; r.job -= dt; G.mult = 1; if (G.heat > 0 && r.crime > 24 && ride) { G.heat--; r.crime = 8; if (!G.heat) { for (const q of cops) if (q.on && q.st !== 'wreck') q.st = 'paid'; pop('You lost them', '#7dff3a', true); } }
      // gangs come back for walls he has taken, never one he is looking at
      if (r.war < 0 && own() > (own() === 5 ? 0 : 1)) { r.war = rnd(60, 90); const w = pick(W.walls.filter((w, i) => turf[i] === 'ape' && Math.abs(track.delta(w.s, G.s)) > 90)); if (w) { const k = pick(KS); turf[w.i] = k; store.set('turf', turf); foeWall(w, k); pop(`${CULT[k].name} drained ${w.name}`, CULT[k].col, true); } }
      if (r.job < 0 && !jobs.job && !mark.near && G.mode === 'ride' && !F.lock && (G.nd > 50 || G.nd < 0)) { r.job = rnd(45, 70); jobs.begin(pick(['van', 'boss', 'ambush'])); }
      const d = track.delta(mark.s, G.s); mark.cool -= dt; mark.near = mark.on && d > 0 && d < 60; if (mark.on && d < -30) placeMark();
      if (mark.on && mark.cool < 0 && G.mode === 'ride' && Math.abs(d) < 4 && Math.abs(G.x - mark.x) < 3 && G.y < .5 && !F.lock && !jobs.job && !F.tell) { mark.cool = 20; mark.on = false; c.brief(M.next()); }
    }
  };
  M.view = () => { const v = mark.on && M.mode === 'roam' && G.mode !== 'spray' && G.mode !== 'menu'; ring.visible = v; beam.visible = v; };
  // ---- the one line at the top of the screen
  const dist = d => `${Math.max(0, Math.round(d))} m`;
  M.hud = () => {
    if (M.mode === 'night') return null; const C = M.cur, j = jobs.hud();
    if (C?.q && !C.done) { const q = C.q, n = q.n || 1, k = clamp(C.c / n), t = { paint: () => `${q.k === 'mix' ? 'Gang' : CULT[q.k].name.replace('The ', '')} walls ${C.c}/${n} · ${dist(G.nd)}`, cops: () => `Patrol cars ${C.c}/${n}`, roof: () => `Roofs ${C.c}/${n}`, ko: () => `Riders ${C.c}/${n}`, van: () => 'Cash van', cash: () => `Cash bags ${C.c}/${n}`, boss: () => BOSS[q.k].name, hold: () => `Hold on ${Math.ceil(n - C.c)} s`, home: () => `Hideout · ${dist(G.hd)}` }[q.t](); return (q.t === 'van' || q.t === 'boss') && j ? j : { t, k, c: q.t === 'paint' ? '#ff9ad8' : q.t === 'home' ? '#7dff3a' : GOLD, bar: !['home'].includes(q.t) }; }
    return j;
  };
  M.place = () => M.mode === 'roam' ? (mark.near && mark.on ? ['Mission', track.delta(mark.s, G.s)] : G.next ? [`${CULT[turf[G.next.i]]?.name.replace('The ', '') || ''} wall`, G.nd] : null) : null;

  // ---- results
  const goal = (C, b) => b.e === 'hurt' ? C.hurt <= b.max : b.e === 'time' ? C.t <= b.max : (C.ev[b.e] || 0) >= b.n;
  M.result = win => {
    const C = M.cur; if (M.mode !== 'mission' || !C) return null; const m = C.m, old = M.stars(M.i), bs = m.b.map(b => win && goal(C, b)), st = win ? 1 + bs.filter(Boolean).length : 0; let rep = 0, parts = 0;
    if (win) { rep = (old ? Math.round(m.rep * .25) : m.rep) + Math.round(m.rep * .3) * Math.max(0, st - Math.max(1, old)); if (!old) parts++; if (st === 3 && old < 3) parts++; save.st[M.i] = Math.max(old, st); save.parts += parts; put(); }
    return { win, rep, parts, st, title: m.t, rows: [[win, m.d], ...m.b.map((b, i) => [bs[i], b.d])], next: win && M.i + 1 < MISSIONS.length ? M.i + 1 : -1, time: mmss(C.t) };
  };
  M.usePart = () => { if (save.parts < 1) return false; save.parts--; put(); return true; };
  M.turf = () => turf; M.bags = bags; return M;
}
