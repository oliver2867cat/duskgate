// Rules for morning events, gear, stars, gate twists and shadows sent out on their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, encodeSave, decodeSave } from '../js/game.js';
import { newGame, onward } from './stage.mjs';
import { TWISTS, TEMPER_COST, GEAR, gearCost, absorbCost, rankOf, PIECES } from '../js/data.js';
import { hunterStats, shadowStats, startBattle, enemyUnit, hunterUnit, shadowUnit } from '../js/battle.js';
import { EVENTS, optionsOf, describe, possible } from '../js/events.js';
import * as W from '../js/world.js';
import { playDay, playBattle, listen } from './bot.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const no = (S, a) => { const before = JSON.stringify(S), r = act(S, a); assert.ok(r.err, `${JSON.stringify(a)} should be refused`); assert.equal(JSON.stringify(S), before, 'a refused action changed the game'); return r.err; };
const add = (S, sp, lv, form = 0, party = false) => { const sh = { id: S.nextId++, sp, form, lv, xp: 0, mettle: 1 }; S.shadows.push(sh); if (party) S.party.push(sh.id); return sh; };
// A campaign played for a while, so events have real gates, land and rivals to talk about.
const grown = new Map();
const played = (seed, day) => { const k = `${seed}-${day}`; if (!grown.has(k)) { const S = newGame(seed, 'standard'); while (S.day < day && !S.over) playDay(S, 'keen'); if (S.report) act(S, { type: 'closeReport' }); listen(S); S.event = null; grown.set(k, S); } return structuredClone(grown.get(k)); };
const JUNK = /undefined|NaN|\[object|null/;

test('every option of every event does what its button says', () => {
  const met = new Set();
  for (const [seed, day] of [[1, 4], [2, 12], [3, 25], [4, 40], [5, 49]]) for (const id of Object.keys(EVENTS)) {
    const base = played(seed, day), got = EVENTS[id].set(base);
    if (!got) continue;
    base.event = { id, ...got }; met.add(id);
    const text = EVENTS[id].text(base, base.event), all = optionsOf(base);
    assert.ok(text.length > 20 && !JUNK.test(text), `${id}: ${text}`); assert.ok(all.length > 1, id);
    assert.ok(all.some(o => possible(base, o)), `${id} on day ${day}: nothing you can answer`);
    all.forEach((o, k) => {
      const says = describe(base, o); assert.ok(says && !JUNK.test(says), `${id}: ${says}`);
      const S = structuredClone(base);
      if (!possible(S, o)) { no(S, { type: 'answer', k }); return; }
      ok(S, { type: 'answer', k }); assert.equal(S.event, null);
      for (const [n, was, is] of [['gold', base.gold, S.gold], ['ess', base.ess, S.ess], ['ins', base.tech.bank, S.tech.bank], ['points', base.hunter.points, S.hunter.points], ['str', base.hunter.str, S.hunter.str], ['vit', base.hunter.vit, S.hunter.vit], ['wil', base.hunter.wil, S.hunter.wil], ['raids', base.raids, S.raids]])
        if (!o.risk) assert.equal(is - was, o[n] || 0, `${id}, "${o.label}": ${n}`);
      if (o.dread) assert.equal(S.dread, Math.max(0, base.dread + o.dread));
      for (const t of S.map) if (t.gate) assert.equal(t.gate.rank, rankOf(t.gate.lv), `${id}: rank and level disagree`);
      assert.deepEqual(decodeSave(encodeSave(S)), S);
    });
  }
  assert.deepEqual([...met].sort(), Object.keys(EVENTS).sort(), 'some events never happened');
});

test('an event left until evening still has an answer, whatever happened to what it was about', () => {
  for (const [seed, day] of [[2, 12], [3, 25], [4, 40]]) for (const id of Object.keys(EVENTS)) {
    const S = played(seed, day), got = EVENTS[id].set(S); if (!got) continue;
    S.event = { id, ...got };
    // the worst day possible: no money, no raids, no shadows, no gates, land lost, every rival gone
    S.gold = S.ess = S.raids = 0; S.shadows = []; S.party = []; for (const t of S.map) { t.gate = null; t.guard = null; t.b = null; if (!t.hall && t.owner === 0) t.owner = -1; } for (const r of S.rivals) r.stance = 'gone';
    assert.ok(!JUNK.test(EVENTS[id].text(S, S.event)));
    const k = optionsOf(S).findIndex(o => { assert.ok(!JUNK.test(describe(S, o)), `${id}: ${describe(S, o)}`); return possible(S, o); });
    if (k >= 0) ok(S, { type: 'answer', k }); else { ok(S, { type: 'endDay' }); assert.notEqual(S.event?.id, id, 'it should pass with the day'); }
  }
});

test('events wait, pass with the day, and do not repeat for a long while', () => {
  const S = newGame(21, 'story'), seen = [];
  while (S.day < 50 && !S.over) { if (S.raid) break; ok(S, { type: 'endDay' }); if (S.event) { seen.push(S.event.id); const t = decodeSave(encodeSave(S)); assert.deepEqual(t.event, S.event); } ok(S, { type: 'closeReport' }); listen(S); }
  assert.ok(seen.length >= 10, `${seen.length} events in 50 days`);
  seen.forEach((id, k) => assert.ok(!seen.slice(Math.max(0, k - 12), k).includes(id), `${id} came back too soon`));
});

test('gear costs more each time and makes the right people stronger', () => {
  const S = newGame(22), sh = add(S, 'golem', 5, 0, true); S.gold = 0; no(S, { type: 'gear', k: 'blade' }); no(S, { type: 'gear', k: 'hat' });
  const cost = gearCost(0); S.gold = 100000; const h0 = hunterStats(S), s0 = shadowStats(S, sh); ok(S, { type: 'gear', k: 'coat' }); assert.equal(S.gold, 100000 - cost); assert.ok(gearCost(1) > cost);
  for (let n = 0; n < 9; n++) ok(S, { type: 'gear', k: 'coat' });
  assert.ok(hunterStats(S).hp > h0.hp * 1.2 && shadowStats(S, sh).hp > s0.hp * 1.2); assert.equal(shadowStats(S, sh).atk, s0.atk);
  for (let n = 0; n < 10; n++) ok(S, { type: 'gear', k: 'banner' }); assert.ok(shadowStats(S, sh).atk > s0.atk * 1.2);
  assert.deepEqual(Object.keys(S.hunter.gear).sort(), Object.keys(GEAR).sort());
});

test('stars and taking in essence', () => {
  const S = newGame(23), sh = add(S, 'golem', 5, 0, true); S.ess = 0; no(S, { type: 'temper', id: sh.id }); no(S, { type: 'absorb' });
  const was = shadowStats(S, sh); S.ess = TEMPER_COST.reduce((a, b) => a + b, 0);
  for (let n = 0; n < 4; n++) ok(S, { type: 'temper', id: sh.id });
  assert.equal(sh.mettle, 5); assert.equal(S.ess, 0); assert.ok(shadowStats(S, sh).hp > was.hp * 1.15 && shadowStats(S, sh).atk > was.atk * 1.15);
  S.ess = 9999; no(S, { type: 'temper', id: sh.id }); no(S, { type: 'temper', id: 12345 });
  const p = S.hunter.points, a = absorbCost(0), b = absorbCost(1); ok(S, { type: 'absorb' }); ok(S, { type: 'absorb' }); assert.equal(S.hunter.points, p + 2); assert.equal(S.ess, 9999 - a - b); assert.ok(b > a);
});

test('a shadow is only ever in one place', () => {
  const S = newGame(24), hall = S.map.find(t => t.hall), t = S.map.find(t => t.gate?.first), who = ['golem', 'crow', 'boar', 'bat', 'hound'].map(sp => add(S, sp, 9)), [a, b, c, d, e] = who; S.party = [e.id];
  assert.match(no(S, { type: 'send', i: t.i, id: e.id }), /party/i); no(S, { type: 'send', i: hall.i, id: a.id });
  ok(S, { type: 'guard', i: hall.i, id: a.id }); ok(S, { type: 'send', i: t.i, id: a.id }); assert.equal(hall.guard, null, 'a guard who is sent leaves the post');
  ok(S, { type: 'send', i: t.i, id: b.id }); ok(S, { type: 'send', i: t.i, id: c.id }); no(S, { type: 'send', i: t.i, id: d.id });
  assert.ok(W.sendOdds(S, t) <= 0.95 && W.sendOdds(S, t) > 0.5); ok(S, { type: 'send', i: t.i, id: b.id }); assert.deepEqual(t.gate.sent, [a.id, c.id], 'a second tap calls them back');
  ok(S, { type: 'party', id: a.id }); assert.deepEqual(t.gate.sent, [c.id]); ok(S, { type: 'guard', i: hall.i, id: c.id }); assert.deepEqual(t.gate.sent, []);
  ok(S, { type: 'send', i: t.i, id: d.id }); ok(S, { type: 'release', id: d.id }); assert.deepEqual(t.gate.sent, []);
  ok(S, { type: 'send', i: t.i, id: b.id }); assert.equal(W.awayAt(S, b), t); S.gold = 0;
  ok(S, { type: 'endDay' }); assert.ok(!t.gate || !t.gate.sent?.length, 'everyone is home by morning'); assert.equal(W.awayAt(S, b), undefined); assert.ok(b.xp > 0 || b.lv > 9);
  assert.ok(S.report.news.some(n => /^Your shadows/.test(n.s)));
});

test('sent shadows win about as often as the screen says', () => {
  let won = 0, sum = 0; const N = 400;
  for (let n = 0; n < N; n++) { const S = newGame(n + 500), t = S.map.find(t => t.gate?.first); t.gate.lv = 8; for (const sp of ['golem', 'crow']) { const sh = add(S, sp, 8); ok(S, { type: 'send', i: t.i, id: sh.id }); } sum += W.sendOdds(S, t); ok(S, { type: 'endDay' }); if (S.report.news.some(n => /closed the gate/.test(n.s))) won++; }
  assert.ok(Math.abs(won - sum) < N * 0.08, `${won} won, ${Math.round(sum)} promised`);
});

// Walks into a gate with a twist and returns the raid once the boss is standing there.
const boss = (twist, seed = 30, strong = true) => {
  const S = newGame(seed, 'standard'), t = S.map.find(t => t.gate?.first); for (const sp of ['golem', 'crow', 'boar']) add(S, sp, strong ? 40 : 9, 1, true); S.hunter.lv = strong ? 40 : 9;
  Object.assign(t.gate, { first: false, lv: 9, rank: rankOf(9), twist });
  ok(S, { type: 'gate', i: t.i }); const rooms = S.raid.rooms;
  for (let n = 0; n < 300 && !(S.raid.phase === 'battle' && S.raid.battle.enemy.kind === 'boss'); n++) S.raid.phase === 'loot' ? onward(S) : S.raid.phase === 'doors' ? ok(S, { type: 'door', k: 0 }) : playBattle(S, 'casual');
  return { S, R: S.raid, rooms };
};
const finish = S => { for (let n = 0; n < 300 && !['bind', 'done'].includes(S.raid.phase); n++) S.raid.phase === 'loot' ? onward(S) : playBattle(S, 'casual'); return S.raid; };

test('each twist does what its text says', () => {
  for (const k in TWISTS) assert.ok(TWISTS[k].name && TWISTS[k].text && `${TWISTS[k].name}. ${TWISTS[k].text}`.length < 66, `${k} is too long for the panel`);
  const plain = boss(null), twins = boss('twins'), deep = boss('deep'), hoard = boss('hoard'), frenzy = boss('frenzy'), still = boss('still');
  assert.equal(plain.R.battle.queue.length, 0); assert.equal(twins.R.battle.queue.length, 1); assert.ok(twins.R.battle.enemy.max < plain.R.battle.enemy.max * 0.7);
  assert.equal(deep.rooms, plain.rooms + 1); assert.ok(finish(deep.S).bind.mettle >= 3);
  assert.ok(hoard.R.battle.enemy.max > plain.R.battle.enemy.max * 1.2); assert.ok(frenzy.R.battle.enemy.atk > plain.R.battle.enemy.atk * 1.2);
  for (const [x, gain] of [[plain, 1], [still, 0]]) { const B = x.R.battle; B.mana = 0; B.enemy.hp = B.enemy.max = 1e6; B.intent = 'none'; ok(x.S, { type: 'move', id: 'strike' }); assert.equal(B.mana, gain); }
  assert.equal(finish(twins.S).phase, 'bind', 'both twins fall before the bind');
});

test('a boss below 40% health is cornered once', () => {
  const { S, R } = boss(null, 31), e = R.battle.enemy; e.max = 1e6; e.hp = 400100; const atk = e.atk;
  const text = []; for (let n = 0; n < 6; n++) { R.battle.intent = 'none'; text.push(...ok(S, { type: 'move', id: 'strike' }).ev.filter(x => /cornered/.test(x.s || ''))); e.hp = 300000; }
  assert.equal(text.length, 1); assert.ok(e.rage); assert.ok(Math.abs(e.atk / atk - 1.2) < 0.01);
});

test('thousands of random taps on the new things never break the game', () => {
  let seed = 7; const r = n => (seed = Math.imul(seed ^ (seed >>> 13), 1597334677) + 12345 | 0, Math.abs(seed) % n);
  const types = ['send', 'send', 'send', 'send', 'temper', 'gear', 'absorb', 'answer', 'answer', 'party', 'guard', 'release', 'evolve', 'gate', 'door', 'move', 'move', 'move', 'swap', 'bind', 'wear', 'keep', 'finish', 'endDay', 'closeReport', 'leave', 'claim'];
  let sent = 0;
  for (let g = 0; g < 8; g++) {
    const S = played(g % 5 + 1, [4, 12, 25, 40, 49][g % 5]); S.gold += 20000; S.ess += 20000; for (const sp of ['golem', 'crow', 'boar']) add(S, sp, S.hunter.lv);
    for (let k = 0; k < 4000 && !S.over; k++) {
      const type = S.story.at ? ['next', 'skip', 'choose', 'call', 'gate'][r(5)] : types[r(types.length)]; if (type === 'endDay' && r(6)) continue; if (type === 'release' && r(8)) continue;
      const gates = S.map.filter(t => t.gate), i = ['send', 'gate'].includes(type) && gates.length && r(5) ? gates[r(gates.length)].i : r(54), id = type === 'wear' ? [S.raid?.find?.id, ...Object.keys(PIECES)][r(21)] : type === 'move' ? ['strike', 'elem', 'sig', 'guard'][r(4)] : S.shadows[r(S.shadows.length || 1)]?.id ?? 1;
      const out = act(S, { type, i, id, k: type === 'gear' ? ['blade', 'coat', 'banner', 'x'][r(4)] : r(4), boost: !r(2) }); if (type === 'send' && !out.err) sent++;
      const place = [...S.party, ...S.map.flatMap(t => [t.guard, ...(t.gate?.sent || [])]).filter(x => x != null)];
      assert.equal(new Set(place).size, place.length, `a shadow is in two places after ${type}`); for (const p of place) assert.ok(S.shadows.some(s => s.id === p), `${type} left a dangling reference`);
      for (const t of S.map) assert.ok((t.gate?.sent || []).length <= 3); for (const x of [S.gold, S.ess, S.tech.bank, S.dread, S.raids, S.hunter.points]) assert.ok(Number.isFinite(x) && x >= 0, `${type}: ${x}`);
    }
  }
  assert.ok(sent > 200, `only ${sent} sent`);
});
