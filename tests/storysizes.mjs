// Measures every line of every scene, and the other screens of the story, on every phone size: node tests/storysizes.mjs
import assert from 'node:assert/strict';
import { serve, chromium } from './shot.mjs';
import { act } from '../js/game.js';
import { SCENES, GATES, ENDINGS } from '../js/script.js';
import * as Y from '../js/story.js';
import * as D from '../js/data.js';
import { beginRaid, storyFoe } from '../js/raid.js';
import { startBattle } from '../js/battle.js';
import { newGame, staged, read, sweep, gateOf, LESSONS } from './stage.mjs';
import { C, R, U } from './see.mjs';
import { PHONES, EYES, fit, fromHome, note, report } from './fit.mjs';

// A long-running campaign with long names in it, so that every line is as long as it gets.
const LONG = 'Wilhelmina Ott', names = ['Lintel', 'Vesper', 'Encore', 'Remainder', LONG];
function full() {
  const S = newGame(5); S.hunter.lv = 34; S.gold = 9999; S.ess = 9999; S.shadows = ['golem', 'jelly', 'candle', 'spider', 'crow', 'angler', 'stag'].map((sp, k) => ({ id: 90 + k, sp, form: 2, lv: 30, xp: 0, mettle: 3, ...(names[k] ? { name: names[k] } : {}), deeds: { day: 9, at: 'Hollowmere', kills: 40, bosses: 9, fell: 3 } })); S.party = [90, 91, 95]; S.nextId = 99; return S;
}
const DID = [{ hask: 'kept', candle: 'burn', tamsin: 'told', ledger: 'read', shade: 'kept' }, { hask: 'sent', candle: 'out', tamsin: 'kept', ledger: 'sold', shade: 'free' }, { hask: 'kept', candle: 'burn', tamsin: 'told', ledger: 'signed', shade: 'free' }];
const lines = new Map(), put = (name, html) => { if (![...lines.values()].includes(html)) lines.set(`${name} ${lines.size}`, html); };
for (const s of SCENES) for (const did of DID) for (const pick of [0, 1, 2]) {
  const S = staged(full(), s.id, s.day || 48, { you: LONG, called: 'Bartholomew X', named: true, ...did });
  if (s.gate || s.at === 'bound' || s.at === 'throne' || s.at === 'crown') { const t = S.map.find(t => t.land && !t.hall); S.raids = 3; if (s.at === 'throne' || s.at === 'crown' || s.at === 'enter') continue; }
  for (let n = 0; S.story.at?.id === s.id && n < 60; n++) { const v = Y.view(S); put(s.id, C.sceneView(S)); const can = v.pick?.map((o, k) => o.off ? -1 : k).filter(k => k >= 0); act(S, v.pick ? { type: 'choose', k: can[Math.min(pick, can.length - 1)] } : v.ask ? { type: 'call', s: pick ? null : LONG } : { type: 'next' }); }
  S.over = null; for (const offline of ['none', 'getting']) put(`title after ${s.id}`, U.titleView(S, { offline })); // where you were, how long is left, and the longest line about the connection
}
for (const id of ['throne', 'corrie', 'ebbe', 'crown', 'end', 'enter']) for (const did of DID) for (const pick of [0, 1, 2]) { if (!SCENES.some(s => s.id === id)) continue; const S = staged(full(), id, 52, { you: LONG, called: 'Bartholomew X', named: true, ...did }); for (let n = 0; S.story.at?.id === id && n < 60; n++) { const v = Y.view(S); put(id, C.sceneView(S)); const can = v.pick?.map((o, k) => o.off ? -1 : k).filter(k => k >= 0); act(S, v.pick ? { type: 'choose', k: can[Math.min(pick, can.length - 1)] } : v.ask ? { type: 'call', s: null } : { type: 'next' }); } }
// The gates of the story: what the region says before and after a try, the last door, the fight, and what is left.
const sheet = (S, open) => `${U.hud(S, {})}<div class="mapview"></div>${U.nav(S, 'map')}${U.sheet(S, open, {})}`, map = (S, i) => `${U.hud(S, {})}<div class="mapview"><div class="mapbox"></div>${U.panel(S, i)}</div>${U.nav(S, 'map')}`;
// What is said inside a gate, with whatever stands there in the picture.
const hear = (name, S) => { const T = structuredClone(S), id = T.story.at?.id; for (let n = 0; id && T.story.at?.id === id && n < 60; n++) { const v = Y.view(T); put(name, C.sceneView(T)); act(T, v.pick ? { type: 'choose', k: 0 } : v.ask ? { type: 'call', s: LONG } : { type: 'next' }); } assert.ok(id, `${name}: nobody says anything`); };
{ const S = newGame(5); act(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); sweep(S, true); hear('first shadow', S); }
for (const key in GATES) {
  { const S = full(); staged(S, `${key}-opens`, 30, {}); read(S); S.raids = 3; act(S, { type: 'gate', i: gateOf(S, key).i }); S.story.at = null; put(`${key} first room`, R.raidView(S)); act(S, { type: 'door', k: 0 }); S.story.at = null; if (S.raid.battle) put(`${key} first fight`, R.raidView(S)); }
  const S = full(); staged(S, `${key}-opens`, 30, { you: LONG, called: 'Bartholomew X' }); read(S); S.raids = 3; const t = gateOf(S, key); put(`${key} region`, map(S, t.i)); t.gate.worn = 45; put(`${key} region again`, map(S, t.i)); put(`${key} map`, map(S, null));
  act(S, { type: 'gate', i: t.i }); S.story.at = null; put(`${key} door`, R.raidView(S)); act(S, { type: 'door', k: 0 }); hear(`${key} meets you`, S); S.story.at = null; for (const intent of ['strike', 'elem', 'sig', 'wind', 'heavy', 'guard', 'toll', 'none']) { S.raid.battle.intent = intent; if (intent === 'toll' && key !== 'bell') continue; put(`${key} fight`, R.raidView(S)); } { const T = structuredClone(S), e = T.raid.battle.enemy, was = e.el; T.raid.battle.intent = 'elem'; if (e.count != null) e.count = 5; for (const beat of [1, 2, 3]) { if (e.beat) e.beat = beat; for (const el of key === 'understudy' ? ['flame', 'thorn', 'stone', 'storm', 'tide'] : [was]) { e.el = el; put(`${key} round ${beat}`, R.raidView(T)); } } Object.assign(e.st, { burn: 2, weak: 2, sunder: 2 }); put(`${key} in a bad way`, R.raidView(T)); }
  S.raid.battle.enemy.st.open = 1; put(`${key} staggered`, R.raidView(S));
  const T = structuredClone(S); act(T, { type: 'retreat' }); put(`${key} lost`, R.raidView(T)); const e = S.raid.battle.enemy; S.raid.battle.intent = 'none'; e.hp = 1; e.st.shield = 0; act(S, { type: 'move', id: 'strike' }); S.story.at = null; put(`${key} after`, R.raidView(S)); if (S.raid?.phase === 'bind') { S.raid.bind.tries = 1; act(S, { type: 'bind' }); S.story.at = null; } if (S.raid?.phase === 'loot') { put(`${key} leaves something`, R.raidView(S)); act(S, { type: 'keep' }); S.story.at = null; } put(`${key} last page`, R.raidView(S));
}
// Everything that can be a boss, full grown, with a word about its next move that is as long as it gets.
{ const S = full(); staged(S, 'bell-opens', 30, {}); read(S); S.raids = 3; act(S, { type: 'gate', i: gateOf(S, 'bell').i }); S.story.at = null; S.raid.idx = S.raid.rooms; S.raid.doors = null; act(S, { type: 'door', k: 0 }); S.story.at = null; const e = S.raid.battle.enemy; for (const k of ['trick', 'pic', 'count', 'beat']) delete e[k];
  for (const [sp, d] of Object.entries(D.SPECIES)) for (const intent of ['elem', 'wind']) { Object.assign(e, { sp, form: 2, name: d.names[2], el: d.el }); S.raid.battle.intent = intent; put(`${sp} boss`, R.raidView(S)); for (const id of LESSONS) { Y.begin(S, id); hear(`${sp} explained`, S); } S.story.at = null; } }
