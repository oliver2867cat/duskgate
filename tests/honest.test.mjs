// The screen keeps its word: what it says is what happens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, techCost } from '../js/game.js';
import { newGame, read, onward } from './stage.mjs';
import { SPECIES, SKILLS, TWISTS, TECH, LAST_DAY } from '../js/data.js';
import { enemyUnit, hunterUnit, shadowUnit, hunterStats, shadowStats, startBattle, xpNeed, expected, moveOf } from '../js/battle.js';
import { muster } from '../js/raid.js';
import { EVENTS, optionsOf, describe } from '../js/events.js';
import * as W from '../js/world.js';
import { U, R, words, buttons } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const add = (S, sp, lv, form = 0, party = true) => { const sh = { id: S.nextId++, sp, form, lv, xp: 0, mettle: 1 }; S.shadows.push(sh); if (party) S.party.push(sh.id); return sh; };
// A fight that is already under way, against as many foes as are named.
const arena = (S, foes, lv, kind = 'boss', twist = null) => {
  S.raid = { kind: 'gate', i: S.map.find(t => t.hall).i, idx: 1, rooms: 1, lv, sp: foes[0], rank: 0, twist, loot: { gold: 0, ess: 0, ins: 0 }, phase: 'battle', mana: 9, lead: 1, party: [hunterUnit(S), ...S.party.map(id => shadowUnit(S, S.shadows.find(s => s.id === id)))], title: 'Test gate' };
  return S.raid.battle = startBattle(S, S.raid.party, 1, foes.map(sp => enemyUnit(S, sp, 1, lv, kind)), 9);
};

test('land goes on helping at the Last Gate after somebody gains a level', () => {
  const S = newGame(1); S.hunter.lv = 50; for (const sp of ['golem', 'crow', 'angler']) add(S, sp, 50, 2);
  for (const t of S.map.filter(t => t.land && !t.hall).slice(0, 14)) { t.owner = 0; t.gate = null; }
  S.finale = { tile: S.map.find(t => t.land && t.owner === -1).i, tries: 0 };
  ok(S, { type: 'final' }); while (S.story.at) read(S); const land = 1 + muster(S).land; assert.ok(land > 1.15);
  const backed = when => { for (const u of S.raid.party) { const s = u.ref === 'hunter' ? hunterStats(S) : shadowStats(S, S.shadows.find(s => s.id === u.ref)); assert.equal(u.max, Math.round(s.hp * land), `${u.name}, health ${when}`); assert.ok(Math.abs(u.atk / (s.atk * land) - 1) < 1e-9, `${u.name}, attack ${when}`); } };
  backed('on the way in');
  for (const who of [S.hunter, ...S.shadows]) who.xp = xpNeed(who.lv) - 1;
  for (let n = 0; n < 9 && S.raid.phase === 'doors'; n++) ok(S, { type: 'door', k: 0 }); while (S.story.at) read(S); S.raid.battle.enemy.hp = 1; S.raid.battle.intent = 'none'; ok(S, { type: 'move', id: 'strike' });
  assert.deepEqual([S.hunter, ...S.shadows].map(w => w.lv), [51, 51, 51, 51]); backed('after a level');
});

test('when fire finishes a foe, the one behind it does not cost you a move', () => {
  for (const mine of ['golem', 'bat']) { // slower and faster than the foe
    const S = newGame(2); add(S, mine, 20); const B = arena(S, ['candle', 'candle'], 20);
    B.enemy.hp = 1; B.enemy.st.burn = 2; B.enemy.st.burnDmg = 50; B.intent = 'none';
    ok(S, { type: 'move', id: 'guard' }); assert.equal(B.queue.length, 0); assert.equal(B.enemy.hp, B.enemy.max, 'the second foe has stepped up');
    B.intent = 'strike'; const did = ok(S, { type: 'move', id: 'strike' }).ev.filter(e => e.t === 'use').map(e => e.side);
    assert.deepEqual(did.sort(), ['e', 'p'], `with a ${mine}, both should move`);
  }
});

