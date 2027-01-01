// No gate feels like the last one: what stands in it, what is said at its doors, and what the story has taught the others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, validSave } from '../js/game.js';
import { SPECIES, SPECIES_KEYS, ELEMENTS, TWISTS } from '../js/data.js';
import { GATES, SCENES, DOORS } from '../js/script.js';
import * as W from '../js/world.js';
import * as bot from './bot.mjs';
import { newGame, read, gateOf, staged, onward } from './stage.mjs';
import { U, R, words, buttons } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
// Somebody nothing can stop, with a gate of any level next door.
function strong(seed = 1, level) {
  const S = newGame(seed, level); S.hunter.lv = 60; S.hunter.wil = 60; S.raids = 9; S.story.done.push('swing', 'sway', 'first');
  S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 2, lv: 60, xp: 0, mettle: 5 })); S.party = S.shadows.map(s => s.id); return S;
}
const near = S => S.map.find(t => t.land && !t.hall && t.owner === -1 && W.touches(S, t));
function enter(S, lv, sp, twist) { const t = near(S); t.gate = null; W.openGate(S, t, lv, sp, 9); if (twist === null) delete t.gate.twist; else if (twist) t.gate.twist = twist; ok(S, { type: 'gate', i: t.i }); return S; }
// Ends the fight that is on with one blow for each foe.
function win(S) {
  for (let n = 0; S.raid?.phase === 'battle' && n < 40; n++) {
    if (S.story.at) { read(S); continue; }
    const B = S.raid.battle; if (B.phase === 'replace') { ok(S, { type: 'swap', k: S.raid.party.findIndex(u => u.hp > 0) }); continue; }
    Object.assign(B.enemy, { hp: 1, spd: 0, hold: false }); B.enemy.st.dodge = B.enemy.st.shield = 0; B.party[B.lead].st.stun = 0; B.intent = 'none'; ok(S, { type: 'move', id: 'strike' });
  }
}
const log = S => /<div class="log">([\s\S]*?)<\/div>/.exec(R.raidView(S))[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)), cards = S => buttons(R.raidView(S)).filter(b => b.a?.type === 'door').map(b => b.says);

test('two ways on are never the same, and nothing in a gate is met twice', () => {
  let rooms = 0;
  for (let seed = 1; seed <= 40; seed++) for (const lv of [1, 3, 6, 14, 22, 30, 42]) {
    const S = enter(strong(seed), lv), end = S.raid.sp, met = [];
    for (let n = 0; S.raid.phase === 'doors' && S.raid.idx < S.raid.rooms && n < 9; n++) {
      const [a, b] = cards(S), d = S.raid.doors; assert.notEqual(a, b, `level ${lv}, seed ${seed}`); assert.ok(!d[0].sp || d[0].sp !== d[1].sp, 'nor the same beast twice');
      for (const x of d) if (x.sp) { assert.notEqual(x.sp, end, 'what waits at the end keeps for the end'); assert.ok(!met.includes(x.sp), `${x.sp} again`); }
      const k = seed % 2; if (d[k].sp) met.push(d[k].sp); ok(S, { type: 'door', k }); win(S); onward(S); rooms++;
    }
  }
  assert.ok(rooms > 500, `${rooms}`);
  const S = newGame(4), t = S.map.find(t => t.gate); ok(S, { type: 'gate', i: t.i }); assert.notEqual(S.raid.doors[0].sp, S.raid.sp, 'not even in the very first one');
});

