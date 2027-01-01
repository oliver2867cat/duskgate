// Short synthesized sounds. No files. Nothing plays before the first tap, the silent switch is respected and your own music keeps playing.
const KEY = 'duskgate.sound';
let ctx = null, out = null, hiss = null, on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* stays on */ }
export const soundOn = () => on;
export function setSound(yes) { on = yes; try { localStorage.setItem(KEY, yes ? 'on' : 'off'); } catch { /* lasts until the app closes */ } if (yes) Promise.resolve(wake()).then(() => sound('level')); else ctx?.suspend(); }

export function rig(c) { // master volume, then a limiter so stacked hits never clip
  const vol = c.createGain(), lim = c.createDynamicsCompressor(); vol.gain.value = 0.95; lim.threshold.value = -14; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12; vol.connect(lim).connect(c.destination);
  const len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let r = 9; for (let k = 0; k < len; k++) { r = r * 16807 % 2147483647; d[k] = r / 1073741823.5 - 1; }
  return { vol, b };
}
// Phones only allow sound from inside a tap, and may pause it after a call, so this runs on every tap.
export function wake() {
  if (!on) return;
  try {
    if (!ctx) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = new (window.AudioContext || window.webkitAudioContext)(); const r = rig(ctx); out = r.vol; hiss = r.b; }
    if (ctx.state !== 'running') return ctx.resume()?.catch?.(() => {});
  } catch { on = false; }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); });

