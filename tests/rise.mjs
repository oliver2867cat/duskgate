// The moment a shadow gets up, stopped at every step: the light, the body, who climbs out of it, and what is left when it does not work. node tests/rise.mjs
import { serve, chromium } from './shot.mjs';
import { act } from '../js/game.js';
import { PHONES } from './fit.mjs';
import { newGame, staged, gateOf, read } from './stage.mjs';

const port = 4660, server = await serve(port), browser = await chromium.launch(), faults = []; let passed = 0;
const ok = (what, yes, more = '') => { if (yes) passed++; else faults.push(`FAILED ${what}: ${more}`); };
// Somebody lies there: any beast, or whoever sat in a gate of the story. off: it fell off balance, which takes one more line to say.
// early: one blow before it falls.
function lying(sp, form, { boss, off, tries = 3, early } = {}) {
  const S = newGame(5); Object.assign(S.hunter, { lv: [4, 14, 30][form], points: 0 }); S.story.at = null; S.story.done = ['left', 'first', 'clerk', 'six']; if (boss) { staged(S, `${boss}-opens`, 14); read(S); }
  const t = boss ? gateOf(S, boss) : S.map.find(t => t.gate?.first); if (!boss) Object.assign(t.gate, { sp, lv: [2, 14, 30][form] });
  const go = a => { const r = act(S, a); if (r.err) throw Error(r.err); }; go({ type: 'gate', i: t.i });
  while (S.raid.phase !== 'bind') { if (S.story.at) { go({ type: 'skip' }); continue; } if (S.raid.phase === 'loot') { go({ type: 'keep' }); continue; } if (S.raid.phase === 'doors') { go({ type: 'door', k: 0 }); continue; } const e = S.raid.battle.enemy; Object.assign(e, { hp: 1, spd: 0 }); e.st.dodge = e.st.shield = 0; S.raid.battle.intent = 'none'; if (early && e.kind === 'boss') return S; go({ type: 'move', id: 'strike' }); }
  Object.assign(S.raid.bind, { tries, open: !!off }); if (!boss) S.raid.bind.sure = false; return S; // in the very first gate the last try always works
}
// Plays it with every movement at its end whenever the game would wait for one.
const steps = (page, works) => page.evaluate(async works => {
  const [{ act }, { play }] = await Promise.all(['game', 'raidui'].map(f => import(`./js/${f}.js`))), S = JSON.parse(localStorage.getItem('duskgate.save')), $ = q => document.querySelector(q), out = [];
  const box = e => { const r = e?.getBoundingClientRect(); return r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : ''; }, body = $('#prize > img'), was = structuredClone(S.raid);
  for (S.seed = 1; !!act(structuredClone(S), { type: 'bind', boost: false }).ev.find(e => e.t === 'bind').ok !== works; S.seed++);
  out.push({ says: 'before', lies: box(body), seen: +getComputedStyle(body).opacity });
  await play(S, was, act(S, { type: 'bind', boost: false }).ev, async () => {
    for (const a of document.getAnimations()) try { a.finish(); } catch { /* it never ends */ }
    out.push({ says: $('#log').textContent, lies: box(body), seen: +getComputedStyle(body).opacity, dark: /brightness\(0?\.\d/.test(getComputedStyle(body).filter), light: +getComputedStyle($('.pool')).opacity, stands: box($('#prize .over img')) }); await window.look?.(out.at(-1).says);
  });
  return out;
}, works);

// The real thing by touch, frame by frame: the last frame of one screen and the first of the next, and where everything ends up.
const cut = async (page, press, till) => {
  await page.evaluate(till => { const box = q => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width ? [r.left, r.top, r.width].map(Math.round) : null; }, film = window.film = []; (function look() { film.push({ next: !!document.querySelector(till), room: box('.raid > .place'), one: box('#prize .over img') || box('#prize.unit img') }); requestAnimationFrame(look); })(); }, till);
  await page.waitForTimeout(400); await page.tap(press); await page.waitForSelector(till, { timeout: 9000 }); await page.waitForTimeout(1100);
  return page.evaluate(() => { const k = window.film.findIndex(f => f.next); return [window.film[k - 1], window.film[k], window.film.at(-1)]; });
};
const far = (a, b) => a && b ? Math.max(...a.map((n, k) => Math.abs(n - b[k]))) : 999;
const STORY = ['golem', 1, { boss: 'warden', off: true }], SHAPES = [STORY, ['crow', 2], ['duelist', 2]], SMALL = PHONES[0], LOW = PHONES[2], USUAL = PHONES[5];
const on = async ([w, h, bottom], shapes, calm = false) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference', serviceWorkers: 'block' }), page = await ctx.newPage(), phone = `${w}x${h}${calm ? ' without movement' : ''}`; page.on('pageerror', e => faults.push(`error ${e.message}`));
  await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom } }); await page.goto(`http://localhost:${port}/`); let whole = null;
  // Once it stands, all of it is there: taking the soft edge away that it climbed over changes nothing.
  await page.exposeFunction('look', async says => { if (says !== 'It gets up.') return; const clip = await page.evaluate(() => { const r = document.querySelector('#prize .over img').getBoundingClientRect(), x = Math.max(0, r.left); return { x, y: r.top, width: Math.min(innerWidth, r.right) - x, height: r.bottom - r.top }; }), shot = async () => (await page.screenshot({ clip, animations: 'allow' })).toString('base64'), a = await shot(); await page.evaluate(() => { const s = document.querySelector('#prize .over').style; s.webkitMaskImage = s.maskImage = 'none'; }); const b = await shot();
    whole = await page.evaluate(async two => { const [a, b] = await Promise.all(two.map(async s => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; })); let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 24) n++; return n; }, [a, b]); });
  const show = async S => { await page.evaluate(s => { localStorage.clear(); localStorage.setItem('duskgate.save', s); localStorage.setItem('duskgate.ui', JSON.stringify({ tab: 'map', sel: null, at: Date.now() })); }, JSON.stringify(S)); await page.reload(); await page.waitForSelector('#prize.fell img'); };
  for (const [sp, form, o = {}] of shapes) {
    const name = `${o.boss || `${sp} ${form}`} on ${phone}`; whole = null; await show(lying(sp, form, o)); const up = await steps(page, true), end = up.at(-1), stood = up.find(x => x.says === 'It gets up.'), call = up[1];
    ok(`${name}: it goes dark in the light when you call`, call.says === 'You tell it to get up.' && call.dark && call.light === 1, JSON.stringify(call));
    ok(`${name}: only the shadow is left once it stands`, [stood, end].every(x => x?.stands && x.seen === 0 && x.light === 0), JSON.stringify([stood, end]));
    ok(`${name}: nothing of it is missing`, whole === 0, `${whole} pixels`); ok(`${name}: the body lies still`, new Set(up.map(x => x.lies)).size === 1, up.map(x => x.lies).join(' | '));
    if (o.boss) continue; // whoever sat in a gate of the story always comes
    await show(lying(sp, form, { ...o, tries: 2 })); const no = (await steps(page, false)).at(-1); ok(`${name}: it stirs, and there it lies`, no.says === 'It stirs, and lies still.' && no.seen === 1 && !no.dark && no.light === 0, JSON.stringify(no));
    await show(lying(sp, form, { ...o, tries: 1 })); const gone = (await steps(page, false)).at(-1); ok(`${name}: it is gone when the words say so`, gone.says === 'It is gone.' && gone.seen === 0 && gone.light === 0, JSON.stringify(gone));
  }
  if (!calm && w === USUAL[0]) { // nothing jumps from one screen to the next: the room, and whoever got up, set out from where they were
    const S = lying('crow', 2, { early: true }); S.seed = 5; await page.evaluate(s => { localStorage.clear(); localStorage.setItem('duskgate.save', s); localStorage.setItem('duskgate.ui', JSON.stringify({ tab: 'map', sel: null, at: Date.now() })); }, JSON.stringify(S)); await page.reload(); await page.waitForSelector('.moves button');
    const [a, b, c] = await cut(page, '.moves button >> nth=0', '#prize.fell'); ok('the room looks down when it falls, and does not jump', far(a.room, c.room) > 30 && far(a.room, b.room) < 9, JSON.stringify([a, b, c]));
    const T = lying('duelist', 2); for (T.seed = 1; ; T.seed++) { const U = structuredClone(T); act(U, { type: 'bind', boost: false }); if (U.raid.bound) break; } await show(T);
    const [d, e, f] = await cut(page, 'text=/^Tell it to get up/', '#prize.unit'); ok('it steps forward from where it got up', far(d.one, f.one) > 30 && far(d.one, e.one) < 9 && far(d.room, f.room) > 30 && far(d.room, e.room) < 9, JSON.stringify([d, e, f]));
  }
  await ctx.close();
};
await Promise.all([[() => on(SMALL, SHAPES)], [() => on(LOW, SHAPES)], [() => on(USUAL, SHAPES, true), () => on(USUAL, [STORY])], PHONES.filter(p => ![SMALL, LOW, USUAL].includes(p)).map(p => () => on(p, [STORY]))].map(async lane => { for (const go of lane) await go().catch(e => faults.push(`stopped: ${e.message.split('\n')[0]}`)); }));
await browser.close(); server.close(); console.log(`${passed} passed\n${faults.length ? faults.join('\n') : 'no faults'}`); process.exit(faults.length ? 1 : 0);
