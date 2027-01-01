// What the game remembers: names, what each shadow has done, what your own shadow says in the morning, where you were, and older campaigns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act, encodeSave, decodeSave, validSave } from '../js/game.js';
import { SCENES, WHISPERS, GATES, WHO } from '../js/script.js';
import { EVENTS } from '../js/events.js';
import * as Y from '../js/story.js';
import { shadowName, kindName } from '../js/battle.js';
import { newGame, read, sweep, staged, gateOf, onward } from './stage.mjs';
import { playDay, listen } from './bot.mjs';
import { U, R, words, buttons } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const no = (S, a) => { const was = JSON.stringify(S), r = act(S, a); assert.ok(r.err, `${JSON.stringify(a)} should be refused`); assert.equal(JSON.stringify(S), was); return r.err; };
const add = (S, sp, o = {}) => { const sh = { id: S.nextId++, sp, form: 0, lv: 5, xp: 0, mettle: 1, ...o }; S.shadows.push(sh); return sh; };
const sheet = (S, id) => words(U.sheet(S, { type: 'shadow', id }, {}));

test('a shadow can be named, renamed, and given its old name back', () => {
  const S = newGame(1), sh = add(S, 'golem'); S.party = [sh.id];
  for (const [typed, name] of [['  Wren ', 'Wren'], ['<b>Ash</b>', 'b Ash b'], ['Köda-lee', 'Köda-lee'], ['A very long name indeed', 'A very long na'], ['"&x', 'x'], ["O'Neil", "O'Neil"], ['灯', '灯'], ['Wren \u2764\ufe0f', 'Wren'], ['W\u200bre\u00adn \u2694\ufe0f', 'Wren']]) {
    ok(S, { type: 'name', id: sh.id, s: typed }); assert.equal(shadowName(sh), name); const T = decodeSave(encodeSave(S)); assert.equal(T?.shadows[0].name, name, 'a save code carries it');
    for (const html of [U.shadowsView(S), U.sheet(S, { type: 'shadow', id: sh.id }, {}), U.sheet(S, { type: 'release', id: sh.id }, {}), U.sheet(S, { type: 'guard', i: S.map.find(t => t.hall).i }, {})]) assert.ok(words(html).includes(name) && !html.includes('<b>Ash'), name);
  }
  for (const none of ['', '   ', '!!!', '\u3164', '\u2764\ufe0f', null, undefined, {}]) { sh.name = 'Wren'; ok(S, { type: 'name', id: sh.id, s: none && typeof none === 'object' ? '' : none }); assert.equal(shadowName(sh), kindName(sh)); assert.ok(!('name' in sh)); }
  no(S, { type: 'name', id: 999, s: 'Wren' }); ok(S, { type: 'name', id: sh.id, s: 'Wren' }); const t = S.map.find(t => t.gate?.first); ok(S, { type: 'gate', i: t.i }); assert.equal(S.raid.party[1].name, 'Wren'); no(S, { type: 'name', id: sh.id, s: 'Ash' });
});

