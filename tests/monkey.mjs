// Taps thousands of random buttons in the real app and reports anything that throws, hangs or draws "undefined": node tests/monkey.mjs [taps] [first days...]
// Each run starts from a campaign played up to that day, so late screens get their share.
import { serve, chromium } from './shot.mjs';
import { newGame } from '../js/game.js';
import { playDay } from './bot.mjs';
const taps = +process.argv[2] || 2500, days = process.argv.slice(3).length ? process.argv.slice(3).map(Number) : [1, 18, 51], server = await serve(4492), browser = await chromium.launch(), faults = new Set();
const runs = await Promise.all(days.map(async (day, seed) => {
  const start = newGame(seed + 11, 'standard'); while (start.day < day && !start.over) playDay(start, 'keen');
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.on('pageerror', e => faults.add(`${seed}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`)); page.on('console', m => m.type() === 'error' && !/404|sw\.js|HTTP response/.test(m.text()) && faults.add(`${seed}: ${m.text()}`));
  // Time runs in leaps and pictures are skipped, so every tap finishes at once.
  await page.route('**/*.webp', r => r.fulfill({ status: 200, contentType: 'image/webp', body: Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64') })); await page.route('**/sw.js', r => r.abort());
  await page.addInitScript(() => { let t = 0; performance.now = () => t += 5000; Object.defineProperty(Event.prototype, 'timeStamp', { get: () => t += 5000 }); const real = setTimeout; window.setTimeout = (f, ms, ...a) => real(f, 0, ...a); });
  await page.goto('http://localhost:4492/'); await page.evaluate(s => localStorage.setItem('duskgate.save', s), JSON.stringify(start)); await page.reload();
  return page.evaluate(async ([seed, taps]) => {
    let r = seed * 7919; const rnd = n => { r = r + 0x6D2B79F5 | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }, seen = {}, odd = new Set(), app = document.getElementById('app'), rest = () => new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = f; c.port2.postMessage(0); });
    const { centre, MAP_W, MAP_H } = await import('./js/map.js');
    app.querySelector(`[data-a*='resume']`)?.click();
    const weight = a => a.ui ? { new: 0.004, title: 0.1, copy: 0.1, load: 0.1, close: 2, resume: 9 }[a.ui] ?? ({ send: 9, event: 6, shadow: 2 }[a.type] ?? 1) : { retreat: 0.3, release: 0.4, leave: 0.3, endDay: 1.5, war: 0.3, send: 12, temper: 12, skip: 0.5, next: 12, choose: 12 }[a.type] ?? 6;
    for (let n = 0; n < taps; n++) {
      const all = [...app.querySelectorAll('[data-a]')].filter(b => !b.disabled && b.className !== 'veil'), top = app.querySelector('.veil'), pool = top ? all.filter(b => top.contains(b)) : all, map = app.querySelector('.mapbox canvas');
      if (map && !top && rnd(3) === 0) { const c = map.getBoundingClientRect(), k = Math.min(c.width / MAP_W, c.height / MAP_H), [x, y] = centre(rnd(54)); map.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.left + (c.width - MAP_W * k) / 2 + x * k, clientY: c.top + (c.height - MAP_H * k) / 2 + y * k })); }
      else {
        if (!pool.length) { odd.add(`dead end: ${app.innerText.slice(0, 200)}`); break; }
        const acts = pool.map(b => JSON.parse(b.dataset.a)), w = acts.map(weight); let left = rnd(1e6) / 1e6 * w.reduce((x, y) => x + y), i = 0; while ((left -= w[i]) > 0 && i < pool.length - 1) i++;
        const b = pool[i], a = acts[i], box = app.querySelector('#name'); if (box) box.value = ['', '   ', 'Moss', '<b>&"x', '🜁🜁🜁', 'a very long name that nobody would give'][rnd(6)];
        const name = a.type && !a.ui ? a.type : `${a.ui}:${a.type || a.to || ''}`; seen[name] = (seen[name] || 0) + 1; b.click();
      }
      for (let k = 0; k < 12; k++) await rest();
      const bad = app.innerHTML.match(/.{40}(undefined|NaN|\[object|>null<).{40}/); if (bad) odd.add(bad[0]);
      if (n % 100 === 0) await new Promise(f => setTimeout(f));
    }
    const S = JSON.parse(localStorage.getItem('duskgate.save') || 'null');
    return { seen, odd: [...odd], day: S?.day, lv: S?.hunter.lv, over: S?.over };
  }, [seed, taps]);
}));
await browser.close(); server.close();
const seen = {}; for (const r of runs) { for (const [k, n] of Object.entries(r.seen)) seen[k] = (seen[k] || 0) + n; for (const o of r.odd) faults.add(o); }
console.log(runs.map(r => `day ${r.day} level ${r.lv}${r.over ? ` ${r.over}` : ''}`).join('; ')); console.log(Object.entries(seen).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', ')); console.log(faults.size ? [...faults].slice(0, 12).join('\n') : 'no faults'); process.exit(faults.size ? 1 : 0);