// Every line that is said at the doors of a gate, and what the story has taught the bosses of the others.
{ const inside = (day, kind, make, idx) => { const S = full(); S.day = day; S.raids = 3; S.story.done = SCENES.filter(s => s.ch < 6).map(s => s.id); const t = S.map.find(t => t.land && !t.hall && t.owner === -1); t.gate = null; make(S, t); beginRaid(S, kind, t); if (idx) { S.raid.idx = Math.min(idx, S.raid.rooms); if (S.raid.idx === S.raid.rooms) S.raid.doors = null; } return S; }, gate = (sp, more = {}) => (S, t) => { t.gate = { rank: 5, lv: 50, sp, days: 5, ...more }; };
  for (const sp of D.SPECIES_KEYS) for (let day = 30; day < 33; day++) { put(`way in, ${sp}`, R.raidView(inside(day, 'gate', gate(sp)))); put(`last door, ${sp}`, R.raidView(inside(day, 'gate', gate(sp), 9))); }
  for (let day = 30; day < 36; day++) put('between rooms', R.raidView(inside(day, 'gate', gate('kiln'), 1)));
  for (const twist in D.TWISTS) { put(`way in, ${twist}`, R.raidView(inside(30, 'gate', gate('briar', { twist })))); const S = inside(30, 'gate', gate('briar', { twist }), 9); act(S, { type: 'door', k: 0 }); S.story.at = null; put(`boss, ${twist}`, R.raidView(S)); }
  for (const idx of [0, 1]) { put('first gate', R.raidView(inside(30, 'gate', gate('hound', { first: true }), idx))); put('siege', R.raidView(inside(30, 'siege', (S, t) => { t.owner = S.rivals[0].id; }, idx))); put('field', R.raidView(inside(30, 'field', (S, t) => { S.rivals[0].plan = { i: t.i }; }, idx))); put('last gate', R.raidView(inside(52, 'final', () => {}, idx))); }
  for (const k of [0, 1]) for (const known of [true, false]) { const S = inside(52, 'final', () => {}); if (!known) S.story.done = []; act(S, { type: 'door', k }); put('what was left there', R.raidView(S)); for (let n = 0; !S.raid.battle && n < 12; n++) S.story.at ? read(S) : act(S, { type: 'door', k: 0 }); const B = S.raid.battle; B.enemy = B.queue[0]; B.enemy.beat = 3; B.intent = k ? 'toll' : 'listen'; put('the crown that tolls', R.raidView(S)); } }