test('a shadow keeps a record of what it has done', () => {
  const S = newGame(2), t = S.map.find(t => t.gate?.first), day = S.day; ok(S, { type: 'gate', i: t.i }); sweep(S, true); while (S.story.at) read(S, { shadow: 'Wren' }); const sh = S.shadows[0]; assert.ok(sheet(S, sh.id).includes(`Raised on day ${day} at ${t.name}.`), sheet(S, sh.id)); ok(S, { type: 'finish' });
  const u = S.map.find(t => t.gate?.first); ok(S, { type: 'gate', i: u.i }); let kills = 0; const count = () => { kills++; }; for (let n = 0; n < 30 && S.raid.phase !== 'bind'; n++) { const B = S.raid.battle; if (S.raid.phase === 'loot') { onward(S); continue; } if (S.raid.phase === 'doors') { ok(S, { type: 'door', k: 0 }); continue; } B.enemy.hp = 1; B.enemy.spd = 0; B.intent = 'none'; const ev = ok(S, { type: 'move', id: 'strike' }).ev; if (ev.some(e => e.t === 'down' && e.side === 'e')) count(); }
  assert.deepEqual([sh.deeds.kills, sh.deeds.bosses], [kills, 1]); ok(S, { type: 'leave' }); onward(S); ok(S, { type: 'finish' }); assert.match(sheet(S, sh.id), kills > 1 ? new RegExp(`Put down ${kills}, one of them a boss`) : /Put down one, a boss/);
  S.raids = 1; const v = S.map.find(t => t.gate?.first); ok(S, { type: 'gate', i: v.i }); S.raid.doors = [{ type: 'fight', sp: 'golem', lv: 1 }]; ok(S, { type: 'door', k: 0 }); const B = S.raid.battle; B.party[1].hp = 1; B.enemy.atk = 1e5; B.enemy.hp = 1e5; B.enemy.spd = 1e5; B.intent = 'strike'; ok(S, { type: 'move', id: 'strike' }); assert.equal(sh.deeds.fell, 1); ok(S, { type: 'retreat' }); ok(S, { type: 'finish' }); assert.match(sheet(S, sh.id), /Fallen once/);
  const old = add(S, 'crow'), text = sheet(S, old.id); assert.ok(!/Raised on|Put down|Fallen|undefined|NaN/.test(text), 'nothing is made up for one that joined before records were kept'); S.map.find(t => t.gate?.first).gate.sent = [old.id];
  for (let n = 0; n < 40 && !old.deeds?.gates; n++) { S.map.find(t => t.gate).gate.sent = [old.id]; old.lv = 60; ok(S, { type: 'endDay' }); ok(S, { type: 'closeReport' }); listen(S); S.event = null; } assert.match(sheet(S, old.id), /Closed (one gate|\d+ gates) without you/);
});

test('some mornings your own shadow says something, never the same thing twice and never over somebody else', () => {
  const all = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const S = newGame(seed, 'story'), said = []; let last = -9;
    while (!S.over && S.day < 60) {
      playDay(S, seed % 2 ? 'keen' : 'casual'); const r = S.report, text = r?.say; if (!text) continue; const id = S.story.said.at(-1);
      assert.ok(!said.includes(id), `${id} twice`); assert.ok(S.day - last >= 2, 'not every morning'); last = S.day; said.push(id); all.add(id); assert.equal(Y.dueToday(S), null, 'a scene is enough for one morning'); assert.ok(text.length <= 175 && !/undefined|null|NaN|—|–/.test(text), text);
      const seen = words(U.sheet(S, { type: 'report' }, {})); assert.ok(seen.includes(text) && seen.includes(Y.nameOf(S, 'shade')), seen); assert.ok(decodeSave(encodeSave(S)), 'and it fits into a save code');
      const y = S.story; assert.ok(!y.done.includes('mirror-opens') || y.did.shade === 'kept' || (y.did.candle === 'burn' && y.done.includes('supper')), 'only while it is there to say it');
    }
    assert.ok(said.length >= 12, `only ${said.length} in campaign ${seed}`);
  }
  assert.ok(all.size >= 20, `${all.size} of ${WHISPERS.length} are ever heard`);
});

test('what your shadow says changes nothing else about the day', () => {
  const S = newGame(3); ok(S, { type: 'endDay' }); ok(S, { type: 'closeReport' }); listen(S); S.day = 24; S.story.done.push(...SCENES.map(s => s.id).filter(id => !S.story.done.includes(id) && id !== 'end')); S.story.did.shade = 'kept'; const T = structuredClone(S); T.story.said = WHISPERS.map(w => w.id);
  ok(S, { type: 'endDay' }); ok(T, { type: 'endDay' }); assert.ok(S.report.say); assert.equal(T.report.say, undefined); assert.equal(S.seed, T.seed); assert.deepEqual(S.map, T.map);
});

