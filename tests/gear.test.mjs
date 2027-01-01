// What beasts carry: the prize behind every door, and the gear that comes out of gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { act, validSave } from '../js/game.js';
import { SPECIES, PIECES, GIFT, RANKS, pieceOf, orbOf, armOf, does } from '../js/data.js';
import * as W from '../js/world.js';
import { GATES } from '../js/script.js';
import { newGame, read } from './stage.mjs';
import { U, R, words, buttons, pictures } from './see.mjs';
import { playDay, playRaid } from './bot.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
// Somebody nothing can stop, with a gate of any level next door.
function strong(seed = 1, level) {
  const S = newGame(seed, level); S.hunter.lv = 60; S.hunter.wil = 60; S.raids = 9; S.story.done.push('swing', 'sway', 'first');
  S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 2, lv: 60, xp: 0, mettle: 5 })); S.party = S.shadows.map(s => s.id); return S;
}
const near = S => S.map.find(t => t.land && !t.hall && t.owner === -1 && W.touches(S, t));
function enter(S, lv, sp, more = {}) { const t = near(S); t.gate = null; W.openGate(S, t, lv, sp, 9); delete t.gate.twist; delete t.gate.gear; Object.assign(t.gate, more); ok(S, { type: 'gate', i: t.i }); return S; }
// Ends the fight that is on with one blow for each foe.
function win(S) {
  for (let n = 0; S.raid?.phase === 'battle' && n < 40; n++) {
    if (S.story.at) { read(S); continue; }
    const B = S.raid.battle; if (B.phase === 'replace') { ok(S, { type: 'swap', k: S.raid.party.findIndex(u => u.hp > 0) }); continue; }
    Object.assign(B.enemy, { hp: 1, spd: 0, hold: false }); B.enemy.st.dodge = B.enemy.st.shield = 0; B.party[B.lead].st.stun = 0; B.intent = 'none'; ok(S, { type: 'move', id: 'strike' });
  }
}
const on = S => { if (S.raid?.phase === 'loot') ok(S, { type: 'keep' }); };
const cards = S => buttons(R.raidView(S)).filter(b => b.a?.type === 'door').map(b => b.says);

/* ---------- doors ---------- */

const slot = d => PIECES[d.prize?.id]?.slot, full = S => Object.assign(S.hunter.found, { foil: 0, kiln: 0, storm: 0 }); // something for every place, so that gear is no longer pressing
// Goes through a whole raid and looks at every pair of doors on the way.
function pairs(S, look, k = 0) { for (let n = 0; S.raid.phase === 'doors' && S.raid.idx < S.raid.rooms && n < 9; n++) { look(S.raid.doors, S.raid.idx); ok(S, { type: 'door', k }); win(S); on(S); } }

test('behind every door stands a beast that carries something, and neither door is the plain better one', () => {
  const sorts = {}; let n = 0, two = 0, elites = 0;
  for (let seed = 1; seed <= 60; seed++) for (const lv of [3, 6, 14, 22, 30, 42]) {
    const S = strong(seed); if (seed % 2) full(S); Object.assign(S, { day: 9, last: 6 + seed % 3 }); enter(S, lv);
    pairs(S, d => {
      assert.equal(d.length, 2); n++; assert.notEqual(SPECIES[d[0].sp].el, SPECIES[d[1].sp].el, 'the beasts ask for different shadows'); const gear = d.filter(x => x.prize?.k === 'gear'), tough = d.filter(x => x.type === 'elite');
      for (const x of d) { assert.ok(['fight', 'elite'].includes(x.type), `${x.type} in front of a party in the best of health`); assert.ok(['gold', 'ess', 'ins', 'gear'].includes(x.prize?.k), JSON.stringify(x)); sorts[x.prize.k] = (sorts[x.prize.k] || 0) + 1; }
      assert.ok(tough.length < 2); elites += tough.length; if (lv < 5) assert.equal(tough.length, 0);
      if (gear.length === 2) { two++; assert.notEqual(slot(d[0]), slot(d[1]), 'for two different places'); } else if (gear.length) assert.equal(tough.length, 1, `something for good against a handful of gold, and no harder: ${JSON.stringify(d)}`); else assert.notEqual(d[0].prize.k, d[1].prize.k, 'a choice between two of the same is none');
    }, seed % 2);
  }
  for (const k of ['gold', 'ess', 'ins', 'gear']) assert.ok(sorts[k] > n * 0.2, `${k}: ${sorts[k]} of ${n * 2}`); assert.ok(two > n * 0.1, `${two} of ${n}`); assert.ok(elites > n * 0.2 && elites < n * 0.6, `${elites} of ${n}`);
});

test('gear stands behind both doors once when you have found nothing for two days, now and then otherwise, and in every raid while one of your places has nothing', () => {
  const share = last => { let n = 0; for (let seed = 1; seed <= 80; seed++) { const S = strong(seed); full(S); Object.assign(S, { day: 9, last }); enter(S, 22); let c = 0; pairs(S, d => { if (d.every(x => x.prize.k === 'gear' && slot(x) !== 'held')) c++; }); assert.ok(c < 2, 'once is enough'); n += c; } return n / 80; };
  assert.equal(share(6), 1, 'it has been three days'); for (const last of [7, 9]) assert.ok(share(last) > 0.02 && share(last) < 0.25, `${last}: ${share(last)}`);
  const S = strong(4); full(S); Object.assign(S, { day: 9, last: 2 }); find(enter(S, 12), 'foil', 3); assert.equal(S.last, 9, 'from then on it is two days again');
  for (const lack of ['blade', 'coat', 'banner']) for (let seed = 1; seed <= 12; seed++) { const S = strong(seed); full(S); for (const id in S.hunter.found) if (PIECES[id].slot === lack) delete S.hunter.found[id]; enter(S, 22); const d = S.raid.doors; assert.ok(d.every(x => x.prize.k === 'gear'), 'behind the very first doors'); if (lack === 'blade') assert.equal(d.filter(x => slot(x) === 'blade').length, 1, 'and nobody is left without a blade'); }
  const likes = {}; for (let seed = 1; seed <= 120; seed++) { const S = strong(seed); S.hunter.found = { foil: 0, kiln: 0 }; S.last = 1; enter(S, 22); for (const x of S.raid.doors) likes[slot(x)] = (likes[slot(x)] || 0) + 1; } assert.ok(likes.banner > 90, `mostly for the place that is empty: ${JSON.stringify(likes)}`);
});

test('a door says what its beast carries, and that is what you get', () => {
  const got = {};
  for (let seed = 1; seed <= 40; seed++) {
    const S = strong(seed); if (seed % 3) full(S); enter(S, 12); const k = seed % 2, { prize: p, type, sp } = S.raid.doors[k], says = cards(S)[k], was = { ...S.raid.loot };
    if (p.k === 'gear') { assert.equal(p.id, type === 'elite' ? orbOf(SPECIES[sp].el) : pieceOf(sp), 'a beast carries its own piece and no other, and an elite the orb of its element'); assert.equal(p.rank, 1, 'as good as the gate'); assert.ok(says.includes(PIECES[p.id].name) && says.includes(PIECES[p.id].short), says); got.gear = 1; continue; }
    assert.ok(says.includes(`${p.n} ${{ gold: 'gold', ess: 'essence', ins: 'insight' }[p.k]}`), says);
    ok(S, { type: 'door', k }); win(S); for (const x in was) assert.equal(S.raid.loot[x] - was[x], x === p.k ? p.n : 0, `${type}, ${x}: that and nothing else`); got[p.k] = 1;
  }
  assert.deepEqual(Object.keys(got).sort(), ['ess', 'gear', 'gold', 'ins']);
});

test('an elite carries the orb of its element, if that is any use, or twice as much as another', () => {
  const sum = { fight: {}, elite: {} }; let orbs = 0;
  for (let seed = 1; seed <= 250; seed++) { const S = strong(seed); full(S); if (seed % 2) for (const id in PIECES) if (PIECES[id].orb) S.hunter.found[id] = 5; for (const d of enter(S, 20).raid.doors) if (d.prize.k !== 'gear') (sum[d.type][d.prize.k] ||= []).push(d.prize.n / (d.lv + 8)); else if (d.type === 'elite') { orbs++; assert.ok(!(seed % 2)); } }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length; assert.ok(orbs > 15, `${orbs}`); for (const k of ['gold', 'ess', 'ins']) { const by = avg(sum.elite[k]) / avg(sum.fight[k]); assert.ok(by > 1.7 && by < 2.4, `${k}: ${by}`); }
  for (let seed = 1; seed <= 60; seed++) { const S = strong(seed); S.shadows = []; S.party = []; full(S); for (const d of enter(S, 20).raid.doors) assert.notEqual(slot(d), 'held', 'nobody there who could carry it'); }
});

