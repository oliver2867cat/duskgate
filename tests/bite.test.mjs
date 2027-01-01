// Fights with more bite: wearing a boss down until it staggers, and the bosses of the story, who each fight in a way of their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../js/game.js';
import { hunterUnit, shadowUnit, enemyUnit, startBattle, expected, moveOf } from '../js/battle.js';
import { bindChance, cap } from '../js/raid.js';
import { GATES } from '../js/script.js';
import { beatenBy, SPECIES, ELEMENTS } from '../js/data.js';
import { storyFoe } from '../js/raid.js';
import { newGame, staged, read, sweep, onward, gateOf, LESSONS } from './stage.mjs';
import { U, R, words, buttons } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
// A fight under way: three of yours against one foe that has health for hours. The first of yours leads.
export function duel(foe, mine = ['golem', 'crow', 'angler'], { lv = 20, kind = 'boss', form = 1, seed = 1, trick } = {}) {
  const S = newGame(seed); S.hunter.lv = lv; S.shadows = mine.map((sp, k) => ({ id: 100 + k, sp, form, lv, xp: 0, mettle: 1 })); S.party = S.shadows.map(s => s.id);
  const e = typeof foe === 'string' ? enemyUnit(S, foe, form, lv, kind) : foe(S); e.hp = e.max = 1e6; if (trick) e.trick = trick;
  S.raid = { kind: 'gate', i: S.map.find(t => t.hall).i, idx: 1, rooms: 1, lv, sp: e.sp || 'duelist', rank: 2, twist: null, loot: { gold: 0, ess: 0, ins: 0 }, phase: 'battle', mana: 9, lead: 1, party: [hunterUnit(S), ...S.shadows.map(s => shadowUnit(S, s))], title: 'Test gate' };
  const B = S.raid.battle = startBattle(S, S.raid.party, 1, [e], 9); S.story.done.push(...LESSONS);
  return { S, B, e, me: B.party[1] };
}
// One move of yours while the foe does as it is told.
const turn = (S, B, id, intent = 'none') => { B.intent = intent; for (const u of B.party) u.cd = {}; return ok(S, { type: 'move', id }).ev; };
const about = (a, b, why) => assert.ok(Math.abs(a - b) <= 1, `${why || ''} ${a} against ${b}`); // the screen shows whole numbers
const lost = (B, f) => { const was = B.enemy.hp; f(); return was - B.enemy.hp; };

test('strong hits wear a boss down until it staggers, loses its move and takes half as much again', () => {
  for (const [kind, pips] of [['elite', 2], ['boss', 3], ['sovereign', 4]]) for (const mine of ['golem', 'bat']) { // slower and faster than the foe, both strong against it
    const { S, B, e } = duel('jelly', [mine], { kind }); assert.equal(e.pip, pips, kind); const plain = lost(B, () => turn(S, B, 'strike')); assert.equal(e.pip, pips, 'an ordinary blow does nothing to its balance');
    for (let n = 1; n < pips; n++) { const ev = turn(S, B, 'elem'); assert.equal(e.pip, pips - n); assert.ok(!ev.some(x => x.t === 'stagger')); }
    const ev = turn(S, B, 'elem', 'strike'); assert.ok(ev.some(x => x.t === 'stagger')); const moved = x => x.filter(y => y.t === 'use' && y.side === 'e').length;
    let moves = moved(ev); const more = lost(B, () => { moves += moved(turn(S, B, 'strike', 'strike')); }); assert.equal(moves, 1, `${mine}: it loses exactly one move of two`);
    assert.ok(more > plain * 1.3 && more < plain * 1.7, `${kind}: ${plain}, then ${more}`);
    const after = lost(B, () => turn(S, B, 'strike')); assert.ok(after < plain * 1.2, `it stands firm again: ${after}`); assert.equal(e.pip, pips, 'and has its balance back');
  }
  const { e } = duel('jelly', ['golem'], { kind: 'fight' }); assert.ok(!e.pip, 'small foes just fall');
});