test('the number on a move is what it does, also when the foe is guarding', () => {
  for (const [mine, foe] of [['golem', 'bat'], ['bat', 'golem'], ['crow', 'spider']]) for (const id of ['strike', 'elem', 'sig']) {
    const S = newGame(3); add(S, mine, 20, 1); const B = arena(S, [foe], 20); B.enemy.hp = B.enemy.max = 1e6; B.intent = 'guard';
    const b = buttons(R.raidView(S)).find(b => b.a?.type === 'move' && b.a.id === id), said = +/ (\d+) /.exec(b.says)[1], hits = [];
    for (let seed = 0; seed < 400; seed++) { const T = structuredClone(S); T.seed = seed * 7919; const h = ok(T, { type: 'move', id }).ev.filter(e => e.t === 'hit' && e.side === 'p'); if (h.every(e => !e.crit)) hits.push(h.reduce((n, e) => n + e.n, 0)); }
    const real = hits.reduce((a, b) => a + b, 0) / hits.length; assert.ok(Math.abs(real - said) <= 0.5 + said * 0.04, `${mine} against a guarding ${foe}, ${id}: the button says ${said}, it does ${real.toFixed(1)}`);
  }
});

test('a guarding foe takes less from everything but moves that always go first', () => {
  const lost = (mine, id, intent, stun = 0) => { const S = newGame(4); add(S, mine, 20, 1); const B = arena(S, ['golem'], 20); B.enemy.hp = B.enemy.max = 1e6; B.intent = intent; B.enemy.st.stun = stun; ok(S, { type: 'move', id }); return 1e6 - B.enemy.hp; };
  for (const mine of ['bat', 'kiln']) { const k = lost(mine, 'strike', 'guard') / lost(mine, 'strike', 'none'); assert.ok(k > 0.3 && k < 0.5, `${mine}: ${k}`); }
  assert.ok(lost('bat', 'sig', 'guard') > lost('bat', 'sig', 'none') * 0.6, 'Shard dive is quicker than a guard');
  assert.ok(lost('bat', 'strike', 'guard', 1) > lost('bat', 'strike', 'none') * 0.8, 'a stunned foe cannot guard');
});

test('in the dark, the numbers do not give a guard away', () => {
  const S = newGame(5); add(S, 'golem', 20, 1); const B = arena(S, ['bat'], 20, 'boss', 'dark'), seen = i => { B.intent = i; return words(R.raidView(S)); };
  assert.equal(seen('guard'), seen('strike'));
});

test('the end of a raid speaks of that end, not of the room before it', () => {
  const old = 'A clear spring. The party heals 40% and your mana is full.';
  const end = win => { const S = newGame(6); add(S, 'golem', 20); const B = arena(S, ['bat'], 20); S.raid.note = old; B.intent = 'none'; if (win) B.enemy.hp = 1; else S.raid.party.forEach(u => { u.hp = u.ref === 'hunter' ? 1 : 0; }), B.lead = 0, B.enemy.spd = 999, B.intent = 'strike'; ok(S, { type: 'move', id: 'strike' }); return onward(S); };
  const won = end(true); assert.equal(won.raid.phase, 'bind'); ok(won, { type: 'bind' }); while (won.raid.phase === 'bind') ok(won, { type: 'bind' }); assert.ok(words(R.raidView(won)).includes(SPECIES.bat.lore), words(R.raidView(won)));
  const lost = end(false), said = words(R.raidView(lost)); assert.equal(lost.raid.won, false); assert.ok(said.includes('You keep half') && !said.includes('spring'), said);
  assert.ok(!/morning/.test(said), 'nobody has to wait for morning'); ok(lost, { type: 'finish' }); assert.ok(hunterUnit(lost).hp === hunterUnit(lost).max);
});

const lit = S => (/class="pips">(.*?)<\/span>/.exec(U.hud(S))[1].match(/class="on"/g) || []).length;
test('every raid you have is on the counter', () => {
  const S = newGame(7); for (const n of [0, 1, 2, 3, 4]) { S.raids = n; assert.equal(lit(S), n); }
  S.event = { id: 'moon' }; S.raids = 2; ok(S, { type: 'answer', k: 0 }); assert.equal(lit(S), 3);
});

test('Long marches gives its raid on the day it is learned', () => {
  const night = newGame(8); night.tech.done.push('medics'); night.tech.cur = 'march'; night.tech.bank = techCost('march') - 1;
  ok(night, { type: 'endDay' }); assert.ok(night.tech.done.includes('march')); assert.equal(night.raids, 3); assert.equal(lit(night), 3); ok(night, { type: 'closeReport' }); ok(night, { type: 'endDay' }); assert.equal(night.raids, 3);
  const day = newGame(8); day.tech.done.push('medics'); day.tech.bank = 999; day.raids = 1; ok(day, { type: 'research', id: 'march' }); assert.equal(day.raids, 2);
});

