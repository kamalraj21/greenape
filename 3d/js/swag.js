// Attitude: style rank, taunts, wheelies, comic hit words and everything moving to the music.
import { THREE, clamp, damp } from './core.js';
import { BPM } from './audio.js';
import { STYLE } from './brain.js';
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const RANKS = [['', '#fff'], ['Cheeky', '#8df0ff'], ['Nasty', '#ffc21a'], ['Savage', '#ff6a3a'], ['Legend', '#7dff3a']];
const WORDS = { fist: ['KRAK!', 'BONK!', 'THWAK!', 'WHAM!'], metal: ['KLANG!', 'KRUNCH!', 'WHAM!'], paint: ['SPLAT!', 'SPLOSH!'], counter: ['NOPE!', 'DENIED!', 'OOK!'], boot: ['BOOT!', 'BYE!'] };
const SAY = {
  start: ['My street.', 'Paint the town.', 'Keep up.', 'Watch and learn.'],
  ko: ['Ook.', 'Nap time.', 'Too slow.', 'Mind the paint.', 'Next!', 'Sit.', 'Cute bike.', 'Tell your friends.', 'Do I look sorry?', 'Was that all?', 'You blinked.'],
  perfect: ['Missed me.', 'Try harder.', 'Not even close.', 'Yawn.'], frenzy: ['Now I am awake.', 'My song!', 'Turn it up!'], tag: ['Signed.', 'Fresh.', 'Art.'], cruise: ['Too quiet.', 'Where is everybody?', 'Nice night for trouble.'], rank: ['', '', 'They know my name.', 'I am the problem.', 'Frame this.'], hurt: ['Mind the jacket!', 'Rude.', 'You will regret that.'], boss: ['Bigger they are...', 'Who dressed you?']
};
export function makeSwag({ G, F, hero, snd, scene, track, pipe, add, fight, dir, reduced }) {
  const S = hero.S, Z = { v: 0, r: 0, last: [], beat: 0, pulse: 0, pop: 0, t: 0, calm: 0, mine: null, mt: 0, imp: 0, impCool: 0, sayT: 0, fb: 0 }, T1 = new V(), T2 = new V();
  const say = (k, p = 1) => { if (Z.sayT > 0 || Math.random() > p || F.say) return; const t = Array.isArray(SAY[k]) ? pick(SAY[k]) : k; if (!t) return; fight.say(null, t, 1.5); Z.sayT = 5; };
  // ---- comic words, drawn once and reused
  const tex = {}, make = w => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.translate(256, 128); x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, r = i % 2 ? .66 : 1; x.lineTo(Math.cos(a) * 246 * r, Math.sin(a) * 120 * r); } x.closePath(); x.fillStyle = '#0b0710'; x.fill(); x.rotate(-.10); x.transform(1, 0, -.16, 1, 0, 0); let f = 118; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `${f}px "Permanent Marker"`; f -= 4; } while (x.measureText(w).width > 360); x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = '#ff2f9a'; x.strokeText(w, 0, 6); x.lineWidth = 9; x.strokeStyle = '#0b0710'; x.strokeText(w, 0, 6); x.fillStyle = '#fff36b'; x.fillText(w, 0, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  document.fonts?.load?.('40px "Permanent Marker"').then(() => { for (const k in WORDS) for (const w of WORDS[k]) tex[w] ??= make(w); }).catch(() => { });
  const pool = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 50; s.layers.set(2); scene.add(s); return { s, t: 9, v: new V() }; });
  function word(kind, p, big = 1) { const w = pick(WORDS[kind]); tex[w] ??= make(w); const o = pool.sort((a, b) => b.t - a.t)[0]; o.t = 0; o.big = big; o.s.material.map = tex[w]; o.s.material.needsUpdate = true; o.s.material.rotation = rnd(-.16, .16); o.s.position.copy(p); track.at(G.s + 2, 0, T1).sub(track.at(G.s, 0, T2)).normalize().multiplyScalar(G.v * .92); o.v.copy(T1).setY(.8); o.s.visible = true; }
  // a two-colour freeze on the biggest hits; never more than once in 1.4 seconds
  function impact() { if (reduced || Z.impCool > 0) return; Z.imp = .075; Z.impCool = 1.4; }
  // ---- style: mixing moves earns more than repeating one
  Z.add = (n, why = '') => { const k = why.replace(/[\d×+ ].*$/, '') || 'hit', same = Z.last.filter(q => q === k).length; Z.last.push(k); if (Z.last.length > 4) Z.last.shift(); Z.v = Math.min(100, Z.v + clamp(n / 9, 2, 15) * [1, .5, .25, .1, .1][same]); Z.t = 2.6; const r = Math.min(4, Math.floor(Z.v / 21)); if (r > Z.r) { Z.r = r; Z.up = 1; snd.stab(.5, [1, 1, 1.189, 1.335, 1.498][r]); Z.pop = Math.max(Z.pop, .5); if (r > 1) say(SAY.rank[r], .7); } };
  Z.mult = () => 1 + Z.r * .15;
  Z.hurt = () => { Z.v *= .3; Z.r = Math.min(4, Math.floor(Z.v / 21)); snd.dip(); cancel(); say('hurt', .4); };
  Z.reset = () => { Object.assign(Z, { v: 0, r: 0, t: 0, pop: 0, calm: 0, imp: 0, sayT: 0, last: [], up: 0 }); cancel(); pool.forEach(o => { o.t = 9; o.s.visible = false; }); setTimeout(() => say('start'), 450); };
  // ---- gestures use the free arm and give way to anything important
  function cancel() { if (Z.mine) { if (S.act === Z.mine) { S.act = null; S.two = false; } Z.mine = null; } }
  const free = () => F.atk <= 0 && !(F.raging > 0) && (S.act === null || S.act === Z.mine) && (G.mode === 'ride' || G.mode === 'leave');
  function taunt(act, t = .75, both = false) { Z.q = { act, t, both, w: .3 }; }
  Z.ko = (e, why, far) => { const m = F.item; track.at(e.s, e.x, T1, 1.9); word(far ? 'paint' : why && /Into|Parked|Curbed|Two/.test(why) ? 'boot' : m && m !== 'bomb' ? 'metal' : 'fist', T1, e.boss ? 1.5 : 1.15); if (!far) impact(); snd.stab(.8, pick([1, 1, 1.189, .891])); Z.pop = Math.max(Z.pop, .8); { const q = STYLE[F.style]; taunt(q && Math.random() < .6 ? q.act : pick(['pump', 'pump', 'point', 'shrug']), .8); say(q && Math.random() < .6 ? pick(q.say) : 'ko', .38); } };
  Z.counter = e => { track.at(e.s, e.x, T1, 1.9); word('counter', T1); impact(); };
  Z.perfect = () => { snd.scratch(); Z.pop = Math.max(Z.pop, .35); say('perfect', .35); if (Math.random() < .5) taunt('shrug', .6); };
  Z.frenzy = () => { Z.pop = 1; taunt('pump', 1.3, true); say('frenzy', .8); snd.shot('roar', .8); };
  Z.revenge = () => { taunt('pump', 1.3, true); say(pick(['We even now?', 'Again tomorrow?', 'Bring a friend next time.']), 1); Z.pop = 1; };
  Z.style = S => { taunt(S.act, 1.2, S.act === 'pump'); say(S.up, 1); Z.pop = 1; };
  Z.corner = () => { taunt('chest', 1.1); say(pick(['Now it is personal.', 'Back off!', 'Last one standing is me.']), 1); Z.pop = 1; };
  Z.stunt = n => { track.at(G.s + 1, G.x, T1, 2.1); word(n === 'Tail whip' ? 'boot' : 'fist', T1, 1.2); impact(); Z.pop = Math.max(Z.pop, .4); };
  Z.tag = () => { say('tag', .3); }; Z.boss = () => say('boss', 1);
  Z.nitro = () => { Z.pop = Math.max(Z.pop, .75); snd.backfire(); for (const e of hero.exhaust) flame(e, 9, 1.5); };
  function flame(e, n, k = 1) { hero.tilt.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { T1.copy(e).applyMatrix4(hero.tilt.matrixWorld); track.at(G.s - 5, G.x, T2).sub(track.at(G.s, G.x, V0)).normalize().multiplyScalar(rnd(1, 6) * k - G.v * .85); T2.x += rnd(-.5, .5); T2.y += rnd(0, .8); T2.z += rnd(-.5, .5); add.emit(T1, T2.clone(), { life: rnd(.08, .2), size: rnd(.12, .30) * k, grow: -.3, r: 3.4, g: 1.2, b: .3, a: .7 }); } }
  const V0 = new V();
  Z.real = dt => { Z.imp = Math.max(0, Z.imp - dt); Z.impCool -= dt; const u = pipe.grade.uniforms; u.uImp.value = Z.imp > 0 ? 1 : 0; for (const o of pool) { if (o.t > .62) { if (o.s.visible) o.s.visible = false; continue; } o.t += dt; const k = o.t / .62, a = k < .16 ? 1.35 * Math.sin(k / .16 * 1.57) : 1.35 - .35 * Math.min(1, (k - .16) / .12); o.s.scale.set(2.5 * a * o.big, 1.25 * a * o.big, 1); o.s.material.opacity = 1 - Math.max(0, (k - .72) / .28); } };
  Z.view = dt => {
    const b = snd.beat() ?? performance.now() / 1000 * BPM / 60, fr = ((b % 1) + 1) % 1, hi = F.frenzy > 0 || F.raging > 0, on = G.mode !== 'over'; Z.pulse = Math.exp(-fr * 5.5) * (on ? 1 : 0); const n = Math.floor(b), hit = n !== Z.beat; Z.beat = n;
    for (const o of pool) if (o.t < .62) o.s.position.addScaledVector(o.v, dt);
    if (Z.sayT > 0) Z.sayT -= dt; if ((Z.t -= dt) < 0) { Z.v = Math.max(0, Z.v - 5.5 * dt); if (Z.v < Z.r * 21 - 8) Z.r = Math.max(0, Z.r - 1); }
    // head and shoulders on the beat; heavy on one and three when cruising, every beat when it kicks off
    const half = hi ? 1 : n % 2 === 0 ? 1 : .35; S.nod = Z.pulse * half * (G.mode === 'spray' ? 0 : hi ? .16 : .13); Z.bob = Z.pulse * half * (hi ? .022 : .014);
    if (hi && hit && G.mode === 'ride') for (const e of hero.exhaust) flame(e, 5, 1.2);
    Z.pop = damp(Z.pop, 0, 2.6, dt);
    if (Z.q && (Z.q.w -= dt) <= 0) { if (free()) { Z.mine = Z.q.act; Z.mt = Z.md = Z.q.t; S.act = Z.mine; S.two = Z.q.both; S.actSide = Z.q.both ? 1 : 1; S.actW = 0; S.actK = 0; Z.q = null; } else if (Z.q.w < -1) Z.q = null; }
    const foe = F.gang.some(e => e.on && e.st !== 'ko' && Math.abs(track.delta(e.s, G.s)) < 13); Z.calm = G.mode === 'ride' && !foe && !G.warn && !(G.sir > .5) && G.boost < .2 && !G.quick && G.y < .05 && Math.abs(G.vx) < 2.6 && !(G.nd > 0 && G.nd < 22) && G.t - (G.hurtAt ?? -9) > 3 ? Z.calm + dt : 0;
    if (!Z.mine && !Z.q && Z.calm > 1.3 && free()) { Z.mine = 'cool'; S.act = 'cool'; S.actSide = 1; S.two = false; S.actW = 0; S.actK = 0; if (Z.calm > 1.3 && Math.random() < .25) say('cruise', 1); }
    if (Z.mine) { if (!free() || S.act !== Z.mine) { cancel(); } else if (Z.mine === 'cool') { S.actW = damp(S.actW, Z.calm > 0 ? 1 : 0, Z.calm > 0 ? 4 : 11, dt); if (Z.calm <= 0 && S.actW < .04) cancel(); } else { Z.mt -= dt; const k = 1 - Z.mt / Z.md; S.actK = Z.mine === 'chest' ? .5 + .5 * Math.sin(b * Math.PI * 2) : Z.mine === 'pump' ? S.two ? .5 + .5 * Math.cos(b * Math.PI * 2) : .5 + .5 * Math.sin(k * Math.PI * 5 - 1.2) : k; S.actW = Math.min(1, k * 6, Z.mt * 6); S.jaw = Math.max(S.jaw || 0, Z.mine === 'chest' ? .9 : .35); if (Z.mt <= 0) cancel(); } }
  };
  return Z;
}