test('a move counts once, however many hits it has', () => {
  const { S, B, e } = duel('golem', ['hound', 'stag'], { form: 1 }); e.el = 'thorn'; turn(S, B, 'sig'); assert.equal(e.pip, 2);
  S.hunter.skills.push('legion'); B.mana = 20; ok(S, { type: 'cast', id: 'legion' }); assert.equal(e.pip, 1, 'every shadow at once is still one blow to its balance');
});

test('holding your guard against a heavy blow shakes it too', () => {
  const { S, B, e } = duel('golem', ['golem']), go = (id, intent) => { for (const u of B.party) u.hp = u.max; return turn(S, B, id, intent); }; go('guard', 'heavy'); assert.equal(e.pip, 2); go('guard', 'strike'); assert.equal(e.pip, 2, 'only heavy blows'); go('strike', 'heavy'); assert.equal(e.pip, 2, 'only behind a guard');
  go('guard', 'heavy'); const ev = go('guard', 'heavy'); assert.ok(ev.some(x => x.t === 'stagger')); assert.ok(e.st.open && e.st.stun, 'the next round is yours');
});

test('the screen shows its balance, says when a move will break it, and keeps its numbers honest', () => {
  const { S, B, e, me } = duel('jelly', ['golem']), see = () => buttons(R.raidView(S)), at = id => see().find(b => b.a?.id === id).says; B.intent = 'strike';
  const pips = () => (/class="poise"[^>]*>(.*?)<\/span>/.exec(R.raidView(S))[1].match(/class="on"/g) || []).length; assert.equal(pips(), 3); assert.ok(!/Staggers/.test(at('elem')));
  e.pip = 1; assert.equal(pips(), 1); assert.match(at('elem'), /Staggers it/); assert.ok(!/Staggers/.test(at('strike')));
  const was = +/ (\d+) /.exec(at('strike'))[1]; turn(S, B, 'elem', 'strike'); if (!e.st.stun) e.st.stun = 1; me.cd = {}; assert.match(words(R.raidView(S)), /Staggered/); assert.match(words(R.raidView(S)), /no move/);
  const now = +/ (\d+) /.exec(at('strike'))[1]; assert.ok(Math.abs(now / was - 1.5) < 0.05, `${was} then ${now}`); assert.equal(now, Math.round(expected(S, me, e, moveOf(me, 'strike'))));
});

test('a boss that falls while it staggers is easier to raise, and the button says so', () => {
  const end = open => { const { S, B, e } = duel('jelly', ['golem']); B.intent = 'none'; e.st.open = open; e.hp = 1; ok(S, { type: 'move', id: 'strike' }); onward(S); assert.equal(S.raid.phase, 'bind'); return S; };
  const a = end(0), b = end(1); assert.ok(Math.abs(bindChance(b, false) - bindChance(a, false) - 0.15) < 1e-9); assert.ok(buttons(R.raidView(b)).some(x => x.says.includes(`${Math.round(bindChance(b, false) * 100)}%`))); assert.match(words(R.raidView(b)), /off balance/i); assert.ok(!/off balance/i.test(words(R.raidView(a))));
});

test('a fight saved before there was any staggering goes on as it was', () => {
  const { S, B, e } = duel('jelly', ['golem']); delete e.pip; delete e.pips; for (const u of [e, ...B.party]) delete u.st.open;
  for (let n = 0; n < 6; n++) { turn(S, B, n % 2 ? 'elem' : 'guard', n % 2 ? 'strike' : 'heavy'); R.raidView(S); } assert.ok(e.hp > 0 && Number.isFinite(e.hp)); assert.ok(!e.st.open);
});

/* ---------- the bosses of the story ---------- */

const story = (key, mine, o) => duel(S => storyFoe(S, key, 20), mine, o);
const says = (S, id) => +/ (\d+) /.exec(buttons(R.raidView(S)).find(b => b.a?.id === id).says)[1];
const intent = S => words(/<div id="intent"[^>]*>(.*?)<\/div>/.exec(R.raidView(S))[1]);
// What it goes for by itself over a number of rounds, while you only guard.
const habits = (S, B, n) => Array.from({ length: n }, () => { const was = B.intent; for (const u of B.party) { u.cd = {}; u.hp = u.max; } ok(S, { type: 'move', id: 'guard' }); return was; });