const swell = (g, t, peak, rise, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
function air(c, o, b, t, { f = 1200, to = f, q = 1, dur = 0.15, vol = 0.5, rise = 0.004, type = 'bandpass' }) { // shaped noise
  const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; w.type = type; w.Q.value = q; w.frequency.setValueAtTime(f, t); w.frequency.exponentialRampToValueAtTime(to, t + dur);
  swell(g, t, vol, rise, dur); s.connect(w).connect(g).connect(o); s.start(t, Math.abs(f) % 1); s.stop(t + dur + 0.02);
}
function tone(c, o, t, { f = 220, to = f, dur = 0.3, vol = 0.3, rise = 0.005, type = 'sine', cut = 0 }) {
  const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(to, t + dur); swell(g, t, vol, rise, dur);
  if (cut) { const w = c.createBiquadFilter(); w.type = 'lowpass'; w.frequency.value = cut; s.connect(w).connect(g); } else s.connect(g); g.connect(o); s.start(t); s.stop(t + dur + 0.02);
}
const chord = (c, o, t, notes, x) => notes.forEach((f, k) => tone(c, o, t + k * (x.gap || 0), { ...x, f, to: f }));
// Phone speakers play almost nothing under 250 Hz, so every thump starts well above that.
export const SOUNDS = {
  hit(c, o, b, t) { air(c, o, b, t, { f: 2600, to: 600, q: 0.7, dur: 0.12, vol: 0.9 }); tone(c, o, t, { f: 420, to: 110, dur: 0.17, vol: 0.5, type: 'triangle' }); },
  strong(c, o, b, t) { air(c, o, b, t, { f: 3400, to: 400, q: 0.6, dur: 0.28, vol: 1 }); tone(c, o, t, { f: 520, to: 70, dur: 0.36, vol: 0.7, type: 'triangle' }); tone(c, o, t + 0.01, { f: 1240, to: 930, dur: 0.24, vol: 0.12, type: 'triangle' }); },
  weak(c, o, b, t) { air(c, o, b, t, { f: 900, to: 450, q: 0.9, dur: 0.12, vol: 0.9 }); tone(c, o, t, { f: 260, to: 180, dur: 0.09, vol: 0.2, type: 'triangle' }); },
  hurt(c, o, b, t) { tone(c, o, t, { f: 330, to: 70, dur: 0.26, vol: 0.75, type: 'triangle' }); air(c, o, b, t, { f: 760, to: 240, q: 0.6, dur: 0.18, vol: 0.9 }); },
  guard(c, o, b, t) { chord(c, o, t, [523, 784, 1175], { dur: 0.36, vol: 0.13, type: 'triangle' }); air(c, o, b, t, { f: 3000, to: 1800, q: 3, dur: 0.12, vol: 0.4 }); },
  miss(c, o, b, t) { air(c, o, b, t, { f: 900, to: 3600, q: 1, dur: 0.2, vol: 0.9, rise: 0.09 }); },
  skill(c, o, b, t) { air(c, o, b, t, { f: 500, to: 4200, q: 1.2, dur: 0.32, vol: 0.7, rise: 0.15 }); tone(c, o, t, { f: 330, to: 660, dur: 0.32, vol: 0.2, rise: 0.1, type: 'triangle' }); },
  heal(c, o, b, t) { chord(c, o, t, [523, 659, 784], { dur: 0.55, vol: 0.17, gap: 0.07, rise: 0.03 }); },
  fall(c, o, b, t) { tone(c, o, t, { f: 420, to: 60, dur: 0.7, vol: 0.55, rise: 0.02, type: 'triangle' }); air(c, o, b, t + 0.04, { f: 1300, to: 200, q: 0.6, dur: 0.55, vol: 0.7, rise: 0.05 }); },
  warn(c, o, b, t) { chord(c, o, t, [196, 208, 294], { dur: 0.7, vol: 0.2, rise: 0.12, type: 'sawtooth', cut: 1100 }); },
  call(c, o, b, t) { chord(c, o, t, [110, 165, 220], { dur: 0.95, vol: 0.2, rise: 0.7, type: 'sawtooth', cut: 900 }); air(c, o, b, t, { f: 400, to: 2600, q: 1, dur: 0.95, vol: 0.35, rise: 0.8 }); },
  slip(c, o, b, t) { chord(c, o, t, [330, 262], { dur: 0.36, vol: 0.3, gap: 0.14, type: 'triangle' }); },
  rise(c, o, b, t) { tone(c, o, t, { f: 260, to: 82, dur: 1.1, vol: 0.5, type: 'triangle' }); air(c, o, b, t, { f: 5000, to: 500, q: 0.6, dur: 0.9, vol: 0.45 }); chord(c, o, t + 0.08, [330, 494, 659, 988], { dur: 1.3, vol: 0.16, gap: 0.09, rise: 0.05, type: 'triangle' }); },
  coin(c, o, b, t) { chord(c, o, t, [1568, 2093, 2637], { dur: 0.26, vol: 0.1, gap: 0.055, type: 'triangle' }); air(c, o, b, t, { f: 5200, to: 3600, q: 2, dur: 0.1, vol: 0.3 }); },
  find(c, o, b, t) { air(c, o, b, t, { f: 700, to: 5200, q: 0.9, dur: 0.5, vol: 0.45, rise: 0.3 }); chord(c, o, t + 0.16, [392, 587, 784, 1175, 1568], { dur: 1.1, vol: 0.13, gap: 0.075, rise: 0.02, type: 'triangle' }); },
  gate(c, o, b, t) { tone(c, o, t, { f: 300, to: 55, dur: 1, vol: 0.6, rise: 0.03, type: 'triangle' }); air(c, o, b, t, { f: 340, to: 2800, q: 0.8, dur: 0.8, vol: 0.5, rise: 0.42 }); },
  level(c, o, b, t) { chord(c, o, t, [523, 784, 1047], { dur: 0.5, vol: 0.16, gap: 0.08, rise: 0.01, type: 'triangle' }); },
  day(c, o, b, t) { chord(c, o, t, [294, 440, 740], { dur: 1.2, vol: 0.16, rise: 0.02 }); },
  crack(c, o, b, t) { air(c, o, b, t, { f: 4200, to: 1500, q: 1.6, dur: 0.1, vol: 0.9 }); tone(c, o, t, { f: 1480, to: 1100, dur: 0.18, vol: 0.2, type: 'triangle' }); },
  stagger(c, o, b, t) { air(c, o, b, t, { f: 5200, to: 300, q: 0.5, dur: 0.5, vol: 0.9 }); tone(c, o, t, { f: 640, to: 62, dur: 0.6, vol: 0.7, type: 'triangle' }); chord(c, o, t + 0.06, [392, 523, 784], { dur: 0.7, vol: 0.13, gap: 0.05, rise: 0.02, type: 'triangle' }); },
  bell(c, o, b, t) { [[262, 0.4, 1.7], [523, 0.24, 1.5], [628, 0.17, 1.2], [786, 0.13, 1], [1048, 0.1, 0.7], [1408, 0.06, 0.4]].forEach(([f, vol, dur]) => tone(c, o, t, { f, to: f * 0.997, dur, vol, rise: 0.003 })); air(c, o, b, t, { f: 2400, to: 900, q: 1, dur: 0.07, vol: 0.4 }); },
};
// Everyone who speaks has a note of their own, soft enough to be felt more than heard. Words nobody says are a page being turned.
const VOICES = {
  told: (c, o, b, t) => air(c, o, b, t, { f: 2100, to: 1300, q: 0.8, dur: 0.12, vol: 0.32, rise: 0.05 }),
  shade: (c, o, b, t) => { air(c, o, b, t, { f: 1500, to: 520, q: 1.4, dur: 0.5, vol: 0.4, rise: 0.16 }); tone(c, o, t, { f: 349, to: 311, dur: 0.55, vol: 0.1, rise: 0.12, type: 'triangle' }); },
  hask: (c, o, b, t) => tone(c, o, t, { f: 330, to: 294, dur: 0.34, vol: 0.17, rise: 0.02, type: 'triangle' }),
  pell: (c, o, b, t) => chord(c, o, t, [784, 1175], { dur: 0.18, vol: 0.08, gap: 0.05 }),
  maud: (c, o, b, t) => chord(c, o, t, [392, 494], { dur: 0.5, vol: 0.1, gap: 0.09, rise: 0.04, type: 'triangle' }),
  man: (c, o, b, t) => tone(c, o, t, { f: 415, to: 349, dur: 0.5, vol: 0.14, rise: 0.07, type: 'triangle' }),
  tamsin: (c, o, b, t) => chord(c, o, t, [659, 1319, 1976], { dur: 0.4, vol: 0.07 }),
  king: (c, o, b, t) => chord(c, o, t, [147, 220, 294], { dur: 0.9, vol: 0.13, rise: 0.2, type: 'sawtooth', cut: 1000 }),
};
for (const who in VOICES) SOUNDS[`voice-${who}`] = VOICES[who];
export const voice = who => sound(`voice-${who || 'told'}`);
export function sound(name) { if (on && ctx?.state === 'running' && SOUNDS[name]) try { SOUNDS[name](ctx, out, hiss, ctx.currentTime + 0.005); } catch { /* a missing sound never stops the game */ } }