test('a spring is there only for a party that is hurt, it gets the fallen up, and beside it stands somebody worth the trouble', () => {
  let springs = 0, hurt = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const S = strong(seed); full(S); enter(S, 30); delete S.raid.gearAt; S.raid.party.forEach(u => { u.hp = Math.round(u.max * 0.4); }); S.raid.party[3].hp = 0;
    ok(S, { type: 'door', k: 0 }); win(S); on(S); const d = S.raid.doors, at = d.findIndex(x => x.type === 'spring'); hurt++;
    if (at < 0) continue; springs++; assert.equal(d[1 - at].type, 'elite'); const hp = S.raid.party.map(u => u.hp); assert.match(cards(S)[at], /Heal 40%/);
    ok(S, { type: 'door', k: at }); S.raid.party.forEach((u, k) => assert.ok(u.hp > hp[k] && u.hp >= u.max * 0.39, 'everybody heals, whoever was down as well')); assert.equal(S.raid.phase, 'doors', 'without a fight');
  }
  assert.ok(springs > hurt * 0.25 && springs < hurt * 0.75, `${springs} of ${hurt}`);
});

test('the first choice of a campaign is the needle or the barnacle coat', () => {
  for (const level of ['story', 'standard', 'hard']) for (let seed = 1; seed <= 20; seed++) for (const t of newGame(seed, level).map.filter(t => t.gate?.first)) {
    const S = newGame(seed, level); ok(S, { type: 'gate', i: t.i }); const d = S.raid.doors; assert.deepEqual(d.map(x => x.prize.id).sort(), ['barnacle', 'needle']); assert.ok(d.every(x => x.type === 'fight' && x.prize.rank === 0 && x.sp !== t.gate.sp), JSON.stringify(d));
  }
});

test('whoever was standing in front of a cache, or in a fight from before beasts carried anything, goes on', () => {
  for (const old of [{ type: 'cache' }, { type: 'fight', sp: 'golem', lv: 3 }, { type: 'elite', sp: 'golem', lv: 9 }, { type: 'spring' }]) {
    const S = enter(strong(3), 9); S.raid.doors = [old, { type: 'cache' }]; const T = validSave(JSON.parse(JSON.stringify(S))); assert.ok(T); assert.equal(cards(T).length, 2);
    ok(T, { type: 'door', k: 0 }); win(T); assert.ok(!T.raid || T.raid.phase === 'doors', T.raid.phase); assert.ok(T.raid.idx === 1);
  }
});

/* ---------- finding, wearing, keeping ---------- */

const two = (S, id, rank = 0, lv = 3) => { const by = PIECES[id].by || { stone: 'golem', tide: 'angler', flame: 'hound', thorn: 'stag', storm: 'crow' }[PIECES[id].orb || PIECES[id].arm]; S.raid.doors = [{ type: 'fight', sp: by, lv, prize: { k: 'gear', id, rank } }, { type: 'fight', sp: by === 'crab' ? 'golem' : 'crab', lv, prize: { k: 'gold', n: 9 } }]; return S; };
// A gate with somebody in it who carries this, and the fight won.
const find = (S, id, rank) => { S.raid.idx = 0; two(S, id, rank); ok(S, { type: 'door', k: 0 }); win(S); return S; };

test('what a beast carried is yours the moment it falls, and the raid waits until you have seen it', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'needle'); assert.equal(S.raid.phase, 'loot'); assert.equal(S.hunter.found.needle, 0); assert.deepEqual([S.raid.find.id, S.raid.find.rank], ['needle', 0]);
  const atk = S.raid.party[0].atk, room = S.raid.idx; assert.ok(act(S, { type: 'door', k: 0 }).err); assert.ok(act(S, { type: 'wear', id: 'foil' }).err, 'only what is there'); assert.ok(act(S, { type: 'give', to: S.party[0] }).err, 'a blade is for you');
  const T = structuredClone(S);
  ok(S, { type: 'wear', id: 'needle' }); assert.equal(S.hunter.worn.blade, 'needle'); assert.equal(S.raid.phase, 'doors'); assert.equal(S.raid.idx, room); assert.ok(S.raid.party[0].atk > atk, 'and it helps from now on'); assert.equal(S.raid.find, undefined);
  ok(T, { type: 'keep' }); assert.equal(T.hunter.worn.blade, null); assert.equal(T.hunter.found.needle, 0, 'kept for later'); assert.equal(T.raid.phase, 'doors'); assert.equal(T.raid.party[0].atk, atk);
});

test('a raid that goes wrong afterwards takes nothing of it back', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'foil'); ok(S, { type: 'keep' }); ok(S, { type: 'retreat' }); ok(S, { type: 'finish' }); assert.equal(S.hunter.found.foil, 0);
  ok(S, { type: 'wear', id: 'foil' }); assert.equal(S.hunter.worn.blade, 'foil'); assert.ok(act(S, { type: 'wear', id: 'needle' }).err, 'never found');
  ok(S, { type: 'wear', id: 'foil' }); assert.equal(S.hunter.worn.blade, 'foil', 'twice is the same as once');
});

test('a door never offers what is no better than yours, and a better one takes its place by itself', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const S = strong(seed); S.hunter.found = Object.fromEntries(Object.keys(PIECES).map(k => [k, 1])); S.hunter.found.moss = 0; S.hunter.worn.coat = 'moss'; Object.assign(S, { day: 9, last: 1 }); enter(S, 12); // gates of this level carry D-rank
    for (const d of S.raid.doors) if (d.prize.k === 'gear') assert.equal(d.prize.id, 'moss', JSON.stringify(d)); if (S.raid.doors.some(d => d.prize.id === 'moss')) assert.ok(S.raid.doors.some(d => d.type === 'elite'), 'against a harder one with more');
  }
  const S = enter(strong(2), 12, 'golem'); S.hunter.found = { needle: 0 }; S.hunter.worn.blade = 'needle'; const atk = S.raid.party[0].atk; find(S, 'needle', 2);
  assert.equal(S.hunter.found.needle, 2); assert.equal(S.raid.phase, 'loot'); ok(S, { type: 'keep' }); assert.equal(S.hunter.worn.blade, 'needle'); assert.ok(S.raid.party[0].atk > atk, 'the one you wear has become a better one');
  let same = 0; for (let seed = 1; seed <= 200; seed++) { const S = strong(seed); S.hunter.found = Object.fromEntries(Object.keys(PIECES).map(k => [k, 0])); S.hunter.worn.blade = 'foil'; Object.assign(S, { day: 9, last: 1 }); enter(S, 20); S.raid.gearAt = 0; if (S.raid.doors.some(d => d.prize.id === 'foil')) same++; } assert.ok(same > 40, `the one you are fond of comes more often than others: ${same}`);
});

test('what lies in your bag unused turns up again only when it would be two ranks better, or the best there is', () => {
  const offered = (rank, lv, use) => { const all = new Set(); for (let seed = 1; seed <= 90; seed++) { const S = strong(seed); S.hunter.found = Object.fromEntries(Object.keys(PIECES).map(k => [k, 5])); S.hunter.found.foil = S.hunter.found.egg = rank; if (use) { S.hunter.worn.blade = 'foil'; S.shadows[0].holds = 'egg'; } Object.assign(S, { day: 9, last: 1 }); enter(S, lv); pairs(S, d => d.forEach(x => x.prize.k === 'gear' && all.add(x.prize.id))); } return [...all].sort(); };
  assert.deepEqual(offered(1, 20), [], 'C for a D in the bag'); assert.deepEqual(offered(1, 20, true), ['egg', 'foil'], 'but for the one you use'); assert.deepEqual(offered(0, 20), ['egg', 'foil']); assert.deepEqual(offered(4, 42), ['egg', 'foil'], 'S-rank is always worth it');
  const S = strong(4), t = near(S); W.openGate(S, t, 20, 'jelly', 9); delete t.gate.twist; t.gate.gear = 'storm'; S.hunter.found.storm = 1; assert.ok(W.carried(S, t.gate), 'what a boss has already it does not put down because of that');
});

/* ---------- what a boss leaves ---------- */

