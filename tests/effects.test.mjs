// What every piece you wear does in a fight, and everything a shadow can carry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, validSave } from '../js/game.js';
import { PIECES, SPECIES, SKILLS, WHEEL, beats, beatenBy } from '../js/data.js';
import { expected, movesOf, moveOf, skillBlow, costOf, matchup, staggers, manaMax, gearUp } from '../js/battle.js';
import { bindChance } from '../js/raid.js';
import * as W from '../js/world.js';
import { newGame, LESSONS } from './stage.mjs';
import { R, buttons } from './see.mjs';

const RANK = 2, v = id => PIECES[id].v[RANK], close = (a, b, by = 0.02, why = '') => assert.ok(Math.abs(a / b - 1) < by, `${why} ${a} against ${b}`);
const go = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r.ev; };
const B = S => S.raid.battle, foe = S => B(S).enemy, me = S => B(S).party[B(S).lead], sum = (ev, side = 'p') => ev.filter(e => e.t === 'hit' && e.side === side).reduce((n, e) => n + e.n, 0);
// A fight against something huge that does nothing unless it is told to. Everything has been found, nothing is worn and nothing carried. Everybody is fifty times
// as strong as they should be, so that rounding hides nothing.
function ring({ sp = 'boar', kind = 'elite', lead = 1, seed = 1, twist } = {}) {
  const S = newGame(seed); Object.assign(S.hunter, { lv: 24, skills: Object.keys(SKILLS), found: Object.fromEntries(Object.keys(PIECES).map(k => [k, RANK])) }); S.raids = 9; S.story.done.push('first', ...LESSONS);
  S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 1, lv: 24, xp: 0, mettle: 3 })); S.party = S.shadows.map(s => s.id);
  const t = S.map.find(t => t.land && !t.hall && t.owner === -1 && W.touches(S, t)); t.gate = null; W.openGate(S, t, 24, 'jelly', 9); delete t.gate.twist; delete t.gate.gear; if (twist) t.gate.twist = twist;
  go(S, { type: 'gate', i: t.i }); S.raid.lead = lead; S.raid.doors[0] = { type: kind, sp, lv: 24 }; go(S, { type: 'door', k: 0 });
  for (const u of [foe(S), ...S.raid.party]) { u.atk *= 50; u.def *= 50; u.max = u.hp = u.max * 50; } Object.assign(foe(S), { max: 1e9, hp: 1e9 }); return calm(S);
}
const calm = S => { if (B(S)) { B(S).intent = 'none'; B(S).mana = 9; } return S; };
// The same fight with this on, or in the hands of whoever stands in front. Nobody is any stronger for it, so that only what it does is counted.
const put = (S, id, k = S.raid.lead) => { const T = structuredClone(S); if (PIECES[id].slot === 'held') { const u = T.raid.party[k]; u.holds = T.raid.battle.party[k].holds = id; T.shadows.find(s => s.id === u.ref).holds = id; } else T.hunter.worn[PIECES[id].slot] = id; return T; };
const both = (S, id, f) => [f(structuredClone(S)), f(put(S, id))];
const cut = { type: 'cast', id: 'cut' }, strike = { type: 'move', id: 'strike' }, guard = { type: 'move', id: 'guard' };
const by = (ev, id) => ev.filter(e => e.by?.includes(id));

/* ---------- blades: whatever you hit yourself ---------- */

test('the needle poisons: a share of the harm once more every round for three rounds, and every hit for itself', () => {
  const S = put(ring(), 'needle'), a = go(S, cut), n = sum(a); assert.ok(by(a, 'needle').length, 'you see that it works'); assert.equal(foe(S).hp, 1e9 - n);
  const ticks = []; let second = 0;
  for (let round = 1; round <= 5; round++) { calm(S); if (round === 2) second = sum(go(S, cut)); const ev = go(S, guard), p = ev.filter(e => e.t === 'poison'); ticks.push(p.length ? p[0].n : 0); assert.ok(p.length < 2); assert.equal(foe(S).hp, p[0]?.ehp ?? foe(S).hp); }
  const d1 = n * v('needle') / 100, d2 = second * v('needle') / 100; [d1, d1 + d2, d1 + d2, d2, 0].forEach((x, k) => x ? close(ticks[k], x, 0.01, `round ${k + 1}`) : assert.equal(ticks[k], 0));
  const T = put(ring(), 'needle'); T.raid.lead = B(T).lead = 0; const ev = go(T, strike); assert.ok(ev.some(e => e.t === 'poison'), 'your own blows as well as your skills'); const U = put(ring(), 'needle'); assert.ok(!go(U, strike).some(e => e.t === 'poison'), 'but not those of your shadows');
});