test('a shadow says where it is, and leaving a post is announced', () => {
  const S = newGame(9), g = add(S, 'golem', 12, 0, false), lead = add(S, 'crow', 12), hall = S.map.find(t => t.hall), [a, b] = S.map.filter(t => t.gate?.first), post = W.landNear(S, hall.i).find(t => t !== a && t !== b && !t.gate); post.owner = 0;
  const on = (html, sh) => buttons(html).find(x => x.a?.id === sh.id)?.says ?? '', told = r => r.ev.filter(e => e.t === 'toast').map(e => e.s).join(' ');
  assert.equal(told(ok(S, { type: 'guard', i: hall.i, id: g.id })), '');
  assert.match(on(U.shadowsView(S), g), /Can evolve.*On guard|On guard.*Can evolve/); assert.match(on(U.sheet(S, { type: 'send', i: a.i }, {}), g), /On guard/); assert.match(on(U.sheet(S, { type: 'guard', i: post.i }, {}), g), /On guard/);
  assert.match(told(ok(S, { type: 'send', i: a.i, id: g.id })), /Pebblit left its post at Duskhall/); assert.match(on(U.sheet(S, { type: 'send', i: b.i }, {}), g), /Sent out/);
  assert.ok(!/Sent out/.test(on(U.sheet(S, { type: 'send', i: a.i }, {}), g)), 'the gate it is going to shows it as chosen');
  assert.match(told(ok(S, { type: 'send', i: b.i, id: g.id })), new RegExp(`Pebblit is no longer going to ${a.name}`)); assert.equal(told(ok(S, { type: 'send', i: b.i, id: g.id })), '', 'calling it back needs no message');
  ok(S, { type: 'guard', i: hall.i, id: g.id }); assert.match(told(ok(S, { type: 'guard', i: post.i, id: g.id })), /left its post at Duskhall/); assert.match(told(ok(S, { type: 'party', id: g.id })), new RegExp(`left its post at ${post.name}`));
  assert.equal(told(ok(S, { type: 'party', id: lead.id })), '');
});

test('percentages in words match the blows', () => {
  for (const lv of [6, 20, 45]) {
    const S = newGame(10), me = shadowUnit(S, { id: 1, sp: 'boar', form: 1, lv, mettle: 1 }), foe = enemyUnit(S, 'bat', 1, lv, 'boss'), hit = (a, b) => expected(S, a, b, moveOf(a, 'strike'));
    const wild = structuredClone(foe); wild.atk *= 1.25; const scent = hit(wild, me) / hit(foe, me); assert.ok(scent > 1.28 && scent < 1.4, `Blood scent ${scent}`);
    const loud = structuredClone(me); loud.st.rally = 3; const cry = hit(loud, foe) / hit(me, foe); assert.ok(cry > 1.46 && cry < 1.56, `War cry ${cry}`);
  }
  assert.match(TWISTS.frenzy.text, /a third harder/); assert.match(SKILLS.rally.text, /50% harder/);
});

test('a star is worth 5% of everything, speed too', () => {
  const S = newGame(11), sh = { id: 1, sp: 'golem', form: 1, lv: 30, mettle: 1 }, one = shadowStats(S, sh), five = shadowStats(S, { ...sh, mettle: 5 });
  for (const k of ['hp', 'atk', 'def', 'spd']) assert.ok(Math.abs(five[k] / one[k] - 1.2) < 0.01, `${k}: ${five[k] / one[k]}`);
});

test('the Last Gate names the day it has to be closed by', () => {
  const S = newGame(12); S.day = 49; ok(S, { type: 'endDay' }); const n = S.report.news[0].s; assert.match(n, /Last Gate/); assert.ok(n.includes(`day ${LAST_DAY}`) && !/ten days/.test(n), n); assert.ok(words(U.hud(S)).includes(`Last Gate: ${LAST_DAY - 50} more days`), 'the same count as in the story'); S.day = LAST_DAY; assert.ok(words(U.hud(S)).includes('Last Gate: last day'));
});

test('closing a gate on a guild\'s land earns its trust, whoever closes it', () => {
  let closed = 0;
  for (let seed = 1; seed < 40; seed++) {
    const S = newGame(seed), r = S.rivals[0], hall = S.map.find(t => t.hall), t = W.landNear(S, hall.i).find(t => t.gate?.first), was = r.rel; t.owner = r.id; for (const sp of ['golem', 'crow', 'boar']) ok(S, { type: 'send', i: t.i, id: add(S, sp, 30, 1, false).id });
    r.stance = 'pact'; ok(S, { type: 'endDay' }); if (!S.report.news.some(n => /^Your shadows closed/.test(n.s))) continue;
    closed++; assert.ok(r.rel >= was + 10, `trust ${was} -> ${r.rel}`);
  }
  assert.ok(closed > 25, `${closed} closed`);
});

