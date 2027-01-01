import test from 'node:test';
import assert from 'node:assert/strict';
import { act, encodeSave, decodeSave, evolveLevel, techOpen } from '../js/game.js';
import { newGame, onward, LESSONS } from './stage.mjs';
import { WHEEL, SPECIES, SPECIES_KEYS, beats, beatenBy, LAST_DAY, TECH } from '../js/data.js';
import { matchup, enemyUnit, shadowUnit, hunterUnit, startBattle, battleAct, expected, moveOf, enemyMove } from '../js/battle.js';
import { cap } from '../js/raid.js';
import * as W from '../js/world.js';
import { playDay, playRaid, playBattle } from './bot.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const no = (S, a) => { const before = JSON.stringify(S), r = act(S, a); assert.ok(r.err, `${JSON.stringify(a)} should be refused`); assert.equal(JSON.stringify(S), before, 'a refused action changed the game'); return r.err; };
const addShadow = (S, sp, lv, form = 0) => { const sh = { id: S.nextId++, sp, form, lv, xp: 0, mettle: 1 }; S.shadows.push(sh); if (S.party.length < 3) S.party.push(sh.id); return sh; };
const arena = (S, sp, lv, kind = 'fight', form = 0) => {
  S.raid = { kind: 'gate', i: S.map.find(t => t.hall).i, idx: 1, rooms: 2, lv, sp, rank: 0, loot: { gold: 0, ess: 0, ins: 0 }, phase: 'battle', mana: 9, lead: S.party.length ? 1 : 0, party: [hunterUnit(S), ...S.party.map(id => shadowUnit(S, S.shadows.find(s => s.id === id)))] };
  return S.raid.battle = startBattle(S, S.raid.party, S.raid.lead, [enemyUnit(S, sp, form, lv, kind)], 9);
};

test('each element beats exactly one and loses to exactly one', () => {
  for (const el of WHEEL) { assert.equal(beatenBy(beats(el)), el); assert.notEqual(beats(el), beatenBy(el)); }
  assert.deepEqual(WHEEL.map(beats), ['thorn', 'stone', 'storm', 'tide', 'flame']);
  const S = newGame(1);
  assert.equal(matchup(S, 'flame', { el: 'thorn', kind: 'boss' }), 1.5);
  assert.equal(matchup(S, 'flame', { el: 'tide', kind: 'boss' }), 0.67);
  assert.equal(matchup(S, 'flame', { el: null }), 1);
  S.tech.done.push('lore');
  assert.equal(matchup(S, 'flame', { el: 'thorn', kind: 'boss' }), 1.75);
  assert.equal(matchup(S, 'flame', { el: 'thorn' }), 1.5, 'Element lore must not help enemies');
});

test('guarding cuts damage and the shown intent is what happens', () => {
  const S = newGame(2); addShadow(S, 'golem', 5);
  for (const guard of [false, true]) {
    const B = arena(S, 'hound', 5); B.intent = 'strike'; B.enemy.spd = 0;
    const hp = B.party[1].hp, want = expected(S, B.enemy, B.party[1], enemyMove(B.enemy, 'strike'));
    if (guard) ok(S, { type: 'move', id: 'guard' }); else { B.enemy.hp = B.enemy.max = 9999; ok(S, { type: 'move', id: 'strike' }); }
    const lost = hp - B.party[1].hp;
    assert.ok(lost <= want * (guard ? 0.4 : 1) * 1.08 * 1.6 + 1 && lost > 0, `lost ${lost}, shown ${want}`);
  }
});

test('moves need time to recover and the signature needs an evolution', () => {
  const S = newGame(3); addShadow(S, 'golem', 9); S.story.done.push(...LESSONS);
  const B = arena(S, 'jelly', 9, 'boss'); B.enemy.hp = B.enemy.max = 1e6; B.enemy.atk = 1;
  assert.match(no(S, { type: 'move', id: 'sig' }), /evolv/);
  B.intent = 'strike'; ok(S, { type: 'move', id: 'elem' });
  B.intent = 'strike';
  assert.match(no(S, { type: 'move', id: 'elem' }), /recover/);
  ok(S, { type: 'move', id: 'strike' });
  B.intent = 'strike';
  ok(S, { type: 'move', id: 'elem' });
});