test('poison can finish it, and then the fight is won', () => {
  const S = put(ring(), 'needle'); go(S, cut); foe(S).hp = 5; calm(S); const ev = go(S, guard); assert.ok(ev.findIndex(e => e.t === 'poison') < ev.findIndex(e => e.t === 'down')); assert.equal(S.raid.phase, 'doors');
});

test('every third hit of the foil lands hard, and it goes on counting from one fight to the next', () => {
  const S = put(ring(), 'foil'); S.raid.lead = B(S).lead = 0; const n = [], said = [];
  for (let k = 0; k < 7; k++) { calm(S); const u = me(S); u.cd = {}; said.push(expected(S, u, foe(S), moveOf(u, 'strike'))); const ev = go(S, strike), h = ev.find(e => e.t === 'hit'); n.push(h.n / (h.crit ? 1.6 : 1)); assert.equal(!!h.by, k % 3 === 2); }
  n.forEach((x, k) => { close(said[k], said[0] * (k % 3 === 2 ? v('foil') : 1), 0.01, `the button before hit ${k + 1}`); assert.ok(Math.abs(x / said[k] - 1) < 0.075, `hit ${k + 1}: ${x} of ${said[k]}`); });
  foe(S).hp = 1; calm(S); go(S, strike); S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); close(expected(S, S.raid.party[0], foe(S), moveOf(S.raid.party[0], 'strike')) * 1, expected({ ...S, raid: { ...S.raid, hits: 0 } }, S.raid.party[0], foe(S), moveOf(S.raid.party[0], 'strike')) * v('foil'), 0.01, 'the ninth, in the next room');
});

test('the river glass heals whoever stands in front, every time you hit', () => {
  const S = put(ring(), 'eelglass'), p = me(S); p.hp = Math.round(p.max / 2); const was = p.hp, ev = go(S, cut); assert.equal(by(ev, 'eelglass')[0].t, 'heal'); close(me(S).hp - was, me(S).max * v('eelglass') / 100, 0.01); me(S).hp = me(S).max; calm(S); go(S, guard); calm(S); go(S, cut); assert.equal(me(S).hp, me(S).max, 'and never beyond what there is');
});

test('the mercy is harder on whatever is below half its health, and the button says so', () => {
  for (const [hp, k] of [[6e8, 1], [4e8, v('thorn')]]) { const S = ring(); foe(S).hp = hp; const [a, b] = both(S, 'thorn', T => [skillBlow(T, B(T), 'cut'), sum(go(T, cut))]); close(b[0], a[0] * k); close(b[1], a[1] * k); }
  const S = put(ring(), 'thorn'); foe(S).hp = 4e8; const T = structuredClone(S); T.hunter.worn.blade = null; close(sum(go(S, strike)), sum(go(T, strike)), 0.001, 'your shadows use no blade');
});

test('the hairline cracks armour: for two rounds everybody hits harder', () => {
  const S = put(ring(), 'shard'), plain = expected(S, me(S), foe(S), moveOf(me(S), 'strike')); go(S, cut); const k = 1 + v('shard') / 100;
  for (const [round, x] of [[1, k], [2, k], [3, 1]]) { calm(S); close(expected(S, me(S), foe(S), moveOf(me(S), 'strike')), plain * x, 0.001, `round ${round}`); go(S, guard); }
});