test('no two open gates hold the same beast, what fell lately stays away while there is anything else, and no element crowds the map', () => {
  let opened = 0, crowded = 0, mornings = 0, back = 0;
  for (const seed of [3, 11, 27]) for (const skill of ['casual', 'keen']) {
    const S = newGame(seed), fell = {}; let was = new Map(), now = null;
    const kinds = () => new Map(S.map.filter(t => t.gate && !t.gate.story).map(t => [t.i, `${t.gate.sp} ${t.gate.lv}`]));
    while (!S.over && S.day < 46) {
      bot.playDay(S, skill, a => { if (a.type === 'gate') now = S.raid; if (now?.won) { fell[now.sp] = S.day; now = null; } if (a.type !== 'endDay') was = kinds(); });
      const all = S.map.filter(t => t.gate && !t.gate.story && !t.gate.first), sp = all.map(t => t.gate.sp); assert.equal(new Set(sp).size, sp.length, `day ${S.day}: ${sp}`);
      for (const t of all) if (was.get(t.i) !== `${t.gate.sp} ${t.gate.lv}`) { opened++; const late = k => S.day - fell[k] < 3, left = SPECIES_KEYS.filter(k => !sp.includes(k) && !late(k)); assert.ok(!late(t.gate.sp) || !left.length, `${t.gate.sp} fell on day ${fell[t.gate.sp]} and is back on day ${S.day}, and ${left} were free`); if (late(t.gate.sp)) back++; }
      const els = sp.map(k => SPECIES[k].el), most = Math.max(0, ...Object.keys(ELEMENTS).map(e => els.filter(x => x === e).length)); mornings++; if (most > Math.ceil(sp.length / 5) + 1) crowded++;
    }
  }
  assert.ok(opened > 300, `${opened}`); assert.ok(back < opened / 50, `${back} of ${opened} were back within two days`); assert.ok(crowded < mornings / 10, `${crowded} of ${mornings} mornings`);
});

test('a beast you have never raised turns up sooner than one you have', () => {
  const S = newGame(8); S.map.forEach(t => { t.gate = null; }); S.seen = SPECIES_KEYS.filter((k, n) => n % 3); let fresh = 0; // five of fifteen are new
  for (let n = 0; n < 400; n++) { const t = near(S); W.openGate(S, t, 9); if (!S.seen.includes(t.gate.sp)) fresh++; t.gate = null; }
  assert.ok(fresh > 200 && fresh < 340, `${fresh} of 400`);
});

test('every beast has a last door of its own, and every element a way in', () => {
  const last = {}, into = {};
  for (const sp of SPECIES_KEYS) for (let day = 2; day < 10; day++) {
    const S = strong(day); S.day = day; S.stats.raids = 5; enter(S, 20, sp, null); const seed = S.seed, a = log(S); assert.equal(log(S), a, 'it says the same when you look again'); assert.equal(S.seed, seed); assert.equal(log(validSave(JSON.parse(JSON.stringify(S)))), a, 'and when you come back');
    assert.match(a, / Choose a way in\.$/); (into[SPECIES[sp].el] ??= new Set()).add(a); S.raid.idx = S.raid.rooms; S.raid.doors = null; const b = log(S); assert.equal(log(S), b); (last[sp] ??= new Set()).add(b);
  }
  const all = Object.values(last).flatMap(x => [...x]); assert.equal(new Set(all).size, all.length, 'no two beasts share one'); for (const sp of SPECIES_KEYS) assert.ok(last[sp].size >= 2, `${sp} has only ${last[sp].size}`); for (const el in ELEMENTS) assert.ok(into[el].size >= 3, `${el} has only ${into[el].size}`); assert.equal(new Set(Object.values(into).flatMap(x => [...x])).size, Object.values(into).reduce((n, x) => n + x.size, 0));
  const on = new Set(); for (let day = 2; day < 30; day++) { const S = strong(day); S.day = day; enter(S, 42, 'golem', null); S.raid.idx = 1; on.add(log(S)); } assert.ok(on.size >= 5, [...on].join(' / ')); for (const s of on) assert.match(s, / Choose one\.$/);
});

test('the first gate shuts behind you, and something large breathes at the end of it', () => {
  const S = newGame(6), t = S.map.find(t => t.gate); ok(S, { type: 'gate', i: t.i }); assert.match(log(S), /^The gate shuts behind you\. Beat a beast, and you take what it carries\. Choose a way in\.$/); S.raid.idx = S.raid.rooms; S.raid.doors = null; assert.match(log(S), /Something large is breathing behind it/);
});

