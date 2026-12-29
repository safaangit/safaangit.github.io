// Voices (made ahead, tools/voices.py), a drum line and sound effects made on the spot. Drums only, no melody.
let C, out, music, an, buf, muted = false, cur; const cache = new Map();
export const audio = {
  get muted() { return muted; }, get on() { return !!C && C.state === 'running'; },
  start() { if (C) return C.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); out = C.createGain(); out.gain.value = muted ? 0 : 1; const k = C.createDynamicsCompressor(); out.connect(k); k.connect(C.destination); music = C.createGain(); music.gain.value = .3; music.connect(out); an = C.createAnalyser(); an.fftSize = 512; buf = new Uint8Array(512); an.connect(out); loop(); return C.resume(); },
  mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 1, C.currentTime, .03); },
  sleep(v) { if (C) v ? C.suspend() : C.resume(); },
  load(id) { if (!C) return Promise.resolve(null); if (!cache.has(id)) cache.set(id, fetch(`audio/${id}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => C.decodeAudioData(b, ok, no))).catch(() => { cache.delete(id); return null; })); return cache.get(id); },
  async voice(id) { this.hush(); if (!C) return; const b = await this.load(id); if (!b) return; const s = C.createBufferSource(); s.buffer = b; const g = C.createGain(); g.gain.value = 1.25; s.connect(g); g.connect(an); s.start(); cur = s; music.gain.setTargetAtTime(.13, C.currentTime, .08); s.onended = () => { if (cur === s) { cur = null; music.gain.setTargetAtTime(.3, C.currentTime, .3); } }; },
  hush() { try { cur && cur.stop(); } catch {} cur = null; },
  level() { if (!cur) return 0; an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 62); },
  beat: 'march', sfx,
};
let nb; const noise = () => { if (!nb) { nb = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = C.createBufferSource(); s.buffer = nb; s.loop = true; return s; };
const env = (g, t, v, d, a = .004) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(t, f0, f1, d, v, type = 'sine', dest = out) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, v, d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05); }
function hiss(t, d, v, f, q = 1, type = 'bandpass', dest = out, a = .004, f1) { const s = noise(), b = C.createBiquadFilter(), g = C.createGain(); b.type = type; b.frequency.setValueAtTime(f, t); f1 && b.frequency.exponentialRampToValueAtTime(f1, t + a + d); b.Q.value = q; env(g, t, v, d, a); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); }
function sfx(n) {
  if (!C || C.state !== 'running') return; const t = C.currentTime + .005;
  if (n === 'thud') { tone(t, 150, 42, .28, .8); hiss(t, .12, .35, 300, .7, 'lowpass'); }
  if (n === 'whoosh') hiss(t, .28, .35, 500, 1.2, 'bandpass', out, .08, 2400);
  if (n === 'sand') hiss(t, .7, .4, 2600, .5, 'bandpass', out, .25, 700);
  if (n === 'rub') hiss(t, .16, .16, 3200, .8, 'bandpass', out, .05);
  if (n === 'boing') { tone(t, 180, 620, .16, .3, 'triangle'); tone(t + .13, 560, 260, .25, .2, 'triangle'); }
  if (n === 'fall') tone(t, 900, 110, .8, .22, 'sine');
  if (n === 'click') tone(t, 900, 500, .05, .22, 'square');
  if (n === 'flap') for (let i = 0; i < 9; i++) hiss(t + i * .035, .025, .22, 1800, 3);
  if (n === 'pop') { tone(t, 420, 980, .09, .25); }
  if (n === 'boom') { tone(t, 95, 28, .9, .9); hiss(t, .8, .5, 900, .4, 'lowpass'); }
  if (n === 'wood') { tone(t, 210, 170, .09, .5, 'triangle'); tone(t + .16, 150, 120, .12, .5, 'triangle'); }
  if (n === 'crowd') { hiss(t, 2.4, .5, 900, .5, 'bandpass', out, .35); hiss(t, 2, .25, 1900, .6, 'bandpass', out, .5); }
  if (n === 'groan') hiss(t, 1.3, .4, 700, .9, 'bandpass', out, .15, 240);
}
function loop() { // a stadium drum line: low drum, snare, rim. Each scene picks a pattern.
  const P = { march: ['x...x...x...x.x.', '....o.......o..o', '..-...-...-.-...'], creep: ['x.......x..x....', '............o...', '-...-...-...-...'], fight: ['x..x..x.x..x..x.', '....o..o....o.oo', '--.---.---.---.-'], none: ['', '', ''] };
  let i = 0, next = C.currentTime + .1; setInterval(() => { if (C.state !== 'running') { next = C.currentTime + .1; return; } while (next < C.currentTime + .25) { const p = P[audio.beat] || P.none, k = i % 16;
    if (p[0][k] === 'x') tone(next, 120, 45, .24, .9, 'sine', music); if (p[1][k] === 'o') { hiss(next, .13, .6, 1900, .7, 'highpass', music); tone(next, 210, 140, .09, .35, 'triangle', music); } if (p[2][k] === '-') hiss(next, .035, .22, 6500, 1.5, 'bandpass', music);
    i++; next += audio.beat === 'fight' ? .118 : .148; } }, 80);
}
