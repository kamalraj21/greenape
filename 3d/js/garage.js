// Permanent upgrades, bought with banked REP. Saved on this device.
export const UPS = [
  ['fists', 'Knuckles', ['Every 2nd punch is heavy', 'Every punch is heavy', 'Every 3rd punch is brutal']],
  ['boots', 'Steel boots', ['Kick 25% sooner', 'Kick 45% sooner', 'Kick 60% sooner']],
  ['fur', 'Thick fur', ['6 hearts', '7 hearts', '8 hearts']],
  ['nitro', 'Bigger tank', ['Nitro lasts 20% longer', 'Nitro lasts 50% longer', 'Nitro lasts twice as long']],
  ['rage', 'Short fuse', ['Rage fills 25% faster', 'Rage fills 50% faster', 'Rage fills 75% faster']],
  ['ammo', 'Deep pockets', ['50% more ammo', 'Double ammo', '2.5 times the ammo']],
  ['magnet', 'Banana magnet', ['Wider reach, 8 REP each', 'Wider still, 11 REP each', 'Vacuum, 14 REP each']],
  ['cred', 'Street cred', ['Keep 20% when busted', 'Keep 30% when busted', 'Keep 40% when busted']]
];
export const COST = [4000, 15000, 40000];
export function makeGarage({ store, G, $, snd, onChange, parts = () => 0, usePart = () => false }) {
  const U = Object.fromEntries(UPS.map(([k]) => [k, 0])); Object.assign(U, store.get('up', {})); let spent = store.get('spent', 0);
  const wallet = () => Math.max(0, G.rep - spent), cards = {};
  const t_ = k => UPS.find(u => u[0] === k)[1];
  function draw() { const P = parts(); $('wal').textContent = wallet().toLocaleString() + ' REP to spend' + (P ? `, ${P} part${P > 1 ? 's' : ''}` : ''); for (const [k, , d] of UPS) { const c = cards[k], l = U[k], max = l >= 3; c.b.disabled = max || (!P && wallet() < COST[l]); c.p.replaceChildren(...[0, 1, 2].map(i => { const e = document.createElement('i'); e.className = i < l ? 'on' : ''; return e; })); c.d.textContent = d[Math.min(l, 2)]; c.b.textContent = max ? 'Maxed' : P ? 'Use a part' : COST[l].toLocaleString(); c.b.setAttribute('aria-label', max ? 'Maxed' : P ? `Use a part on ${t_(k)}` : `Buy for ${COST[l]} REP`); } const n = UPS.filter(([k]) => U[k] < 3 && (P || wallet() >= COST[U[k]])).length; for (const b of document.querySelectorAll('.gar')) b.textContent = n ? `Garage (${n})` : 'Garage'; }
  for (const [k, t] of UPS) { const el = document.createElement('div'), h = document.createElement('b'), p = document.createElement('span'), d = document.createElement('p'), b = document.createElement('button'); h.textContent = t; p.className = 'pips'; el.append(h, p, d, b); $('ups').append(el); cards[k] = { p, d, b }; b.onclick = () => { const c = COST[U[k]]; if (U[k] >= 3) return; if (!usePart()) { if (wallet() < c) return; spent += c; } U[k]++; window.TRACK?.ev('g3_upgrade', { item: k, level: U[k] }); store.set('up', U); store.set('spent', spent); snd.start('snd/'); snd.win(); onChange(); draw(); }; }
  draw(); return { U, draw, wallet };
}