test('when a shadow falls you choose who steps in, and the hunter can finish alone', () => {
  const S = newGame(4); addShadow(S, 'crow', 1);
  const B = arena(S, 'boar', 3, 'boss'); B.party[1].hp = 1; B.enemy.spd = 999; B.intent = 'strike';
  ok(S, { type: 'move', id: 'strike' });
  assert.equal(B.phase, 'replace');
  no(S, { type: 'move', id: 'strike' }); no(S, { type: 'swap', k: 1 });
  ok(S, { type: 'swap', k: 0 });
  assert.equal(B.lead, 0); assert.equal(B.phase, 'act');
  B.party[0].hp = 1; B.intent = 'strike';
  ok(S, { type: 'move', id: 'strike' });
  assert.equal(S.raid.phase, 'done'); assert.equal(S.raid.won, false);
  ok(S, { type: 'finish' });
  assert.equal(S.raid, null);
});

test('a burn that kills both sides at once does not get stuck', () => {
  const S = newGame(5); addShadow(S, 'golem', 5);
  const B = arena(S, 'candle', 5); B.intent = 'none';
  for (const u of [B.enemy, B.party[1]]) { u.hp = 1; u.st.burn = 2; u.st.burnDmg = 50; }
  ok(S, { type: 'move', id: 'guard' });
  assert.equal(S.raid.phase, 'doors');
});

test('one skill per round, and it does not end the turn', () => {
  const S = newGame(6); addShadow(S, 'golem', 5);
  const B = arena(S, 'boar', 5, 'boss');
  ok(S, { type: 'cast', id: 'cut' });
  assert.equal(B.round, 1); assert.equal(B.mana, 6);
  no(S, { type: 'cast', id: 'cut' }); no(S, { type: 'cast', id: 'eclipse' });
});

test('every world is connected, has three rivals and three different starter gates', () => {
  for (let n = 0; n < 200; n++) {
    const S = newGame(n * 31), land = S.map.filter(t => t.land), seen = new Set([land[0].i]), q = [land[0].i];
    while (q.length) for (const t of W.landNear(S, q.pop())) if (!seen.has(t.i)) { seen.add(t.i); q.push(t.i); }
    assert.equal(seen.size, land.length); assert.ok(land.length >= 40);
    const first = S.map.filter(t => t.gate?.first);
    assert.equal(first.length, 3); assert.equal(new Set(first.map(t => SPECIES[t.gate.sp].el)).size, 3);
    assert.ok(first.every(t => W.canReach(S, t)));
    for (const r of S.rivals) assert.ok(W.owned(S, r.id).length >= 1);
    assert.equal(new Set(land.map(t => t.name)).size, land.length);
  }
});

test('no place is called the same thing twice over', () => {
  for (let seed = 1; seed <= 150; seed++) { const names = newGame(seed).map.filter(t => t.land).map(t => t.name); assert.equal(new Set(names).size, names.length); for (const n of names) assert.doesNotMatch(n, /^(\w{3,})\1$/i); }
});

test('an ignored gate wrecks the region, frees its guard and raises Dread', () => {
  const S = newGame(7), hall = S.map.find(t => t.hall), t = W.landNear(S, hall.i)[0];
  const sh = addShadow(S, 'golem', 3);
  Object.assign(t, { owner: 0, b: { type: 'market', lv: 2 }, guard: sh.id }); S.party = [];
  W.openGate(S, t, 3, 'boar', 1);
  ok(S, { type: 'endDay' });
  assert.equal(t.owner, -1); assert.equal(t.b, null); assert.equal(t.guard, null); assert.equal(t.ruin, true);
  assert.ok(S.dread >= 2); assert.ok(S.shadows.includes(sh));
  assert.ok(S.report.news.some(n => n.k === 'bad'));
});

test('a guarded tower holds and an empty field does not', () => {
  const S = newGame(8), r = S.rivals[0], hall = S.map.find(t => t.hall), t = W.landNear(S, hall.i)[0];
  t.gate = null; t.owner = 0; r.power = 20; r.plan = { i: t.i, days: 1 }; r.stance = 'war';
  const weak = structuredClone(S); ok(weak, { type: 'endDay' });
  assert.equal(weak.map[t.i].owner, r.id);
  const sh = addShadow(S, 'golem', 25, 1); t.b = { type: 'tower', lv: 3 }; S.party = [];
  ok(S, { type: 'guard', i: t.i, id: sh.id }); ok(S, { type: 'endDay' });
  assert.equal(S.map[t.i].owner, 0);
});