test('the stage dagger is always strong, but it is only a prop: it takes nobody off their feet, and adds nothing else', () => {
  for (const sp of ['hound', 'stag', 'boar', 'crow', 'crab']) { const S = ring({ sp }); S.raid.lead = B(S).lead = 0; const [a, b] = both(S, 'stage', T => { const said = expected(T, me(T), foe(T), moveOf(me(T), 'strike')), ev = go(T, strike); return { said, n: sum(ev), ev, pip: foe(T).pip }; }); close(b.said, a.said * 1.5); close(b.n, a.n * 1.5); assert.equal(a.pip, 2); assert.equal(b.pip, 2); assert.equal(b.ev.find(e => e.t === 'hit').eff, 1); }
  const S = put(ring({ sp: 'boar' }), 'stage'); foe(S).pip = 1; go(S, cut); assert.equal(foe(S).pip, 1); assert.ok(!staggers(S, foe(S), moveOf(S.raid.party[0], 'strike'), S.raid.party[0]), 'and the button promises nothing'); S.hunter.gear.blade = 2; assert.equal(gearUp(S, 'blade'), gearUp({ hunter: { ...S.hunter, worn: {} } }, 'blade'), 'no more than your bare hands');
  const M = put(ring(), 'stage'); foe(M).el = null; assert.equal(matchup(M, 'flame', foe(M)), 1); go(M, cut); assert.equal(foe(M).pip, 2, 'what is made of nothing fears nothing');
});

test('the other dagger hits once more, not as hard, and the button counts both', () => {
  const [a, b] = both(ring(), 'other', T => { const said = skillBlow(T, B(T), 'cut'), ev = go(T, cut); return { said, n: ev.filter(e => e.t === 'hit') }; }); assert.equal(a.n.length, 1); assert.equal(b.n.length, 2); close(b.said, a.said * (1 + v('other') / 100)); assert.ok(b.n[1].by.includes('other') && !b.n[0].by); close(b.n[1].n / (b.n[1].crit ? 1.6 : 1), a.said * v('other') / 100, 0.08);
  const S = put(ring(), 'other'); foe(S).hp = 1; const ev = go(S, cut); assert.equal(ev.filter(e => e.t === 'hit').length, 1, 'nobody is hit twice who is down already');
});

test('with a blade of your own the first quick cut of every fight costs nothing', () => {
  const S = put(ring(), 'needle'); assert.equal(costOf(S, B(S), 'cut'), 0); B(S).mana = 0; go(S, cut); assert.equal(B(S).mana, 0); B(S).intent = 'none'; go(S, strike); B(S).intent = 'none'; assert.equal(costOf(S, B(S), 'cut'), SKILLS.cut.cost); B(S).mana = 2; assert.ok(act(S, cut).err, 'only the first'); assert.equal(costOf(S, B(S), 'mend'), SKILLS.mend.cost);
  foe(S).hp = 1; go(S, strike); S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); assert.equal(costOf(S, B(S), 'cut'), 0, 'and in the next fight again'); const P = ring(); assert.equal(costOf(P, B(P), 'cut'), SKILLS.cut.cost, 'bare hands pay');
});

/* ---------- coats: whoever stands in front ---------- */

const swing = (S, intent = 'strike') => { B(S).intent = intent; foe(S).cd = {}; return S; };
test('whatever hits the furnace coat burns for two rounds, and a hotter fire is not put out by a smaller one', () => {
  const S = swing(put(ring(), 'kiln')), ev = go(S, strike), n = sum(ev, 'e'); assert.ok(by(ev, 'kiln').length); const first = ev.find(e => e.t === 'burn'); close(first.n, n * v('kiln') / 100, 0.01); calm(S); close(go(S, guard).find(e => e.t === 'burn').n, n * v('kiln') / 100, 0.01); calm(S); assert.ok(!go(S, guard).some(e => e.t === 'burn'), 'then it is out');
  const T = swing(put(ring(), 'kiln')); Object.assign(foe(T).st, { burn: 2, burnDmg: 1e8 }); go(T, strike); assert.equal(foe(T).st.burnDmg, 1e8);
});

