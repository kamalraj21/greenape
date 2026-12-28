// Sound: a synthesised V-twin, an original three-layer theme that follows the action, plus CC0 siren, spray and ape recordings.
const BPM = 148, LOOP = 32 * 4 * 60 / BPM, VOL = .72;
export class Sound {
  constructor() { this.on = true; this.buf = {}; }
  async start(base) {
    if (this.c) { this.c.resume?.(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); const m = this.m = c.createGain(); m.gain.value = this.on ? .8 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -15; k.ratio.value = 5; k.attack.value = .004; k.release.value = .14; m.connect(k);
    this.mf = c.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 900; this.md = c.createGain(); this.mf.connect(this.md); this.md.connect(m); const lim = c.createWaveShaper(), lc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.0, a = Math.abs(x); lc[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } lim.curve = lc; k.connect(lim); lim.connect(c.destination);
    // V-twin: two uneven bangs per cycle, that potato-potato rhythm
    const cyc = .16, n = 6, sr = c.sampleRate, b = c.createBuffer(1, Math.floor(cyc * n * sr), sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) for (const [o, g] of [[0, 1], [.4375, .82]]) { const s0 = Math.floor((i + o) * cyc * sr), a = g * (.85 + Math.random() * .3); for (let j = 0; j < sr * .11; j++) { const t = j / sr, e = Math.exp(-t * 34); d[(s0 + j) % d.length] += a * e * (Math.sin(2 * Math.PI * (74 * t - 150 * t * t)) * .9 + Math.sin(2 * Math.PI * 148 * t) * .35 + (Math.random() * 2 - 1) * .38 * Math.exp(-t * 60)); } }
    const s = this.eng = c.createBufferSource(); s.buffer = b; s.loop = true; const sh = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.2); sh.curve = cv; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 700; this.eg = c.createGain(); this.eg.gain.value = 0; s.connect(sh); sh.connect(this.ef); this.ef.connect(this.eg); this.eg.connect(m); s.start();
    const nb = this.nb = c.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; const r = c.createBufferSource(); r.buffer = nb; r.loop = true; const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 5200; rf.Q.value = .4; const rg = c.createGain(); rg.gain.value = .028; r.connect(rf); rf.connect(rg); rg.connect(m); r.start();
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'lowpass'; this.wf.frequency.value = 300; this.wg = c.createGain(); this.wg.gain.value = 0; w.connect(this.wf); this.wf.connect(this.wg); this.wg.connect(m); w.start();
    await Promise.all(['groove', 'riff', 'drop', 'siren', 'spray', 'ape', 'stab', 'smack', 'scratch'].map(async f => { try { this.buf[f] = await c.decodeAudioData(await (await fetch(base + f + '.mp3')).arrayBuffer()); } catch (e) { } }));
    const loop = (f, g) => { if (!this.buf[f]) return null; const s = c.createBufferSource(); s.buffer = this.buf[f]; s.loop = true; const a = c.createGain(); a.gain.value = g; const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 18000; s.connect(q); q.connect(a); a.connect(m); s.start(); return { a, q }; };
    // the layers start together and never stop, so they always line up; the action only changes how loud each one is
    const T0 = this.T0 = c.currentTime + .08, stem = f => { if (!this.buf[f]) return null; const s = c.createBufferSource(), a = c.createGain(); s.buffer = this.buf[f]; s.loop = true; s.loopStart = .4225; s.loopEnd = .4225 + LOOP; a.gain.value = 0; s.connect(a); a.connect(this.mf); s.start(T0, .4225); return a; }; this.groove = stem('groove'); this.riff = stem('riff'); this.drop = stem('drop'); this.sir = loop('siren', 0); this.spr = loop('spray', 0);
  }
  mute(v) { this.on = !v; if (this.m) this.m.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .05); }
  set(p, v, k = .06) { p?.setTargetAtTime(v, this.c.currentTime, k); }
  frame(o) { if (!this.c) return; this.eng.playbackRate.setTargetAtTime(.62 + o.rpm * 1.5, this.c.currentTime, .05); this.set(this.ef.frequency, 380 + o.rpm * 1500 + o.nitro * 1400); this.set(this.eg.gain, o.play ? .17 + .13 * o.rpm + .06 * o.nitro : 0); this.set(this.wg.gain, o.play ? .16 * o.v * o.v + .12 * o.nitro : 0); this.set(this.wf.frequency, 250 + 1500 * o.v + 1200 * o.nitro); this.set(this.sir?.a.gain, o.siren * .22); this.set(this.spr?.a.gain, o.spray ? .5 : 0, .02); this.music(o); }
  // where the music is right now, in beats
  beat() { return this.T0 && this.groove ? (this.c.currentTime - this.T0 - (this.c.outputLatency || 0)) * BPM / 60 : null; }
  music(o) {
    const c = this.c, t = c.currentTime; if (!this.groove) return; const hi = o.hi && !o.muffle;
    if (hi !== this.hi) { this.hi = hi; const q = 60 / BPM, T = this.T0 + Math.ceil((t - this.T0 + (hi ? .10 : .02)) / q) * q; this.hold = T + .03;   // a breath of silence, then the drop lands on the beat
      if (hi) { this.md.gain.cancelScheduledValues(t); this.md.gain.setTargetAtTime(.03, t, .02); this.md.gain.setValueAtTime(1, T); }
      for (const [n, v] of [['groove', hi ? 0 : VOL], ['riff', hi ? .42 * VOL : .6 * VOL], ['drop', hi ? VOL * 1.3 : 0]]) { const g = this[n]?.gain; if (g) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setValueAtTime(v, T); } } this.mf.frequency.cancelScheduledValues(t); this.mf.frequency.setValueAtTime(19000, T); if (hi) this.noise(Math.max(.08, T - t), 700, 7000, .22); }
    if (t < (this.hold || 0)) return;
    if (!hi) { this.set(this.groove.gain, o.muffle ? VOL * .85 : VOL, .2); this.set(this.riff?.gain, o.muffle ? VOL * .5 : VOL * (.16 + .84 * o.adr), .22); }
    if (t > (this.dipT || 0)) this.set(this.mf.frequency, o.muffle ? 1100 : o.slow ? 1300 : 19000, o.slow ? .04 : .12);
  }
  duck(k = .45, l = .22) { if (!this.md || this.c.currentTime < (this.hold || 0)) return; const g = this.md.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(k, t); g.linearRampToValueAtTime(1, t + l); }
  dip() { if (!this.mf) return; const f = this.mf.frequency, t = this.c.currentTime; this.dipT = t + .75; f.cancelScheduledValues(t); f.setValueAtTime(420, t); f.setTargetAtTime(520, t + .01, .1); f.setTargetAtTime(19000, t + .55, .15); this.duck(.35, .5); }
  stab(g = .7, rate = 1) { if (!this.c || this.c.currentTime < (this.sT || 0)) return; this.sT = this.c.currentTime + .45; this.shot('stab', g * .75, rate); this.duck(.4, .35); }
  scratch() { this.shot('scratch', .55, .92 + Math.random() * .2); }
  backfire() { this.noise(.16, 3200, 240, .75, 'lowpass'); this.tone(150, 46, .14, 'sine', .55); setTimeout(() => { this.noise(.09, 2600, 300, .45, 'lowpass'); }, 95); }
  shot(f, g = .6, rate = 1) { if (!this.buf[f]) return; const s = this.c.createBufferSource(), a = this.c.createGain(); s.buffer = this.buf[f]; s.playbackRate.value = rate; a.gain.value = g; s.connect(a); a.connect(this.m); s.start(); }
  tone(f0, f1, t, type = 'square', g = .12, at = 0) { if (!this.c) return; const c = this.c, o = c.createOscillator(), a = c.createGain(), T = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + t); a.gain.setValueAtTime(g, T); a.gain.exponentialRampToValueAtTime(.001, T + t); o.connect(a); a.connect(this.m); o.start(T); o.stop(T + t); }
  crash(g = .7) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter(), T = c.currentTime; s.buffer = this.nb; f.type = 'lowpass'; f.frequency.setValueAtTime(5000, T); f.frequency.exponentialRampToValueAtTime(180, T + .5); a.gain.setValueAtTime(g, T); a.gain.exponentialRampToValueAtTime(.001, T + .7); s.connect(f); f.connect(a); a.connect(this.m); s.start(T, Math.random()); s.stop(T + .8); this.tone(120, 34, .4, 'sine', g * .8); this.tone(900, 300, .12, 'square', g * .1); }
  noise(t, f0, f1, g, type = 'bandpass', q = 1) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter(), T = c.currentTime; s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + t); a.gain.setValueAtTime(g, T); a.gain.exponentialRampToValueAtTime(.001, T + t); s.connect(f); f.connect(a); a.connect(this.m); s.start(T, Math.random()); s.stop(T + t + .02); }
  whoosh(r = 1) { this.noise(.18, 500 * r, 2600 * r, .30, 'bandpass', 1.4); }
  thump(g = 1) { if (!this.buf.smack) { this.tone(170, 42, .16, 'sine', .75 * g); this.noise(.09, 2600, 500, .55 * g, 'lowpass'); return; } this.shot('smack', .85 * Math.min(1.2, g), .9 + Math.random() * .24); this.duck(1 - .45 * Math.min(1, g), .16); }
  crack() { this.noise(.05, 5200, 2400, .6, 'bandpass', .8); this.tone(980, 520, .06, 'triangle', .3); }
  gun() { this.noise(.42, 6500, 160, 1.0, 'lowpass'); this.tone(140, 32, .3, 'sine', .8); }
  coin(n = 0) { const f = 520 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][n % 8]); this.tone(f, f * 1.5, .09, 'triangle', .16); }
  win() { [0, 4, 7, 12, 16].forEach((s, i) => this.tone(330 * Math.pow(1.0595, s), 330 * Math.pow(1.0595, s) * 1.01, .28, 'sawtooth', .07, i * .07)); }
}