test('one line says where you were, and the menu has the whole story so far', () => {
  const S = newGame(4, 'story'); let lines = 0, longest = 0;
  while (!S.over && S.day < 60) {
    playDay(S, 'keen'); if (S.over) break; const last = [...S.story.done].reverse().map(Y.sceneOf).find(s => s.gist), title = words(U.titleView(S, {})), now = Y.recap(S);
    assert.ok(now.length > 20 && now.length <= 170, `${now.length}: ${now}`); assert.ok(title.includes(now), title); assert.ok(title.includes(S.day < 49 ? `The Last Gate opens in ${50 - S.day} days.` : S.day === 49 ? 'The Last Gate opens in 1 day.' : S.day < 59 ? `${60 - S.day} more days to close the Last Gate.` : S.day === 59 ? '1 more day to close the Last Gate.' : 'Last day to close the Last Gate.'), title); assert.ok(!/undefined|NaN/.test(now)); if (last) lines++; longest = Math.max(longest, now.length);
    const waits = S.map.find(t => t.gate?.story); if (waits) assert.ok(now.includes(waits.name), `it says where the gate is: ${now}`);
  }
  assert.ok(lines > 20); const J = Y.journal(S); assert.ok(J.length >= 5); assert.deepEqual(J.map(c => c.ch), [...J.map(c => c.ch)].sort((a, b) => a - b)); const all = words(U.sheet(S, { type: 'story' }, {}));
  for (const c of J) { assert.ok(all.includes(c.name)); for (const l of c.lines) assert.ok(all.includes(l), l); } for (const who of Y.met(S)) assert.ok(all.includes(Y.nameOf(S, who)), who); assert.ok(!Y.met(newGame(5)).includes('tamsin'), 'nobody is listed before you meet them');
  const fresh = newGame(5); assert.ok(Y.recap(fresh).length > 20); const begun = structuredClone(fresh); Object.assign(begun.story, { done: [], at: { id: 'left', n: 0 } }); assert.equal(Y.recap(begun), ''); assert.match(words(U.titleView(begun, {})), /Day 1/); assert.ok(U.sheet(begun, { type: 'story' }, {}));
});

test('people of the story come by again, and never in a way that contradicts it', () => {
  const S = newGame(6); S.gold = 900; S.stats.raids = 9; const upto = id => SCENES.slice(0, SCENES.findIndex(s => s.id === id) + 1).map(s => s.id);
  const see = (id, done, did = {}) => { S.story.done = done; S.story.did = did; const e = EVENTS[id].set(S); if (!e) return null; S.event = { id, ...e }; const text = EVENTS[id].text(S, S.event); assert.ok(text.length > 40 && text.length < 175 && !/undefined|null|NaN|—|–/.test(text), text); assert.ok(words(U.homeView?.(S) || U.sheet(S, { type: 'event' }, {})).includes(text)); return text; };
  assert.equal(see('merchant', ['left']), null, 'you have not met him'); const met = see('merchant', upto('arch')); assert.ok(met); assert.equal(see('merchant', upto('supper')), null);
  const told = see('merchant', upto('understudy-shut'), { tamsin: 'told', named: true }), kept = see('merchant', upto('understudy-shut'), { tamsin: 'kept' }); assert.equal(new Set([met, told, kept]).size, 3); assert.match(told, /Osmund/); assert.doesNotMatch(kept + met, /Osmund|Tarry/, 'you do not know his name');
  const smith = see('smith', upto('clerk')); assert.ok(smith); assert.equal(see('smith', upto('kettle'), { tamsin: 'told' }), null, 'she is out looking for him'); const back = see('smith', upto('understudy-shut'), { tamsin: 'told', named: true }), alone = see('smith', upto('understudy-shut'), { tamsin: 'kept' }); assert.equal(new Set([smith, back, alone]).size, 3); assert.match(back, /Tamsin/); assert.doesNotMatch(alone, /Osmund/); assert.equal(see('smith', upto('supper')), null);
  assert.equal(see('clerk', ['left']), null); const tax = see('clerk', upto('clerk')), read = see('clerk', upto('ledger'), { ledger: 'read' }), sold = see('clerk', upto('ledger'), { ledger: 'sold' }), signed = see('clerk', upto('ledger'), { ledger: 'signed' }); assert.equal(new Set([tax, read, sold, signed]).size, 4); assert.doesNotMatch(read + signed, /\bPell (has|reads|is)/, 'he does not do that any more'); for (const [ledger, who] of [[undefined, 'pell'], ['sold', 'pell'], ['read', null], ['signed', null]]) { S.story.did.ledger = ledger; assert.equal(EVENTS.clerk.who(S), who); } assert.equal(see('clerk', upto('supper'), { ledger: 'read' }), null);
  assert.notEqual(see('dream', upto('clerk')), see('dream', upto('noon')), 'it has turned round by then'); assert.doesNotMatch(see('dagger', upto('clerk')), /dagger/i, 'there is only one dagger, and it is his');
});