test('the Door Warden is braced: chipping does half, and one guard against its swing makes it stumble', () => {
  const { S, B, e } = story('warden', ['golem', 'crow']); assert.equal(e.name, GATES.warden.boss); assert.equal(e.pips, 2);
  const free = duel(S => { const e = storyFoe(S, 'warden', 20); delete e.trick; return e; }, ['golem', 'crow']); about(says(S, 'strike'), says(free.S, 'strike') / 2); assert.match(words(R.raidView(S)), /Braced/);
  assert.equal(B.intent, 'wind', 'it shows you its swing at once'); ok(S, { type: 'move', id: 'strike' }); assert.equal(B.intent, 'heavy'); ok(S, { type: 'move', id: 'guard' }); assert.ok(e.st.open && e.st.stun, 'it stumbles');
  about(says(S, 'strike'), says(free.S, 'strike') * 1.5, 'it has let go of the door:'); ok(S, { type: 'move', id: 'strike' }); about(says(S, 'strike'), says(free.S, 'strike') / 2, 'then it braces again:');
  const did = habits(S, B, 9); assert.ok(did.filter(x => x === 'heavy').length >= 2, did.join());
});

test('the Drowned Bell tolls on three: everyone is hurt, nobody at the back falls, and a guard stills it', () => {
  const { S, B, e } = story('bell', ['golem', 'crow', 'angler']); const three = () => { while (B.intent !== 'toll') { for (const u of B.party) { u.hp = u.max; u.cd = {}; u.st.shield = 0; } e.st.stun = 0; ok(S, { type: 'move', id: 'strike' }); } };
  const beats = []; for (let n = 0; n < 9; n++) { beats.push(B.intent === 'toll'); for (const u of B.party) { u.hp = u.max; u.cd = {}; } e.st.stun = 0; ok(S, { type: 'move', id: 'strike' }); } assert.deepEqual(beats, [false, false, true, false, false, true, false, false, true]);
  three(); assert.match(intent(S), /22%/); for (const u of B.party) { u.hp = u.max; u.st.shield = 0; } B.party[2].hp = 3; e.st.stun = 0; ok(S, { type: 'move', id: 'strike' });
  for (const k of [0, 1, 3]) assert.ok(Math.abs(B.party[k].hp - Math.round(B.party[k].max * 0.78)) <= 1, `${B.party[k].name}: ${B.party[k].hp} of ${B.party[k].max}`); assert.equal(B.party[2].hp, 1, 'the bell does not finish anyone who is not in front');
  three(); for (const u of B.party) u.hp = u.max; const was = e.pip; ok(S, { type: 'move', id: 'guard' }); assert.ok(B.party.every((u, k) => k === B.lead || u.hp === u.max), 'a guard keeps it from the others'); assert.ok(B.party[B.lead].hp > B.party[B.lead].max * 0.88); assert.ok(e.pip < was || e.st.open, 'and shakes it');
});

test('a swing that goes past you throws the Door Warden just the same, as long as you stood your ground', () => {
  const { S, B, e } = story('warden', ['golem', 'crow']); S.hunter.skills.push('step'); B.intent = 'heavy'; ok(S, { type: 'cast', id: 'step' }); const { ev } = ok(S, { type: 'move', id: 'guard' }); assert.ok(ev.some(x => x.t === 'miss')); assert.ok(e.st.open, 'dodged and guarded');
  const T = story('warden', ['golem', 'crow']); T.S.hunter.skills.push('step'); T.B.intent = 'heavy'; ok(T.S, { type: 'cast', id: 'step' }); ok(T.S, { type: 'move', id: 'strike' }); assert.equal(T.e.pip, T.e.pips, 'only dodged');
});

test('the Understudy says what it is about to become', () => {
  const { S, B, e } = story('understudy', ['golem', 'crow', 'angler']), seen = new Set();
  for (const k of [1, 1, 2, 3, 0, 1, 0, 2, 2]) {
    while (e.beat !== 3) { for (const u of B.party) { u.hp = u.max; u.cd = {}; } assert.match(words(R.raidView(S)), new RegExp(`Can change in ${4 - e.beat} rounds`)); B.intent = 'none'; ok(S, B.lead === k ? { type: 'move', id: 'guard' } : { type: 'swap', k }); }
    for (const u of B.party) { u.hp = u.max; u.cd = {}; } const was = ELEMENTS[e.el].name, say = words(R.plate(e, true, B.party[B.lead])); B.intent = 'none'; ok(S, { type: 'move', id: 'guard' }); const is = ELEMENTS[e.el].name;
    assert.ok(say.includes(is === was ? `Stays ${is} for now` : `${is} after this round`), `${was} to ${is} against ${B.party[B.lead].name}: ${say}`); seen.add(is === was);
  }
  assert.equal(seen.size, 2, 'both happen');
});