test('a full roster never loses a shadow silently', () => {
  const S = newGame(9);
  while (S.shadows.length < cap(S)) addShadow(S, 'boar', 2);
  S.raid = { kind: 'gate', i: 0, lv: 2, rank: 0, phase: 'bind', loot: {}, party: [], bind: { sp: 'crow', form: 0, lv: 1, mettle: 3, tries: 3 } };
  no(S, { type: 'release', id: S.shadows.at(-1).id }); // nobody has to go for a try
  Object.assign(S.raid.bind, { sure: true, tries: 1 }); const had = S.shadows.map(s => s.id), last = had.at(-1);
  ok(S, { type: 'bind' }); assert.deepEqual(S.shadows.map(s => s.id), had, 'it is up, and waits until you have chosen');
  assert.match(no(S, { type: 'bind' }), /make room/); no(S, { type: 'finish' });
  ok(S, { type: 'release', id: last });
  assert.equal(S.raid.phase, 'done'); assert.deepEqual(S.shadows.slice(0, -1).map(s => s.id), had.slice(0, -1)); assert.equal(S.shadows.at(-1).sp, 'crow');
});

test('releasing or posting a shadow leaves nothing pointing at it', () => {
  const S = newGame(10), hall = S.map.find(t => t.hall), a = addShadow(S, 'golem', 3), b = addShadow(S, 'crow', 3);
  ok(S, { type: 'guard', i: hall.i, id: a.id });
  assert.ok(!S.party.includes(a.id));
  ok(S, { type: 'party', id: a.id }); assert.equal(hall.guard, null);
  ok(S, { type: 'guard', i: hall.i, id: a.id }); ok(S, { type: 'release', id: a.id });
  assert.equal(hall.guard, null); assert.deepEqual(S.party, [b.id]);
});

test('the first binding cannot fail, whatever the dice say', () => {
  for (let n = 0; n < 40; n++) {
    const S = newGame(n), t = S.map.find(t => t.gate?.first);
    ok(S, { type: 'gate', i: t.i });
    for (let k = 0; S.raid.phase !== 'bind' && S.raid.phase !== 'done' && k < 200; k++) S.raid.phase === 'loot' ? onward(S) : S.raid.phase === 'doors' ? ok(S, { type: 'door', k: 0 }) : playBattle(S, 'keen');
    if (S.raid.phase === 'done') continue;
    while (S.raid.phase === 'bind') ok(S, { type: 'bind' });
    assert.equal(S.shadows.length, 1);
  }
});

test('refused actions change nothing', () => {
  const S = newGame(11), far = S.map.find(t => t.owner === 1);
  S.gold = 0; S.ess = 0;
  no(S, { type: 'claim', i: far.i }); no(S, { type: 'gate', i: far.i }); no(S, { type: 'final' }); no(S, { type: 'siege', i: far.i });
  no(S, { type: 'gift', r: 1 }); no(S, { type: 'ally', r: 1 }); no(S, { type: 'move', id: 'strike' }); no(S, { type: 'nonsense' });
  no(S, { type: 'build', i: S.map.find(t => t.hall).i, b: 'market' }); no(S, { type: 'research', id: 'vanguard' });
});

test('closing the app after every single action changes nothing', () => {
  for (const seed of [12, 77]) {
    const S = newGame(seed); let T = JSON.stringify(S), steps = 0, fights = 0;
    // The bot plays S without interruption. T is saved and reloaded around every action.
    const log = (a, r) => {
      const t = JSON.parse(T), r2 = act(t, a);
      assert.equal(JSON.stringify(r2), JSON.stringify(r));
      T = JSON.stringify(t); assert.equal(T, JSON.stringify(S));
      steps++; if (S.raid?.battle) fights++;
    };
    while (!S.over && S.day < 22) playDay(S, 'keen', log);
    assert.ok(steps > 400 && fights > 200, `${steps} steps, ${fights} mid-fight`);
    assert.equal(JSON.stringify(decodeSave(encodeSave(S))), JSON.stringify(S));
  }
});

test('damaged save codes are refused', () => {
  const code = encodeSave(newGame(13));
  assert.ok(decodeSave(code)); assert.ok(decodeSave(`  ${code.slice(0, 40)}\n${code.slice(40)} `), 'line breaks from pasting are fine');
  for (const bad of ['', 'hello', code.slice(0, -9), code.replace(/.$/, 'A').replace('DUSK1.', 'DUSK1.x'), code.slice(0, 60) + 'zz' + code.slice(62), null, undefined, 'DUSK1.abc.e30=']) assert.equal(decodeSave(bad), null);
});

test('the campaign always ends by the last day', () => {
  const S = newGame(14);
  while (!S.over) ok(S, { type: 'endDay' });
  assert.equal(S.over, 'lost'); assert.equal(S.day, LAST_DAY + 1);
  assert.ok(act(S, { type: 'endDay' }).err);
});