const OLD = JSON.parse(readFileSync(new URL('./old-saves.json', import.meta.url), 'utf8'));
test('campaigns from before the story join it where they stand, and lose nothing', () => {
  for (const [name, was] of Object.entries(OLD)) {
    const S = validSave(structuredClone(was)), bare = structuredClone(S); assert.ok(S, name); for (const t of bare.map) if (t.gate) delete t.gate.gear; delete bare.hunter.found; delete bare.hunter.worn; if (bare.raid) { assert.equal(bare.raid.old, 1, 'a raid that was on stays as hard as it was'); delete bare.raid.old; } for (const k of ['day', 'gold', 'ess', 'seed', 'hunter', 'shadows', 'party', 'map', 'rivals', 'tech', 'raid', 'report', 'over', 'stats']) assert.deepEqual(bare[k], was[k], `${name}: ${k}`); // all but the gear there is now
    assert.equal(!!S.waiting, name !== 'fresh' && !S.over, name);
    if (S.over) { assert.equal(S.story.at, null); assert.ok(words(U.overView(S)).length > 40); assert.ok(U.titleView(S, {})); continue; }
    if (S.raid) { assert.equal(S.story.at, null, 'nobody talks into a fight'); assert.ok(R.raidView(S)); sweep(S); ok(S, { type: 'finish' }); } if (S.report) { assert.equal(S.story.at, null); ok(S, { type: 'closeReport' }); }
    assert.equal(S.story.at?.id, 'left', `${name} starts with the beginning`); const first = read(S).map(v => v.text).join(' '); assert.equal(/never told anyone/.test(first), name !== 'fresh'); if (name !== 'fresh') assert.ok(!/three small gates|stood empty/i.test(first), 'nothing it says is long past'); assert.equal(S.story.at, null, 'one thing at a time');
    const seen = []; while (!S.over && S.day < 61) { const n = S.story.done.length; playDay(S, 'keen'); seen.push(S.story.done.length - n); } assert.ok(S.over, name); if (name === 'home12') assert.ok(S.story.done.length > 25, `${name}: ${S.story.done.length} scenes`); if (S.stats.bound > was.stats.bound && was.stats.bound) assert.equal(S.story.done.filter(id => id === 'first').length, 1);
    assert.deepEqual([...new Set(S.story.done)], S.story.done, 'no scene twice');
  }
});

test('a damaged story never costs the campaign', () => {
  const S = newGame(8); staged(S, 'candles', 12); const good = JSON.stringify(S), broken = f => { const T = JSON.parse(good); f(T); const V = validSave(T); assert.ok(V, String(f)); for (let n = 0; n < 40 && V.story.at; n++) { const v = Y.view(V); assert.ok(v.text); act(V, v.ask ? { type: 'call', s: 'x' } : v.pick ? { type: 'choose', k: 0 } : { type: 'next' }); } U.titleView(V, {}); U.hud(V); return V; };
  broken(T => { T.story.at = { id: 'nobody', n: 0 }; }); broken(T => { T.story.at.n = 99; }); broken(T => { T.story.at.n = 'x'; }); broken(T => { T.story.done = null; }); broken(T => { T.story.done.push('nobody'); }); broken(T => { T.story.did = null; }); broken(T => { T.story.where = { nobody: 4 }; }); broken(T => { T.story.where = { warden: 9999 }; });
  broken(T => { T.story.shut = 'x'; }); broken(T => { T.story = 7; }); broken(T => { T.story.said = 3; }); broken(T => { delete T.story.last; }); const N = broken(T => { T.shadows = [{ id: 5, sp: 'golem', form: 0, lv: 1, xp: 0, mettle: 1, name: 'x'.repeat(99), deeds: 'no' }]; T.story.did.you = { a: 1 }; }); assert.ok(N.shadows[0].name.length <= 14); assert.ok(U.sheet(N, { type: 'shadow', id: 5 }, {}));
  const G = JSON.parse(good); G.map.find(t => t.gate).gate.story = 'nobody'; assert.equal(validSave(G)?.map.some(t => t.gate?.story), false);
});