const arms = Object.keys(PIECES).filter(k => PIECES[k].arm);
test('some bosses carry something of their own kind or a weapon for a shadow, and the map says so beforehand', () => {
  let some = 0, all = 0, arm = 0;
  for (let seed = 1; seed <= 30; seed++) { const S = strong(seed); S.hunter.found.sword = 0; for (const t of S.map.filter(t => t.land && !t.hall && !t.gate)) { W.openGate(S, t, 9); all++; const c = W.carried(S, t.gate), kind = t.gate.sp; if (t.gate.twist === 'hoard') { assert.ok(c, 'a hoard is a hoard'); all--; continue; } if (c) { some++; if (PIECES[c.id].arm) arm++; assert.ok([pieceOf(kind), armOf(SPECIES[kind].el)].includes(c.id)); assert.equal(c.rank, 1); } } }
  assert.ok(some > all * 0.17 && some < all * 0.35, `${some} of ${all}`); assert.ok(arm > some * 0.3 && arm < some * 0.7, `${arm} of ${some}`);
  const S = strong(4), t = near(S); W.openGate(S, t, 9, 'jelly', 9); delete t.gate.twist; t.gate.gear = 'storm'; assert.match(words(U.panel(S, t.i)), /Bottled weather/); delete t.gate.gear; assert.doesNotMatch(words(U.panel(S, t.i)), /carries/i);
  Object.assign(t.gate, { twist: 'crown', gear: 'storm' }); assert.deepEqual(W.carried(S, t.gate), { id: 'storm', rank: 2 }, 'whatever wears a crown carries something better'); t.gate.lv = 44; t.gate.rank = 5; assert.equal(W.carried(S, t.gate).rank, 5, 'there is nothing above S');
  S.hunter.found.storm = 5; assert.equal(W.carried(S, t.gate), null, 'and nobody carries what is no better than yours');
});

test('whatever wears a splinter of a crown carries something', () => {
  const crowned = (seed, f = () => {}) => { const S = strong(seed); S.day = 36; S.hunter.lv = 30; for (const s of S.shadows) s.lv = 30; f(S); ok(S, { type: 'endDay' }); const t = S.map.find(t => t.gate?.twist === 'crown'); assert.ok(t); return W.carried(S, t.gate); };
  for (let seed = 1; seed <= 25; seed++) { assert.ok(crowned(seed)); const only = crowned(seed, S => { for (const id in PIECES) S.hunter.found[id] = 5; S.hunter.found.moss = S.hunter.found.cup = 1; }); assert.ok(['moss', 'cup'].includes(only?.id), `a kind that still has something for you: ${JSON.stringify(only)}`); }
});

test('a boss is raised first, and then you have what it carried, whatever became of its shadow', () => {
  const down = () => { const S = enter(strong(5), 9, 'jelly', { gear: 'storm' }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); assert.equal(S.raid.phase, 'bind'); assert.equal(S.hunter.found.storm, undefined); return S; };
  const S = down(); S.raid.bind.sure = true; S.raid.bind.tries = 1; ok(S, { type: 'bind' }); assert.ok(S.raid.bound); assert.equal(S.raid.phase, 'loot'); assert.equal(S.hunter.found.storm, 1); ok(S, { type: 'wear', id: 'storm' }); assert.equal(S.raid.phase, 'done');
  assert.match(words(R.raidView(S)), /Bottled weather/, 'and the last page says what you have from here'); ok(S, { type: 'finish' }); assert.equal(S.hunter.worn.banner, 'storm');
  const L = down(); ok(L, { type: 'leave' }); assert.equal(L.raid.phase, 'loot'); ok(L, { type: 'keep' }); assert.equal(L.raid.phase, 'done');
  let lost = 0; for (let n = 0; n < 40 && !lost; n++) { const G = down(); G.seed = n * 977; G.hunter.lv = 1; G.hunter.wil = 0; for (let k = 0; k < 3 && G.raid.phase === 'bind'; k++) ok(G, { type: 'bind' }); assert.equal(G.raid.phase, 'loot'); if (!G.raid.bound) lost = 1; } assert.ok(lost);
  const F = down(); F.shadows.push(...Array.from({ length: 30 }, (_, k) => ({ id: 300 + k, sp: 'bat', form: 0, lv: 3, xp: 0, mettle: 1 }))); F.raid.bind.sure = true; F.raid.bind.tries = 1; ok(F, { type: 'bind' }); assert.equal(F.raid.phase, 'bind', 'somebody has to make room first'); F.shadows = F.shadows.slice(0, 15); F.hunter.wil = 0; for (let n = 0; F.raid.phase === 'bind' && n < 30; n++) ok(F, { type: 'release', id: F.shadows.at(-1).id }); assert.equal(F.raid.phase, 'loot');
  const T = strong(5); T.hunter.found = { storm: 1 }; enter(T, 9, 'jelly', { gear: 'storm' }); T.raid.idx = T.raid.rooms; ok(T, { type: 'door', k: 0 }); win(T); ok(T, { type: 'leave' }); assert.equal(T.raid.phase, 'done', 'yours is as good');
});

test('each boss of the story leaves the one thing nobody else has', () => {
  for (const [key, id] of [['warden', 'door'], ['bell', 'bell'], ['understudy', 'stage'], ['tally', 'tally'], ['mirror', 'other']]) {
    const S = strong(6), t = near(S); t.gate = null; W.openGate(S, t, 20, GATES[key].sp, 9); delete t.gate.twist; delete t.gate.gear; t.gate.story = key; S.story.done.push(`${key}-door`); assert.equal(W.carried(S, t.gate).id, id);
    ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); if (key !== 'mirror') { assert.equal(S.raid.phase, 'bind'); ok(S, { type: 'bind' }); } assert.equal(S.raid.phase, 'loot', key); assert.ok(id in S.hunter.found); assert.ok(words(R.raidView(S)).includes(`${{ blade: 'Blade', coat: 'Coat', banner: 'Banner' }[PIECES[id].slot]}, S-rank`), `${key}: as good as you are, from the first look on`); ok(S, { type: 'wear', id }); assert.equal(S.hunter.worn[PIECES[id].slot], id); assert.equal(S.raid.phase, 'done');
  }
});

test('shadows you sent bring home what the boss carried, and you get to see it', () => {
  let got = 0;
  for (let seed = 1; seed <= 30 && !got; seed++) {
    const S = strong(seed), t = near(S); W.openGate(S, t, 2, 'crow', 9); t.gate.gear = 'feather'; S.shadows.push({ id: 200, sp: 'boar', form: 2, lv: 60, xp: 0, mettle: 5 }); ok(S, { type: 'send', i: t.i, id: 200 }); ok(S, { type: 'endDay' });
    if (!t.gate) { got = 1; assert.equal(S.hunter.found.feather, 0); assert.match(words(U.sheet(S, { type: 'report' }, {})), /Crow banner/); assert.match(U.sheet(S, { type: 'report' }, {}), /<p class="ice brought">.*?gear-feather/, 'with its picture, small'); assert.deepEqual(S.waiting, { how: 'sent', ids: ['feather'] }); ok(S, { type: 'closeReport' }); const html = U.sheet(S, { type: 'waiting' }, {}); seen(html, 'feather', 0); assert.deepEqual(buttons(html).map(b => b.a.type), ['wear']); S.waiting.ids.push('sword'); S.hunter.found.sword = 0; ok(S, { type: 'wear', id: 'feather' }); assert.equal(S.hunter.worn.banner, 'feather'); assert.deepEqual(S.waiting.ids, ['sword'], 'one thing after the other'); const ask = buttons(U.sheet(S, { type: 'waiting' }, {})); assert.deepEqual(ask.map(b => b.a.type), ['give', 'give', 'give', 'unpack']); ok(S, { type: 'unpack' }); assert.equal(S.waiting, undefined); assert.ok(!S.shadows.some(s => s.holds)); }
  }
  assert.ok(got);
});

/* ---------- what a shadow carries ---------- */

test('an orb or a weapon goes to whoever you give it to, one thing each, and each thing to one of them', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'sword'); assert.equal(S.raid.phase, 'loot'); assert.ok(act(S, { type: 'wear', id: 'sword' }).err, 'it is not for you'); assert.ok(act(S, { type: 'give', to: 999 }).err); ok(S, { type: 'give', to: 101 }); assert.equal(S.raid.phase, 'doors'); assert.equal(S.shadows[1].holds, 'sword'); assert.equal(S.raid.party.find(u => u.ref === 101).holds, 'sword', 'and it has it in the next fight');
  find(S, 'ember'); ok(S, { type: 'give', to: 101 }); assert.equal(S.shadows[1].holds, 'ember'); assert.equal(S.shadows.filter(s => s.holds).length, 1, 'the sword is back with you'); find(S, 'pearl'); ok(S, { type: 'keep' }); assert.ok(!S.shadows.some(s => s.holds === 'pearl')); S.raid = null;
  ok(S, { type: 'give', id: 'sword', to: 100 }); ok(S, { type: 'give', id: 'sword', to: 102 }); assert.deepEqual(S.shadows.map(s => s.holds), [undefined, 'ember', 'sword']); ok(S, { type: 'give', id: 'ember', to: 102 }); assert.deepEqual(S.shadows.map(s => s.holds), [undefined, undefined, 'ember']); ok(S, { type: 'give', id: 'ember', to: null }); assert.ok(S.shadows.every(s => !('holds' in s)));
  assert.ok(act(S, { type: 'give', id: 'lid', to: 100 }).err, 'never found'); S.hunter.found.needle = 0; assert.ok(act(S, { type: 'give', id: 'needle', to: 100 }).err); assert.ok(act(S, { type: 'give', id: 'constructor', to: 100 }).err);
});