test('a wall and a battlefield are no gate', () => {
  const S = strong(5), r = S.rivals[0], t = S.map.find(t => t.owner === r.id && t.i !== r.seat) || S.map[r.seat]; t.owner = r.id; r.stance = 'war'; const mine = S.map.find(t => t.owner === 0 && !t.hall) || Object.assign(near(S), { owner: 0 }); r.plan = { i: mine.i, days: 1 }; ok(S, { type: 'field', i: mine.i });
  const a = log(S); assert.doesNotMatch(a, /gate/i); S.raid.idx = S.raid.rooms; S.raid.doors = null; const b = log(S); assert.doesNotMatch(b, /door/i, b); assert.notEqual(a, b);
});

test('each gate of the story, and the Last Gate, has its own words at every door', () => {
  const heard = [];
  for (const key in GATES) {
    const S = strong(9); staged(S, `${key}-opens`, 30); read(S); const t = gateOf(S, key); assert.ok(t, key); ok(S, { type: 'gate', i: t.i });
    for (const idx of [0, 1, S.raid.rooms]) { S.raid.idx = idx; S.raid.note = null; const s = log(S); assert.ok(s.length > 20 && s.length < 112, `${key} ${idx}: ${s.length}`); assert.ok(!heard.includes(s), s); heard.push(s); }
    assert.doesNotMatch(heard.join(' '), /undefined|Something large|Two ways on/);
  }
  for (const known of [true, false]) { const S = chair(known), a = log(S); assert.ok(!heard.includes(a)); assert.match(a, /bell rope.*a bag\.$/); S.raid.idx = S.raid.rooms; S.raid.doors = null; const b = log(S); assert.match(b, /^The last door\./); assert.doesNotMatch(b, /large/); }
});

/* ---------- the Last Gate ---------- */

// In the Last Gate, with everybody heard. known: whether you have been told who the other two were.
function chair(known = true, seed = 3) {
  const S = strong(seed); S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; S.day = 50; S.story.last = 50; S.story.done = SCENES.filter(s => s.ch < 6 || ['row', 'open'].includes(s.id)).map(s => s.id).filter(id => known || !/^bell/.test(id));
  if (!known) S.story.shut = []; ok(S, { type: 'final' }); while (S.story.at) read(S); return S;
}
const choose = (S, type) => { ok(S, { type: 'door', k: S.raid.doors.findIndex(d => d.type === type) }); return S; };
const upTo = (S, crown) => { if (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); for (let n = 0; n < 20; n++) { if (S.story.at) { read(S); continue; } const B = S.raid.battle; if (B.enemy.crown === crown) return B; Object.assign(B.enemy, { hp: 1, spd: 0, hold: false }); B.enemy.st.dodge = 0; B.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); } assert.fail('never got there'); };

test('the way to the chair asks one thing, and asks it again every time', () => {
  const S = chair(); assert.equal(S.raid.rooms, 1); assert.deepEqual(S.raid.doors.map(d => d.type), ['rope', 'bag']); const [rope, bag] = cards(S); assert.match(rope, /bell rope/i); assert.match(bag, /15%/); assert.doesNotMatch(words(R.raidView(S)), /Room 1 of 1/, 'it is no room');
  choose(S, 'bag'); assert.equal(S.raid.phase, 'doors'); assert.equal(S.raid.idx, S.raid.rooms, 'and then there is only the last door'); assert.match(words(R.raidView(S)), /Face the boss/); ok(S, { type: 'retreat' }); ok(S, { type: 'finish' }); S.raids = 1; ok(S, { type: 'final' }); assert.deepEqual(S.raid.doors.map(d => d.type), ['rope', 'bag'], 'the next time you can choose the other');
  for (const type of ['rope', 'bag']) for (const known of [true, false]) { const T = choose(chair(known), type), said = log(T); assert.match(said, /Behind the last door, somebody/); assert.equal(/Ebbe|Corrie/.test(said), known, `${type}: ${said}`); assert.ok(said.length < 112, `${said.length}: ${said}`); }
});