test('a gate of the story that got lost comes back', () => {
  const S = newGame(8); staged(S, 'bell-opens', 14); read(S); for (const t of S.map) if (t.gate?.story) t.gate = null; Object.assign(S.story, { where: {}, shut: ['warden'] }); const V = validSave(JSON.parse(JSON.stringify(S))); assert.ok(V); ok(V, { type: 'endDay' }); ok(V, { type: 'closeReport' }); assert.ok(gateOf(V, 'bell')); assert.ok(!gateOf(V, 'warden'), 'but not one that is shut');
});

test('yesterday is only ever yesterday', () => {
  const S = newGame(3); ok(S, { type: 'endDay' }); ok(S, { type: 'closeReport' }); listen(S); add(S, 'golem', { id: 77 }); S.party = [77]; S.day = 2; S.story.last = 2; S.story.saw = { hurt: 77, lost: true }; assert.equal(Y.dueToday(Object.assign(structuredClone(S), { day: 3 })), 'clerk'); ok(S, { type: 'endDay' }); assert.equal(S.day, 3); assert.equal(S.report.say, undefined, 'the clerk has come'); ok(S, { type: 'closeReport' }); read(S);
  for (let n = 0; n < 40; n++) { const T = structuredClone(S); T.seed = n; T.day = 4; T.story.hush = 0; assert.doesNotMatch(Y.whisper(T) || '', /fell yesterday|been worse/); }
});

test('a story boss is no first shadow: it has its name already', () => {
  const S = newGame(4); staged(S, 'warden-opens', 7); S.story.done = S.story.done.filter(id => id !== 'first'); read(S); S.raids = 3; S.hunter.lv = 20; const near = S.map.find(t => t.gate?.first); ok(S, { type: 'gate', i: gateOf(S, 'warden').i }); sweep(S, true); assert.equal(S.shadows.length, 1); assert.equal(S.story.at?.id, 'warden-shut'); read(S); ok(S, { type: 'finish' }); assert.equal(S.story.at, null);
  while (S.story.at) read(S); ok(S, { type: 'gate', i: near.i }); sweep(S, true); assert.equal(S.story.at?.id, 'first', 'the next one asks');
});