test('whoever is let go leaves behind what it carried', () => {
  const S = strong(2); S.hunter.found.sword = 0; ok(S, { type: 'give', id: 'sword', to: 101 }); ok(S, { type: 'release', id: 101 }); assert.equal(S.hunter.found.sword, 0); ok(S, { type: 'give', id: 'sword', to: 100 }); assert.equal(S.shadows[0].holds, 'sword');
});

test('until one of your shadows has something to carry, a gate within reach has the sword', () => {
  const sword = S => S.map.filter(t => W.canReach(S, t) && W.carried(S, t.gate)?.id === 'sword');
  for (let seed = 1; seed <= 15; seed++) {
    const S = newGame(seed); assert.equal(sword(S).length, 0, 'nobody there to carry it'); S.shadows.push({ id: 90, sp: 'bat', form: 0, lv: 2, xp: 0, mettle: 2 }); assert.ok(sword(S).length, 'the next of the first gates'); const t = sword(S)[0]; S.hunter.lv = 40; S.party = [90]; ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); ok(S, { type: 'leave' }); assert.equal(S.raid.find.id, 'sword'); ok(S, { type: 'give', to: 90 }); assert.equal(sword(S).length, 0, 'there is only one');
    const L = strong(seed); for (const t of L.map) if (t.gate) t.gate = null; ok(L, { type: 'endDay' }); assert.ok(L.map.some(t => W.canReach(L, t) && PIECES[W.carried(L, t.gate)?.id]?.arm), 'later on that or another weapon');
  }
});

/* ---------- campaigns from before ---------- */

const before = (seed, f = () => {}) => { const S = strong(seed, 'story'); S.hunter.lv = 9; S.hunter.wil = 3; S.stats.raids = 4; S.stats.gates[0] = 4; f(S); delete S.hunter.found; delete S.hunter.worn; for (const t of S.map) if (t.gate) delete t.gate.gear; return validSave(JSON.parse(JSON.stringify(S))); };
test('whoever was playing before beasts carried anything finds a coat and a banner waiting, and the needle and the sword are next', () => {
  const T = before(3, S => { S.story.shut = ['warden']; }); assert.ok(T); assert.deepEqual(Object.keys(T.hunter.found).sort(), ['door', 'moss', 'pack']); assert.equal(T.hunter.found.moss, 1, 'of your own rank'); assert.equal(T.waiting.how, 'pockets');
  assert.deepEqual(validSave(JSON.parse(JSON.stringify(T))), T, 'once'); const html = U.sheet(T, { type: 'waiting' }, {}); assert.match(words(html), /Moss coat/); assert.match(words(html), /Pack banner/); assert.match(words(html), /The shut door/); assert.match(words(html), /The next gate has a better one/, 'and where to find a blade'); const b = buttons(html).find(b => b.a.type === 'unpack'); ok(T, b.a); assert.equal(T.hunter.worn.blade, null); assert.ok(T.hunter.worn.coat && T.hunter.worn.banner); assert.equal(T.waiting, undefined); assert.ok(act(T, b.a).err);
  let others = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const S = before(seed, B => { for (const t of B.map.filter(t => t.land && !t.hall && !t.gate).slice(0, 6)) W.openGate(B, t, 9); }), t = S.map.find(t => t.gate && W.canReach(S, t) && W.carried(S, t.gate)?.id === 'sword'); assert.ok(t, 'a gate within reach has the sword'); others += S.map.filter(x => x !== t && W.carried(S, x.gate)).length; S.raids = 2; ok(S, { type: 'unpack' }); ok(S, { type: 'gate', i: t.i }); const d = S.raid.doors; assert.ok(d.some(x => slot(x) === 'blade') && d.every(x => x.prize.k === 'gear' && x.prize.rank === S.raid.rank), JSON.stringify(d)); if (!['spider', 'crab'].includes(S.raid.sp)) assert.deepEqual(d.map(x => x.prize.id).sort(), ['barnacle', 'needle']);
  }
  assert.ok(others > 10, `gates from before have something, too: ${others}`); const N = newGame(3); delete N.hunter.found; delete N.hunter.worn; const M = validSave(JSON.parse(JSON.stringify(N))); assert.deepEqual(M.hunter.found, {}, 'nobody has been anywhere yet'); assert.equal(M.waiting, undefined); assert.equal(newGame(3).waiting, undefined); assert.deepEqual(newGame(3).hunter.found, {});
});

test('in the middle of a raid from before, gear is behind the next doors', () => {
  for (let seed = 1; seed <= 10; seed++) { const T = before(seed, S => { enter(S, 14, 'boar'); S.raid.doors = [{ type: 'cache' }, { type: 'fight', sp: 'crow', lv: 9 }]; S.raid.met = ['crow']; delete S.raid.gearAt; }); assert.ok(T.raid); ok(T, { type: 'door', k: 0 }); assert.equal(T.raid.idx, 1); const d = T.raid.doors; assert.ok(d.some(x => slot(x) === 'blade') && d.every(x => x.prize.k === 'gear')); }
});

test('foes are made for somebody with gear, but not in a raid that was on before there was any', () => {
  const foe = f => { const T = before(3, S => { enter(S, 14, 'boar'); S.raid.doors = [{ type: 'fight', sp: 'crow', lv: 14 }, { type: 'fight', sp: 'crow', lv: 14 }]; delete S.raid.gearAt; }); f(T); ok(T, { type: 'door', k: 0 }); return T.raid.battle.enemy; }, then = foe(() => {}), now = foe(T => { delete T.raid.old; });
  assert.ok(now.max > then.max * 1.15 && now.atk > then.atk * 1.02, `${then.max} health then, ${now.max} now`); const S = strong(3); enter(S, 14); assert.ok(!('old' in validSave(JSON.parse(JSON.stringify(S))).raid));
});

test('a present for another guild is still one', () => {
  const S = strong(7); S.gold = 999; const r = S.rivals[0], rel = r.rel; ok(S, { type: 'gift', r: r.id }); assert.ok(r.rel > rel); assert.ok(S.gold < 999);
});

test('a save with something odd in the bag loses that and nothing else', () => {
  const S = strong(7); S.hunter.found = { needle: 2, club: 3, moss: 9, kiln: -1, foil: 1.5, crab: null, pack: 0, sword: 1, ember: 0 }; S.hunter.worn = { blade: 'needle', coat: 'moss', banner: 'needle', hat: 'pack' }; S.shadows[0].holds = 'sword'; S.shadows[1].holds = 'sword'; S.shadows[2].holds = 'needle';
  const T = validSave(JSON.parse(JSON.stringify(S))); assert.deepEqual(T.hunter.found, { needle: 2, pack: 0, sword: 1, ember: 0 }); assert.deepEqual(T.hunter.worn, { blade: 'needle', coat: null, banner: null }); assert.deepEqual(T.shadows.map(s => s.holds), ['sword', undefined, undefined]);
  for (const bad of [[], 'x', 3, null]) { const V = strong(7); V.hunter.found = bad; V.hunter.worn = bad; V.waiting = bad; V.last = bad; V.shadows[0].holds = bad; const X = validSave(JSON.parse(JSON.stringify(V))); assert.ok(X); assert.equal(typeof X.hunter.found, 'object'); assert.deepEqual(Object.keys(X.hunter.worn), ['blade', 'coat', 'banner']); assert.equal(X.waiting, undefined); ok(X, { type: 'endDay' }); }
  const G = strong(7), t = near(G); W.openGate(G, t, 9); t.gate.gear = 'yes'; const H = validSave(JSON.parse(JSON.stringify(G))); assert.ok(H); assert.ok(words(U.panel(H, t.i))); const L = find(enter(strong(2), 12, 'golem'), 'needle'); L.raid.find = { id: 'club', rank: 2 }; assert.equal(validSave(JSON.parse(JSON.stringify(L))).raid.phase, 'doors', 'the raid goes on');
  const D = enter(strong(2), 12, 'golem'); two(D, 'needle'); D.raid.doors[0].prize.id = 'club'; D.raid.party[1].holds = 'club'; const O = validSave(JSON.parse(JSON.stringify(D))); assert.equal(cards(O).length, 2); ok(O, { type: 'door', k: 0 }); win(O); assert.equal(O.raid.phase, 'doors');
  const K = enter(strong(5), 9, 'jelly', { gear: 'storm' }); K.raid.idx = K.raid.rooms; ok(K, { type: 'door', k: 0 }); win(K); K.raid.left = { id: 'club', rank: 1 }; const E = validSave(JSON.parse(JSON.stringify(K))); ok(E, { type: 'leave' }); assert.equal(E.raid.phase, 'done');
});

/* ---------- what you see of it ---------- */