test('the Understudy becomes what beats whoever is in front, every third round', () => {
  const { S, B, e } = story('understudy', ['golem', 'crow', 'angler']); e.atk = 1;
  for (const k of [2, 3, 1, 2]) { while (e.beat !== 3) { for (const u of B.party) { u.hp = u.max; u.cd = {}; } ok(S, { type: 'move', id: 'guard' }); } for (const u of B.party) { u.hp = u.max; u.cd = {}; } assert.match(words(R.raidView(S)), /after this round|for now/); const hp = e.hp, pic = e.pic; ok(S, B.lead === k ? { type: 'move', id: 'guard' } : { type: 'swap', k });
    assert.equal(e.el, beatenBy(B.party[k].el), `against ${B.party[k].name}`); assert.equal(SPECIES[e.sp].el, e.el); assert.equal(e.hp, hp, 'a new coat, not a new body'); assert.notEqual(e.pic, pic); assert.equal(e.beat, 1); }
  while (e.beat !== 3) { for (const u of B.party) { u.hp = u.max; u.cd = {}; } ok(S, { type: 'move', id: 'guard' }); } const el = e.el; ok(S, { type: 'swap', k: 0 }); assert.equal(e.el, el, 'you have no element to fear');
});

test('the Tally hits harder the longer one shadow stands in front, and starts again when somebody else steps in', () => {
  const { S, B, e, me } = story('tally', ['golem', 'crow']); e.pips = 0; const says = () => { B.intent = 'strike'; return +/about (\d+)/.exec(intent(S))[1]; }, first = says();
  for (let n = 1; n <= 7; n++) { for (const u of B.party) { u.hp = u.max; u.cd = {}; } B.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); assert.ok(Math.abs(says() / first - (1 + 0.2 * Math.min(5, n))) < 0.06, `round ${n + 1}: ${says()} against ${first}`); }
  assert.match(words(R.raidView(S)), /100% harder/); const hits = []; for (let k = 0; k < 60; k++) { const T = structuredClone(S); T.seed = k * 99991; const h = ok(T, { type: 'move', id: 'strike' }).ev.find(x => x.t === 'hit' && x.side === 'e'); if (h && !h.crit) hits.push(h.n); } assert.ok(Math.abs(hits.reduce((a, b) => a + b) / hits.length / says() - 1) < 0.05, 'the number is what it does');
  B.intent = 'none'; ok(S, { type: 'swap', k: 2 }); B.intent = 'none'; ok(S, { type: 'swap', k: 1 }); assert.equal(e.count, 1, 'one round in front counts as one'); assert.equal(me, B.party[1]);
});

test('your shadow does next what you did last', () => {
  const { S, B, e } = story('mirror', ['golem', 'crow']); assert.equal(e.el, null); const calm = () => { for (const u of B.party) { u.hp = u.max; u.cd = {}; } };
  assert.equal(B.intent, 'strike'); for (const id of ['elem', 'sig', 'guard', 'strike']) { calm(); ok(S, { type: 'move', id }); assert.equal(B.intent, id, `after ${id}`); assert.ok(!/undefined|NaN/.test(intent(S)), intent(S)); }
  calm(); ok(S, { type: 'move', id: 'elem' }); calm(); const own = ok(S, { type: 'move', id: 'strike' }).ev.find(x => x.t === 'hit' && x.side === 'e'); assert.equal(own.el, 'stone', 'in your own colours');
  e.pip = 2; calm(); ok(S, { type: 'move', id: 'sig' }); calm(); assert.equal(e.pip, 2); ok(S, { type: 'move', id: 'guard' }); assert.equal(e.pip, 1, 'a big blow of yours, met with a guard, costs it its balance');
  calm(); ok(S, { type: 'swap', k: 2 }); assert.equal(B.intent, 'strike'); assert.match(words(R.raidView(S)), /what you did last/);
});

