// A thumb that taps twice where one tap is meant. The second half of a double tap must not press what the first half brought up. node tests/twice.mjs
import { serve, chromium } from './shot.mjs';
import { newGame, act, skillDue } from '../js/game.js';
import { canReach, touches } from '../js/world.js';
import * as bot from './bot.mjs';

/* ---------- a save for every kind of screen ---------- */

const keep = {}, put = (k, S) => { keep[k] ??= structuredClone(S); };
for (const seed of [9, 5]) {
  const S = newGame(seed);
  while (!S.over && S.day < 53) bot.playDay(S, 'keen', () => {
    const R = S.raid; if (S.story.at) return;
    if (R) { if (R.phase !== 'battle' || (R.battle.phase === 'act' && R.battle.enemy.kind === 'boss')) put(R.phase === 'done' && skillDue(S) ? 'skill' : R.phase, S); return; }
    if (S.report || S.over) return; if (S.waiting) { put('brought', S); return; } // that page comes before all others
    if (S.event && Object.keys(keep).filter(k => k.startsWith('event')).length < 4) put(`event ${S.event.id}`, S);
    if (S.day >= 20 && S.raids === 2 && !S.event) put('map', S); if (S.finale && S.raids) put('last', S);
  });
}
const rich = structuredClone(keep.map); rich.gold = rich.ess = 5000; const own = rich.map.find(t => t.owner === 0 && !t.hall && !t.gate && !t.b) || rich.map.find(t => t.owner === 0 && !t.hall && !t.gate), claim = rich.map.find(t => t.land && t.owner === -1 && !t.gate && touches(rich, t)), gate = rich.map.find(t => t.gate && !t.gate.story && canReach(rich, t));
const HOUR = 3600e3, away = { at: Date.now() - HOUR }, big = [393, 793], small = [320, 548];
// what it is, the save, what was on screen, the taps that lead there, the phone
const jobs = [
  ['title', keep.map, away, [], big], ['title', keep.map, away, [], small], ['title', keep.map, away, [], [375, 647]], ...['battle', 'doors', 'bind'].map(k => [`title before ${k}`, keep[k], away, [], big]),
  ...Object.keys(keep).filter(k => k.startsWith('event')).map(k => [k, keep[k], {}, [`[data-a*='"event"']`], big]), ['choice of skill', keep.skill, {}, ['text=Back to the map'], big], ['raising', keep.bind, {}, [], big], ['a find', keep.loot, {}, [], big], ['a find', keep.loot, {}, [], small], ['what they brought', keep.brought, {}, [], big],
  ['map', keep.map, {}, [], big], ['menu', keep.map, {}, ['[aria-label="Menu"]'], big], ['shadows', keep.map, { tab: 'shadows' }, [], big], ['a shadow', keep.map, { tab: 'shadows' }, ['.grid .card'], big], ['a shadow', keep.map, { tab: 'shadows' }, ['.party .card'], small], ['guilds', keep.map, { tab: 'guilds' }, [], big], ['research', keep.map, { tab: 'tech' }, [], big],
  ['your region', rich, { sel: own.i }, [], big], ['building', rich, { sel: own.i }, ['.panel button[data-a*="build"]'], big], ['posting a guard', rich, { sel: own.i }, ['.panel button[data-a*="guard"]'], big], ['a region to claim', rich, { sel: claim.i }, [], big], ['a gate', rich, { sel: gate.i }, [], big],
  ['the Last Gate', keep.last, { sel: keep.last.finale.tile }, [], big], ['going up to it', keep.last, { sel: keep.last.finale.tile }, ['text=Go up to it'], big],
];

/* ---------- the thumb ---------- */

