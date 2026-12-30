// Renders every sound without a speaker and measures it: node tests/sounds.mjs. Loudness, length, clicks at the ends and how sharp it is.
import { serve, chromium } from './shot.mjs';
const server = await serve(4633), browser = await chromium.launch(), page = await browser.newPage(); await page.route('**/sw.js', r => r.abort()); await page.goto('http://localhost:4633/');
const rows = await page.evaluate(async () => {
  const { SOUNDS, rig } = await import('./js/sound.js'), out = [];
  // measured as a phone speaker would play it, with almost nothing below 280 Hz
  const phone = async d => { const c = new OfflineAudioContext(1, d.length, 44100), s = c.createBufferSource(), b = c.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); s.buffer = b; let last = s; for (let k = 0; k < 2; k++) { const w = c.createBiquadFilter(); w.type = 'highpass'; w.frequency.value = 280; last = last.connect(w); } last.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0); };
  for (const k in SOUNDS) {
    const c = new OfflineAudioContext(1, 44100 * 2.2, 44100), r = rig(c); SOUNDS[k](c, r.vol, r.b, 0.01); const raw = (await c.startRendering()).getChannelData(0), d = await phone(raw), top = raw.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    let peak = 0, end = 0, first = 0, sum = 0, dc = 0; for (let n = 0; n < d.length; n++) { const a = Math.abs(d[n]); if (a > peak) peak = a; if (a > 0.004) { end = n; first ||= n; } sum += a * a; dc += d[n]; }
    const len = (end - first) / 44100; out.push({ sound: k, peak: +top.toFixed(2), phonePeak: +peak.toFixed(2), seconds: +len.toFixed(2), loudness: +(10 * Math.log10(sum / (len * 44100))).toFixed(1), offset: +(dc / d.length).toFixed(4), bad: !d.every(Number.isFinite) });
  }
  return out;
});
await browser.close(); server.close(); console.table(rows);
const wrong = rows.filter(r => r.bad || r.phonePeak < 0.08 || r.peak > 0.9 || r.seconds > 1.8 || Math.abs(r.offset) > 0.01); console.log(wrong.length ? `check: ${wrong.map(r => r.sound)}` : 'every sound is in range'); process.exit(wrong.length ? 1 : 0);