test('your shadow takes a skill that hurts for a blow like any other', () => {
  const { S, B, e } = story('mirror', ['golem', 'crow']); S.hunter.skills = ['cut', 'mend', 'sunder', 'brand', 'legion']; const calm = () => { for (const u of B.party) { u.hp = u.max; u.cd = {}; } B.mana = 99; };
  for (const [id, next] of [['cut', 'strike'], ['mend', 'guard'], ['brand', 'strike'], ['sunder', 'guard'], ['legion', 'strike']]) { calm(); ok(S, { type: 'cast', id }); ok(S, { type: 'move', id: 'guard' }); assert.equal(B.intent, next, `${id} from behind a guard`); assert.ok(!/undefined|NaN/.test(intent(S)), intent(S)); }
  calm(); ok(S, { type: 'move', id: 'guard' }); assert.equal(B.intent, 'guard', 'it is not still thinking of the last one'); calm(); ok(S, { type: 'cast', id: 'cut' }); ok(S, { type: 'move', id: 'elem' }); assert.equal(B.intent, 'elem', 'a move of its own comes first'); assert.match(GATES.mirror.hint, /skill/);
});

test('whoever comes out of a gate of the story takes up nobody\'s place', () => {
  const S = newGame(40); staged(S, 'warden-opens', 8); read(S); while (S.shadows.length < cap(S)) S.shadows.push({ id: S.nextId++, sp: 'boar', form: 0, lv: 5, xp: 0, mettle: 1 }); const had = S.shadows.length; S.stats.bound = 3; S.raids = 2; S.hunter.lv = 20;
  ok(S, { type: 'gate', i: gateOf(S, 'warden').i }); for (let n = 0; S.raid.phase !== 'bind' && n < 60; n++) { if (S.story.at) { read(S); continue; } if (S.raid.phase === 'loot') onward(S); else if (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); else { const X = S.raid.battle; Object.assign(X.enemy, { hp: 1, spd: 0 }); X.enemy.st.dodge = 0; X.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); } }
  assert.deepEqual(buttons(R.raidView(S)).filter(b => b.a?.type === 'bind').length, 1, 'nobody has to go for it'); ok(S, { type: 'bind', boost: false }); assert.equal(S.shadows.length, had + 1); assert.equal(S.shadows.at(-1).name, 'Lintel'); assert.equal(cap(S), had + 1); assert.ok(words(U.shadowsView(S)).includes(`${had + 1} of ${had + 1} shadows`));
  S.shadows.at(-1).name = 'Doorstop'; assert.equal(cap(S), had + 1, 'whatever you call it'); const T = structuredClone(S); T.raid.phase = 'bind'; T.raid.bind = { sp: 'crow', form: 0, lv: 3, mettle: 1, tries: 1, sure: true }; T.raid.story = null; T.story.at = null; const many = T.shadows.length; ok(T, { type: 'bind', boost: false }); assert.ok(T.raid.bind.up && T.shadows.length === many, 'anybody else needs one'); S.shadows.pop(); assert.equal(cap(S), had);
});