const pic = id => `img/gear-${id}.webp`, seen = (html, id, rank) => { const s = words(html); assert.ok(pictures(html).includes(pic(id)), `a picture of ${id}`); assert.ok(s.includes(PIECES[id].name) && s.includes(`${RANKS[rank]}-rank`), s); assert.ok(s.includes(does(id, rank)), `${does(id, rank)} in: ${s}`); };

test('what you find fills the screen, says what it does, and what you use now', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'needle', 1), html = R.raidView(S); seen(html, 'needle', 1); assert.ok(words(html).includes('Blade, D-rank, +10% attack'), words(html)); assert.ok(words(html).includes(PIECES.needle.dry)); assert.deepEqual(buttons(html).map(b => [b.says, b.a.type, b.glows]), [['Use it', 'wear', true]], 'with nothing in your hand there is nothing to think about');
  const T = enter(strong(2), 12, 'golem'); T.hunter.found = { foil: 0 }; T.hunter.worn.blade = 'foil'; find(T, 'needle', 1); const both = R.raidView(T); seen(both, 'needle', 1); seen(both, 'foil', 0); assert.match(words(both), /You're using .{5,30}/); assert.deepEqual(buttons(both).map(b => [b.says, b.a.type]), [['Use it You keep both', 'wear'], ['Keep it for later', 'keep']]);
  const N = enter(strong(2), 12, 'golem'); N.hunter.found = { needle: 0 }; N.hunter.worn.blade = 'needle'; find(N, 'needle', 2); const more = R.raidView(N); seen(more, 'needle', 2); assert.match(words(more), /The same again, only better/); assert.deepEqual(buttons(more).map(b => [b.says, b.a.type]), [['Go on', 'keep']]); assert.doesNotMatch(words(more), /You're using/);
});

test('something for a shadow asks who gets it, and shows what each of them has already', () => {
  const S = enter(strong(2), 12, 'golem'); S.hunter.found.ember = 1; S.shadows[1].holds = 'ember'; find(S, 'sword', 1); const html = R.raidView(S), b = buttons(html); seen(html, 'sword', 1); assert.match(words(html), /Who gets it\?/); assert.deepEqual(b.map(b => [b.a.type, b.a.to]), [['give', 100], ['give', 101], ['give', 102], ['keep', undefined]]);
  for (const [k, sh] of S.shadows.entries()) { assert.ok(b[k].says.includes(SPECIES[sh.sp].names[2]), b[k].says); assert.ok(pictures(b[k].html).some(s => s.includes(`${sh.sp}-2-shadow`))); } assert.ok(b[1].says.includes(PIECES.ember.name) && pictures(b[1].html).includes(pic('ember'))); ok(S, b[0].a); assert.equal(S.shadows[0].holds, 'sword');
  const A = enter(strong(2), 12, 'golem'); A.raid.party.splice(1); A.raid.lead = 0; A.party = []; find(A, 'sword', 1); assert.deepEqual(buttons(R.raidView(A)).map(b => b.a.type), ['keep'], 'nobody there to take it');
});

test('whatever beast, boss or shadow it comes from, there is a line for it, and it stays the same while you look', () => {
  const line = S => words(/<div class="log"[^>]*>([\s\S]*?)<\/div>/.exec(R.raidView(S))[1]), all = new Set();
  const first = find(enter(strong(2), 12, 'golem'), 'needle'); assert.match(line(first), /rings on the floor/i); ok(first, { type: 'keep' }); const at = S => { const l = line(S); assert.equal(line(S), l); assert.equal(line(validSave(JSON.parse(JSON.stringify(S)))), l, 'also after you have been away'); all.add(l); return l; };
  for (let day = 2; day < 12; day++) { const S = enter(Object.assign(strong(2), { day }), 12, 'golem'); S.hunter.found.moss = 0; at(find(S, 'foil')); } assert.ok(all.size > 2, 'not always the same one');
  const boss = (f, id = 'storm') => { const S = enter(strong(5), 9, 'jelly', { gear: id }); S.hunter.found.moss = 0; S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); f(S); assert.equal(S.raid.phase, 'loot'); return at(S); };
  const up = boss(S => { S.raid.bind.sure = true; S.raid.bind.tries = 1; ok(S, { type: 'bind' }); }), gone = boss(S => ok(S, { type: 'leave' })); assert.notEqual(up, gone); for (const l of all) assert.ok(l.length > 15 && l.length < 76 && /[.?!]$/.test(l), l);
});

test('your gear comes first on the Hunter page, one tile for each place', () => {
  const S = strong(3); S.hunter.found = { needle: 1, foil: 0, moss: 2, sword: 1 }; S.hunter.worn = { blade: 'needle', coat: 'moss', banner: null }; const html = U.hunterView(S), s = words(html), open = buttons(html).filter(b => b.a?.type === 'gearall'); assert.ok(s.indexOf('Gear') < s.indexOf('Stats'), s); assert.match(s, /3 of 20/);
  assert.deepEqual(open.map(b => b.a.slot), ['blade', 'coat', 'banner']); assert.deepEqual(open.map(b => pictures(b.html)), [[pic('needle')], [pic('moss')], []]); assert.ok(open[0].says.includes(PIECES.needle.name) && open[0].says.includes(PIECES.needle.short), open[0].says); assert.match(open[2].says, /Your old banner/);
});

test('the page of a place has what you use, the smith, whatever else you have, and who carries the rest', () => {
  const S = strong(3); S.gold = 500; S.hunter.found = { needle: 1, foil: 0 }; S.hunter.worn.blade = 'foil'; S.hunter.gear.blade = 2; const html = U.sheet(S, { ui: 'sheet', type: 'gearall', slot: 'blade' }, {}), s = words(html), b = buttons(html);
  for (const id in PIECES) assert.equal(pictures(html).includes(pic(id)), PIECES[id].slot === 'blade', id); seen(html, 'needle', 1); seen(html, 'foil', 0); assert.ok(s.includes(PIECES.foil.dry)); assert.match(s, /Your attack \+15%/, 'what the smith and the blade come to'); assert.deepEqual(b.filter(b => b.a?.type === 'gear').map(b => b.a.k), ['blade']); assert.deepEqual(b.filter(b => b.a?.type === 'wear').map(b => b.a.id), ['needle'], 'only what you have and do not use');
  for (const sp of ['serpent', 'briar', 'bat']) { assert.ok(s.includes(SPECIES[sp].names[0]), `who carries it: ${sp}`); assert.ok(pictures(html).some(p => p.includes(`img/${sp}-0-wild`))); } assert.ok(!s.includes(PIECES.other.name) && !s.includes(GATES.mirror.name), 'the story gives nothing away'); assert.ok(s.includes(PIECES.thorn.short), 'and in a word what it is good for');
  ok(S, b.find(b => b.a?.type === 'wear').a); assert.equal(S.hunter.worn.blade, 'needle'); for (const slot of ['coat', 'banner']) assert.ok(words(U.sheet(S, { type: 'gearall', slot }, {})).length > 200, 'also with nothing in it');
});

test('what a shadow carries is beside it wherever you see it, and can be changed on its page', () => {
  const S = strong(3); Object.assign(S.hunter.found, { sword: 1, ember: 0 }); S.shadows[0].holds = 'sword'; const all = U.shadowsView(S), mine = buttons(all).find(b => b.a?.id === 100 && b.a.type === 'shadow'); assert.ok(pictures(mine.html).includes(pic('sword'))); assert.match(words(all), /2 of 10/); for (const id in PIECES) assert.equal(pictures(all).includes(pic(id)), PIECES[id].slot === 'held', id);
  const page = U.sheet(S, { type: 'shadow', id: 100 }, {}); seen(page, 'sword', 1); const change = buttons(page).find(b => b.a?.type === 'hand'); assert.ok(change); const hand = U.sheet(S, change.a, {}), b = buttons(hand); seen(hand, 'sword', 1); seen(hand, 'ember', 0); assert.deepEqual(b.filter(b => b.a?.type === 'give').map(b => [b.a.id, b.a.to]), [['ember', 100], ['sword', null]]);
  ok(S, b.find(b => b.a?.id === 'ember').a); assert.equal(S.shadows[0].holds, 'ember'); const other = U.sheet(S, { type: 'hand', id: 101 }, {}); assert.ok(words(other).includes(`With ${SPECIES.golem.names[2]} now`), words(other)); const bare = strong(3), none = U.sheet(bare, { type: 'shadow', id: 100 }, {}); assert.ok(!buttons(none).some(b => b.a?.type === 'hand'), 'with nothing to give there is nothing to press');
  enter(S, 12); two(S, 'needle'); S.raid.lead = 1; ok(S, { type: 'door', k: 0 }); assert.ok(pictures(/<div id="lead"[\s\S]*?<div id="foeinfo">/.exec(R.raidView(S))[0]).includes(pic('ember')), 'in a fight as well');
});