const F = full(); F.story.done = SCENES.map(s => s.id).filter(id => id !== 'end'); F.story.did = { you: LONG, called: 'Bartholomew X', ...DID[0] }; F.day = 52; F.finale = { tile: F.map.find(t => t.land && t.owner === -1).i, tries: 1 }; F.map[F.finale.tile].gate = null; F.story.shut = Object.keys(GATES);
put('story sheet', sheet(F, { type: 'story' })); put('last gate', map(F, F.finale.tile)); put('last gate sheet', sheet(F, { type: 'last' })); { const G = structuredClone(F); G.rivals.forEach(r => r.stance = 'ally'); put('last gate, all allied', sheet(G, { type: 'last' })); G.shadows.forEach((s, k) => s.name ||= `Name ${k}`); G.story.done = G.story.done.filter(id => id !== 'mirror-shut'); put('last gate, more to tell', map(G, G.finale.tile)); put('last gate, everybody named', sheet(G, { type: 'last' })); } for (const type of ['help', 'rename', 'shadow']) { try { put(type, sheet(F, { type, id: 94 })); } catch { /* not a sheet of its own */ } }
for (const lv of [10, 20, 30, 40, 50]) { const S = full(); S.hunter.lv = lv; S.hunter.skills = Object.keys(D.SKILLS).filter(k => D.SKILLS[k].rank < D.rankOf(lv)); put(`rank ${lv}`, sheet(S, { type: 'rank' })); }
for (const end of ['home', 'break', 'seat']) { const S = structuredClone(F); S.over = 'won'; S.story.did.end = end; put(`ending ${end}`, U.overView(S, { endings: ['home', 'seat'] })); } for (const tries of [0, 2]) { const S = structuredClone(F); S.over = 'lost'; S.day = 61; S.finale.tries = tries; put(`lost ${tries}`, U.overView(S, { endings: [] })); }

if (process.env.ONLY) for (const k of [...lines.keys()]) if (!new RegExp(process.env.ONLY).test(k)) lines.delete(k);
const port = 4566, server = await serve(port), browser = await chromium.launch(), found = new Map(), list = [...lines];
await Promise.all(PHONES.map(async ([w, h, bottom]) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); page.on('pageerror', e => note(found, `error ${e.message}`, `${w}`));
  await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom } }); await page.route('**/*.webp', r => r.abort()); await page.route('**/sw.js', r => r.abort()); if (bottom) await fromHome(page); await page.goto(`http://localhost:${port}/`); await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ content: `window.fit = ${fit}` }).catch(() => {}); await page.evaluate(b => document.body.style.setProperty('--low', b), bottom);
  for (let k = 0; k < list.length; k += 60) for (const [name, f] of await page.evaluate(([list, src, eyes]) => { window.fit ||= (0, eval)(`(${src})`); const app = document.getElementById('app'), out = []; for (const [name, html] of list) { app.innerHTML = html; for (const f of window.fit(eyes)) out.push([name, f]); } return out; }, [list.slice(k, k + 60), String(fit), EYES])) note(found, f, `${name}@${w}x${h}`);
}));
await browser.close(); server.close(); console.log(`${list.length} screens on ${PHONES.length} phones`); process.exit(report(found));
