// The rival: one rider who has beaten Greenape. He gets a name, comes back (this run or the next) with scars to show for it,
// and the move that beat him last time will not finish him again. Beat him three times and he bows out. Saved on the device.
import { THREE, clamp } from './core.js';
import { CULT } from './cult.js';
const NAME = { rat: 'Snaggle', boar: 'Hamhock', hyena: 'Chuckles' }, KIND = { 'Whipped!': 'rat', 'Blasted!': 'boar', 'Burned!': 'hyena' };
const PROOF = { kick: 'kick-proof', lock: 'grips tight', stunt: 'stunt-proof', counter: 'counter-proof', punch: 'punch-proof', bomb: 'paint-proof' };
const BACK = { up: ['Remember me, monkey?', 'Round two!', 'Miss me?'], down: ['You broke my nose!', 'I want my teeth back!', 'I have been training!'] };
const pick = a => a[Math.floor(Math.random() * a.length)];
export function makeRival(c) {
  const { G, F, store, gang, track, spawn, say, pop, score, fill, snd, buzz, on } = c, K = { e: null, due: 0, t: 0, hp: 0, seen: 0 }; let R = store.get('rival', null); if (R && !NAME[R.k]) R = null;
  const save = () => store.set('rival', R), white = new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: .95, side: THREE.DoubleSide, emissive: '#efe6d6', emissiveIntensity: .10 }), pink = new THREE.MeshStandardMaterial({ color: '#ff2fae', roughness: .5, emissive: '#ff2fae', emissiveIntensity: .25 });
  // scars: a bandaged head first, then tape across the back, then a splash of Greenape's paint that never washed out
  function scars(e, n) {
    if (!e.scar) { const S = e.scar = [], hd = e.rig.bones[2], ch = e.rig.bones[1], F_ = c.fit[e.k]; const band = new THREE.Group(); for (const [y, t] of [[0, .15], [.03, -.13]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(F_.r * .93, F_.r * .90, .075, 28, 1, true), white); m.scale.set(1, 1, F_.l); m.position.set(0, F_.y + y, F_.z); m.rotation.z = t; band.add(m); } hd.add(band); S.push(band);
      const tape = new THREE.Group(); for (const a of [.72, -.72]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.40, .075, .02), white); m.rotation.z = a; tape.add(m); } tape.position.set(-.10, F_.by + .24, F_.bz - .015); ch.add(tape); S.push(tape);
      const spl = new THREE.Group(); for (const [x, y, r, q] of [[0, 0, .105, .9], [.07, .05, .06, .8], [-.08, .03, .05, .7], [.03, -.13, .026, 3.2], [-.05, -.10, .020, 2.6], [.09, -.07, .018, 2.8], [.17, .10, .022, 1], [-.16, .09, .018, 1]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8).scale(1, q, .22), pink); m.position.set(x, y, 0); spl.add(m); } spl.position.set(.17, F_.by + .06, F_.bz); ch.add(spl); S.push(spl); }
    e.scar.forEach((m, i) => m.visible = i < n);
  }
  K.look = (e, n) => scars(e, n);
  K.info = () => R;
  K.reset = () => { K.e = null; K.hp = 0; K.t = 0; K.lastBy = null; F.rv = null; for (const e of gang) { e.rv = false; e.flee = false; if (e.scar) scars(e, 0); } K.due = R ? 24 + Math.random() * 12 : 1e9; K.over = ''; };
  // taking a heart makes it personal; so does slipping away while Greenape paints
  K.hurt = (why, dead) => {
    K.over = ''; if (G.mode !== 'ride') return; const near = gang.filter(e => e.on && e.st !== 'ko' && !e.boss && !e.b && NAME[e.k] && (!KIND[why] || e.k === KIND[why]) && Math.abs(track.delta(e.s, G.s)) < 16).sort((a, b) => Math.abs(track.delta(a.s, G.s)) - Math.abs(track.delta(b.s, G.s)))[0], by = KIND[why] || why === 'Thrown!' ? near : null;
    if (by) { by.got = (by.got || 0) + 1; K.lastBy = { k: by.k, t: F.t, e: by }; }
    if (R) { if (by?.rv) { R.w++; save(); if (dead) K.over = `${R.n} got you. He will be back.`; else say(by, pick(['Ha! Too easy!', 'Again!', 'Stay down!']), 1.4); } return; }
    const m = by && (dead || why === 'Thrown!' || F.kos >= 3 || by.got > 1) ? by : dead && K.lastBy && F.t - K.lastBy.t < 20 ? K.lastBy.e : null; if (!m) return;
    R = { k: m.k, n: NAME[m.k], lv: 0, w: 1, last: null }; save(); if (dead) K.over = `${R.n} got you. He will be back.`; else { K.due = F.t + 30; m.flee = m.on && m.st !== 'ko'; pop(`${R.n} will be back`, CULT[m.k].col, true); say(m, `${R.n} never forgets!`, 1.6, true); }
  };
  K.away = () => { if (R || G.mode !== 'ride' || F.kos < 5) return; const m = gang.find(e => e.on && e.st !== 'ko' && !e.b && NAME[e.k] && Math.abs(track.delta(e.s, G.s)) < 14); if (!m) return; R = { k: m.k, n: NAME[m.k], lv: 0, w: 0, last: null }; save(); K.due = F.t + 32; };
  K.how = (why, far) => F.raging > 0 || why === 'Shockwave' ? 'rage' : far ? 'bomb' : /^(Stole|Counter)/.test(why || '') ? 'counter' : F.stunt ? 'stunt' : why === 'Thrown clear' || F.t - (F.lockT ?? -9) < 1.4 ? 'lock' : /Booted|Into|Parked|Curbed|Two|Boot/.test(why || '') ? 'kick' : why === 'Traffic took him' ? 'luck' : 'punch';
  // true if he shrugs it off
  K.shrug = (e, why, far) => { if (!e.rv || !R) return false; const how = K.how(why, far); if (how !== R.last || how === 'luck') return false; e.hp = 1; e.st = 'stun'; e.tt = 0; e.open = 0; e.hits = 0; e.vx = 0; e.y = 0; e.vy = 0; e.flash = 1; pop('He learned that one', CULT[e.k].col, true); say(e, 'Not this time!', 1.3, true); snd.tone(500, 260, .16, 'triangle', .14); buzz(20); return true; };
  K.beat = (e, why, far) => {
    if (!e.rv || !R) return; const how = K.how(why, far), lv = R.lv; K.e = null; F.rv = null; e.rv = false; K.hp = 0; K.met = (K.met || 0) + 1; if (how !== 'rage' && how !== 'luck') R.last = how; R.lv++; fill(40); G.nitro = 100;
    if (R.lv >= 3) { const n = R.n; score(900, 'Respect earned'); setTimeout(() => pop(`${n} bows out`, '#7dff3a', true), 700); R = null; K.due = 1e9; } else { score(150 + 150 * lv, 'Revenge'); K.due = F.t + 70; } save(); snd.win(); on?.revenge?.();
  };
  K.step = (dt, jobOn) => {
    if (!R || G.mode !== 'ride') return; const e = K.e;
    if (e) { if (!e.on || !e.rv) { K.e = null; F.rv = null; e.rv = false; K.due = F.t + 9; return; } K.hp = e.hp; K.t += dt; if (K.t > 45 && e.st === 'ride' && !e.flee && !F.lock) { e.flee = true; say(e, 'Later, ape!', 1.5, true); } if (e.flee && track.delta(e.s, G.s) > 58) { e.on = false; e.rv = e.flee = false; e.rig.g.visible = false; K.e = null; F.rv = null; K.due = F.t + 45; K.t = 0; } return; }
    if (F.t < K.due || jobOn || F.lock || F.stunt || F.offer || F.crowd || F.raging > 0 || F.kos < 1 || (G.nd < 55 && G.nd > -3) || gang.filter(o => o.on && o.st !== 'ko').length > 1 || !gang.some(o => !o.on && !o.b && o.k === R.k)) return;
    const n = spawn(R.k, -19); if (!n || n.k !== R.k) { if (n) { n.on = false; n.rig.g.visible = false; } K.due = F.t + 5; return; }
    K.e = F.rv = n; K.t = K.hp ? K.t : 0; n.rv = true; n.flee = false; n.tough = true; n.lks = 0; n.shots = 2; n.hp = K.hp || 5 + R.lv; K.hp = n.hp; n.max = 5 + R.lv; n.cd = .5; n.rig.g.scale.setScalar(1.16); scars(n, R.lv + (R.lv ? 1 : 0) || 1); K.seen++;
    pop(`${R.n} is back`, CULT[n.k].col, true); snd.tone(180, 90, .5, 'sawtooth', .12); snd.shot('roar', .5, .8); buzz([30, 50, 60]); say(n, pick(R.lv ? BACK.down : R.w ? BACK.up : ['You ran from me!', 'We were not done!']), 2, true);
  };
  K.hud = () => { const e = K.e; return e && e.on && R ? { t: R.last ? `${R.n}, ${PROOF[R.last]}` : R.n, k: clamp(e.hp / e.max), c: CULT[e.k].col } : null; };
  return K;
}
