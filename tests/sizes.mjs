// Measures every screen on several phones: text under 13 px, touch targets under 44 px, anything cut off or sticking out. node tests/sizes.mjs [day]
import { readdirSync } from 'node:fs';
import { serve, chromium } from './shot.mjs';
import { newGame, act } from '../js/game.js';
import { newGame as born } from './stage.mjs';
import { EVENTS } from '../js/events.js';
import { cap } from '../js/raid.js';
import * as bot from './bot.mjs';
import { PHONES, EYES, fit, note, report } from './fit.mjs';
const DAY = +process.argv[2] || 30, STOP = Symbol('stop');
const until = (S, wish) => { try { while (!S.over) bot.playDay(S, 'keen', () => { if (wish(S)) throw STOP; }); } catch (e) { if (e !== STOP) throw e; return S; } throw Error(`never happened: ${wish}`); };
const mid = until(newGame(9, 'standard'), S => S.day >= DAY && !S.raid && !S.report && !S.story.at), long = mid.shadows.forEach((s, k) => { s.name = ['Constantinople', 'Weltenwanderer', 'Schattenkoenig'][k % 3]; }), from = w => until(structuredClone(mid), w), states = {
  fresh: born(9, 'standard'), mid, doors: from(S => S.raid?.phase === 'doors' && !S.story.at), fight: from(S => S.raid?.battle?.phase === 'act' && S.raid.battle.round > 1 && !S.story.at), bind: from(S => S.raid?.phase === 'bind' && !S.story.at), done: from(S => S.raid?.phase === 'done' && !S.story.at), report: from(S => S.report && !S.raid && !S.story.at), final: from(S => S.raid?.kind === 'final' && S.raid.battle && !S.story.at),
};
const events = Object.keys(EVENTS).map(id => { const S = structuredClone(mid), e = EVENTS[id].set(S); S.event = e && { id, ...e }; return S.event && S; }).filter(Boolean);
// Whatever has fallen, with as much as there can be to say and to press under it, and with as little.
const bodies = readdirSync(new URL('../img', import.meta.url)).filter(f => /-fell\.webp$/.test(f)), full = structuredClone(states.bind), boss = structuredClone(states.bind);
Object.assign(full.raid, { lv: 30, story: null, bind: { ...full.raid.bind, form: 1, tries: 3, open: true, sure: false, name: undefined } }); while (full.shadows.length < cap(full)) full.shadows.push({ ...full.shadows[0], id: full.nextId++ }); full.ess = 900;
Object.assign(boss.raid, { lv: 14, story: 'warden', bind: { ...boss.raid.bind, sp: 'golem', form: 1, pic: 'golem-1-pale', name: 'Lintel', tries: 3, open: false, sure: true } });
const server = await serve(4555), browser = await chromium.launch(), found = new Map();
const opener = page => async S => { await page.evaluate(s => { localStorage.clear(); localStorage.setItem('duskgate.save', s); }, JSON.stringify(S)); await page.reload(); await page.click('text=Continue'); };
await Promise.all(PHONES.map(async ([w, h, bottom]) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); page.on('pageerror', e => found.set(`error ${e.message}`, [`${w}`]));
  await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom } }); await page.route('**/sw.js', r => r.abort()); await page.goto('http://localhost:4555/');
  const look = async name => { for (const f of await page.evaluate(fit, EYES)) note(found, f, `${name}@${w}x${h}`); };
  const open = opener(page);
  await look('title'); await page.click('text=New campaign'); await look('levels'); await page.click('text=Standard'); await page.waitForTimeout(420); await look('first scene');
  for (const n of ['fresh', 'doors', 'fight', 'bind', 'done', 'report', 'final']) { await open(states[n]); await look(n); }
  for (const [n, S] of Object.entries({ 'much to say': full, 'little to say': boss })) { await open(S); await look(`raising, ${n}`); for (const f of bodies) { await page.evaluate(async src => { const i = document.querySelector('#prize.fell > img'); i.src = src; await i.decode(); }, `img/${f}`); await look(`raising, ${n}`); } }
  await open(states.mid); await look('map');
  // every kind of region
  const spots = await page.evaluate(async () => { const S = JSON.parse(localStorage.getItem('duskgate.save')), m = await import('./js/map.js'), W = await import('./js/world.js'), pick = [t => t.gate?.twist && W.canReach(S, t), t => t.gate && !W.canReach(S, t), t => t.owner === 0 && !t.hall && !t.gate, t => t.owner === -1 && W.touches(S, t) && !t.gate, t => t.owner > 0 && !t.gate, t => t.hall]; const c = document.querySelector('.mapbox canvas').getBoundingClientRect(), k = Math.min(c.width / m.MAP_W, c.height / m.MAP_H); return pick.map(f => S.map.find(t => t.land && f(t))).filter(Boolean).map(t => { const [x, y] = m.centre(t.i); return [c.left + (c.width - m.MAP_W * k) / 2 + x * k, c.top + (c.height - m.MAP_H * k) / 2 + y * k]; }); });
  for (const [n, at] of spots.entries()) { await page.touchscreen.tap(...at); await look(`region ${n}`); for (const t of ['Send shadows', 'Post guard', 'Build', 'Improve']) if (await page.locator('.foot button', { hasText: t }).count()) { await page.locator('.foot button', { hasText: t }).first().click(); await look(t); await page.click('[aria-label=Close]'); } }
  // a gate says no more than its panel can hold: every twist, your own land, whoever helps, and the longest names there are
  await page.evaluate(async () => { const S = JSON.parse(localStorage.getItem('duskgate.save')), [U, W, D] = await Promise.all(['ui', 'world', 'data'].map(f => import(`./js/${f}.js`))), near = S.map.find(t => t.gate && !t.gate.story && W.canReach(S, t)), away = S.map.find(t => t.land && t.owner === -1 && !W.canReach(S, t)), party = S.party; window.gates = []; window.say = h => { document.querySelector('.panel').outerHTML = h; };
    for (const [twist, t] of [...Object.keys(D.TWISTS).flatMap(k => [[k, near], [k, away]]), ['own', near]]) for (const [sp, foe] of [['briar', 'boar'], ['candle', 'spider'], ['serpent', 'kiln'], ['golem', 'jelly'], ['jelly', 'crab']]) for (const who of ['with', 'rests', 'nobody']) for (const lv of [22, 30, 42]) { S.shadows = S.shadows.filter(s => s.id < 900); if (who !== 'nobody') S.shadows.push({ id: 900, sp, form: 2, lv: 60, xp: 0, mettle: 1, ...(lv === 30 ? { name: 'Weltenwanderer' } : {}) }); S.party = who === 'with' ? [900, ...party.slice(1)] : party; Object.assign(t, { owner: twist === 'own' ? 0 : -1, terrain: 'marsh', b: twist === 'own' ? { type: 'archive', lv: 3 } : null, guard: null }); t.gate = { rank: 3, lv, sp: foe, days: 5, ...(twist === 'own' ? {} : { twist }) }; window.gates.push([`${twist}${t === away ? ' far away' : ''}, ${sp} ${who}, level ${lv}`, U.panel(S, t.i)]); } });
  for (let n = await page.evaluate(() => window.gates.length); n--;) { const name = await page.evaluate(n => { window.say(window.gates[n][1]); return window.gates[n][0]; }, n); await look(`gate: ${name}`); }
  await page.reload(); await page.waitForTimeout(300); if (await page.locator('text=Continue').count()) await page.click('text=Continue');
  for (const t of ['Shadows', 'Hunter', 'Research', 'Guilds']) { await page.click(`nav >> text=${t}`); await look(t); if (t === 'Shadows') { await page.click('.party .card'); await look('shadow'); await page.click('text=Release'); await look('release'); await page.click('[aria-label=Close], .sheet button >> nth=0'); } }
  await page.click('[aria-label=Menu]'); await look('menu'); await page.click('text=How to play'); await look('help'); await page.click('[aria-label=Close]'); await page.click('[aria-label=Menu]'); await page.click('text=Save code'); await look('code');
  for (const S of events) { await open(S); await look('event waiting'); { const T = structuredClone(S), t = T.map.find(t => t.land && !t.hall && !t.gate); t.gate = { rank: 1, lv: 9, sp: 'golem', days: 99, story: 'warden' }; T.story.shut = T.story.shut.filter(k => k !== 'warden'); T.story.where.warden = t.i; await open(T); await look(`${S.event.id} and the story waiting`); await open(S); } await page.click(`[data-a*='"event"']`); await look(`event ${S.event.id}`); }
}));
{ // The page zoomed to 150% on a common phone: whatever can be pressed can still be reached.
  const page = await browser.newPage({ viewport: { width: 262, height: 440 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), open = opener(page); await page.route('**/sw.js', r => r.abort()); await page.goto('http://localhost:4555/');
  for (const n of ['fresh', 'mid', 'doors', 'fight', 'bind', 'done', 'report', 'final']) { await open(states[n]); for (const l of await page.evaluate(() => { const root = document.querySelector('.veil') || document.getElementById('app'); return [...root.querySelectorAll('button:not([disabled])')].filter(b => !b.matches('.veil') && !b.closest('.sr')).filter(b => { b.scrollIntoView({ block: 'nearest' }); for (let a = b.parentElement; a; a = a.parentElement) if (!/auto|scroll/.test(getComputedStyle(a).overflowY)) a.scrollTop = 0; /* a finger can't scroll those */ const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !t || !b.contains(t); }).map(b => (b.innerText || b.getAttribute('aria-label')).replace(/\s+/g, ' ').slice(0, 30)); })) note(found, `out of reach when zoomed: ${l}`, n); }
}
await browser.close(); server.close();
process.exit(report(found));