test('a guard in the coat of small stones leaves a shield behind, half as big every time, so that nobody can hide behind it for ever', () => {
  const S = put(ring(), 'cairn'); for (const k of [1, 2, 4]) { me(S).st.shield = 0; calm(S); const ev = go(S, guard); assert.ok(by(ev, 'cairn').length); close(me(S).st.shield, me(S).max * v('cairn') / 100 / k, 0.01); } const P = ring(); go(P, guard); assert.equal(me(P).st.shield, 0);
  foe(S).hp = 1; calm(S); go(S, strike); S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); calm(S); go(S, guard); close(me(S).st.shield, me(S).max * v('cairn') / 100, 0.01, 'whole again in the next fight');
});

test('the stubborn hide takes less below half health, and nothing off a blow before that', () => {
  for (const [part, k] of [[0.6, 1], [0.4, 1 - v('flint') / 100]]) { const S = swing(ring()); me(S).hp = Math.round(me(S).max * part); const [a, b] = both(S, 'flint', T => [expected(T, foe(T), me(T), moveOf(foe(T), 'strike')), sum(go(T, strike), 'e')]); close(b[0], a[0] * k); close(b[1], a[1] * k, 0.02, `${part}`); }
});

test('every fight in the barnacle coat starts behind a shield', () => {
  const S = put(ring(), 'barnacle'); foe(S).hp = 1; go(S, strike); S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); close(me(S).st.shield, me(S).max * v('barnacle') / 100, 0.01); assert.equal(S.raid.party[0].st.shield, 0, 'whoever stands in front');
});

test('moss grows back after every round, on whoever is in front and does not hide', () => {
  const S = put(ring(), 'moss'); for (const u of S.raid.party) u.hp = Math.round(u.max / 2); const was = S.raid.party.map(u => u.hp), ev = go(S, strike); assert.ok(by(ev, 'moss').length); close(me(S).hp - was[1], me(S).max * v('moss') / 100, 0.01); assert.equal(S.raid.party[2].hp, was[2]); calm(S); const hp = me(S).hp; assert.ok(!by(go(S, guard), 'moss').length); assert.equal(me(S).hp, hp);
});

test('a heavy blow that meets a guard in front of the shut door goes back, and nothing else does', () => {
  const S = swing(put(ring(), 'door'), 'heavy'), full = expected(S, foe(S), me(S), { id: 'heavy', power: 2.3, el: 'stone' }), ev = go(S, guard), back = by(ev, 'door'); assert.equal(back.length, 1); close(back[0].n, full * v('door') / 100, 0.01); assert.equal(back[0].side, 'p'); assert.equal(foe(S).hp, 1e9 - back[0].n);
  assert.ok(!by(go(swing(put(ring(), 'door'), 'heavy'), strike), 'door').length, 'not without a guard'); assert.ok(!by(go(swing(put(ring(), 'door')), guard), 'door').length, 'and not for a small one');
  const T = swing(put(ring(), 'door'), 'heavy'); foe(T).hp = 9; go(T, guard); assert.equal(T.raid.phase, 'doors', 'it can be the last thing it does');
});

/* ---------- banners: your shadows ---------- */

test('the pack is stronger for each of it that stands', () => {
  for (const down of [0, 1, 2]) { const S = ring(); for (let k = 0; k < down; k++) S.raid.party[3 - k].hp = 0; const [a, b] = both(S, 'pack', T => [expected(T, me(T), foe(T), moveOf(me(T), 'strike')), sum(go(T, strike))]); const k = 1 + v('pack') * (3 - down) / 100; close(b[0], a[0] * k); close(b[1], a[1] * k); }
  const S = ring(); const [a, b] = both(S, 'pack', T => skillBlow(T, B(T), 'cut')); close(a, b, 0.001, 'you are not one of them');
});