test('every story gate has its boss, and what is left of it joins you with a name, or asks you for one', () => {
  for (const key in GATES) {
    const S = newGame(40); staged(S, `${key}-opens`, 30); read(S); S.hunter.lv = 28; S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 1, lv: 28, xp: 0, mettle: 1 })); S.party = S.shadows.map(s => s.id); S.stats.bound = 3; S.story.done.push('first'); S.raids = 2;
    const t = gateOf(S, key); ok(S, { type: 'gate', i: t.i }); assert.equal(S.raid.title, GATES[key].name); for (let n = 0; n < 40 && !(S.raid.phase === 'battle' && S.raid.battle.enemy.kind === 'boss'); n++) { R.raidView(S); S.raid.phase === 'loot' ? onward(S) : S.raid.phase === 'doors' ? ok(S, { type: 'door', k: 0 }) : (S.raid.battle.enemy.hp = 1, S.raid.battle.enemy.spd = 0, S.raid.battle.intent = 'none', ok(S, { type: 'move', id: 'strike' })); }
    const e = S.raid.battle.enemy; assert.equal(e.trick, GATES[key].trick); assert.equal(e.name, GATES[key].boss); assert.ok(e.pic, 'it has a look of its own'); assert.equal(S.story.at?.id, `${key}-door`); read(S);
    const beaten = structuredClone(S); ok(beaten, { type: 'retreat' }); assert.ok(words(R.raidView(beaten)).includes(GATES[key].hint), 'losing teaches you its trick'); ok(beaten, { type: 'finish' }); assert.ok(gateOf(beaten, key), 'and it is still there'); beaten.raids = 1; ok(beaten, { type: 'gate', i: t.i }); sweep(beaten); assert.equal(beaten.story.at?.id, `${key}-shut`, 'nobody says the same thing twice');
    const had = S.hunter.points; for (let n = 0; n < 9 && S.raid.phase === 'battle'; n++) { e.hp = 1; e.st.shield = 0; S.raid.battle.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); } onward(S);
    assert.equal(S.hunter.points - had, 2 + 3 * (S.hunter.lv - 28), 'nobody else could have done it');
    if (key === 'mirror') { assert.equal(S.raid.phase, 'done', 'nobody binds their own shadow'); read(S); }
    else { assert.equal(S.raid.phase, 'bind'); assert.equal(S.raid.bind.mettle, 4); const say = buttons(R.raidView(S)).filter(b => b.a?.type === 'bind'); assert.deepEqual(say.map(b => b.a), [{ type: 'bind', boost: false }], 'one word, and nothing to pay'); assert.equal(say[0].says, 'Tell it to get up It will.'); assert.doesNotMatch(words(R.raidView(S)) + words(U.sheet(S, { type: 'leave' }, {})), /%|tries|trying|third try/); ok(S, { type: 'bind', boost: false }); assert.equal(S.raid.phase, 'loot', 'it gets up the first time, and holds out what it kept'); onward(S); assert.equal(S.raid.phase, 'done'); assert.equal(S.story.at?.id, `${key}-shut`); read(S); const sh = S.shadows.at(-1); assert.equal(sh.name, GATES[key].bound); assert.ok(words(R.raidView(S)).includes(sh.name)); }
    assert.match(words(R.raidView(S)), /2 stat points/); assert.match(R.raidView(S), /place-hall/, 'the story has brought you home by then'); ok(S, { type: 'finish' }); assert.ok(!S.story.at);
  }
});

test('a boss of the story does not get over you: every try brings the next one closer', () => {
  for (const key in GATES) {
    const S = newGame(42); staged(S, `${key}-opens`, 30); read(S); S.hunter.lv = 28; S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 1, lv: 28, xp: 0, mettle: 1 })); S.party = S.shadows.map(s => s.id); S.story.done.push('first');
    const t = gateOf(S, key), panel = () => words(U.panel(S, t.i)), leave = () => { ok(S, { type: 'retreat' }); const said = words(R.raidView(S)); ok(S, { type: 'finish' }); return said; };
    const boss = () => { S.raids = 2; ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); if (S.story.at) read(S); return S.raid.battle.enemy; };
    S.raids = 2; ok(S, { type: 'gate', i: t.i }); assert.doesNotMatch(leave(), /%/, 'turning round at the first door hurts nobody'); assert.doesNotMatch(panel(), /still hurt/i);
    let e = boss(); assert.equal(e.hp, e.max, key); e.hp = e.max * 0.4; assert.match(leave(), /70% of its health/); assert.match(panel(), /Still hurt, it starts at 70%/);
    S.raids = 2; ok(S, { type: 'gate', i: t.i }); assert.equal(S.raid.phase, 'doors'); const door = words(R.raidView(S)); assert.match(door, /way in is still clear/); assert.match(door, /Face the boss/, 'nobody fights their way there twice'); assert.equal(buttons(R.raidView(S)).filter(b => b.a?.type === 'door').length, 1);
    leave(); assert.match(panel(), /70%/, 'and it does not get better or worse by itself'); S.report = null; ok(S, { type: 'endDay' }); S.report = null; assert.match(panel(), /70%/);
    e = boss(); about(100 * e.hp / e.max, 70, key); e.hp = e.max * 0.6; leave(); assert.match(panel(), /65%/); // half of what this try did
    for (let n = 0; n < 6; n++) { e = boss(); e.hp = 1; leave(); } assert.match(panel(), /starts at 15%/, 'whoever keeps coming gets through, but there is always a fight left in it'); about(100 * boss().hp / e.max, 15, key);
  }
});