test('each of the ten things has a page: what it does, who has it, or who carries it out there', () => {
  const S = strong(3); Object.assign(S.hunter.found, { sword: 1 }); S.shadows[1].holds = 'sword'; const open = buttons(U.shadowsView(S)).filter(b => b.a?.type === 'thing'); assert.equal(open.length, 10); assert.equal(new Set(open.map(b => b.a.id)).size, 10);
  const html = U.sheet(S, open.find(b => b.a.id === 'sword').a, {}), b = buttons(html).filter(b => b.a?.type === 'give'); seen(html, 'sword', 1); assert.ok(words(html).includes(PIECES.sword.dry)); assert.deepEqual(b.map(b => b.a.to).sort(), [100, 102, null], 'anybody but the one who has it, or nobody'); ok(S, b.find(b => b.a.to === 102).a); assert.deepEqual(S.shadows.map(s => s.holds), [undefined, undefined, 'sword']);
  const orb = words(U.sheet(S, { type: 'thing', id: 'egg' }, {})), arm = words(U.sheet(S, { type: 'thing', id: 'cup' }, {})); assert.match(orb, /elite/i); assert.match(orb, /Storm/); assert.match(arm, /boss/i); assert.match(arm, /Flame/); for (const s of [orb, arm]) assert.doesNotMatch(s, /-rank/);
});

test('the buttons of a fight say what your blade does with them, and what the first cut costs', () => {
  const at = (blade, hits = 0) => { const S = enter(strong(2), 12, 'golem'); S.hunter.skills = ['cut', 'step', 'brand']; if (blade) { S.hunter.found[blade] = 1; S.hunter.worn.blade = blade; } two(S, 'moss'); S.raid.lead = 0; ok(S, { type: 'door', k: 0 }); while (S.story.at) read(S); S.raid.hits = hits; S.raid.battle.enemy.hp = S.raid.battle.enemy.max = 1e6; return S; }, by = S => Object.fromEntries(buttons(R.raidView(S)).filter(b => ['cast', 'move'].includes(b.a?.type)).map(b => [b.a.id, b]));
  const none = by(at(null)); assert.match(none.cut.says, /mana/); assert.ok(!Object.values(none).some(b => pictures(b.html).length)); const S = at('needle'), b = by(S); for (const k of ['cut', 'brand', 'strike', 'elem', 'sig']) assert.ok(pictures(b[k].html).includes(pic('needle')), k); assert.match(b.strike.says, /Poison/, 'in words once'); for (const k of ['elem', 'sig']) assert.equal(b[k].says.replace(/\d+ /, ''), none[k].says.replace(/\d+ /, ''), 'what a move does by itself is still there'); for (const k of ['step', 'guard']) assert.ok(!pictures(b[k].html).length, k);
  assert.match(b.cut.says, /free/i); assert.match(b.brand.says, /mana/); ok(S, { type: 'cast', id: 'cut' }); ok(S, { type: 'move', id: 'guard' }); assert.match(by(S).cut.says, /mana/, 'only the first one'); for (const [n, s] of [[0, 'Hit 1 of 3'], [1, 'Hit 2 of 3'], [5, 'Hit 3 of 3']]) assert.ok(by(at('foil', n)).strike.says.includes(s), s);
});

test('whoever is poisoned or cracked has it written on its plate', () => {
  const S = enter(strong(2), 12, 'golem'); two(S, 'moss'); ok(S, { type: 'door', k: 0 }); while (S.story.at) read(S); const B = S.raid.battle, plate = () => words(R.plate(B.enemy, true, B.party[B.lead])); assert.doesNotMatch(plate(), /Poisoned|Cracked/); B.enemy.st.venom = [[3, 2]]; B.enemy.st.crack = 2; assert.match(plate(), /Poisoned/); assert.match(plate(), /Cracked/); B.enemy.st.venom = []; assert.doesNotMatch(plate(), /Poisoned/);
});

test('whoever you have just raised can keep what it holds out to you', () => {
  const S = strong(2), t = near(S); S.party = [100, 101]; t.gate = null; W.openGate(S, t, 4, 'golem', 9); delete t.gate.twist; t.gate.gear = 'sword'; ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); S.raid.bind.sure = true; ok(S, { type: 'bind' }); assert.equal(S.raid.phase, 'loot');
  const id = S.raid.bound, html = R.raidView(S); assert.ok(S.party.includes(id)); assert.match(html, /giver/); assert.deepEqual(buttons(html).map(b => [b.a.type, b.a.to]), [['give', 100], ['give', 101], ['give', id], ['keep', undefined]]); ok(S, { type: 'give', to: id }); assert.equal(S.shadows.find(s => s.id === id).holds, 'sword');
});

test('the map says if what a boss carries is new or better than yours', () => {
  const S = strong(4), t = near(S); W.openGate(S, t, 9, 'jelly', 9); delete t.gate.twist; t.gate.gear = 'storm'; const s = () => words(U.panel(S, t.i)); assert.match(s(), /Bottled weather/); assert.match(s(), /new/i); S.hunter.found.storm = 0; assert.match(s(), /better than yours/i); S.hunter.found.storm = 1; assert.doesNotMatch(s(), /Bottled weather/); t.gate.gear = 'egg'; assert.match(s(), /shadow/i, 'and if it is for a shadow');
});

test('leaving or losing says that you keep the gear, if there is any', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'foil'); ok(S, { type: 'keep' }); assert.match(words(R.retreatSheet(S)), /keep the gear/); const N = enter(strong(2), 12, 'golem'); assert.doesNotMatch(words(R.retreatSheet(N)), /gear/); ok(S, { type: 'retreat' }); const end = R.raidView(S); assert.match(words(end), /keep the gear/); assert.ok(pictures(end).includes(pic('foil'))); ok(N, { type: 'retreat' }); assert.doesNotMatch(words(R.raidView(N)), /gear/);
});

test('whoever has to make room is shown with its stars and with what it carries', () => {
  const S = enter(strong(5), 9, 'jelly'); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); S.hunter.found.sword = 0; S.shadows[0].holds = 'sword'; S.shadows[0].mettle = 3; S.shadows.push(...Array.from({ length: 30 }, (_, k) => ({ id: 300 + k, sp: 'bat', form: 0, lv: 3, xp: 0, mettle: 1 }))); S.raid.bind.sure = true; S.raid.bind.tries = 1; ok(S, { type: 'bind' });
  const b = buttons(R.raidView(S)).find(b => b.a?.id === 100); assert.match(b.html, /3 of 5 stars/); assert.ok(pictures(b.html).includes(pic('sword'))); const ask = U.sheet(S, b.a, {}); assert.match(ask, /3 of 5 stars/); assert.match(words(ask), /Barrow sword/);
});

test('somebody with a free place and something for it is told so', () => {
  const S = strong(3); S.hunter.points = 0; S.hunter.skills = ['cut', 'step', 'sunder', 'relay', 'rise', 'legion']; assert.equal(U.badges(S).hunter, false); S.hunter.found = { moss: 0 }; assert.equal(U.badges(S).hunter, true); assert.match(U.advice(S), /coat/i); S.hunter.worn.coat = 'moss'; assert.equal(U.badges(S).hunter, false);
  const was = U.badges(S).shadows; S.hunter.found.sword = 0; assert.equal(was, false); assert.equal(U.badges(S).shadows, true, 'something for a shadow that nobody has'); assert.match(U.advice(S), /Barrow sword/); ok(S, { type: 'give', id: 'sword', to: 100 }); assert.equal(U.badges(S).shadows, false);
});

test('you are seen with the blade you use, on your page and in a raid', () => {
  const S = strong(3), mine = html => pictures(html).filter(p => p.includes('img/hunter-')); S.hunter.lv = 5; assert.deepEqual(mine(U.hunterView(S)), ['img/hunter-0-wild.webp'], 'your own knife');
  for (const id in PIECES) if (PIECES[id].slot === 'blade') { S.hunter.found[id] = 0; S.hunter.worn.blade = id; const p = mine(U.hunterView(S)); assert.deepEqual(p, [`img/hunter-0-wild-${id}.webp`]); }
  enter(S, 12); two(S, 'needle'); const was = mine(R.raidView(S)); assert.ok(was.length && was.every(p => p === 'img/hunter-0-wild-other.webp'), was.join()); S.hunter.worn.blade = 'thorn'; assert.ok(mine(R.raidView(S)).every(p => p === 'img/hunter-0-wild-thorn.webp'), 'and with another one from then on');
  S.hunter.lv = 40; assert.match(mine(U.hunterView(S))[0], /hunter-2-wild-thorn/); for (const p of ['hunter-0-wild-needle', 'hunter-2-wild-other']) assert.ok(fs.existsSync(new URL(`../img/${p}.webp`, import.meta.url)), p);
});

/* ---------- what somebody who looked closely did not understand ---------- */

