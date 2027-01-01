// Photographs every screen on an emulated phone, below its status bar: node tests/screens.mjs [width] [height] [day] -> shots/*.png
import fs from 'node:fs';
import { serve, chromium } from './shot.mjs';
import { newGame as begin, act } from '../js/game.js';
import { PIECES } from '../js/data.js';
import { canReach } from '../js/world.js';
import * as Y from '../js/story.js';
import { SCENES, GATES } from '../js/script.js';
import { newGame, staged, read, gateOf } from './stage.mjs';
import * as bot from './bot.mjs';
import { fit } from './fit.mjs';

const [W, H, DAY] = [+process.argv[2] || 393, +process.argv[3] || 793, +process.argv[4] || 24], tag = `${W}x${H}`;
fs.mkdirSync('shots', { recursive: true });
// Plays on until a wish comes true, so each screen has a real situation behind it.
const STOP = Symbol('stop');
const until = (S, wish) => { try { while (!S.over) bot.playDay(S, 'keen', () => { if (wish(S)) throw STOP; }); } catch (e) { if (e !== STOP) throw e; return S; } throw Error(`never happened: ${wish}`); }, quiet = w => S => !S.story.at && w(S);
const calmDay = d => quiet(S => S.day >= d && !S.raid && !S.report);
const mid = until(begin(5, 'standard'), calmDay(DAY));
const states = {
  fresh: newGame(5, 'standard'), mid,
  doors: until(structuredClone(mid), quiet(S => S.raid?.phase === 'doors' && S.raid.doors.length > 1)),
  fight: until(structuredClone(mid), quiet(S => S.raid?.phase === 'battle' && S.raid.battle.phase === 'act' && S.raid.battle.enemy.kind === 'elite')),
  boss: until(structuredClone(mid), quiet(S => S.raid?.phase === 'battle' && S.raid.battle.phase === 'act' && S.raid.battle.enemy.kind === 'boss')),
  bind: until(structuredClone(mid), quiet(S => S.raid?.phase === 'bind')),
  find: until(structuredClone(mid), quiet(S => S.raid?.phase === 'loot' && PIECES[S.raid.find.id].slot !== 'held')), held: until(structuredClone(mid), quiet(S => S.raid?.phase === 'loot' && PIECES[S.raid.find.id].slot === 'held')),
  bound: until(structuredClone(mid), quiet(S => S.raid?.phase === 'done' && S.raid.bound)),
  report: until(structuredClone(mid), quiet(S => S.report && !S.raid)),
  event: until(structuredClone(mid), quiet(S => S.event && !S.report && !S.raid)),
  spare: until(structuredClone(mid), quiet(S => !S.raid && !S.report && !S.event && S.raids > 0 && S.shadows.length > 5 && S.map.some(t => t.gate?.twist && canReach(S, t)))),
  final: until(structuredClone(mid), quiet(S => S.raid?.kind === 'final' && S.raid.battle?.enemy.crown && S.raid.battle.phase === 'act' && S.raid.battle.round > 2)),
  lost: { ...structuredClone(mid), day: 61, over: 'lost' },
};
// The story: a scene at its step n, with these things decided, and what else there is to see of it.
const named = S => { S.shadows.slice(0, 5).forEach((s, k) => { s.name = ['Lintel', 'Vesper', 'Moth', 'Old Tom', 'Ash'][k]; s.deeds = { day: 6, at: 'Hollowmere', kills: 41, bosses: 7, fell: 2 }; }); return S; };
const told = (id, n = 0, did = {}) => { const S = staged(named(structuredClone(mid)), id, SCENES.find(s => s.id === id).day || 50, { you: 'Wren', called: 'Corrie', named: true, ...did }); for (let k = 0; k < n; k++) { const v = Y.view(S); act(S, v.pick ? { type: 'choose', k: 0 } : v.ask ? { type: 'call', s: 'Moth' } : { type: 'next' }); } return S; };
const asks = (id, did) => { for (let n = 0; n < 40; n++) { const S = told(id, n, did); if (Y.view(S)?.pick) return S; } throw Error(`${id} asks nothing`); };
const region = worn => { const S = told('warden-opens'); while (S.story.at) read(S); S.raids = 2; const t = gateOf(S, 'warden'); if (worn) t.gate.worn = worn; return S; };
const at = (S, phase) => { const r = act(S, { type: 'gate', i: gateOf(S, 'warden').i }); if (r.err) throw Error(r.err); S.story.at = null; if (phase === 'door') { S.raid.idx = S.raid.rooms; S.raid.doors = null; return S; } S.raid.idx = S.raid.rooms; act(S, { type: 'door', k: 0 }); while (S.story.at) act(S, { type: 'skip' }); return S; };
const eve = (over, did = {}) => { const S = named(structuredClone(mid)); S.story.done = SCENES.map(s => s.id).filter(id => id !== 'end'); S.story.did = { you: 'Wren', called: 'Corrie', hask: 'kept', candle: 'burn', tamsin: 'told', ledger: 'read', shade: 'kept', ...did }; S.story.shut = Object.keys(GATES); S.day = 52; S.raid = null; S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; if (over) S.over = over; return S; };
Object.assign(states, { talk: told('clerk', 3), ask: asks(SCENES.find(s => String(s.lines).includes("pick: 'hask'")).id), first: told('first', 4), region: region(0), again: region(45), door: at(region(0), 'door'), warden: at(region(0), 'fight'), eve: eve(), home: eve('won', { end: 'home' }), broke: eve('won', { end: 'break' }), seat: eve('won', { end: 'seat' }) });
const port = 4300 + W % 97, server = await serve(port), browser = await chromium.launch(), faults = [];
async function phone() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try { await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: +process.env.TOP || 0, bottom: H > 700 ? 34 : 0 } }); } catch { faults.push('no safe areas'); }
  page.on('pageerror', e => faults.push(e.message)); page.on('console', m => m.type() === 'error' && faults.push(`${m.text()} ${m.location().url}`));
  const open = async (name, title = false, ending = false) => {
    await page.goto(`http://localhost:${port}/index.html`); await page.evaluate(s => { localStorage.clear(); localStorage.setItem('duskgate.save', s); }, JSON.stringify(states[name])); if (ending) await page.evaluate(() => localStorage.setItem('duskgate.ui', JSON.stringify({ tab: 'map', sel: null, at: Date.now() }))); await page.reload();
    if (!title && !ending) await page.click('text=Continue'); await page.waitForTimeout(400);
  };
  const snap = async name => {
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => { i.style.visibility = 'hidden'; })))); await page.waitForTimeout(250);
    for (const f of await page.evaluate(fit)) faults.push(`${name}: ${f}`);
    await page.screenshot({ path: `shots/${tag}-${name}.png` });
  };
  const tap = async f => { // taps a tile that fits a description
    const at = await page.evaluate(async want => { const S = JSON.parse(localStorage.getItem('duskgate.save')), m = await import('./js/map.js'), W = await import('./js/world.js'), f = new Function('t', 'S', 'W', `return ${want}`), t = S.map.find(t => f(t, S, W)); if (!t) return null; const c = document.querySelector('.mapbox canvas').getBoundingClientRect(), k = Math.min(c.width / m.MAP_W, c.height / m.MAP_H), [x, y] = m.centre(S.map.indexOf(t)); return [c.left + (c.width - m.MAP_W * k) / 2 + x * k, c.top + (c.height - m.MAP_H * k) / 2 + y * k]; }, f);
    if (at) await page.touchscreen.tap(...at).then(() => page.waitForTimeout(250)); return !!at;
  };
  return { page, open, snap, tap };
}
await Promise.all([
  async ({ page, open, snap, tap }) => {
    await open('mid', true); await snap('01-title'); await page.click('text=New campaign'); await snap('01b-levels'); await page.click('text=Standard'); await page.waitForTimeout(500); await snap('01c-first-scene');
    await open('fresh'); await snap('02-start'); await tap('t.gate'); await snap('03-gate'); await open('mid'); await snap('04-map'); await tap('t.owner === 0 && !t.hall && !t.gate'); await snap('05-land');
    if (await page.$('text=/^(Build|Improve)$/')) { await page.click('text=/^(Build|Improve)$/'); await snap('06-build'); }
  },
  async ({ page, open, snap }) => {
    await open('mid');
    for (const [n, t] of [['07-shadows', 'Shadows'], ['09-hunter', 'Hunter'], ['10-research', 'Research'], ['11-guilds', 'Guilds']]) { await page.click(`nav >> text=${t}`); await snap(n); if (t === 'Hunter') { await page.click('.places .card >> nth=0'); await snap('09b-gear'); await page.click('[aria-label=Close]'); } if (t === 'Shadows') { await page.click('.party .card'); await snap('08-shadow'); await page.evaluate(() => { const e = document.querySelector('.sheet'); e.scrollTop = e.scrollHeight; }); await snap('08b-shadow'); await page.evaluate(() => { document.querySelector('.sheet').scrollTop = 0; }); await page.click('[aria-label=Close]'); } }
  },
  async ({ open, snap }) => { for (const [n, s] of [['12-doors', 'doors'], ['13-fight', 'fight'], ['14-boss', 'boss'], ['14b-find', 'find'], ['14c-held', 'held'], ['15-bind', 'bind'], ['16-bound', 'bound'], ['17-report', 'report']]) { await open(s); await snap(n); } },
  async ({ page, open, snap, tap }) => {
    await open('event'); await snap('18-event-waiting'); await page.click(`[data-a*='"event"']`); await snap('19-event');
    await open('spare'); await tap('t.gate?.twist && W.canReach(S, t)'); await snap('20-twist');
    if (await page.$('text=/^Send shadows/')) { await page.click('text=/^Send shadows/'); await snap('21-send'); await page.click('.sheet .card >> nth=0'); await page.click('.sheet .card >> nth=1'); await snap('22-sent'); await page.click('text=Done'); await snap('23-away'); }
    await open('final'); await snap('24-final'); for (const n of ['home', 'broke', 'seat', 'lost']) { await open(n, false, true); await snap(`25-${n}`); }
  },
  async ({ page, open, snap, tap }) => {
    for (const n of ['talk', 'ask', 'first', 'door', 'warden']) { await open(n); await page.waitForTimeout(n === 'talk' ? 1500 : 900); await snap(`30-${n}`); }
    for (const n of ['region', 'again']) { await open(n); await snap(`31-${n}-map`); await tap("t.gate?.story"); await snap(`31-${n}`); }
    await open('eve'); await tap('S.finale.tile === S.map.indexOf(t)'); await snap('32-last'); await page.click('text=Go up to it'); await page.waitForTimeout(400); await snap('32-last-sheet');
    await open('eve'); await page.click('.hud [aria-label=Menu]'); await page.waitForTimeout(400); await page.click('text=The story so far'); await page.waitForTimeout(400); await snap('33-story');
  },
].map(async f => f(await phone())));
await browser.close(); server.close();
console.log(faults.length ? [...new Set(faults)].join('\n') : 'no faults');