test('whoever rings the rope is not tolled for the first time, and is told so', () => {
  for (const type of ['rope', 'bag']) {
    const S = choose(chair(), type), B = upTo(S, 2), heard = []; let before = null;
    for (let n = 0; n < 9 && heard.length < 2; n++) {
      B.enemy.hold = false; B.enemy.hp = B.enemy.max; for (const u of S.raid.party) u.hp = u.max; const { beat } = S.raid.battle.enemy, say = words(R.raidView(S)); if (beat === 3) { before = S.raid.party.map(u => u.hp); heard.push(/listens/.test(say) ? 'listens' : /the toll/.test(say) ? 'tolls' : say); }
      ok(S, { type: 'move', id: 'strike' }); if (beat === 3) assert.equal(S.raid.party.some((u, k) => k !== S.raid.battle.lead && u.hp < before[k]), heard.at(-1) === 'tolls', 'and it does what it said');
    }
    assert.deepEqual(heard, type === 'rope' ? ['listens', 'tolls'] : ['tolls', 'tolls']);
  }
});

test('the bag heals whoever still stands, each time a crown breaks', () => {
  for (const type of ['bag', 'rope']) {
    const S = choose(chair(), type); upTo(S, 3); const p = S.raid.party, B = S.raid.battle; p.forEach((u, k) => { u.hp = k === 3 ? 0 : Math.round(u.max / 2); }); Object.assign(B.enemy, { hp: 1, spd: 0, hold: false }); B.enemy.st.dodge = 0; B.intent = 'none';
    const { ev } = ok(S, { type: 'move', id: 'strike' }); assert.equal(S.raid.battle.enemy.crown, 2);
    p.forEach((u, k) => { const share = u.hp / u.max; if (k === 3) assert.equal(u.hp, 0, 'nobody gets up from it'); else assert.ok(Math.abs(share - (type === 'bag' ? .65 : .5)) < .02, `${type}: ${share}`); }); assert.equal(ev.some(e => /bandage/.test(e.s || '')), type === 'bag');
  }
});

test('whoever is halfway through the two old rooms of the Last Gate can go on', () => {
  for (const idx of [0, 1]) {
    const S = chair(); Object.assign(S.raid, { rooms: 2, idx, doors: [0, 1].map(k => ({ type: 'elite', sp: ['crow', 'boar'][k], lv: S.raid.lv - 2 })) }); const V = validSave(JSON.parse(JSON.stringify(S))); assert.ok(V); assert.match(words(R.raidView(V)), /elite/i);
    ok(V, { type: 'door', k: 0 }); win(V); for (let n = 0; n < 4 && V.raid.phase === 'doors'; n++) { words(R.raidView(V)); ok(V, { type: 'door', k: 0 }); } while (V.story.at) read(V); assert.equal(V.raid.battle.enemy.crown, 3);
  }
});

/* ---------- what the story teaches the other gates ---------- */

const AFTER = { brace: 'warden', toll: 'bell', turn: 'understudy', tally: 'tally' };
test('what a gate of the story taught you comes back in others, and never before', () => {
  const roll = shut => { const S = strong(5), n = {}; S.story.shut = shut; const t = near(S); for (let k = 0; k < 1500; k++) { t.gate = null; W.openGate(S, t, 20); n[t.gate.twist || 'plain'] = (n[t.gate.twist || 'plain'] || 0) + 1; } return n; };
  const none = roll([]); for (const k in AFTER) { assert.ok(TWISTS[k], k); assert.ok(!none[k], `${k} before its time`); }
  for (const k in AFTER) { const n = roll([AFTER[k]]); assert.ok(n[k] > 60, `${k}: ${n[k]}`); for (const o in AFTER) if (o !== k) assert.ok(!n[o]); }
  const all = roll(Object.keys(GATES)); assert.ok(none.plain > 1500 * .55 && none.plain < 1500 * .65, `${none.plain}`); assert.ok(all.plain > 1500 * .35 && all.plain < 1500 * .45, `${all.plain}`); for (const k in TWISTS) assert.ok(TWISTS[k].rare ? !all[k] : all[k] > 40, `${k} comes ${all[k]} times`);
});