// In front of the one in the chair, with everything said. gone: how many of its crowns have broken already.
const crowned = (gone = 0) => {
  const S = newGame(41); S.hunter.lv = 50; S.shadows = ['golem', 'crow', 'angler'].map((sp, k) => ({ id: 100 + k, sp, form: 2, lv: 50, xp: 0, mettle: 3 })); S.party = S.shadows.map(s => s.id); S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; S.story.done = ['left', ...LESSONS, 'supper', 'enter', 'throne', 'corrie', 'ebbe'];
  ok(S, { type: 'final' }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); const B = S.raid.battle; for (; gone; gone--) B.enemy = B.queue.shift(); return { S, B, e: B.enemy };
};
const mighty = B => { for (const u of B.party) Object.assign(u, { atk: 1e6, spd: 1e6, hp: u.max, cd: {} }); B.mana = 99; };

test('no crown breaks in one round: at half its health it holds, and then does at once what it is known for', () => {
  for (const [gone, known] of [[0, ({ e }) => assert.equal(e.count, 4)], [1, ({ B }) => assert.equal(B.intent, 'toll')], [2, ({ B, e, was }) => { assert.notEqual(e.el, was); assert.equal(e.el, beatenBy(B.party[B.lead].el)); assert.equal(e.beat, 1); }]]) {
    const { S, B, e } = crowned(gone), half = Math.ceil(e.max / 2), was = e.el; S.hunter.skills = ['cut', 'legion', 'eclipse']; mighty(B); B.lead = 1; assert.equal(e.crown, 3 - gone);
    assert.ok(!buttons(R.raidView(S)).some(b => b.a?.type === 'move' && b.glows), 'no button promises to end what cannot end yet');
    const ev = [...ok(S, { type: 'cast', id: 'legion' }).ev, ...turn(S, B, 'strike')]; assert.equal(e.hp, half, `crown ${e.crown}`); assert.ok(ev.some(x => x.t === 'hold')); assert.ok(ev.filter(x => x.t === 'hit' && x.side === 'p').length < 4, 'and nothing more is counted that round'); known({ B, e, was });
    mighty(B); assert.ok(buttons(R.raidView(S)).some(b => b.a?.type === 'move' && b.glows)); const after = turn(S, B, 'strike'); assert.ok(after.some(x => x.t === 'down' && x.side === 'e'), 'the next round it can break'); assert.ok(!after.some(x => x.t === 'hold'));
  }
});

test('a crown that is worn down slowly holds once all the same, and fire does not get past it either', () => {
  const { S, B, e } = crowned(2), half = Math.ceil(e.max / 2); e.hp = half + 5; e.st.burn = 2; e.st.burnDmg = 400; const { ev } = ok(S, { type: 'move', id: 'guard' }); assert.equal(e.hp, half); assert.ok(ev.some(x => x.t === 'hold')); assert.ok(!e.hold);
  e.st.burn = 1; B.intent = 'none'; const was = e.hp; ok(S, { type: 'move', id: 'guard' }); assert.equal(e.hp, was - 400);
});

test('a last fight saved before crowns held goes on as it was', () => {
  const { S, B, e } = crowned(2); delete e.hold; mighty(B); assert.ok(turn(S, B, 'strike').some(x => x.t === 'down' && x.side === 'e'));
});

test('you are told that crowns hold before you go in, and shown where', () => {
  const { S, e } = crowned(2), at = () => R.plate(e, true, S.raid.battle.party[1]); assert.match(at(), /class="half"/); assert.match(words(at()), /at half health/); e.hold = false; assert.doesNotMatch(at(), /class="half"/); assert.doesNotMatch(words(at()), /half health/);
  const T = crowned().S; T.raid = null; assert.match(words(U.sheet(T, { type: 'last' }, {})), /half its health/);
});

