// The fight brain. Gangs and cops: moods, fakes, two-hit combos, teamwork, and riders who read a move you keep repeating.
// Greenape: a fighting style that grows out of how you play, and what he does when he is down to his last heart.
// Everything an enemy does is still announced by the ring and its word, so a loss is always the player's to avoid.
import { clamp } from './core.js';
import { CULT } from './cult.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const STYLE = {
  brawl: { n: 'Brawler', tip: 'Brawler: keep a combo going and your fists break guards', act: 'chest', say: ['Come closer.', 'Knuckles first.', 'I felt that. You felt it more.', 'Stand still.'], up: 'Fists it is.' },
  trick: { n: 'Trickster', tip: 'Trickster: a perfect dodge opens every rider near you', act: 'shrug', say: ['Over here.', 'Wrong monkey.', 'You swing like my gran.', 'Was that the plan?'], up: 'Catch me.' },
  dare: { n: 'Daredevil', tip: 'Daredevil: stunts come back faster and hit harder', act: 'pump', say: ['Did you film that?', 'Gravity is a rumour.', 'Again! Again!', 'Ten out of ten.'], up: 'Watch this!' }
};
const WHY = [['trick', 1.5, /^(Counter|Stole|Friendly|Cop sandwich)/], ['trick', .9, /^(Dodged|Hood hop)/], ['dare', 1.3, /slam|Wheelie|Tail whip|Full throttle|Charged hit/], ['dare', .7, /^(Into|Parked|Bowling|Two for|Special|Ramped|Over the top)/], ['brawl', 1.5, /^(Smashed|Thrown|Broke|Booted off)/], ['brawl', .7, /^(Booted|Curbed)/]];
const SAW = { rat: 'Saw it coming!', boar: 'That again?', hyena: 'Hee hee! Predictable!', cop: 'Seen that one.' };
export function makeBrain(c) {
  const { G, F, gang, track, say, pop, score, fill, snd, buzz, store, call } = c, B = { k: 0, st: null, P: {}, m: [], n: {} }, foes = () => gang.filter(e => e.on && e.st !== 'ko'), near = (e, r) => Math.abs(track.delta(e.s, G.s)) < r;
  const tally = k => { B.n[k] = (B.n[k] || 0) + 1; }, last = store.get('style', null);
  const easy = () => G.runs <= 2 && F.kos < 4, calm = () => easy() || B.corner || G.hp <= 1;
  B.reset = () => { Object.assign(B, { k: clamp(store.get('skill', 0) * .7, 0, .6), st: null, stAt: -99, P: { brawl: 0, trick: 0, dare: 0 }, m: [], n: {}, jumps: 0, ducks: 0, corner: 0, cn: 0, cAt: -99, tip: '', tipT: 0, was: store.get('style', null) }); if (STYLE[B.was]) B.P[B.was] = 2; F.style = null; F.corner = false; };
  // how well the player is doing, 0 to 1. It sets how clever the riders get, and drops fast when he is hurt.
  const up = v => { B.k = clamp(B.k + v); if (F.kos % 3 === 0) store.set('skill', +B.k.toFixed(2)); };

  // ---- riders
  B.spawn = e => {
    Object.assign(e, { cb: 0, fk: 0, wt: 0, ev: 0, bk: 0, rn: 0, ang: 0, rd: 0, rl: 0, rad: 0, hitYou: 0, rush: 0 }); const o = foes().find(o => o !== e && near(o, 30)); if (o) e.side = -o.side;   // two riders take a side each
    if (B.k > .45 && !B.corner && e.k !== 'cop') e.hp += 1;   // sturdier once he is on a roll
    if (e.k !== 'cop') { e.cd *= 1 - .6 * B.k; if (!easy() && !B.corner && Math.random() < .65 + .35 * B.k) { e.cd = 0; e.rush = 1; } }   // most come in swinging: the wind-up starts while he is still closing in
  };
  // choosing the attack: height from what the player leans on, then a second swing, then a fake
  B.start = (e, flank) => {
    const two = e.k === 'rat' || e.k === 'cop', js = (B.jumps + 2) / (B.jumps + B.ducks + 4); e.hitYou = 0; if (!e.again) { e.cb = e.ang || (!calm() && (two || (e.k === 'boar' && !flank)) && Math.random() < .28 + .42 * B.k + (e.boss ? .2 : 0)) ? 1 : 0; e.ang = 0; if (e.cb) tally('combo'); }
    if (two && flank) e.high = e.again ? !e.high : F.kos >= 2 && Math.random() < clamp(.42 + (js - .5) * .8, .2, .75);
    const eager = B.m.slice(-4).filter(m => m === 'counter').length, p = calm() || e.again ? 0 : ({ rat: .10, boar: .04, hyena: .22, cop: .10 }[e.k] || 0) + .22 * B.k + .12 * Math.max(0, eager - 1); e.fk = Math.random() < p ? rnd(.42, .56) : 0; e.wt = 1; e.again = 0;
  };
  B.pace = e => (B.corner ? 1.1 : 1) * (e.cbn ? .76 : 1) * (e.hot > F.t ? .85 : 1);
  B.wind = (e, need, flank) => {
    const w = e.tt / need;
    if (e.fk && w >= e.fk) { e.fk = 0; e.tt = need * .24; tally('fake'); e.rig.S.P.kick({ cr: -e.side * 9, cy: 8, ox: -e.side * 2, sq: 5 }); snd.tone(520, 300, .10, 'triangle', .10); pop('Fake!', CULT[e.k].col); return; }   // he pulls the swing and winds up again
    if (e.wt && flank && !e.high && !calm() && w > .45 && w < .9 && G.y > .35 && G.vy < 4 && B.k > .25) { e.wt = 0; e.hold = F.t + .7; tally('wait'); }   // a jump too early: he waits for the landing
    if (e.hold > F.t && G.y > .02) e.tt = Math.min(e.tt, need * .72);
  };
  // the swing is over: second hit, or the partner on the other side takes his turn
  B.after = (e, flank) => {
    e.cbn = 0; if (e.cb > 0 && !e.hitYou && !(e.open > 1.2) && G.mode === 'ride' && !F.lock && !F.stunt && near(e, 9)) { e.cb = 0; e.cbn = 1; e.again = 1; return true; } e.cb = 0;
    if (!calm() && !e.hitYou) { const o = foes().find(o => o !== e && o.st === 'ride' && near(o, 9) && !o.rl && !(o.open > 0) && (o.k !== 'cop' || o.mad)); if (o && !e.rl) { o.cd = Math.min(o.cd, .10); o.rl = 1; tally('team'); } else e.rl = 0; } return false;
  };
  // he swings, misses, and finds his friend instead
  B.miss = e => { const s = Math.sign(G.x - e.x || 1), o = foes().find(o => o !== e && o.st !== 'lock' && !(o.k === 'cop' && !o.mad) && (o.x - G.x) * s > 0 && Math.abs(o.x - G.x) < 4 && near(o, 2.8)); if (!o) return false; tally('ff'); c.damage(o, 1, s, true); score(70, 'Friendly fire', '#7dff3a'); return true; };
  // the same finish three times running gets read once
  B.reads = (e, m) => { if (!e || e.rd || e.boss || e.st === 'ko' || e.st === 'stun' || e.st === 'lock' || easy() || F.raging > 0 || F.frenzy > 0 || F.ch > 0 || B.m.slice(-4).filter(x => x === m).length < 3) return false; e.rd = 1; B.m = [m]; e.ev = .55; e.evs = Math.sign(e.x - G.x || 1); e.open = 0; e.cd = .12; if (e.st === 'wind') { e.st = 'ride'; } tally('read'); e.rig.S.P.kick({ cr: e.evs * 12, ox: e.evs * 4, br: e.evs * 7, sq: -5 }); snd.tone(480, 900, .12, 'triangle', .12); pop('He read you!', CULT[e.k].col, true); say(e, SAW[e.k], 1.3, true); B.tip = 'Same move again? Mix it up'; B.tipT = 3; buzz(20); return true; };
  // hurt but still up: rats run and come back, boars lose their temper, hyenas start faking, the cop radios for help
  B.hurt = e => {
    if (e.b || e.rn || easy()) return; if (e.k === 'rat' && e.hp <= 1 && !e.rv) { e.rn = 1; e.bk = 1.9; e.side *= -1; e.ang = 1; tally('run'); if (Math.random() < .7) say(e, pick(['Nope nope nope!', 'Ow! Later!', 'Not the teeth!']), 1.2); }
    else if (e.k === 'boar') { e.rn = 1; e.ang = 1; e.hot = F.t + 7; e.cd = Math.min(e.cd, .2); tally('angry'); if (Math.random() < .7) say(e, pick(['NOW I am angry!', 'You dented my tusk!', 'Hold this!']), 1.2); }
    else if (e.k === 'hyena') { e.rn = 1; e.fk = .5; e.cd = .1; tally('giggle'); if (Math.random() < .6) say(e, pick(['Hee! Do it again!', 'That tickles!']), 1.2); }
    else if (e.k === 'cop' && !e.rad && e.hp <= 3) { e.rn = e.rad = 1; tally('radio'); call?.(); say(e, 'Backup! Big green ape!', 1.6, true); }
  };
  // where he wants to be right now, when a mood overrides the plan
  B.move = (e, o, dt) => { if (e.ev > 0) { e.ev -= dt; o.wx = clamp(e.x + e.evs * 3, -6.6, 6.6); if (Math.abs(o.wx - G.x) < 2.6) o.wd -= 6; o.q = 8; } else if (e.bk > 0) { e.bk -= dt; o.wd = -8.5; e.cd = Math.max(e.cd, .08); } };

  // ---- Greenape: style and survival
  B.note = (why = '') => { if (F.raging > 0) return; for (const [k, v, r] of WHY) if (r.test(why)) { lean(k, v); return; } };
  function lean(k, v) { const P = B.P; for (const q in P) P[q] *= q === k ? 1 : .95; P[k] += v; const top = Object.keys(P).sort((a, b) => P[b] - P[a]); if (top[0] !== B.st && P[top[0]] >= 5 && P[top[0]] > P[top[1]] * 1.25 && F.t - B.stAt > 16 && G.mode === 'ride' && !F.lock) { const first = !B.st; B.st = F.style = top[0]; B.stAt = F.t; tally('style'); store.set('style', B.st); const S = STYLE[B.st]; setTimeout(() => { pop(S.n + ' style', '#7dff3a', true); c.on?.style?.(S, first); }, 900); B.tip = S.tip; B.tipT = 5; } }
  B.perfect = () => { up(.08); lean('trick', 1.3); if (F.style === 'trick') { for (const e of foes()) if (near(e, 9) && e.st !== 'lock' && !(e.k === 'cop' && !e.mad)) { e.open = Math.max(e.open || 0, 1.9); e.hits = 0; } c.charge(1); } };
  B.ko = (e, why, far) => { up(.06); if (G.heat < 1 && F.kos >= 5 && !easy()) { G.heat = 1; pop('The cops heard that', '#ff4a4a', true); } const m = c.how(why, far); if (m !== 'rage' && m !== 'luck') B.m.push(m); if (B.m.length > 6) B.m.shift(); if (B.corner && !(F.raging > 0) && ++B.cn >= 3) { B.corner = 0; B.cAt = F.t; F.corner = false; G.hp = Math.min(G.maxHp, G.hp + 1); tally('wind2'); setTimeout(() => pop('Second wind!', '#7dff3a', true), 500); snd.roarUp?.(); fill(30); } };
  B.dead = () => { up(-.28); B.cn = 0; for (const e of gang) { e.cb = 0; e.fk = 0; } if (G.hp === 1 && !B.corner && F.t - B.cAt > 60) { B.corner = 1; F.corner = true; tally('corner'); B.tip = 'Last heart: 3 knockouts win one back'; B.tipT = 6; setTimeout(() => { if (G.mode === 'ride' && G.hp === 1) { pop('Cornered!', '#7dff3a', true); c.on?.corner?.(); } }, 1200); } };
  // the street gets meaner the longer he stays out
  B.step = dt => { if (G.hp > 1 && B.corner) { B.corner = 0; F.corner = false; } B.k = clamp(Math.max(B.k + dt * .006, easy() || B.corner ? 0 : Math.min(.7, .07 * (G.tags + (G.jobs || 0))))); B.tipT -= dt; B.jumps *= 1 - .02 * dt; B.ducks *= 1 - .02 * dt; if (F.jumpT !== B.j_) { B.j_ = F.jumpT; if (F.tell) B.jumps++; } if (F.duckT !== B.d_) { B.d_ = F.duckT; if (F.tell) B.ducks++; } };
  B.crush = () => F.style === 'brawl' && F.combo >= 3;
  B.early = () => F.style === 'trick' ? .26 : .36;
  // ---- police cars: ram, overtake and brake, or pin him from both sides
  B.cop = (cars, me) => { if (calm()) return 'ram'; const o = cars.find(q => q !== me && q.st === 'chase'); const r = Math.random(); if (o && r < .5) { tally('box'); return 'box'; } if (r > .55 - .2 * B.k) { tally('block'); return 'block'; } return 'ram'; };
  B.reset(); return B;
}