const page = (S, type, more = {}) => words(U.sheet(S, { type, ...more }, {})), told = r => r.ev.filter(e => e.t === 'toast').map(e => e.s);
test('what you paid the smith for stands on every tile, also where you still use what you always had', () => {
  const S = strong(3); S.hunter.found = { moss: 1 }; S.hunter.worn = { blade: null, coat: 'moss', banner: null }; S.hunter.gear = { blade: 6, coat: 4, banner: 0 }; const t = buttons(U.hunterView(S)).filter(b => b.a?.type === 'gearall').map(b => b.says);
  assert.match(t[0], /Your old dagger/); assert.match(t[0], /\+30%/); assert.match(t[1], /D-rank, \+16%/); assert.match(t[2], /Your old banner/); assert.doesNotMatch(t[2], /%/); const at = slot => page(S, 'gearall', { slot });
  assert.match(at('blade'), /Your attack \+30%/); assert.match(at('blade'), /All of it comes from the smith/); assert.match(at('coat'), /12% comes from the smith/); for (const slot of ['blade', 'coat', 'banner']) { assert.match(at(slot), /stays, whatever you use/); assert.doesNotMatch(at(slot), /You have no /); }
});

test('the page that greets a campaign from before says what stays and what you put on, and sends you nowhere you cannot go', () => {
  const few = before(3), many = before(3, S => { S.story.shut = ['warden', 'bell']; S.hunter.gear = { blade: 6, coat: 0, banner: 2 }; }), s = page(many, 'waiting'); assert.match(s, /your attack \+30% and your shadows' attack \+6%/); assert.doesNotMatch(page(few, 'waiting'), /smith/);
  assert.match(s, /one of each kind, for now the Moss coat and the Pack banner/); assert.doesNotMatch(page(few, 'waiting'), /for now/, 'when you put on all there is'); ok(many, { type: 'unpack' }); assert.deepEqual(many.hunter.worn, { blade: null, coat: 'moss', banner: 'pack' }, 'and so you do');
  assert.match(page(few, 'waiting'), /old dagger.*The next gate has a better one/); few.hunter.found.needle = 0; few.hunter.worn.blade = 'needle'; assert.doesNotMatch(page(few, 'waiting'), /old dagger|next gate/, 'somebody who was in a raid may have found one by now');
  const F = before(3), land = F.map.filter(t => t.land && !t.hall); for (const t of F.map) t.gate = null; const open = t => { W.openGate(F, t, 9, 'angler', 9); delete t.gate.twist; t.gate.gear = 'spear'; }, far = land.find(t => t.owner === -1 && !W.canReach(F, t)), here = land.findLast(t => t.owner === -1 && W.canReach(F, t)); assert.ok(far && here);
  open(far); assert.doesNotMatch(page(F, 'waiting'), /the boss at/); open(here); assert.ok(page(F, 'waiting').includes(`the boss at ${here.name} `), page(F, 'waiting'));
});

test('whoever sends shadows reads what the boss has before deciding', () => {
  const S = strong(4), t = near(S); W.openGate(S, t, 9, 'crab', 9); delete t.gate.twist; delete t.gate.gear; assert.match(page(S, 'send', { i: t.i }), /bring 28 gold and 8 essence, but no new shadow/); t.gate.gear = 'spear'; assert.match(page(S, 'send', { i: t.i }), /bring 28 gold, 8 essence and the Patient spear, but no new shadow/);
});

test('what a shadow carries is some help when it is sent out or on guard, too', () => {
  const S = strong(4), t = near(S), own = S.map.find(t => t.hall), sh = { id: 103, sp: 'bat', form: 1, lv: 40, xp: 0, mettle: 1 }; S.shadows.push(sh); W.openGate(S, t, 50, 'golem', 9); S.hunter.found.sword = 0; const on = id => { own.guard = id; return W.defence(S, own); }, none = on(null), guard = on(103) - none, sent = W.sendAdds(S, t, sh);
  sh.holds = 'sword'; assert.ok(Math.abs(W.sendAdds(S, t, sh) / sent - 1.2) < 1e-9); assert.ok(Math.abs((on(103) - none) / guard - 1.2) < 0.05, 'a fifth more'); for (const s of [page(S, 'thing', { id: 'sword' }), page(S, 'shadow', { id: 103 }), page(S, 'help')]) assert.match(s, /sent out or on guard/i); assert.doesNotMatch(page(S, 'shadow', { id: 100 }), /sent out or on guard/i, 'not of somebody with empty hands');
});

test('nothing is lost when you use something else, and you are told so', () => {
  const T = enter(strong(2), 12, 'golem'); T.hunter.found = { foil: 0 }; T.hunter.worn.blade = 'foil'; find(T, 'needle', 1); assert.match(words(R.raidView(T)), /You're using the Duelist's courtesy/); assert.match(words(R.raidView(T)), /You keep both/);
  const S = enter(strong(2), 12, 'golem'), name = SPECIES.golem.names[2]; Object.assign(S.hunter.found, { sword: 0, ember: 0 }); S.shadows[0].holds = 'sword'; find(S, 'pearl'); assert.deepEqual(told(ok(S, { type: 'give', to: 100 })), [`${name} gives you back the Barrow sword`]); S.raid = null;
  assert.deepEqual(told(ok(S, { type: 'give', id: 'sword', to: 100 })), [`${name} gives you back the Moon pearl`]); for (const a of [{ id: 'pearl', to: 101 }, { id: 'pearl', to: null }, { id: 'sword', to: 100 }, { id: 'sword', to: 102 }]) assert.deepEqual(told(ok(S, { type: 'give', ...a })), [], 'nobody had to give anything back');
  const W2 = strong(2); Object.assign(W2.hunter.found, { sword: 0, ember: 0 }); W2.shadows[1].holds = 'sword'; W2.waiting = { how: 'sent', ids: ['ember'] }; assert.deepEqual(told(ok(W2, { type: 'give', id: 'ember', to: 101 })), [`${SPECIES.crow.names[2]} gives you back the Barrow sword`]);
});

test('something for a shadow can wait for whoever is not there', () => {
  const S = find(enter(strong(2), 12, 'golem'), 'sword'), keep = S => buttons(R.raidView(S)).find(b => b.a.type === 'keep').says; assert.match(keep(S), /^Keep it for later .*Shadows/); const T = enter(strong(2), 12, 'golem'); T.hunter.found = { foil: 0 }; T.hunter.worn.blade = 'foil'; find(T, 'needle', 1); assert.equal(keep(T), 'Keep it for later');
});

test('an elite is called tougher before you open its door', () => {
  const S = enter(strong(2), 12, 'golem'); two(S, 'ember'); S.raid.doors[0].type = 'elite'; assert.match(cards(S)[0], /elite ?, tougher/); assert.doesNotMatch(cards(S)[1], /elite|tougher/); assert.match(page(S, 'help'), /Elites are tougher/);
});

test('at the very first doors you are told that what a beast carries becomes yours', () => {
  const S = newGame(3); ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); while (S.story.at) read(S); assert.match(words(R.raidView(S)), /you take what it carries/);
});

test('the last door shows what the boss behind it carries', () => {
  const at = more => { const S = enter(strong(5), 9, 'jelly', more); S.raid.idx = S.raid.rooms; return buttons(R.raidView(S)).find(b => b.a?.type === 'door'); }, yes = at({ gear: 'storm' }), no = at({}); assert.ok(pictures(yes.html).includes(pic('storm'))); assert.match(yes.says, /Bottled weather More mana/, 'the way every other door does'); assert.doesNotMatch(no.html, /prize/);
  const S = strong(6), t = near(S); t.gate = null; W.openGate(S, t, 20, GATES.bell.sp, 9); delete t.gate.twist; delete t.gate.gear; t.gate.story = 'bell'; S.story.done.push('bell-door'); ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; const tale = buttons(R.raidView(S)).find(b => b.a?.type === 'door'); assert.match(tale.says, /nobody else has/); assert.ok(!pictures(tale.html).includes(pic('bell')), 'the story gives nothing away');
});

test('the Shadows page shows who has what, and what nobody has while somebody could carry it', () => {
  const S = strong(3); Object.assign(S.hunter.found, { sword: 0, ember: 0 }); S.shadows[1].holds = 'sword'; const at = id => buttons(U.shadowsView(S)).find(b => b.a?.type === 'thing' && b.a.id === id).html, who = id => pictures(at(id)).filter(p => p.includes('-shadow')), free = id => /class="free"/.test(at(id));
  assert.deepEqual(who('sword'), ['img/crow-2-shadow.webp']); assert.deepEqual(who('ember'), []); assert.deepEqual(['sword', 'ember', 'pearl'].map(free), [false, true, false]); assert.match(U.shadowsView(S), new RegExp(`aria-label="Barrow sword, with ${SPECIES.crow.names[2]}"`)); Object.assign(S.hunter.found, { lid: 0, cup: 0 }); S.shadows[0].holds = 'lid'; S.shadows[2].holds = 'cup'; assert.equal(free('ember'), false, 'nobody in the party has a free hand');
});