test('trust just short of a limit does not read as if it were there', () => {
  const S = newGame(13), r = S.rivals[0], see = () => words(U.guildsView(S));
  r.rel = 29.6; assert.ok(!see().includes('Trust 30')); assert.ok(see().includes('Trust 29')); r.rel = 30; assert.ok(see().includes('Trust 30')); r.stance = 'pact'; r.rel = 64.9; assert.ok(see().includes('Trust 64')); r.rel = -0.5; assert.ok(!/Trust -0/.test(see()));
});

test('a region gives what its panel says, Trade roads included', () => {
  for (const roads of [false, true]) {
    const S = newGame(14); if (roads) S.tech.done.push('roads'); S.gold = 999;
    const t = S.map.find(t => t.land && t.owner === -1 && !t.gate && W.touches(S, t)), was = W.income(S), said = +/(\d+) gold/.exec(words(U.panel(S, t.i)).replace(t.name, ''))[1]; ok(S, { type: 'claim', i: t.i });
    assert.equal(W.income(S).gold - was.gold, said, `roads: ${roads}`);
  }
});

test('a skill that would do nothing cannot be pressed', () => {
  const S = newGame(2); S.hunter.lv = 40; for (const sp of ['golem', 'crow']) add(S, sp, 40, 2); S.hunter.skills = ['cut', 'rise']; const B = arena(S, ['jelly'], 40), rise = () => buttons(R.raidView(S)).find(b => b.a?.id === 'rise'); assert.ok(rise().off, 'nobody has fallen'); B.party[2].hp = 0; assert.ok(!rise().off); ok(S, rise().a); assert.ok(B.party[2].hp > 0); B.party[2].hp = 0; B.skillUsed = false; B.mana = 9; assert.ok(rise().off, 'once in a raid');
});

test('in dead air only guarding brings mana during a fight', () => {
  const S = newGame(15); add(S, 'golem', 30, 1); const B = arena(S, ['bat'], 30, 'boss', 'still'); B.enemy.hp = B.enemy.max = 1e6; B.mana = 2; B.intent = 'none';
  ok(S, { type: 'move', id: 'strike' }); assert.equal(B.mana, 2); ok(S, { type: 'move', id: 'guard' }); assert.equal(B.mana, 4); assert.match(TWISTS.still.text, /by itself in fights/);
});

test('mornings sell nothing that does nothing, and say everything they do', () => {
  const S = newGame(16); W.landNear(S, S.map.find(t => t.hall).i).slice(3).forEach(t => { t.owner = 0; t.gate = null; });
  S.dread = 0; assert.ok(!EVENTS.graves.set(S), 'no graves to lay to rest without Dread');
  S.dread = 1; S.event = { id: 'graves', ...EVENTS.graves.set(S) }; assert.match(describe(S, optionsOf(S)[0]), /−1 Dread/);
  // a gate that already has a twist would lose it, so only plain gates whisper
  const gates = S.map.filter(t => t.gate?.first); gates.forEach((t, k) => { t.gate.first = false; if (k) t.gate.twist = 'hoard'; });
  for (let n = 0; n < 20; n++) assert.equal(EVENTS.whisper.set(S).i, gates[0].i); S.event = { id: 'whisper', i: gates[0].i }; assert.match(describe(S, optionsOf(S)[0]), /one more room/i);
  // a kind you never had is worth a stat point, however it comes to you
  for (const known of [false, true]) { const T = newGame(17), p = T.hunter.points; T.ess = 999; T.event = { id: 'stray', sp: 'golem', mettle: 2 }; if (known) T.seen.push('golem'); const says = describe(T, optionsOf(T)[0]); assert.equal(/\+1 stat point/.test(says), !known, says); ok(T, { type: 'answer', k: 0 }); assert.equal(T.hunter.points - p, known ? 0 : 1); assert.ok(T.seen.includes('golem')); }
});

test('what the night report says is not said a second time on top of it', () => {
  const S = newGame(5); S.tech.cur = 'medics'; S.tech.bank = 9999; const ev = ok(S, { type: 'endDay' }).ev; assert.ok(S.tech.done.includes('medics')); assert.ok(S.report.news.some(n => /^Research finished: Field medics/.test(n.s)), JSON.stringify(S.report.news));
  assert.ok(!ev.some(e => e.t === 'toast' && /Research finished/.test(e.s)), JSON.stringify(ev));
});