test('with the crow banner whoever steps in strikes at once, if that was your move', () => {
  const S = put(ring(), 'feather'), ev = go(S, { type: 'swap', k: 2 }), h = by(ev, 'feather'); assert.equal(h.length, 1); close(h[0].n / (h[0].crit ? 1.6 : 1), expected(S, S.raid.party[2], foe(S), { ...moveOf(S.raid.party[2], 'strike'), power: v('feather') / 100 }), 0.08); assert.ok(ev.findIndex(e => e.t === 'enter') < ev.indexOf(h[0]));
  const F = put(ring(), 'feather'); foe(F).hp = 5; const out = go(F, { type: 'swap', k: 3 }); assert.ok(by(out, 'feather').length); assert.equal(F.raid.phase, 'doors', 'it can finish the fight');
  const Q = put(ring(), 'feather'); go(Q, { type: 'cast', id: 'relay' }); assert.ok(!by(go(Q, { type: 'swap', k: 3 }), 'feather').length, 'a step that costs nothing gives nothing: you still have your move');
  const R = put(ring(), 'feather'); me(R).hp = 1; B(R).intent = 'strike'; go(R, strike); assert.equal(B(R).phase, 'replace'); assert.ok(!by(go(R, { type: 'swap', k: 2 }), 'feather').length, 'nor does stepping over somebody who fell'); assert.equal(B(R).phase, 'act');
});

test('the bottled weather gives mana: some at the start of every fight, and one more every other round', () => {
  for (const rank of [0, 5]) { const S = put(ring(), 'storm'); S.hunter.found.storm = rank; S.hunter.wil = 200; B(S).mana = 0; for (let k = 0; k < 4; k++) { const was = B(S).mana; B(S).intent = 'none'; const ev = go(S, strike); assert.equal(B(S).mana - was, 1 + k % 2, `rank ${rank}, round ${k + 1}`); assert.equal(by(ev, 'storm').length, k % 2); }
    foe(S).hp = 1; B(S).intent = 'none'; go(S, strike); S.raid.mana = 3; S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); assert.equal(B(S).mana, 3 + PIECES.storm.v[rank]); S.raid.phase = 'doors'; S.raid.idx = 0; S.raid.mana = manaMax(S); S.raid.doors = [{ type: 'elite', sp: 'boar', lv: 24 }]; go(S, { type: 'door', k: 0 }); assert.equal(B(S).mana, manaMax(S)); }
  const D = put(ring({ twist: 'still' }), 'storm'); B(D).mana = 0; for (const n of [0, 1]) { B(D).intent = 'none'; go(D, strike); assert.equal(B(D).mana, n, 'also where the air is dead'); } const M = put(ring(), 'storm'); B(M).mana = manaMax(M); B(M).round = 2; go(M, strike); assert.equal(B(M).mana, manaMax(M), 'but there is only so much you can hold');
});

test('whoever stays in front under the tally hits harder every round, up to five, and starts again after stepping back', () => {
  const S = ring(), T = put(S, 'tally'), plain = expected(S, me(S), foe(S), moveOf(me(S), 'strike')), now = () => expected(T, me(T), foe(T), moveOf(me(T), 'strike')) / plain;
  for (let k = 1; k < 8; k++) { close(now(), 1 + Math.min(5, k) * v('tally') / 100, 0.001, `in round ${k}`); calm(T); go(T, guard); }
  calm(T); go(T, { type: 'swap', k: 2 }); calm(T); go(T, { type: 'swap', k: 1 }); close(now(), 1 + 2 * v('tally') / 100, 0.001, 'the second round since it came back');
});

test('on every third round the altar bell heals everybody who stands', () => {
  const S = put(ring(), 'bell'); for (const u of S.raid.party) u.hp = Math.round(u.max / 2); S.raid.party[3].hp = 0;
  for (let round = 1; round <= 3; round++) { const was = S.raid.party.map(u => u.hp); calm(S); const ev = go(S, strike); S.raid.party.forEach((u, k) => round === 3 && k < 3 ? close(u.hp - was[k], u.max * v('bell') / 100, 0.01) : assert.equal(u.hp, was[k])); assert.equal(by(ev, 'bell').length, round === 3 ? 1 : 0); }
});

