// The end of the story: the Last Gate, who stands with you there, and how it can go.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, encodeSave, decodeSave, validSave, score } from '../js/game.js';
import { SCENES, ENDINGS, GATES } from '../js/script.js';
import { SPECIES, GEAR } from '../js/data.js';
import { muster } from '../js/raid.js';
import * as W from '../js/world.js';
import * as Y from '../js/story.js';
import { newGame, read, sweep, staged } from './stage.mjs';
import { U, R, words, buttons } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const ALL = SCENES.filter(s => s.ch < 6 || ['row', 'open'].includes(s.id)).map(s => s.id), SHUT = Object.keys(GATES); // all there is before the last evening
// A campaign that stands before the Last Gate, with these things decided.
function eve(did = {}, { done = ALL, shut = SHUT, lv = 45, seed = 1, names = 0 } = {}) {
  const S = newGame(seed); S.hunter.lv = lv; S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 2, lv, xp: 0, mettle: 3, ...(k < names ? { name: ['Wren', 'Ash', 'Moth'][k] } : {}) })); S.party = S.shadows.map(s => s.id);
  S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; Object.assign(S.story, { done: [...done], shut: [...shut], did: { ...did }, last: 50 }); S.day = 50; S.raids = 2;
  return S;
}
const fell = S => { const B = S.raid.battle; B.enemy.hp = 1; B.enemy.st.dodge = 0; B.enemy.spd = 0; B.intent = 'none'; return ok(S, { type: 'move', id: 'strike' }); };
const throne = S => { if (!S.raid) ok(S, { type: 'final' }); while (S.story.at) read(S); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); };
const last = S => { throne(S); while (S.story.at) read(S); for (let n = 0; n < 3; n++) { fell(S); if (n < 2) while (S.story.at) read(S); } };

test('the Last Gate tells its story as you go through it, and only once', () => {
  const S = eve({ hask: 'kept', named: true }), heard = []; const hear = id => { assert.equal(S.story.at?.id, id); read(S, { end: 'home' }); heard.push(id); };
  ok(S, { type: 'final' }); hear('supper'); hear('enter'); assert.equal(S.story.at, null); assert.equal(S.raid.phase, 'doors');
  const lost = structuredClone(S); throne(lost); while (lost.story.at) read(lost); ok(lost, { type: 'retreat' }); ok(lost, { type: 'finish' }); lost.raids = 1; ok(lost, { type: 'final' }); assert.equal(lost.story.at, null, 'a second try goes straight in');
  S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); hear('throne'); fell(S); hear('corrie'); fell(S); hear('ebbe'); const gold = S.gold; fell(S); assert.equal(S.story.at?.id, 'end'); assert.equal(S.over, null, 'it is not over until it is told');
  const loot = S.raid.loot.gold; assert.ok(loot > 0); hear('end'); assert.equal(S.over, 'won'); assert.equal(S.raid, null); assert.equal(S.gold, gold + loot, 'and what you found is yours, once'); assert.equal(S.story.did.end, 'home'); assert.equal(S.stats.raids, 1); assert.match(act(S, { type: 'endDay' }).err, /over/);
});

