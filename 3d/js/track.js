// Anonymous play counts, sent to the same PostHog project as the 2D game and Koi Sanctuary. See ANALYTICS.md.
// Every event starts with g3_ and carries game: 'greenape3d'. No names, no page text, no recordings, no automatic clicks.
// Only the live page sends. Open the page once with ?me=1 to stop counting this device (?me=0 undoes it), or ?debug=analytics to see events in the console.
window.TRACK = (() => {
  const CFG = { key: 'phc_qvT5xoz3HGiGB9ZUPyHTYr3Sq4skZRmHdCJeWZnkVXga', host: 'https://us.i.posthog.com', build: '3d-2027.01.02', live: ['kamalraj21.github.io'] };
  const Q = new URLSearchParams(location.search), CAP = { g3_wall: 25, g3_ping: 20, g3_error: 5, g3_upgrade: 20, g3_start: 60, g3_end: 60 }, n = {}, queue = [], t0 = performance.now();
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem('ga3d_' + k); v === null ? localStorage.removeItem('ga3d_' + k) : localStorage.setItem('ga3d_' + k, v); } catch { } return null; };
  if (Q.get('me') === '1') ls('mine', '1'); if (Q.get('me') === '0') ls('mine', null);
  const mine = ls('mine') === '1', debug = Q.get('debug') === 'analytics', on = CFG.live.includes(location.hostname) && !mine && Q.get('analytics') !== 'off';
  // a visit is a new one after 30 minutes away, so a refresh does not count as coming back
  const now = Date.now(), first = +ls('an_first') || now, last = +ls('an_last') || 0; let visits = +ls('an_visits') || 0; if (now - last > 18e5) visits++; ls('an_first', String(first)); ls('an_last', String(now)); ls('an_visits', String(visits));
  const day = d => Math.floor((d - new Date(d).getTimezoneOffset() * 6e4) / 864e5), days = day(now) - day(first);
  const ctx = { game: 'greenape3d', build: CFG.build, device: matchMedia('(pointer:coarse)').matches ? 'phone or tablet' : 'computer', returning: visits > 1, visit: visits, days_since_first: days };
  const ref = () => { const q = Q.get('ref') || Q.get('utm_source'); if (q) return q.toLowerCase().slice(0, 20); const r = document.referrer; if (!r) return 'direct'; for (const k of ['whatsapp', 'linkedin', 'discord', 'twitter', 'itch.io', 'reddit', 'instagram', 'youtube', 'google', 'github']) if (r.includes(k)) return k; return 'other'; };
  const send = (e, p) => { try { if (window.posthog?.__loaded) { window.posthog.capture(e, p); return true; } } catch { } return false; };
  const T = { on, mine, run: null, log: [] };
  T.ev = (e, p = {}) => { try { n[e] = (n[e] || 0) + 1; if (CAP[e] && n[e] > CAP[e]) return; const o = { ...ctx, ...p }; if (debug) console.log('[track]', e, JSON.stringify(o)); if (!CFG.live.includes(location.hostname)) { T.log.push([e, o]); return; } if (on && !send(e, o) && queue.length < 40) queue.push([e, o]); } catch { } };
  // one run = from pressing start to winning, losing, quitting or closing the page
  let plays = 0, state = null;
  T.start = (mode, mission) => { T.end('restarted'); plays++; T.run = { mode, mission: mission || null, t: 0, perf: 0, f: 0, ft: 0, walls: 0, kos: 0 }; T.ev('g3_start', { mode, mission: T.run.mission, play_in_visit: plays }); };
  T.end = (how, x) => { const r = T.run; if (!r) return; T.run = null; T.ev('g3_end', { mode: r.mode, mission: r.mission, ended: how, seconds: Math.round(r.t), play_in_visit: plays, ...(z => ({ ...z, walls: r.walls, kos: r.kos + (z.kos || 0) }))(state?.() || {}), ...x }); };
  T.state = f => { state = f; };
  T.frame = (ms, res) => { const r = T.run; if (!r || ms > 1000) return; const a = Math.floor(r.t / 60); r.t += ms / 1000; if (Math.floor(r.t / 60) > a) T.ev('g3_ping', { mode: r.mode, minute: a + 1 }); if (!r.perf) { r.f++; r.ft += ms; if (r.ft > 2e4) { r.perf = 1; T.ev('g3_perf', { fps: Math.round(r.f / r.ft * 1000), ...res() }); } } };
  T.secs = () => +((performance.now() - t0) / 1000).toFixed(1);
  addEventListener('pagehide', () => { ls('an_last', String(Date.now())); T.end('closed the page'); });
  addEventListener('error', e => { if (e.message) T.ev('g3_error', { msg: String(e.message).slice(0, 120), file: String(e.filename || '').split('/').pop(), line: e.lineno || 0 }); });
  if (on) try {
    const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = CFG.host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js';
    s.onload = () => { try { window.posthog.init(CFG.key, { api_host: CFG.host, persistence: 'localStorage', person_profiles: 'always', autocapture: false, capture_pageview: false, capture_pageleave: false, capture_performance: false, disable_session_recording: true, disable_surveys: true, advanced_disable_flags: true, loaded: () => { while (queue.length) send(...queue.shift()); } }); } catch { } }; document.head.appendChild(s);
  } catch { }
  T.ev('g3_open', { ref: ref() }); return T;
})();