test('hundreds of random taps never break the game', () => {
  let seed = 99; const r = n => (seed = Math.imul(seed ^ (seed >>> 13), 1597334677) + 12345 | 0, Math.abs(seed) % n);
  const types = ['claim', 'build', 'guard', 'gate', 'siege', 'field', 'final', 'gift', 'pact', 'ally', 'war', 'peace', 'research', 'party', 'lead', 'evolve', 'train', 'release', 'stat', 'skill', 'endDay', 'door', 'move', 'swap', 'cast', 'bind', 'leave', 'finish', 'retreat', 'closeReport'];
  for (let g = 0; g < 12; g++) {
    const S = newGame(g, ['story', 'standard', 'hard'][g % 3]);
    for (let k = 0; k < 4000 && !S.over; k++) {
      const type = types[r(types.length)];
      if (type === 'endDay' && r(4)) continue;
      const id = { move: ['strike', 'elem', 'sig', 'guard'][r(4)], cast: ['cut', 'mend', 'step', 'relay', 'rise'][r(5)], research: Object.keys(TECH)[r(12)], skill: ['mend', 'sunder', 'relay', 'rise', 'legion'][r(5)] }[type] ?? (S.shadows[r(S.shadows.length || 1)]?.id ?? 1);
      act(S, { type, i: r(54), k: type === 'stat' ? ['str', 'vit', 'agi', 'wil'][r(4)] : r(4), id, r: 1 + r(3), b: ['market', 'tower', 'yard'][r(3)], boost: !r(2) });
      for (const x of [S.gold, S.ess, S.tech.bank, S.dread, S.raids]) assert.ok(Number.isFinite(x) && x >= 0);
      assert.ok(S.shadows.length <= cap(S) + 4 && S.party.length <= 3);
      for (const t of S.map) if (t.guard !== null) assert.ok(S.shadows.some(s => s.id === t.guard) && t.owner === 0, 'dangling guard');
      for (const p of S.party) assert.ok(S.shadows.some(s => s.id === p), 'dangling party member');
      if (S.raid?.battle) for (const u of [S.raid.battle.enemy, ...S.raid.party]) assert.ok(Number.isFinite(u.hp) && u.hp >= 0 && u.hp <= u.max, `${u.name} ${u.hp}/${u.max}`);
    }
  }
});

test('anyone who only taps the first button still wins the first gate', () => {
  for (const level of ['story', 'standard', 'hard']) {
    let lost = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const S = newGame(seed, level); act(S, { type: 'gate', i: S.map.filter(t => t.gate?.first)[seed % 3].i });
      for (let n = 0; n < 200 && !['bind', 'done'].includes(S.raid.phase); n++) act(S, S.story.at ? { type: 'next' } : S.raid.phase === 'loot' ? { type: 'wear', id: S.raid.find.id } : S.raid.phase === 'doors' ? { type: 'door', k: 0 } : { type: 'move', id: 'strike' });
      if (S.raid.phase !== 'bind') lost++;
    }
    assert.ok(lost <= 2, `${level}: lost ${lost} of 120`);
  }
});

test('you can choose who fights first between rooms, but not someone who is down', () => {
  const S = newGame(4, 'story'); S.shadows.push({ id: 90, sp: 'hound', form: 0, lv: 5, xp: 0, mettle: 2 }, { id: 91, sp: 'bat', form: 0, lv: 5, xp: 0, mettle: 2 }); S.party = [90, 91];
  act(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i });
  assert.equal(S.raid.lead, 1); assert.ok(!act(S, { type: 'front', k: 2 }).err); assert.equal(S.raid.lead, 2);
  S.raid.party[1].hp = 0; assert.ok(act(S, { type: 'front', k: 1 }).err); assert.ok(act(S, { type: 'front', k: 9 }).err); assert.equal(S.raid.lead, 2);
  assert.ok(!act(S, { type: 'door', k: 0 }).err); if (S.raid.phase === 'battle') assert.equal(S.raid.battle.lead, 2);
});

test('a save code that carries markup or junk is refused', () => {
  const S = newGame(3, 'standard'); assert.deepEqual(decodeSave(encodeSave(S)), S);
  const bad = structuredClone(S); bad.map.find(t => t.land).name = '<img src=x onerror=alert(1)>'; assert.equal(decodeSave(encodeSave(bad)), null);
  for (const junk of ['', 'hello', 'DUSK1.', 'DUSK1.abc', encodeSave(S).slice(0, -9), `${encodeSave(S)}x`]) assert.equal(decodeSave(junk), null, junk.slice(0, 20));
});