test('whoever comes back to the chair is told that somebody did', () => {
  const S = eve({ named: true, shade: 'kept' }, { names: 1 }), back = T => { ok(T, { type: 'finish' }); T.raids = 1; }; throne(S); assert.equal(S.story.at?.id, 'throne'); read(S); assert.equal(S.story.at, null, 'nobody comes back the first time');
  ok(S, { type: 'retreat' }); assert.match(S.raid.note, /sits back down.* by day 60/); assert.equal(S.story.saw.sent, true); back(S); assert.match(Y.recap(S), /chair/); throne(S); assert.equal(S.story.at?.id, 'again'); const heard = read(S).map(v => v.text).join(' '); assert.match(heard, /all three crowns on/); assert.match(heard, /You came back/); assert.match(heard, /I told it you would/); assert.equal(S.story.at, null); assert.match(Y.recap(S), /went back/);
  ok(S, { type: 'retreat' }); back(S); throne(S); assert.equal(S.story.at, null, 'once');
  const T = eve({ named: true, shade: 'free', candle: 'out' }); ok(T, { type: 'final' }); while (T.story.at) read(T); ok(T, { type: 'retreat' }); assert.doesNotMatch(T.raid.note, /sits back down/, 'it has not even got up'); assert.ok(!T.story.saw.sent); back(T); throne(T); assert.equal(T.story.at?.id, 'throne'); read(T); assert.equal(T.story.at, null, 'you have not been here before');
  T.day = 60; ok(T, { type: 'retreat' }); assert.match(T.raid.note, /This time it doesn't sit back down/); back(T); throne(T); assert.doesNotMatch(read(T).map(v => v.text).join(' '), /I told it/, 'your shadow is not there');
});

test('supper is on the evening before, once everything else is told', () => {
  const S = eve({}, { done: ALL }); Object.assign(S, { day: 48, finale: null }); S.story.last = 48; ok(S, { type: 'endDay' }); ok(S, { type: 'closeReport' }); assert.equal(S.story.at?.id, 'supper'); read(S); S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; ok(S, { type: 'final' }); assert.equal(S.story.at?.id, 'enter', 'nobody eats twice');
  const late = eve({}, { done: ALL.filter(id => id !== 'row') }); ok(late, { type: 'final' }); assert.equal(late.story.at?.id, 'row', 'whoever knows about the chair hears them argue about it before it is up to them'); read(late); assert.equal(late.story.at?.id, 'supper');
  const lost = eve({}, { done: ['left', 'open'], shut: [] }); ok(lost, { type: 'final' }); assert.equal(lost.story.at?.id, 'supper', 'and nobody else does'); const text = read(lost).map(v => v.text).join(' '); assert.match(text, /I'm Maud/); assert.doesNotMatch(text, /another one/);
  assert.match(text, /Osmund Tarry/, 'whoever never met his daughter hears of him from Maud'); assert.equal(lost.story.did.named, true); for (const tamsin of ['told', 'kept']) { const met = eve({ tamsin }, { done: ALL }); ok(met, { type: 'final' }); assert.doesNotMatch(read(met).map(v => v.text).join(' '), /came out without his shadow/); assert.equal(!!met.story.did.named, tamsin === 'told'); }
});

test('whoever looked into the Last Gate too early can still learn his name', () => {
  const tell = done => { const S = newGame(2); staged(S, 'tally-shut', 51, { tamsin: 'kept', ledger: 'signed' }); if (done) S.story.done.push('supper'); return [read(S).map(v => v.text).join(' '), !!S.story.did.named]; };
  const [late, knows] = tell(true); assert.match(late, /Tarry, Osmund/); assert.ok(knows); const [early, not] = tell(false); assert.doesNotMatch(early, /Tarry/, 'at supper, if there still is one'); assert.ok(!not);
});

test('trust is promised to those who can give it, and there is something else when nobody can', () => {
  for (const [id, k, n] of [['bag', 1, 4], ['ledger', 0, 8]]) {
    const at = stance => { const S = newGame(3); staged(S, id, 30); S.rivals.forEach((r, i) => { r.stance = stance[i]; r.rel = 0; }); while (!Y.view(S).pick) ok(S, { type: 'next' }); return S; };
    const some = at(['war', 'peace', 'peace']); assert.match(Y.view(some).pick[k].note, new RegExp(`^\\+${n} trust with every guild you are not at war with\\.`)); ok(some, { type: 'choose', k }); assert.deepEqual(some.rivals.map(r => r.rel), [0, n, n]);
    const none = at(['war', 'gone', 'war']), had = none.hunter.points; assert.match(Y.view(none).pick[k].note, /^\+1 stat point\./); ok(none, { type: 'choose', k }); assert.equal(none.hunter.points, had + 1);
    assert.doesNotMatch(Y.view(at(['peace', 'peace', 'gone'])).pick[k].note, /war/);
  }
});

test('a story lost at the throne still has its end', () => {
  const S = eve({ named: true }); last(S); assert.equal(S.raid.phase, 'throne'); for (const f of [T => { T.story.at = null; }, T => { delete T.story; }, T => { T.story = 7; }]) { const T = JSON.parse(JSON.stringify(S)); f(T); const V = validSave(T); assert.ok(V); assert.equal(V.story.at?.id, 'end'); read(V, { end: 'break' }); assert.equal(V.over, 'won'); }
});

test('every ending can be reached, and calling him home takes his name', () => {
  for (const end of ['home', 'break', 'seat']) for (const named of [true, false]) {
    const S = eve({ named, tamsin: named ? 'told' : 'kept', shade: named ? 'kept' : 'free', candle: named ? 'burn' : 'out' }, { names: named ? 2 : 0 }); last(S); assert.equal(S.story.at?.id, 'end');
    while (!Y.view(S).pick) ok(S, { type: 'next' }); const can = Y.view(S).pick, k = can.findIndex(o => o.is === end); assert.equal(can[k].off, end === 'home' && !named);
    if (can[k].off) { const was = JSON.stringify(S); assert.match(act(S, { type: 'choose', k }).err, /never learned/); assert.equal(JSON.stringify(S), was); continue; }
    const T = decodeSave(encodeSave(S)); assert.ok(T, 'even here the phone can be put down'); for (const X of [S, T]) { ok(X, { type: 'choose', k }); read(X); assert.equal(X.over, 'won'); assert.equal(X.story.did.end, end); }
    assert.equal(JSON.stringify(S), JSON.stringify(T)); const see = words(U.overView(S)); assert.ok(see.includes(ENDINGS[end].name) && see.includes(ENDINGS[end].text), see);
  }
  const S = eve(); S.day = 60; ok(S, { type: 'endDay' }); assert.equal(S.over, 'lost'); assert.ok(words(U.overView(S)).includes(ENDINGS.lost.name)); S.finale.tries = 2; const fought = words(U.overView(S, { endings: ['lost'] })); assert.ok(!fought.includes(ENDINGS.lost.text), 'somebody did go in'); assert.ok(fought.includes(ENDINGS.lost.beaten.text)); assert.match(fought, /1 of 4/); assert.equal(fought.split(ENDINGS.lost.name).length, 3, `it has one name, in the title and in the list: ${fought}`);
});

test('what you decided stands with you at the Last Gate, for exactly as much as you are told', () => {
  const see = (did, o) => { const S = eve(did, o), text = words(U.sheet(S, { type: 'last' }, {})); ok(S, { type: 'final' }); const p = S.raid.party[1]; throne(S); return { hp: p.max, atk: p.atk, king: S.raid.battle.enemy.max, text }; }, plain = see({});
  const more = (a, b) => Math.round((a / b - 1) * 100), S0 = eve({}), land = Math.round(muster(S0).land * 100); assert.ok(plain.text.includes(`${land}%`));
  for (const [did, o, who, hp, atk, king] of [
    [{ hask: 'kept' }, {}, /Hask/, 6, 0, 0], [{ hask: 'sent' }, {}, /Hask/, 6, 0, 0], [{ hask: 'sent' }, { shut: SHUT.filter(k => k !== 'tally') }, null, 0, 0, 0], [{ tamsin: 'told' }, {}, /Tamsin/, 0, 6, 0], [{ tamsin: 'kept' }, {}, null, 0, 0, 0],
    [{ ledger: 'read' }, {}, /212/, 0, 0, -8], [{ ledger: 'sold' }, {}, null, 0, 0, 0], [{ ledger: 'signed' }, {}, null, 0, 0, 0], [{ ledger: 'read' }, { shut: SHUT.filter(k => k !== 'tally') }, null, 0, 0, 0], [{}, { names: 2 }, /Wren and Ash/, 2, 0, 0],
  ]) {
    const got = see(did, o), why = JSON.stringify([did, o]); assert.deepEqual([more(got.hp, plain.hp), more(got.atk, plain.atk), more(got.king, plain.king)], [hp, atk, king], why);
    if (who) { assert.match(got.text, who, why); assert.ok(got.text.includes(`${Math.abs(hp || atk || king)}%`), `${why}: ${got.text}`); } else assert.equal(got.text, plain.text, why);
  }
  const S = eve(); S.rivals[0].stance = 'ally'; assert.match(words(U.sheet(S, { type: 'last' }, {})), /10%/);
});

test('Hask on a wall makes every region harder to take', () => {
  const S = newGame(2), t = S.map.find(t => t.owner === 0), was = W.defence(S, t); S.story.did.hask = 'sent'; assert.equal(W.defence(S, t), was); S.story.did.hask = 'kept'; assert.equal(W.defence(S, t), was + 4);
});

test('a shadow that stays takes one blow for you in every raid', () => {
  const fall = (did, supper = true) => { const S = eve(did, { done: supper ? [...ALL, 'supper', 'enter'] : ALL }); S.raids = 9; const hit = () => { const B = S.raid.battle; B.lead = 0; B.party[0].hp = 1; B.party[0].st.dodge = 0; B.enemy.hp = B.enemy.max = 1e6; B.enemy.atk = 1e5; B.enemy.st.stun = 0; B.intent = 'strike'; return ok(S, { type: 'move', id: 'elem' }).ev; };
    const t = S.map.find(t => t.gate?.first); Object.assign(t.gate, { first: false, lv: 30, twist: null }); const go = () => { ok(S, { type: 'gate', i: t.i }); S.raid.doors = [{ type: 'fight', sp: 'golem', lv: 30 }]; ok(S, { type: 'door', k: 0 }); }; go(); const ev = hit(); return { S, ev, hit, go }; };
  for (const [did, supper, stays] of [[{ shade: 'kept', called: 'Noon' }, true, true], [{ shade: 'kept' }, false, true], [{ shade: 'free', candle: 'burn' }, true, true], [{ shade: 'free', candle: 'burn' }, false, false], [{ shade: 'free', candle: 'out' }, true, false], [{}, true, false]]) {
    const { S, ev, hit, go } = fall(did, supper), why = JSON.stringify([did, supper]); assert.equal(S.raid.phase, stays ? 'battle' : 'done', why); if (!stays) continue;
    assert.ok(S.raid.party[0].hp > 0); assert.ok(ev.some(e => e.t === 'text' && e.s.includes(did.called || 'Your shadow')), why); S.raid.battle.party[0].cd = {}; hit(); assert.equal(S.raid.phase, 'done', `${why}: only once`); ok(S, { type: 'finish' }); go(); hit(); assert.equal(S.raid.phase, 'battle', `${why}: and again in the next raid`);
  }
});

test('a decision gives exactly what its button says', () => {
  for (const s of SCENES) for (let k = 0; k < 3; k++) {
    const S = newGame(3); Object.assign(S, { day: s.day || 40, gold: 500, ess: 500 }); const near = S.map.find(t => t.gate?.first); near.gate.first = false; S.story.did = { named: true }; S.story.done = SCENES.slice(0, SCENES.indexOf(s)).map(x => x.id); Y.begin(S, s.id); while (S.story.at && !Y.view(S).pick) ok(S, Y.view(S).ask ? { type: 'call', s: null } : { type: 'skip' }); if (!S.story.at) break; const o = Y.view(S).pick[k]; if (!o) break;
    const now = () => ({ gold: S.gold, essence: S.ess, Will: S.hunter.wil, Strength: S.hunter.str, 'stat points': S.hunter.points, Blade: S.hunter.gear.blade, days: near.gate.days, raids: S.raids, trust: S.rivals.map(r => r.rel) }), was = now(), said = o.note; ok(S, { type: 'choose', k }); const is = now();
    for (const key of ['gold', 'essence', 'Will', 'Strength', 'stat points']) { const m = new RegExp(`([+−])(\\d+) ${key}`).exec(said); assert.equal(is[key] - was[key], m ? (m[1] === '+' ? 1 : -1) * +m[2] : 0, `${s.id}, ${o.label}: ${said}`); }
    const open = /gates in reach burst (\d+) days later/i.exec(said), more = /\+(\d) raid/.exec(said); assert.deepEqual([is.days - was.days, is.raids - was.raids], [open ? +open[1] : 0, more ? +more[1] : 0], said); const blade = /\+(\d+)% to your attack/.exec(said); assert.equal((is.Blade - was.Blade) * GEAR.blade.per, blade ? +blade[1] : 0, said); const trust = /\+(\d+) trust with every guild/.exec(said); is.trust.forEach((n, i) => assert.ok(Math.abs(n - was.trust[i] - (trust ? +trust[1] : 0)) < 0.01, said));
    assert.ok(said.length > 3 && !/undefined|NaN/.test(said), `${s.id}, ${o.label} says nothing about what it does`);
  }
});

test('every ending keeps what its button promised', () => {
  const tell = (end, did = {}, o = {}) => { const S = eve({ hask: 'kept', shade: 'kept', called: 'Noon', named: true, candle: 'burn', ...did }, { done: [...ALL, 'supper'], names: 2, ...o }); last(S); while (!Y.view(S).pick) ok(S, { type: 'next' }); const note = Y.view(S).pick.find(o => o.is === end).note; return { note, text: read(S, { end }).map(v => v.text).join(' ') }; };
  const home = tell('home'); assert.match(home.note, /Small gates will still open/); assert.match(home.text, /You have 4\b/, 'your own and the three you raised'); assert.match(home.text, /Hask counts everybody through/); assert.match(tell('home', { hask: 'sent' }, { shut: SHUT.filter(k => k !== 'tally'), done: ALL.filter(id => id !== 'tally-shut') }).text, /You count everybody through/);
  const broken = tell('break'); assert.match(broken.note, /no shadows/); assert.match(broken.text, /Wren and Ash wait/); assert.match(broken.text, /only me/); assert.doesNotMatch(tell('break', { shade: 'free', candle: 'out' }).text, /only me/); assert.match(tell('break', {}, { names: 0 }).text, /never gave them names/);
  const seat = tell('seat'); assert.match(seat.note, /You don't go home/); assert.match(seat.text, /The porter will do/); assert.match(seat.text, /leaves yours/);
  for (const [tamsin, there, gone] of [['told', /On the step at Duskhall an old man looks down/, /Osmund comes indoors/], ['kept', /Under the arch an old man looks down/, /He left the tray/]]) { assert.match(tell('seat', { tamsin }).text, there); assert.match(tell('break', { tamsin }).text, gone); }
  assert.match(tell('home', { ledger: 'sold' }).text, /another box of candles/, 'he goes on'); assert.doesNotMatch(tell('home', { ledger: 'read' }).text, /another box of candles/);
});

test('whoever has seen the end can look back over all of it', () => {
  const S = eve({ named: true, hask: 'kept' }); last(S); read(S, { end: 'home' }); assert.equal(S.over, 'won'); const b = buttons(U.overView(S, {})).find(b => b.a?.type === 'story'); assert.ok(b, 'there is a button for it'); const all = words(U.sheet(S, b.a, {})); for (const c of Y.journal(S)) for (const l of c.lines) assert.ok(all.includes(l), l); assert.match(all, /You said his name/);
});

test('whoever has seen the end can go back to the chair and choose again', () => {
  const S = eve({ named: true, hask: 'kept' }, { names: 1 }); last(S); read(S, { end: 'home' }); assert.equal(S.over, 'won'); const was = { gold: S.gold, raids: S.stats.raids, points: score(S), day: S.day };
  const back = X => buttons(U.overView(X, { endings: ['home'] })).find(b => b.a?.type === 'back'); assert.match(back(S).says, /^Go back to the chair/); ok(S, back(S).a); assert.equal(S.over, null); assert.equal(S.story.at?.id, 'end'); assert.equal(S.story.did.end, undefined); assert.ok(!Y.journal(S).some(c => c.lines.some(l => /came back for it/.test(l))), 'it has not happened any more'); assert.match(Y.recap(S), /chair/);
  const T = decodeSave(encodeSave(S)); assert.ok(T, 'the phone can be put down here too'); assert.equal(JSON.stringify(T), JSON.stringify(S));
  for (const [X, end] of [[S, 'break'], [T, 'seat'], [S, 'home']]) { if (X.over) ok(X, { type: 'back' }); const seen = read(X, { end }); assert.ok(seen.length > 5); assert.equal(X.over, 'won'); assert.equal(X.story.did.end, end); assert.deepEqual({ gold: X.gold, raids: X.stats.raids, points: score(X), day: X.day }, was, 'nothing is paid or counted twice'); assert.ok(words(U.overView(X)).includes(ENDINGS[end].name)); assert.match(act(X, { type: 'endDay' }).err, /over/); }
  const old = eve(); old.over = 'won'; delete old.story; const V = validSave(JSON.parse(JSON.stringify(old))); ok(V, { type: 'back' }); read(V, { end: 'break' }); assert.equal(V.over, 'won', 'also in a campaign that was finished before there was a story'); assert.ok(act(newGame(5), { type: 'back' }).err, 'there is nothing to go back to yet');
});

test('whoever ran out of days can have the last one again', () => {
  const S = eve({ hask: 'kept' }); S.day = S.story.last = 60; S.tech.done = ['medics', 'march']; ok(S, { type: 'endDay' }); assert.equal(S.over, 'lost'); const b = buttons(U.overView(S, {})).find(b => b.a?.type === 'back'); assert.match(b.says, /^Go back to day 60/); assert.doesNotMatch(b.says, /chair/);
  ok(S, b.a); assert.equal(S.over, null); assert.equal(S.day, 60); assert.equal(S.raids, 3); assert.equal(S.report, null); assert.equal(S.event, null); assert.equal(S.story.at, null); ok(S, { type: 'final' }); while (S.story.at) read(S); assert.equal(S.raid.kind, 'final'); ok(S, { type: 'retreat' }); ok(S, { type: 'finish' }); ok(S, { type: 'endDay' }); assert.equal(S.over, 'lost', 'and it can be lost again');
});

test('nobody enters the Last Gate by one tap: first you see what waits and who is with you', () => {
  const S = eve({ hask: 'kept' }), at = () => buttons(U.panel(S, S.finale.tile)); S.raids = 1;
  assert.ok(words(U.panel(S, S.finale.tile)).includes('The Last Gate')); assert.ok(!at().some(b => b.a?.type === 'final')); assert.ok(at().some(b => b.a?.ui === 'sheet' && b.a.type === 'last' && !b.off));
  const go = () => buttons(U.sheet(S, { type: 'last' }, {})).find(b => b.a?.type === 'final'); assert.equal(go().off, false); S.raids = 0; assert.equal(go().off, true); assert.ok(at().some(b => b.a?.type === 'last' && !b.off), 'looking is free');
  S.raids = 1; ok(S, { type: 'final' }); assert.equal(U.sheet(S, { type: 'last' }, {}), ''); const T = newGame(4); assert.ok(!buttons(U.sheet(T, { type: 'last' }, {})).some(b => b.a?.type === 'final'), 'before it opens there is only something to read'); assert.match(act(T, { type: 'final' }).err, /./);
});