test('the sword is counted in the attack on its page', () => {
  const S = strong(3); S.hunter.found.sword = 2; const at = () => /(\d+( \+\d+%)?) Attack/.exec(page(S, 'shadow', { id: 100 }))[1]; assert.match(at(), /^\d+$/); S.shadows[0].holds = 'sword'; assert.match(at(), /^\d+ \+30%$/);
});

test('whoever lets a shadow go sees its picture and its type first, also one that has only just got up', () => {
  for (const up of [false, true]) {
    const S = enter(strong(5), 9, 'jelly'); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); win(S); if (up) { S.shadows.push(...Array.from({ length: 30 }, (_, k) => ({ id: 300 + k, sp: 'bat', form: 0, lv: 3, xp: 0, mettle: 1 }))); S.raid.bind.sure = true; ok(S, { type: 'bind' }); assert.ok(S.raid.bind.up); }
    const { form, lv, mettle } = S.raid.bind, html = U.sheet(S, { type: 'leave' }, {}), s = words(html); assert.ok(pictures(html).some(p => p.startsWith(`img/jelly-${form}`)), pictures(html).join()); assert.match(s, /Storm/); assert.ok(s.includes(`Level ${lv}`) && s.includes(SPECIES.jelly.names[form]), s); assert.ok(html.includes(`${mettle} of 5 stars`));
  }
});

test('a guild that closes a gate keeps what you were promised there, and you read about it', () => {
  for (const days of [9, 1]) { let some = 0, none = 0;
  for (let seed = 1; seed <= 30; seed++) for (const gear of ['storm', undefined]) {
    const S = strong(seed), t = near(S), r = S.rivals[0]; for (const x of S.map) if (x !== t) x.gate = null; t.gate = null; t.owner = r.id; r.calm = 9; W.openGate(S, t, 9, 'jelly', days); delete t.gate.twist; delete t.gate.gear; if (gear) t.gate.gear = gear; assert.ok(W.canReach(S, t)); ok(S, { type: 'endDay' }); const s = page(S, 'report'); if (t.gate?.sp === 'jelly' || /burst/.test(s)) continue;
    if (gear) { some++; assert.match(s, new RegExp(`closed the gate at ${t.name} and kept the Bottled weather\\.`)); } else { none++; assert.doesNotMatch(s, new RegExp(`closed the gate at ${t.name}`), 'there was nothing to lose'); }
  }
  assert.ok(some > 3 && none > 3, `${some}, ${none}`); }
});

test('with a shadow in front, your skills say which hit comes next, where that matters', () => {
  const S = enter(strong(2), 12, 'golem'); S.hunter.skills = ['cut', 'brand']; S.hunter.found.foil = S.hunter.found.needle = 1; S.hunter.worn.blade = 'foil'; two(S, 'moss'); S.raid.lead = 1; ok(S, { type: 'door', k: 0 }); while (S.story.at) read(S); const says = () => Object.fromEntries(buttons(R.raidView(S)).filter(b => b.a?.type === 'cast' || b.a?.type === 'move').map(b => [b.a.id, b.says]));
  for (const [n, s] of [[0, 'Hit 1 of 3'], [1, 'Hit 2 of 3'], [5, 'Hit 3 of 3']]) { S.raid.hits = n; const b = says(); assert.ok(b.cut.includes(s) && b.brand.includes(s), `${n}: ${b.cut}, ${b.brand}`); }
  S.raid.battle.lead = 0; const b = says(); assert.match(b.strike, /Hit 3 of 3/); assert.doesNotMatch(b.cut, /of 3/, 'once is enough'); S.hunter.worn.blade = 'needle'; S.raid.battle.lead = 1; assert.doesNotMatch(says().cut, /Poison/, 'what never changes is not said again');
});

test('a raid whose own lists are damaged goes on to its end', () => {
  for (const bad of ['x', 3, {}, [null], [{ id: 'club', rank: 1 }], [{ id: 'moss', rank: 9 }]]) {
    const S = enter(strong(2), 12, 'golem'); Object.assign(S.raid, { got: bad, met: bad }); two(S, 'foil'); const T = validSave(JSON.parse(JSON.stringify(S))); assert.ok(T); ok(T, { type: 'door', k: 0 }); T.raid.battle.enemy.st.venom = bad; const V = validSave(JSON.parse(JSON.stringify(T))); assert.ok(words(R.raidView(V))); while (V.story.at) read(V); ok(V, { type: 'move', id: 'guard' }); win(V); ok(V, { type: 'keep' }); assert.ok(words(R.raidView(V))); ok(V, { type: 'retreat' }); assert.match(words(R.raidView(V)), /Duelist's courtesy/); ok(V, { type: 'finish' }); assert.equal(V.raid, null);
  }
});

test('what you use gets better more often than what lies in your bag', () => {
  let use = 0, all = 0;
  for (let seed = 1; seed <= 120; seed++) { const S = strong(seed); S.hunter.found = Object.fromEntries(Object.keys(PIECES).map(id => [id, 1])); S.hunter.worn = { blade: 'foil', coat: 'kiln', banner: 'storm' }; Object.assign(S, { day: 30, last: 20 }); enter(S, 26); pairs(S, d => { for (const x of d) if (x.type === 'fight' && x.prize.k === 'gear') { all++; use += Object.values(S.hunter.worn).includes(x.prize.id); } }); }
  assert.ok(all > 100 && use / all > 0.55, `${use} of ${all}`);
  const S = strong(4), t = near(S); S.hunter.found = { eelglass: 1, spear: 1 }; S.shadows[0].holds = 'spear'; for (let n = 0; n < 30; n++) { t.gate = null; W.openGate(S, t, 26, 'serpent', 9); W.load(S, t.gate, 1); assert.equal(t.gate.gear, 'spear', 'a boss that could carry either has the one somebody uses'); }
  let same = 0, orbs = 0; for (let seed = 1; seed <= 120; seed++) { const S = strong(seed); S.hunter.found = Object.fromEntries(Object.keys(PIECES).map(id => [id, 1])); S.shadows[0].holds = 'ember'; Object.assign(S, { day: 30, last: 30 }); enter(S, 26); pairs(S, d => { for (const x of d) if (x.type === 'elite' && PIECES[x.prize.id]?.orb) { orbs++; same += x.prize.id === 'ember'; } }); } assert.ok(orbs > 30 && same / orbs > 0.4, `${same} of ${orbs} orbs`);
});

test('small things are said as they are', () => {
  const S = strong(3); assert.match(does('kiln', 0), /25% of the blow each round/); S.hunter.found.storm = 0; S.hunter.worn.banner = 'storm'; assert.doesNotMatch(page(S, 'gearall', { slot: 'banner' }), /looks after your shadows/, 'the weather looks after you'); assert.doesNotMatch(page(S, 'help'), /Gold buys land, buildings, gear/); assert.doesNotMatch(words(U.shadowsView(S)), /leads/);
  const t = near(S); W.openGate(S, t, 9, 'crab', 9); delete t.gate.twist; t.gate.gear = 'spear'; assert.match(words(U.panel(S, t.i)), /Carries the Patient spear/);
});

const BEFORE = JSON.parse(fs.readFileSync(new URL('./before-gear.json', import.meta.url))); // saved by the last version without gear, by its own simulated player
test('campaigns from the last version without gear go on exactly where they stood, and can be played to their end', () => {
  for (const [name, was] of Object.entries(BEFORE)) {
    const S = validSave(structuredClone(was)); assert.ok(S, name); for (const k of ['seed', 'day', 'gold', 'ess', 'raids', 'dread', 'shadows', 'party', 'seen', 'tech', 'quests', 'rivals', 'stats', 'story', 'report', 'finale']) assert.deepEqual(S[k], was[k], `${name}: ${k}`); assert.deepEqual(S.map.map(t => t.owner), was.map.map(t => t.owner));
    assert.deepEqual(Object.keys(S.hunter.found).sort(), [...GIFT, ...was.story.shut.map(pieceOf)].sort(), 'something to begin with, and what the bosses of the story would have left'); assert.equal(S.waiting.how, 'pockets'); assert.doesNotMatch(U.hud(S) + U.hunterView(S) + U.shadowsView(S) + U.sheet(S, { type: 'waiting' }, {}) + (S.raid ? R.raidView(S) : ''), /undefined|NaN|\[object/, name);
    if (S.raid) { const r = was.raid, now = { ...S.raid }; assert.equal(now.old, 1); delete now.old; assert.deepEqual(now, r, `${name}: the raid`); playRaid(S, 'keen'); } assert.equal(S.raid, null, name); while (!S.over) playDay(S, 'keen'); assert.ok(Object.keys(S.hunter.found).length > (was.day > 40 ? 5 : 12), `${name}: ${Object.keys(S.hunter.found).length} found by the end`);
  }
});