test('such a gate says what its boss does, and its boss does it', () => {
  for (const k in AFTER) {
    const S = strong(7); S.story.shut = Object.values(AFTER); const t = near(S); t.gate = null; W.openGate(S, t, 20, 'boar', 9); t.gate.twist = k; assert.ok(words(U.panel(S, t.i)).includes(`${TWISTS[k].name}. ${TWISTS[k].text}`)); ok(S, { type: 'gate', i: t.i }); assert.ok(log(S).startsWith(`${TWISTS[k].name}. ${TWISTS[k].text}`));
    while (S.raid.idx < S.raid.rooms) { ok(S, { type: 'door', k: 0 }); assert.ok(!S.raid.battle?.enemy.trick, 'only the one at the end has learned it'); win(S); onward(S); } ok(S, { type: 'door', k: 0 }); const e = S.raid.battle.enemy; assert.equal(e.kind, 'boss'); assert.equal(e.trick, k); assert.match(R.raidView(S), /class="trick"/);
    if (k === 'turn') for (let n = 0; n < 4; n++) { S.raid.battle.enemy.hp = S.raid.battle.enemy.max; for (const u of S.raid.party) u.hp = u.max; ok(S, { type: 'move', id: 'guard' }); } if (k === 'turn') assert.notEqual(S.raid.battle.enemy.sp, 'boar', 'it has turned');
    const had = { ...S.raid.loot }, lv = S.raid.battle.enemy.lv; win(S); assert.equal(S.raid.bind.sp, 'boar', 'what gets up is what stood in the gate'); if (/Double loot/.test(TWISTS[k].text)) assert.equal(S.raid.loot.gold, 2 * (had.gold + Math.round((6 + lv * .9) * 3))); if (/3 stars/.test(TWISTS[k].text)) assert.ok(S.raid.bind.mettle >= 3); if (/Triple essence/.test(TWISTS[k].text)) assert.equal(S.raid.loot.ess, 3 * (had.ess + Math.round((2 + lv * .3) * 3)));
  }
});

test('and the word for how dangerous it is takes that into account', () => {
  const S = strong(7); S.story.shut = Object.values(AFTER); const t = near(S), word = (lv, twist) => { t.gate = null; W.openGate(S, t, lv, 'boar', 9); if (twist) t.gate.twist = twist; else delete t.gate.twist; return /<b class="small [a-z]+">([^<]+)<\/b>/.exec(U.panel(S, t.i))[1]; };
  let lv = 66; while (word(lv) !== 'Even fight') lv--; for (const k in AFTER) assert.equal(word(lv, k), 'Hard', k);
});

test('nothing said at a door is too long for its place, or written the wrong way', () => {
  const all = [...Object.values(DOORS).flatMap(x => Array.isArray(x) ? x : Object.values(x)).flat(Infinity), ...Object.values(GATES).flatMap(g => g.doors)].map(x => typeof x === 'function' ? [x(true), x(false)] : x).flat(); assert.ok(all.length > 60, `${all.length}`);
  for (const s of all) { assert.ok(s.length <= 98, `${s.length}: ${s}`); assert.doesNotMatch(s, /undefined|null|[—–<>&·→]/, s); assert.match(s, /[.?!]$/, s); } assert.equal(new Set(all).size, all.length, 'and nothing is said twice');
});