test('the lamp is worth more gold and essence, and the candles raise a shadow sooner and with a star more', () => {
  for (const k of ['gold', 'ess', 'ins']) { const end = id => { const S = id ? put(ring(), id) : ring(); foe(S).hp = 1; S.raid.prize = { k, n: 100 }; go(S, strike); return S.raid.loot[k]; }; assert.equal(end(), 100); assert.equal(end('lure'), k === 'ins' ? 100 : 100 + v('lure')); }
  const boss = id => { const S = id ? put(ring(), id) : ring(); S.raid.idx = S.raid.rooms; foe(S).hp = 1; S.raid.prize = null; go(S, strike); go(S, { type: 'door', k: 0 }); foe(S).hp = 1; foe(S).st.dodge = 0; calm(S); go(S, strike); assert.equal(S.raid.phase, 'bind'); return S; }, x = boss(), y = boss('votive');
  const D = put(ring(), 'lure'); Object.assign(D.raid, { phase: 'doors', idx: 0, rooms: 2, battle: null, doors: [{ type: 'fight', sp: 'hound', lv: 9, prize: { k: 'gold', n: 40 } }, { type: 'fight', sp: 'crow', lv: 9, prize: { k: 'ins', n: 7 } }] }); const says = buttons(R.raidView(D)).filter(b => b.a?.type === 'door').map(b => b.says); assert.ok(says[0].includes(`${Math.round(40 + v('lure') * 0.4)} gold`) && says[1].includes('7 insight'), `a door says what you get with it: ${says}`);
  const z = boss('lure'); close(z.raid.loot.gold, x.raid.loot.gold * (1 + v('lure') / 100), 0.03); assert.ok(z.raid.loot.ess > x.raid.loot.ess); assert.equal(z.raid.loot.ins, x.raid.loot.ins);
  assert.equal(y.raid.bind.mettle, Math.min(5, x.raid.bind.mettle + 1)); close(bindChance(y, false) - bindChance(x, false), v('votive') / 100, 0.001);
});

/* ---------- what a shadow carries ---------- */

test('an orb gives a strike its element, strong or weak, and no other move', () => {
  for (const id of Object.keys(PIECES).filter(k => PIECES[k].orb)) {
    const el = PIECES[id].orb; assert.ok(WHEEL.includes(el));
    for (const sp of Object.keys(SPECIES).filter((k, i) => i % 3 === 0)) { const S = ring({ sp }); const [a, b] = both(S, id, T => { const m = moveOf(me(T), 'strike'), said = expected(T, me(T), foe(T), m), ev = go(T, strike); return { said, n: sum(ev), el: m.el, pip: foe(T).pip }; }), k = beats(el) === SPECIES[sp].el ? 1.5 : beats(SPECIES[sp].el) === el ? 0.67 : 1; assert.equal(b.el, el); close(b.said, a.said * k, 0.001, `${id} on ${sp}`); close(b.n, a.n * k); assert.equal(b.pip, beats(el) === SPECIES[sp].el ? 1 : 2, 'strong enough to shake it'); }
  }
  const S = put(ring(), 'ember'), plain = ring(); assert.ok(by(go(structuredClone(S), strike), 'ember').length, 'and you see it'); for (const m of ['elem', 'sig']) close(expected(S, me(S), foe(S), moveOf(me(S), m)), expected(plain, me(plain), foe(plain), moveOf(me(plain), m)), 0.001, 'its other moves are its own'); assert.equal(movesOf(S.raid.party[2])[0].el, null, 'and so are those of the others');
});

