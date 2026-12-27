// Camera director. Short action shots over the chase camera: knockouts, flips, rage, blasts, the start of a run.
// Rules: input always works, time slows while a shot plays, nothing can hurt the rider during one, and shots have a cooldown.
import { THREE, clamp, lerp, smooth } from './core.js';
const V = THREE.Vector3, UP = new V(0, 1, 0);
const LEN = { ko: .80, blast: .85, rage: 1.55, stunt: 1.2, start: 1.9, deal: 1.5 }, PACE = { deal: .30, ko: .24, blast: .30, rage: .10, stunt: .50, start: 1 };
export function makeDirector({ G, track, hero, cam }) {
  const D = { on: true, view: 'chase', shot: null, cool: 0, n: 0 }, f = new V(), r = new V(), H = new V(), E = new V(), C = new V(), dir = new V(), tmp = new V(), right = new V();
  D.play = (type, o = {}) => {
    if (!D.on || (D.shot && D.shot.type !== 'stunt' && type !== 'rage')) return false; if ((type === 'ko' || type === 'blast') && D.cool > 0) return false;
    if (type === 'ko' || type === 'blast') D.cool = 10; D.shot = { type, t: 0, len: LEN[type], take: D.n++ % 3, ...o }; if (type !== 'start') G.inv = Math.max(G.inv, .9); return true;
  };
  D.stop = () => { D.shot = null; };
  D.pace = () => D.shot ? PACE[D.shot.type] : 0;
  D.tick = (real, game) => { D.cool -= game; const s = D.shot; if (!s) return; s.t += real; if (s.t >= s.len) { if (s.type !== 'start') G.inv = Math.max(G.inv, .55); D.shot = null; } };
  const swing = (a, up) => dir.set(0, 0, 0).addScaledVector(f, Math.cos(a)).addScaledVector(r, Math.sin(a)).addScaledVector(UP, up).normalize();   // a = 0 is straight ahead of the bike
  // back off just far enough for the subjects to fit this screen shape
  const fit = (hw, hh, fov) => { const t = Math.tan(fov * Math.PI / 360); return Math.max(hw / (t * cam.aspect), hh / t); };
  D.frame = (P, L, chaseFov) => {
    const s = D.shot; if (!s) return null; const port = cam.aspect < 1, h = track.heading(G.s), k = clamp(s.t / s.len); f.set(Math.sin(h), 0, Math.cos(h)); r.crossVectors(f, UP); hero.g.getWorldPosition(H); H.y += .98; let fov = port ? 60 : 42, w = 1, roll = 0, d;
    if (s.type === 'ko' || s.type === 'deal') { if (s.type === 'deal') s.take = 0;
      if (s.e.rag) track.at(s.e.rag.s, s.e.rag.x, E, s.e.rag.y + .1); else track.at(s.e.s, s.e.x, E, s.e.y + 1.0); const sep = E.distanceTo(H); if (sep > 5) E.sub(H).setLength(5).add(H); C.lerpVectors(H, E, .46); const sd = s.side, a0 = [-.62, 2.35, -.35][s.take] * sd, up = [.10, .10, .85][s.take];
      swing(a0 + sd * (.30 - .5 * k), up); right.crossVectors(dir, UP).normalize(); d = fit(Math.abs(tmp.subVectors(E, H).dot(right)) / 2 + 1.15, port ? 1.45 : 1.85, fov) * (1.04 - .12 * k); roll = sd * .06 * (1 - k);
    } else if (s.type === 'blast') { s.pos(E); C.copy(E).setY(1.0 + (E.y || 0) * .5); swing(-s.side * (.75 - .35 * k), .20); d = fit(2.2 * (s.size || 1), 1.7 * (s.size || 1), fov) * (1.05 - .1 * k); }
    else if (s.type === 'stunt') { C.copy(H); const sd = s.side; swing(sd * (1.15 + .75 * k), -.04 + .10 * k); d = fit(1.75, 1.75, fov) * 1.02; w = smooth(0, .10, k) * smooth(1, .80, k); roll = -sd * .05; }
    else if (s.type === 'rage') { const p = smooth(.60, 1, k), push = smooth(0, .5, k); C.copy(H); C.y += lerp(port ? .55 : .50, .25, p); swing(lerp(.95, .60, push) + p * 2.3, lerp(.16, .34, p)); d = lerp(fit(.86, port ? .74 : .92, fov) * (1.35 - .4 * push), port ? 7.6 : 4.6, p); fov = lerp(fov, chaseFov, p); w = smooth(1, .90, k); }
    else { const p = k * k * (3 - 2 * k); C.copy(H); C.y += .2; swing(.50 + p * 2.6, .02 + .20 * p); d = lerp(fit(1.15, 1.15, fov), port ? 7.6 : 4.2, p); fov = lerp(fov, chaseFov, p); w = smooth(1, .82, k); }
    tmp.copy(C).addScaledVector(dir, d); tmp.y = Math.max(.32, tmp.y);
    // stay out of the shop fronts and parked cars
    const across = tmp.clone().sub(H).dot(r) + G.x, lim = tmp.y < 1.9 ? 5.0 : 9.6; if (Math.abs(across) > lim) tmp.addScaledVector(r, Math.sign(across) * lim - across);
    P.lerp(tmp, w); L.lerp(C, w); return { fov: lerp(chaseFov, fov, w), roll: roll * w, w };
  };
  return D;
}