test('what your shadow says in the morning fits what has happened', () => {
  const upto = id => SCENES.slice(0, SCENES.findIndex(s => s.id === id) + 1).map(s => s.id), long = 'Wilhelmina-Ann';
  const could = (done, did = {}, more = {}) => { const S = newGame(3); S.day = 30; S.story.done = upto(done); S.story.did = did; S.shadows = ['Lintel', 'Vesper', 'Encore', 'Remainder', long].filter(n => !more.without?.includes(n)).map((name, k) => ({ id: 50 + k, sp: 'golem', form: 2, lv: 9, xp: 0, mettle: 1, name, deeds: { kills: 30 } })); S.party = S.shadows.map(s => s.id).reverse().slice(0, 3); Object.assign(S, more.S);
    const out = []; for (let n = 0; n < 90; n++) { S.story.hush = 0; S.seed = n; S.story.saw = more.saw?.(S) || {}; const s = Y.whisper(S, more.burst); if (!s) break; assert.ok(s.length <= 175 && s.length > 10 && !/undefined|null|NaN|[—–<>&]/.test(s), s); out.push(s); } assert.equal(new Set(out).size, out.length); return out.join('\n'); };
  assert.match(could('wick', { candle: 'burn' }), /did mine/); assert.doesNotMatch(could('wick', { candle: 'out' }), /did mine/, 'yours is out'); assert.doesNotMatch(could('tally-shut', { candle: 'burn' }), /good night to/, 'nobody is left to say good night to');
  for (const [name, from] of [['Lintel', 'warden-shut'], ['Vesper', 'bell-shut'], ['Encore', 'understudy-shut'], ['Remainder', 'tally-shut']]) { assert.ok(could(from).includes(name), name); assert.ok(!could(from, {}, { without: [name] }).includes(name), `${name} is not with you`); }
  const is = {}; for (const ledger of ['read', 'sold', 'signed']) is[ledger] = could('tally-shut', { ledger }); assert.match(is.read, /square/); assert.match(is.sold, /column/); assert.match(is.signed, /\bink\b/); assert.doesNotMatch(is.sold + is.signed, /square/); assert.doesNotMatch(is.read, /\bink\b/);
  assert.match(could('clerk', {}, { saw: S => ({ hurt: 54 }) }), new RegExp(`${long} fell yesterday`)); assert.match(could('clerk', {}, { burst: true }), /got out last night/); assert.match(could('clerk', {}, { S: { day: 47 } }), /Three days\. I'm not/); assert.match(could('clerk', {}, { S: { day: 49 } }), /Tomorrow\. I'm not/);
  assert.match(could('six', { hask: 'sent' }), /got to six/); assert.doesNotMatch(could('paper', { hask: 'sent' }), /got to six/, 'she is not in the street any more'); assert.match(could('ledger', { ledger: 'sold' }), /Porters wanted/); assert.doesNotMatch(could('ledger', { ledger: 'read' }), /Porters wanted/);
  assert.match(could('kettle', { tamsin: 'kept' }), /Do you think she knew/); assert.match(could('understudy-shut', { tamsin: 'told' }), /three eggs/); assert.doesNotMatch(could('understudy-shut', { tamsin: 'kept' }), /three eggs/);
  assert.match(could('mirror-shut', { shade: 'kept' }), /under me/); assert.match(could('open', { shade: 'kept' }, { S: { day: 55 } }), /sat down again/); assert.doesNotMatch(could('open', { shade: 'kept' }, { S: { day: 51 } }), /sat down again/);
  const T = newGame(3); T.day = 30; T.story.done = upto('kettle'); T.story.did = { hask: 'sent', candle: 'out', tamsin: 'kept' }; T.shadows = []; const first = [], chat = WHISPERS.filter(w => !w.when).map(w => w.say()); for (let n = 0; n < 6; n++) { T.story.hush = 0; T.seed = n * 7 + 1; first.push(Y.whisper(T)); } for (const s of [/got to six/, /still warm/, /Do you think she knew/]) assert.ok(first.some(x => s.test(x)), `${s}: ${first}`); assert.ok(!first.slice(0, 5).some(x => chat.includes(x)), `what you did comes before small talk: ${first}`);
  const early = new Set(); for (let n = 0; n < 40; n++) { const E = newGame(3); E.day = 4; E.seed = n; E.shadows = [{ id: 50, sp: 'golem', form: 0, lv: 2, xp: 0, mettle: 1, name: 'Ash' }]; E.party = [50]; early.add(Y.whisper(E)); } assert.ok([...early].some(x => chat.includes(x)), 'but in the first days it is only finding its feet');
  const S = newGame(3); staged(S, 'understudy-shut', 25); read(S); S.shadows = [{ id: 50, sp: 'golem', form: 0, lv: 9, xp: 0, mettle: 1 }]; for (const day of [26, 27]) { S.day = day; assert.equal(Y.whisper(S), null, 'it asked you not to talk for a bit'); } S.day = 28; assert.ok(Y.whisper(S));
});

test('your shadow grows out of its first jokes', () => {
  const heard = (done, did = {}) => { const S = newGame(3), out = []; S.day = 40; S.story.done = SCENES.slice(0, SCENES.findIndex(s => s.id === done) + 1).map(s => s.id); S.story.did = did; for (let n = 0; n < 90; n++) { S.story.hush = 0; S.seed = n; const s = Y.whisper(S); if (!s) break; out.push(s); } return out.join('\n'); };
  const young = [/practised walking/, /tried the soup/, /You slouch/], cut = /cut me off/; for (const s of young) { assert.match(heard('call'), s); assert.doesNotMatch(heard('mirror-shut', { shade: 'kept' }), s, 'it knows what it is by then'); } assert.match(heard('call'), cut); assert.doesNotMatch(heard('mirror-shut', { shade: 'kept' }), cut, 'you have had it out with each other');
});