test('and the strike does what that element does: it burns, heals, shields, stuns or weakens', () => {
  const hit = (id, seed = 1, f = () => {}) => { const S = put(ring(), id); S.seed = seed * 7919; f(S); const was = structuredClone(S), ev = go(S, strike); return { S, was, ev, n: sum(ev) }; }, E = hit('ember'); close(E.ev.find(e => e.t === 'burn').n, E.n * v('ember') / 100, 0.01);
  const H = hit('heart', 1, S => { me(S).hp = Math.round(me(S).max / 9); }); close(me(H.S).hp - me(H.was).hp, Math.min(me(H.S).max - me(H.was).hp, H.n * v('heart') / 100), 0.01); const Y = hit('eye'); close(me(Y.S).st.shield, me(Y.S).max * v('eye') / 100, 0.01);
  for (const [id, k] of [['egg', 'stun'], ['pearl', 'weak']]) { let n = 0; for (let s = 1; s <= 300; s++) n += !!foe(hit(id, s).S).st[k]; assert.ok(Math.abs(n / 300 - v(id) / 100) < 0.08, `${id}: ${n} of 300`); }
  const K = put(ring(), 'egg'); let n = 0; for (let s = 1; s <= 300; s++) { const S = structuredClone(K); foe(S).kind = 'sovereign'; S.seed = s * 7919; go(S, strike); n += !!foe(S).st.stun; } assert.ok(Math.abs(n / 300 - v('egg') / 200) < 0.06, `a king half as often: ${n}`);
});

test('the egg says that it stuns the Sovereign only half as often', () => { assert.match(PIECES.egg.says(20), /stuns 20% of the time, half that on the Dusk Sovereign/); });

test('whoever carries the barrow sword hits harder with everything', () => {
  for (const m of ['strike', 'elem', 'sig']) { const [a, b] = both(ring(), 'sword', T => [expected(T, me(T), foe(T), moveOf(me(T), m)), sum(go(T, { type: 'move', id: m }))]); close(b[0], a[0] * (1 + v('sword') / 100), 0.001, m); close(b[1], a[1] * (1 + v('sword') / 100), 0.02, m); }
});

test('the patient spear makes the first blow after stepping in count, and only that one', () => {
  const S = put(ring(), 'spear', 2), plain = expected(S, { ...S.raid.party[2], holds: null }, foe(S), moveOf(S.raid.party[2], 'strike')), now = () => expected(S, S.raid.party[2], foe(S), moveOf(S.raid.party[2], 'strike')) / plain, k = 1 + v('spear') / 100;
  close(now(), 1, 0.001, 'nothing from the back row'); go(S, { type: 'swap', k: 2 }); close(now(), k, 0.001); calm(S); go(S, guard); close(now(), k, 0.001, 'it can wait'); calm(S); assert.ok(by(go(S, strike), 'spear').length); close(now(), 1, 0.001); calm(S); go(S, { type: 'swap', k: 1 }); calm(S); go(S, { type: 'swap', k: 2 }); close(now(), k, 0.001, 'again after coming back');
  foe(S).hp = 1; calm(S); go(S, strike); S.raid.doors[0] = { type: 'elite', sp: 'boar', lv: 24 }; go(S, { type: 'door', k: 0 }); close(expected(S, me(S), foe(S), moveOf(me(S), 'strike')), expected(S, { ...me(S), holds: null }, foe(S), moveOf(me(S), 'strike')) * k, 0.001, 'and at the start of a fight');
});

test('the coffin lid takes the blow that would have been the last, once in every fight', () => {
  const S = put(ring(), 'lid'); me(S).hp = 1; swing(S); const ev = go(S, strike); assert.ok(by(ev, 'lid').length); close(me(S).hp, me(S).max * v('lid') / 100, 0.01); assert.equal(B(S).phase, 'act'); me(S).hp = 1; swing(S); go(S, strike); assert.equal(B(S).phase, 'replace', 'once');
  for (const how of ['oath', 'rise']) { const T = put(ring(), 'lid'), low = () => { const u = T.raid.battle.party[1]; u.hp = 1; swing(T); return go(T, strike); }; T.raid.oathUsed = how !== 'oath'; if (how === 'oath') T.tech.done.push('oath'); assert.ok(by(low(), 'lid').length); const fell = low(); if (how === 'rise') { assert.equal(B(T).phase, 'replace'); go(T, { type: 'swap', k: 2 }); calm(T); go(T, { type: 'cast', id: 'rise' }); go(T, { type: 'swap', k: 1 }); calm(T); } assert.ok(!by(fell, 'lid').length); assert.equal(B(T).lead, 1); assert.ok(me(T).hp > 1, 'it got up again'); assert.ok(!by(low(), 'lid').length, `${how}: getting up does not mend the lid`); }
});