test('the Dusk Sovereign has learned something from each of them', () => {
  const { S, B } = crowned(), all = [B.enemy, ...B.queue]; assert.deepEqual(all.map(e => e.trick), ['tally', 'toll', 'turn']); assert.deepEqual(all.map(e => e.pips), [4, 4, 4]);
  for (const e of all) { B.enemy = e; B.intent = 'strike'; assert.ok(!/undefined|NaN/.test(words(R.raidView(S)))); }
});

test('raising a shadow: what you say to it, what the odds are, and essence only where it helps', () => {
  const S = newGame(41); S.hunter.lv = 12; S.shadows = [{ id: 90, sp: 'golem', form: 1, lv: 12, xp: 0, mettle: 1 }]; S.party = [90]; S.ess = 500;
  S.raid = { kind: 'gate', i: S.map.find(t => t.gate).i, lv: 10, rank: 1, sp: 'crow', phase: 'bind', loot: {}, party: [], bind: { sp: 'crow', form: 0, lv: 9, mettle: 2, tries: 3 } };
  const say = () => buttons(R.raidView(S)).filter(b => b.a?.type === 'bind'), pct = x => `${Math.round(bindChance(S, x) * 100)}%`;
  assert.deepEqual(say().map(b => b.a.boost), [false, true]); assert.ok(say()[0].says.startsWith(`Tell it to get up, ${pct(false)}`), say()[0].says); assert.ok(say()[1].says.startsWith(`Pour in essence first, ${pct(true)}`), say()[1].says);
  S.raid.bind.sure = true; S.raid.bind.tries = 1; assert.equal(bindChance(S, false), 1); assert.deepEqual(say().map(b => b.a.boost), [false], 'nobody pays for what is certain'); assert.equal(say()[0].says, 'Tell it to get up It will.');
});

/* ---------- learning it ---------- */

test('your shadow explains the gold marks the first time there is something to see, and never again', () => {
  const at = () => { const X = duel('jelly', ['golem', 'crow']); X.S.story.done = X.S.story.done.filter(id => !LESSONS.includes(id)); return X; }, { S, B, e } = at();
  turn(S, B, 'strike', 'strike'); assert.equal(S.story.at, null, 'nothing has happened yet'); turn(S, B, 'strike', 'wind'); assert.equal(B.intent, 'heavy'); assert.equal(S.story.at?.id, 'swing', 'it is about to swing'); assert.match(read(S).map(v => v.text).join(' '), /guard.*gold marks/i);
  ok(S, { type: 'move', id: 'guard' }); assert.equal(e.pip, 2); assert.equal(S.story.at?.id, 'sway'); assert.match(read(S).map(v => v.text).join(' '), /went out.*stagger/i); for (let n = 0; n < 6; n++) { e.st.stun = 0; turn(S, B, n % 2 ? 'guard' : 'strike', n % 2 ? 'heavy' : 'wind'); assert.equal(S.story.at, null, 'once is enough'); }
  const quick = at(); turn(quick.S, quick.B, 'elem'); assert.equal(quick.S.story.at?.id, 'sway', 'whoever hits it where it hurts hears it then'); read(quick.S); turn(quick.S, quick.B, 'strike', 'wind'); assert.equal(quick.S.story.at, null, 'and need not be told to guard');
  const dark = at(); dark.S.raid.twist = 'dark'; turn(dark.S, dark.B, 'strike', 'wind'); assert.equal(dark.B.intent, 'heavy'); assert.equal(dark.S.story.at, null, 'in the dark nobody can see it coming');
  const old = at(); old.S.story.done.push('warden-door'); turn(old.S, old.B, 'elem'); turn(old.S, old.B, 'strike', 'wind'); assert.equal(old.S.story.at, null, 'the Door Warden has taught it already');
  const fell = at(); fell.B.party[1].hp = 1; fell.e.atk = 1e5; fell.e.spd = 0; turn(fell.S, fell.B, 'elem', 'strike'); assert.equal(fell.B.phase, 'replace'); assert.equal(fell.S.story.at, null, 'not over a body'); ok(fell.S, { type: 'swap', k: 2 }); assert.equal(fell.S.story.at?.id, 'sway');
});