test('the biggest mornings are never taken up by small talk', () => {
  const at = (day, saw, seed) => { const S = newGame(3); S.day = day; S.seed = seed; S.shadows = [{ id: 50, sp: 'golem', form: 2, lv: 40, xp: 0, mettle: 1, name: 'Ash', deeds: { kills: 60 } }]; S.party = [50]; S.story.done = SCENES.filter(s => s.ch < 6).map(s => s.id); S.story.did = { hask: 'kept', shade: 'kept', called: 'Noon' }; S.story.hush = day - 1; S.story.saw = saw; return Y.whisper(S); };
  for (let seed = 0; seed < 30; seed++) { assert.match(at(50, { hurt: 50 }, seed), /^It's today\./); assert.match(at(53, { lost: true, sent: true }, seed), /it sent you home/); assert.equal(at(53, { lost: true }, seed), null, 'it spoke yesterday'); }
});

test('a campaign that joins late starts the story at its beginning', () => {
  const S = validSave(structuredClone(OLD.home12)); assert.ok(S.stats.bound > 0); assert.equal(S.story.at?.id, 'left'); assert.equal(Y.recap(S), '', 'nothing has been told yet'); assert.equal(Y.view(S).chapter, 'Left inside'); read(S);
  assert.match(Y.journal(S)[0].lines[0], /captain shut you in/); assert.match(Y.journal(S)[0].lines[1], /first shadow got up/); sweep(S); const near = S.map.find(t => t.gate && !t.gate.story && t.owner <= 0); S.raids = 2; S.hunter.lv = 40; S.shadows = S.shadows.slice(0, 1); S.party = [S.shadows[0].id]; if (near) { const r = act(S, { type: 'gate', i: near.i }); if (!r.err) { sweep(S, true); assert.notEqual(S.story.at?.id, 'first', 'it has raised others before'); } }
  const mid = Object.values(OLD).find(o => o.raid && o.stats.bound); if (mid) { const T = validSave(structuredClone(mid)); assert.equal(T.story.at, null); T.raid.phase = 'done'; T.raid.bound = T.shadows[0]?.id; ok(T, { type: 'finish' }); assert.equal(T.story.at?.id, 'left', 'the beginning comes first'); }
  const call = late => { const S = newGame(5); add(S, 'golem', { name: 'Ash' }); staged(S, 'call', 35, { late }); return read(S).map(v => v.text).join(' '); }; assert.match(call(false), /I did say/); assert.doesNotMatch(call(true), /I did say/, 'it never did');
});

test('the list of people keeps up with them', () => {
  const role = (who, done, did = {}) => { const S = newGame(3); S.story.done = SCENES.slice(0, SCENES.findIndex(s => s.id === done) + 1).map(s => s.id); S.story.did = did; const s = Y.roleOf(S, who); assert.ok(s.length > 10 && s.length <= 70 && !/undefined|null/.test(s), s); return s; };
  const ways = { shade: [['first'], ['noon'], ['mirror-shut', { shade: 'kept' }], ['mirror-shut', { shade: 'free' }], ['supper', { shade: 'free', candle: 'burn' }]], hask: [['six', { hask: 'kept' }], ['six', { hask: 'sent' }], ['paper', { hask: 'sent' }], ['tally-shut', { hask: 'sent' }]], pell: [['clerk'], ['ledger', { ledger: 'read' }], ['ledger', { ledger: 'sold' }], ['ledger', { ledger: 'signed' }], ['tally-shut', { ledger: 'signed' }]],
    maud: [['candles'], ['tally-shut']], man: [['arch'], ['understudy-shut'], ['end', { end: 'home' }]], tamsin: [['kettle', { tamsin: 'told' }], ['kettle', { tamsin: 'kept' }], ['understudy-shut', { tamsin: 'told' }]], king: [['throne'], ['end', { end: 'home' }], ['end', { end: 'seat' }], ['end', { end: 'break' }]] };
  for (const who in ways) { const said = ways[who].map(w => role(who, ...w)); assert.equal(new Set(said).size, said.length, `${who}: ${said}`); }
});