test('the hourglass often has a move ready again at once, and the best one always does', () => {
  for (let seed = 1; seed <= 20; seed++) { const S = put(ring(), 'glass'); S.hunter.found.glass = 5; S.seed = seed * 7919; go(S, { type: 'move', id: 'elem' }); assert.equal(me(S).cd.elem, 0); }
  let n = 0; for (let seed = 1; seed <= 200; seed++) { const S = put(ring(), 'glass'); S.seed = seed * 7919; const ev = go(S, { type: 'move', id: 'elem' }), again = by(ev, 'glass').length; n += again; assert.equal(!me(S).cd.elem, !!again); } assert.ok(Math.abs(n / 200 - v('glass') / 100) < 0.1, `${n} of 200`);
  const S = put(ring(), 'glass'); assert.ok(!by(go(S, strike), 'glass').length, 'a strike is always ready');
});

test('the beggar\'s cup drinks a share of the harm', () => {
  const S = put(ring(), 'cup'); me(S).hp = Math.round(me(S).max * 0.2); const was = me(S).hp, ev = go(S, strike); assert.ok(by(ev, 'cup').length); close(me(S).hp - was, Math.min(me(S).max - was, sum(ev) * v('cup') / 100), 0.01);
});

/* ---------- with the rules that were there before ---------- */

test('no piece gets anything past a crown that holds', () => {
  for (const id of ['needle', 'door', 'kiln', 'other', 'foil']) {
    const S = put(ring({ kind: 'elite' }), id); Object.assign(foe(S), { max: 1000, hp: 501, hold: true, trick: 'tally', count: 0, beat: 1 }); foe(S).st.venom = [[900, 3]]; Object.assign(foe(S).st, { burn: 2, burnDmg: 900 }); S.raid.hits = 2; go(S, cut); B(S).intent = id === 'door' ? 'heavy' : 'strike'; go(S, guard); assert.equal(foe(S).hp, 500, id);
  }
});

test('a fight can be put down and picked up again with all of this going on', () => {
  for (const id of Object.keys(PIECES)) { const S = put(ring(), id); S.hunter.worn.blade ||= 'needle'; go(S, cut); B(S).intent = 'strike'; go(S, strike); const T = validSave(JSON.parse(JSON.stringify(S))); assert.ok(T, id); for (const a of [strike, guard, { type: 'swap', k: 2 }, strike]) { const x = act(S, a), y = act(T, a); assert.deepEqual(y.ev, x.ev, `${id}, ${a.type}`); } assert.deepEqual(JSON.parse(JSON.stringify(T.raid.party)), JSON.parse(JSON.stringify(S.raid.party)), id); }
});

test('a fight from before there was any of this goes on', () => {
  const S = ring(); for (const u of [foe(S), ...S.raid.party, ...B(S).party]) { u.st = { burn: 0, burnDmg: 0, weak: 0, sunder: 0, rally: 0, stun: 0, dodge: 0, shield: 0, open: 0 }; delete u.holds; } delete S.hunter.found; delete S.hunter.worn; for (const s of S.shadows) delete s.holds; S.stats.raids = 3;
  const T = validSave(JSON.parse(JSON.stringify(S))); assert.ok(T); for (const a of [cut, strike, { type: 'swap', k: 2 }, strike, guard]) { calm(T); go(T, a); assert.ok(T.raid.party.every(u => Number.isFinite(u.hp)) && Number.isFinite(foe(T).hp)); }
});

test('whoever steps up after the first has fallen does what it has announced, whatever you cast before', () => {
  let n = 0; for (let seed = 1; seed <= 30; seed++) { const S = ring({ seed }); S.seed = seed * 7919; const b = B(S); b.queue = [structuredClone(foe(S))]; foe(S).hp = 1; b.intent = 'none'; go(S, strike); assert.ok(foe(S).hp > 1); const says = b.intent; b.mana = 9; go(S, { type: 'cast', id: 'step' }); assert.equal(B(S).intent, says); n++; } assert.equal(n, 30);
});