const port = 4677, server = await serve(port), url = `http://localhost:${port}/`, browser = await chromium.launch(), faults = [], late = []; let probes = 0, met = 0;
// What a tap at that place would press, and all there is to see and to lose.
const seen = (p, at) => p.evaluate(at => { const b = at && document.elementFromPoint(...at)?.closest('[data-a]'); return [b && !b.disabled ? b.dataset.a : null, JSON.stringify([localStorage.getItem('duskgate.save'), document.querySelector('.sheet h2')?.textContent, document.querySelector('nav [aria-current="true"]')?.textContent, !!document.querySelector('.title')])]; }, at);
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job; (job = jobs.shift());) {
    const [name, S, ui, way, [width, height]] = job, ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(5000); p.setDefaultNavigationTimeout(20000);
    p.on('pageerror', e => faults.push(`error on ${name}: ${e.message}`)); await p.goto(url);
    const go = async () => { await p.evaluate(([s, u]) => { localStorage.clear(); localStorage.setItem('duskgate.save', s); localStorage.setItem('duskgate.ui', u); }, [JSON.stringify(S), JSON.stringify({ tab: 'map', sel: null, at: Date.now(), ...ui })]); await p.reload(); await p.waitForSelector('#app button'); for (const w of way) { await p.tap(w); await p.waitForTimeout(420); } await p.evaluate(() => { window.taps = []; addEventListener('click', e => window.taps.push(e.timeStamp), true); }); };
    try {
      await go();
      const spots = await p.evaluate(() => [...(document.querySelector('.veil') || document.getElementById('app')).querySelectorAll('button[data-a]:not([disabled])')].flatMap(b => { const r = b.getBoundingClientRect(); return (r.width > 200 ? [0.2, 0.8] : [0.5]).map(k => [r.left + r.width * k, r.top + r.height / 2, b.dataset.a, `${b.innerText.replace(/\s+/g, ' ').trim().slice(0, 30) || b.getAttribute('aria-label')} at ${k * 100}%`]); }).filter(([x, y]) => document.elementFromPoint(x, y)?.closest('button')));
      for (const [x, y, a, label] of spots) for (let again = 1; again <= 8; again++) { // on a busy computer the second tap can come too late to be half of anything
        await go(); await p.touchscreen.tap(x, y); await p.waitForTimeout(70); const [under, one] = await seen(p, [x, y]); if (again === 1) probes++;
        if (!under || under === a) break; // nothing there, or the same button once more
        await p.touchscreen.tap(x, y); await p.waitForTimeout(140); const two = (await seen(p))[1], gap = await p.evaluate(() => window.taps[1] - window.taps[0]); if (gap > 300) { if (again === 8) late.push(`${name} ${width}x${height}: "${label}"`); continue; }
        met++; if (two !== one) faults.push(`${name} ${width}x${height}: "${label}" twice, ${Math.round(gap)} ms apart, also presses ${under}`); break;
      }
    } catch (e) { faults.push(`stopped on ${name}: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
}));
{ // twice on a region is still asking to see that region
  const ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage(); await p.goto(url); await p.evaluate(s => { localStorage.setItem('duskgate.save', s); localStorage.setItem('duskgate.ui', JSON.stringify({ tab: 'map', sel: null, at: Date.now() })); }, JSON.stringify(keep.map)); await p.reload(); await p.waitForSelector('.mapbox canvas');
  const box = await (await p.$('.mapbox canvas')).boundingBox(), at = [box.x + box.width / 2, box.y + box.height / 2], sel = () => p.evaluate(() => JSON.parse(localStorage.getItem('duskgate.ui')).sel);
  await p.touchscreen.tap(...at); await p.waitForTimeout(100); const one = await sel(); await p.touchscreen.tap(...at); await p.waitForTimeout(100); if (one == null || await sel() !== one) faults.push(`a region tapped twice is put away again: ${one}, ${await sel()}`);
  await p.waitForTimeout(500); await p.touchscreen.tap(...at); await p.waitForTimeout(100); if (await sel() !== null) faults.push('a region tapped again later stays open'); await ctx.close();
}
{ // a keyboard or a switch presses without a place, however fast
  const ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage(); await p.goto(url); await p.waitForSelector('.title button'); await p.evaluate(() => { const by = t => [...document.querySelectorAll('#app button')].find(b => b.innerText.startsWith(t)); by('New campaign').click(); by('Standard').click(); }); await p.waitForTimeout(100); if (!await p.$('.scene')) faults.push('two presses of a switch count as a double tap'); await ctx.close();
}
if (late.length > probes / 20) faults.push(`too busy a computer to say: ${late.length} taps never came twice within 300 ms, such as ${late[0]}`);
await browser.close(); server.close(); console.log(`${probes} double taps, ${met} with something else under the second\n${faults.length ? faults.join('\n') : 'no faults'}`); process.exit(faults.length ? 1 : 0);
