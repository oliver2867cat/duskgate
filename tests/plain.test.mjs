// What test players had to guess: every one of these is now said, in the place where the question comes up.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { newGame, staged, read, sweep, onward, gateOf } from './stage.mjs';
import { SKILLS, TECH, QUESTS, TWISTS, SPECIES, ELEMENTS, FINAL_DAY } from '../js/data.js';
import { SCENES, GATES } from '../js/script.js';
import * as F from '../js/battle.js';
import { cap } from '../js/raid.js';
import * as W from '../js/world.js';
import * as Y from '../js/story.js';
import { U, R, words, buttons, pictures } from './see.mjs';

const { act } = G, { hunterUnit, shadowUnit, enemyUnit, startBattle, teach } = F, studyCost = n => G.studyCost(n);
const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const add = (S, sp, o = {}) => { const { party = true, ...rest } = o, sh = { id: S.nextId++, sp, form: 0, lv: 5, xp: 0, mettle: 1, ...rest }; S.shadows.push(sh); if (party && S.party.length < 3) S.party.push(sh.id); return sh; };
const home = S => { for (let n = 0; n < 9 && (S.story.at || S.report); n++) S.story.at ? read(S) : ok(S, { type: 'closeReport' }); };
// A fight that is already under way.
const duel = (S, foe, lv, { kind = 'boss', trick, lead = 1 } = {}) => {
  S.story.done.push('warden-door'); // nobody explains the gold marks in the middle of it
  S.raid = { kind: 'gate', i: S.map.find(t => t.hall).i, idx: 1, rooms: 1, lv, sp: foe, rank: 0, twist: null, loot: { gold: 0, ess: 0, ins: 0 }, phase: 'battle', mana: 9, lead, ups: [], party: [hunterUnit(S), ...S.party.map(id => shadowUnit(S, S.shadows.find(s => s.id === id)))], title: 'Test gate' };
  const e = enemyUnit(S, foe, 1, lv, kind); if (trick) teach(e, trick); return S.raid.battle = startBattle(S, S.raid.party, lead, [e], 9);
};
const fell = (S, key) => { for (let n = 0; n < 60 && S.raid.phase !== 'bind' && S.raid.phase !== 'done'; n++) { if (S.story.at) { read(S); continue; } if (S.raid.phase === 'loot') onward(S); else if (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); else { const B = S.raid.battle; Object.assign(B.enemy, { hp: 1, spd: 0 }); B.enemy.st.dodge = B.enemy.st.shield = 0; B.intent = 'none'; B.party[B.lead].st.stun = 0; ok(S, { type: 'move', id: 'strike' }); } } return key; };

/* ---------- your land ---------- */

test('a gate on your own land says what it keeps from you, on its panel and in the morning', () => {
  const S = newGame(7), t = W.landNear(S, S.map.find(t => t.hall).i)[0]; Object.assign(t, { owner: 0, terrain: 'plain', gate: null, b: { type: 'archive', lv: 2 } });
  const all = W.income(S); W.openGate(S, t, 5, 'boar', 6); const now = W.income(S), said = words(U.panel(S, t.i));
  assert.equal(all.gold - now.gold, 8); assert.equal(all.ins - now.ins, 7); assert.ok(said.includes('It costs you 8 gold and 7 insight a day.'), said);
  t.b = { type: 'yard', lv: 1 }; assert.ok(words(U.panel(S, t.i)).includes('It costs you 8 gold a day. Nobody trains here.')); t.gate.twist = 'crown'; t.gate.way = 'toll'; assert.match(words(U.panel(S, t.i)), /−8 gold a day, no training\. *Crowned/, 'shorter when there is more to say'); delete t.gate.twist; delete t.gate.way;
  t.owner = -1; assert.doesNotMatch(words(U.panel(S, t.i)), /costs you|a day|trains/, 'only your own');
  t.owner = 0; staged(S, 'warden-opens', 8); read(S); const own = S.map.find(t => t.gate?.story); own.owner = 0; assert.doesNotMatch(words(U.panel(S, own.i)), /costs you|a day|trains/, 'a gate of the story stops nobody working');
  const odd = who => { let n = 0; for (let k = 0; k < 200; k++) { const x = S.map.find(t => t.land && t.owner === who); W.openGate(S, x, 20, 'boar', 6); n += !!x.gate.twist; x.gate = null; } return n; }; assert.equal(odd(0), 0, 'its price is enough to think about'); assert.ok(odd(-1) > 40);
  let mine = 0, near = 0;
  for (let seed = 1; seed < 40; seed++) {
    const S = newGame(seed); for (const t of W.landNear(S, S.map.find(t => t.hall).i)) { t.gate = null; t.owner = 0; } const { news } = W.nextDay(S);
    for (const n of news.filter(n => n.k === 'gate')) { const own = S.map[n.i].owner === 0; own ? mine++ : near++; assert.equal(/on your land.*gives you nothing until it is closed/.test(n.s), own, n.s); }
  }
  assert.ok(mine > 5 && near > 5, `${mine} on your land, ${near} beside it`);
});

test('land you have just taken has three quiet nights', () => {
  let later = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = newGame(seed * 7), t = S.map.find(t => t.owner === -1 && t.land && !t.gate && W.touches(S, t)); S.gold = 999; ok(S, { type: 'claim', i: t.i });
    for (let night = 1; night <= 9; night++) { if (t.gate) t.gate = null; S.story.last = S.day + 1; ok(S, { type: 'endDay' }); S.report = null; S.story.at = null; t.owner = 0; if (night <= 3) assert.ok(!t.gate, `night ${night}, seed ${seed}`); else if (t.gate) later++; }
  }
  assert.ok(later > 10, `after that they do come: ${later}`);
  const S = newGame(3); for (const t of S.map) if (t.land && t.owner === -1) { t.owner = 0; t.gate = null; t.since = S.day; } const { news } = W.nextDay(S); assert.ok(news.some(n => n.k === 'gate'), 'with nothing but new land there is still a gate to raid');
});

test('a gate nobody could reach costs you nothing, and the first Dread says what it does', () => {
  const lose = (S, pickOne) => { for (const t of S.map) if (t.gate) t.gate = null; const t = S.map.find(pickOne); W.openGate(S, t, 3, 'boar', 1); const was = S.dread, { news } = W.nextDay(S); return [S.dread - was, news.filter(n => n.i === t.i && /burst/.test(n.s)).map(n => n.s)]; };
  const wild = S => t => t.land && t.owner === -1 && !W.touches(S, t), S = newGame(12); assert.deepEqual(lose(S, wild(S)), [0, []], 'far away: nothing to know');
  const T = newGame(12), near = t => t.land && t.owner === -1 && W.touches(T, t), [first, said] = lose(T, near); assert.equal(first, 1); assert.match(said[0], /burst in the wilds. Dread rose by 1, and Dread makes the Dusk Sovereign stronger./);
  const [again, then] = lose(T, near); assert.equal(again, 1); assert.doesNotMatch(then[0], /stronger/, 'once is enough');
  const X = newGame(12), own = W.landNear(X, X.map.find(t => t.hall).i)[0]; own.owner = 0; const [two, bad] = lose(X, t => t === own); assert.equal(two, 2); assert.match(bad[0], /You lost the region. Dread rose by 2/);
  assert.match(words(U.sheet(S, { type: 'help' }, {})), /too far away/i);
});

test('a gate says who of yours beats what is in it, and the danger word counts them', () => {
  const S = newGame(5), t = S.map.find(t => t.gate); S.hunter.lv = 20; Object.assign(t.gate, { first: false, sp: 'boar', lv: 21, rank: 2, twist: null }); const see = () => words(U.panel(S, t.i)), word = () => /Easy|Even fight|Hard|Deadly/.exec(see())[0];
  add(S, 'golem', { lv: 20 }); add(S, 'crow', { lv: 20 }); add(S, 'angler', { lv: 20 }); assert.match(see(), /C-rank, bursts in \d days Stone Hard Level 21 Thorn beats it\.(?! \w+ is)/); assert.equal(word(), 'Hard');
  const far = add(S, 'briar', { lv: 20, party: false, name: 'Moth' }); assert.match(see(), /Thorn beats it\. Moth is resting\./); assert.equal(word(), 'Hard', 'nobody helps from bed');
  t.gate.sent = [far.id]; assert.doesNotMatch(see(), /Moth/, 'nor can somebody who is out'); t.gate.sent = [];
  S.party[2] = far.id; assert.match(see(), /Thorn beats it\. Moth is with you\./); assert.equal(word(), 'Even fight'); const best = add(S, 'stag', { lv: 24, name: 'Ash' }); S.party[1] = best.id; assert.match(see(), /Ash is with you/, 'the strongest of them');
});

/* ---------- fights ---------- */

test('whoever is stunned has one button that says so, and may still swap or use a skill', () => {
  const S = newGame(5); add(S, 'golem'); add(S, 'crow'); const B = duel(S, 'boar', 5); B.party[1].st.stun = 1; B.intent = 'strike';
  const all = buttons(R.raidView(S)), moves = all.filter(b => b.a?.type === 'move'); assert.equal(moves.length, 1); assert.match(moves[0].says, /^Lose this turn Pebblit is stunned/); assert.ok(!moves[0].off);
  assert.ok(all.some(b => b.a?.type === 'cast' && !b.off)); assert.ok(all.filter(b => b.a?.type === 'swap' && !b.off).length >= 2);
  const { ev } = ok(S, moves[0].a); assert.ok(ev.some(e => e.t === 'text' && /Pebblit is stunned/.test(e.s))); assert.ok(!ev.some(e => e.t === 'use' && e.side === 'p')); assert.equal(B.party[1].st.stun, 0); assert.equal(buttons(R.raidView(S)).filter(b => b.a?.type === 'move').length, 4);
  B.party[1].st.stun = 1; ok(S, { type: 'swap', k: 2 }); assert.equal(B.party[1].st.stun, 0, 'stepping back costs the turn already');
});

test('a move you lost is nothing your shadow could copy', () => {
  const S = newGame(5); add(S, 'golem', { form: 1 }); add(S, 'crow'); const B = duel(S, 'duelist', 5, { trick: 'mirror' });
  ok(S, { type: 'move', id: 'sig' }); assert.equal(B.intent, 'sig'); B.party[1].hp = B.party[1].max; B.party[1].st.stun = 1; ok(S, { type: 'move', id: 'elem' }); assert.equal(B.intent, 'strike');
  let caught = 0;
  for (let seed = 1; seed < 200 && caught < 5; seed++) { // stunned before your own turn came
    const S = newGame(5); S.seed = seed * 7919; add(S, 'golem', { form: 1 }); const B = duel(S, 'duelist', 5, { trick: 'mirror' }); Object.assign(B.enemy, { spd: 999, atk: 1, echo: 'storm' }); B.intent = 'elem'; const { ev } = ok(S, { type: 'move', id: 'sig' }); if (!ev.some(e => /is stunned/.test(e.s || ''))) continue; caught++; assert.equal(B.intent, 'strike');
  }
  assert.ok(caught, 'it does happen');
});

test('a foe is staggered as long as it will lose its move, and off balance after that', () => {
  const S = newGame(5); add(S, 'golem'); const B = duel(S, 'crow', 5), e = B.enemy; e.st.open = 2; e.st.stun = 1; e.pip = 0;
  const say = () => words(R.plate(e, true, B.party[1])); assert.match(say(), /Staggered/); assert.doesNotMatch(say(), /Off balance|Stunned/);
  e.st.stun = 0; assert.match(say(), /Off balance/); assert.doesNotMatch(say(), /Staggered/); assert.match(words(U.sheet(S, { type: 'help' }, {})), /off balance/i);
  e.st.stun = e.st.open = 0; e.pip = 1; B.intent = 'heavy'; const { ev } = ok(S, { type: 'move', id: 'guard' }); assert.equal(ev.find(x => x.t === 'stagger').stun, 1, 'the screen can follow it blow by blow');
});

test('a skill that hurts says how much, and keeps its word', () => {
  for (const id of ['cut', 'brand', 'legion', 'eclipse']) for (const low of [false, true]) {
    const S = newGame(5); S.hunter.lv = 40; S.hunter.agi = -99; S.hunter.skills = [id, 'mend']; add(S, 'golem', { lv: 40, form: 2 }); add(S, 'crow', { lv: 40, form: 2 }); const B = duel(S, 'jelly', 40), e = B.enemy; B.mana = 20; e.max = e.hp = 90000; if (low) e.hp = 20000;
    const n = Math.round(F.skillBlow(S, B, id)), b = buttons(R.raidView(S)); assert.ok(n > 0); assert.equal(b.find(b => b.a?.id === id).says, `${SKILLS[id].name} ${n} ${SKILLS[id].cost} mana`); assert.equal(b.find(b => b.a?.id === 'mend').says, 'Mend 5 mana');
    const was = e.hp; ok(S, { type: 'cast', id }); assert.ok(Math.abs((was - e.hp) / n - 1) < 0.08, `${id}: ${was - e.hp} for ${n}`); assert.equal(buttons(R.raidView(S)).find(b => b.a?.id === id).says, `${SKILLS[id].name} One each round`);
  }
});

/* ---------- raising ---------- */

test('with a full hall you try first, and choose who makes room once it is up', () => {
  const full = () => { const S = newGame(9); S.stats.bound = 3; S.story.done.push('first'); while (S.shadows.length < 8) add(S, 'boar', { lv: 2 + S.shadows.length }); const vip = add(S, 'golem', { lv: 3, name: 'Lintel', from: 'warden', party: false }); ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); fell(S); assert.equal(S.shadows.length, cap(S)); return [S, vip]; };
  const [S, vip] = full(), raise = buttons(R.raidView(S)); assert.ok(raise.some(b => b.a?.type === 'bind')); assert.ok(!raise.some(b => b.a?.type === 'release'), 'nobody has to go for a try'); assert.match(words(R.raidView(S)), /Your hall is full. If it gets up, somebody has to make room./);
  assert.match(act(S, { type: 'release', id: S.shadows[0].id }).err, /./, 'and nobody can go before it is up'); S.raid.bind.sure = true; S.raid.bind.tries = 1; const kind = S.raid.bind.sp, new0 = S.hunter.points; ok(S, { type: 'bind', boost: false });
  assert.equal(S.raid.phase, 'bind'); assert.equal(S.shadows.length, 9, 'it waits'); assert.equal(S.hunter.points, new0); const html = R.raidView(S), out = buttons(html).filter(b => b.a?.type === 'release'); assert.ok(pictures(html).some(p => p.includes(`${kind}-0-shadow`)), 'it stands there'); assert.match(words(html), /Who makes room/);
  assert.equal(out.length, 8); assert.ok(!out.some(b => b.a.id === vip.id), 'whoever takes up no place makes none'); assert.match(act(S, { type: 'release', id: vip.id }).err, /no room/i); assert.ok(!buttons(html).some(b => b.a?.type === 'bind'));
  const gone = S.party[0]; ok(S, { type: 'release', id: gone }); onward(S); assert.equal(S.raid.phase, 'done'); assert.equal(S.shadows.length, 9); assert.equal(S.shadows.at(-1).sp, kind); assert.ok(S.party.includes(S.shadows.at(-1).id), 'it takes the free place in your party'); assert.ok(words(R.raidView(S)).includes('is yours'));
  const [T] = full(); T.raid.bind.sure = true; T.raid.bind.tries = 1; ok(T, { type: 'bind', boost: false }); ok(T, { type: 'leave' }); onward(T); assert.equal(T.raid.phase, 'done'); assert.equal(T.shadows.length, 9); assert.equal(T.raid.bound, undefined);
});

test('letting somebody go says who that is', () => {
  const S = newGame(9), a = add(S, 'golem', { name: 'Lintel', from: 'warden', deeds: { day: 9, at: 'Tarnmere', kills: 12 } }), b = add(S, 'boar'); const ask = id => words(U.sheet(S, { type: 'release', id }, {}));
  assert.match(ask(a.id), /Release Lintel\?/); assert.match(ask(a.id), /There is only one Lintel/); assert.match(ask(a.id), /Put down 12/); assert.doesNotMatch(ask(b.id), /only one/);
});

test('a shadow with a name keeps it when it evolves, and the message makes sense', () => {
  const S = newGame(9), a = add(S, 'candle', { lv: 30, form: 1, name: 'Encore' }), b = add(S, 'duelist', { lv: 30, name: 'Moth' }), c = add(S, 'boar', { lv: 30 }); S.ess = 999;
  const say = id => ok(S, { type: 'evolve', id }).ev.filter(e => e.t === 'toast').map(e => e.s);
  assert.deepEqual(say(a.id), ['Encore is a Beaconlord now']); assert.deepEqual(say(b.id), ['Moth is an Arcduelist now']); assert.deepEqual(say(c.id), ['Flintboar became Quarrytusk']);
});

/* ---------- the story ---------- */

test('what a gate of the story was about is told while you stand in it, and the reward comes after', () => {
  for (const key in GATES) {
    const S = newGame(40); staged(S, `${key}-opens`, 30); read(S); S.hunter.lv = 28; for (const sp of ['golem', 'crow', 'angler']) add(S, sp, { lv: 28, form: 1 }); S.stats.bound = 3; S.story.done.push('first'); S.raids = 2; ok(S, { type: 'gate', i: gateOf(S, key).i }); fell(S);
    if (key !== 'mirror') { assert.ok(!S.story.at); assert.ok(Y.recap(S).length > 20); assert.notEqual(Y.recap(S), Y.journal(S).at(-1).lines.at(-1), 'the gate is not waiting any more'); ok(S, { type: 'bind', boost: false }); assert.ok(!S.story.at, 'first you see what it kept for you'); onward(S); }
    assert.equal(S.story.at?.id, `${key}-shut`); assert.ok(S.raid, 'you are still in there'); read(S, { shade: 'free' }); assert.match(words(R.raidView(S)), /2 stat points/); ok(S, { type: 'finish' }); assert.ok(!S.story.at, 'and it is told once');
    const T = newGame(40); staged(T, `${key}-shut`, 30); T.story.at = null; T.story.shut = [key]; T.story.where[key] = 5; T.raid = { kind: 'gate', story: key, i: 5, phase: 'done', won: true, idx: 2, rooms: 2, loot: { gold: 0, ess: 0, ins: 0 }, party: [] }; ok(T, { type: 'finish' }); assert.equal(T.story.at?.id, `${key}-shut`, 'a campaign that was saved on the way out hears it at home');
  }
});

test('coming back, one line knows that the gate is won', () => {
  for (const key in GATES) { const S = newGame(3); S.story.done = SCENES.slice(0, SCENES.findIndex(s => s.id === `${key}-door`) + 1).map(s => s.id); S.story.where[key] = S.map.find(t => t.land).i; const waits = Y.recap(S); S.story.shut = [key]; const won = Y.recap(S); assert.notEqual(won, waits); assert.ok(won.length > 20 && won.length <= 170, won); assert.ok(!won.includes('opened again')); }
});

test('the title screen lets you read up on the story before you go on', () => {
  const S = newGame(4), has = (S, env = {}) => buttons(U.titleView(S, env)).find(b => b.a?.type === 'story'); assert.equal(has(S)?.says, 'The story so far'); assert.equal(has(null), undefined);
  const begun = structuredClone(S); Object.assign(begun.story, { done: [], at: { id: 'left', n: 0 } }); assert.equal(has(begun), undefined, 'nothing to read yet'); const over = structuredClone(S); over.over = 'lost'; assert.equal(has(over)?.says, 'Your story');
  assert.deepEqual(buttons(U.titleView(S, {}))[0].a, { ui: 'resume' }, 'going on comes first');
});

test('Pell is not forgotten once you have read his ledger out', () => {
  const S = newGame(3); S.day = 34; S.story.done = SCENES.slice(0, SCENES.findIndex(s => s.id === 'ledger') + 1).map(s => s.id); S.story.did = { ledger: 'read', hask: 'kept', candle: 'burn', tamsin: 'told' }; assert.match(Y.roleOf(S, 'pell'), /desk/);
  const heard = []; for (let n = 0; n < 200; n++) { S.seed = n * 7919; S.story.hush = 0; const s = Y.whisper(S, false); if (s) heard.push(s); } assert.ok(heard.some(s => /Pell's desk/.test(s)), 'your shadow has noticed'); S.story.did.ledger = 'sold'; S.story.said = []; const other = []; for (let n = 0; n < 200; n++) { S.seed = n * 7919; S.story.hush = 0; const s = Y.whisper(S, false); if (s) other.push(s); } assert.ok(!other.some(s => /Pell's desk/.test(s)));
});

test('after the end, the list of people says what became of each of them', () => {
  const did = { hask: 'kept', candle: 'burn', tamsin: 'told', named: true, ledger: 'read', shade: 'kept', called: 'Noon' }, all = SCENES.map(s => s.id), at = (end, more = {}) => { const S = newGame(3); S.story.done = [...all]; S.story.did = { ...did, ...more, ...(end ? { end } : {}) }; return who => Y.roleOf(S, who); };
  for (const who of ['maud', 'hask', 'man', 'tamsin', 'king', 'shade']) { const said = [null, 'home', 'break', 'seat'].map(end => at(end)(who)); assert.equal(new Set(said).size, 4, `${who}: ${said.join(' | ')}`); for (const s of said) assert.ok(s.length > 10 && s.length <= 70, s); }
  assert.match(at('home')('hask'), /let go/); assert.match(at('seat')('hask'), /one short/); assert.match(at('seat')('maud'), /yours/);
  const S = newGame(3); S.story.done = all.filter(id => id !== 'tally-shut'); S.story.did = { ...did, hask: 'sent', end: 'home' }; assert.doesNotMatch(Y.roleOf(S, 'hask'), /let go/, 'whoever was never fetched is not at the door');
});

test('the way home explains itself', () => {
  for (const hask of ['kept', 'sent']) { const S = newGame(3); staged(S, 'end', 52, { hask, candle: 'burn', tamsin: 'told', named: true, ledger: 'sold', shade: 'kept', called: 'Noon' }); S.story.done = S.story.done.filter(id => id !== 'tally-shut'); const said = read(S, { end: 'home' }).map(v => v.text).join(' '); assert.match(said, /A gate with nobody left in it goes out by itself/); assert.doesNotMatch(said, /They do, with nobody/); }
});

/* ---------- orders, research, mornings ---------- */

test('an order can always be carried out, and says what it means', () => {
  assert.equal(QUESTS.guard.text, 'Use Guard twice in fights');
  const list = S => { const seen = new Set(); for (let n = 0; n < 40; n++) { S.seed = n * 104729; S.story.last = S.day + 1; const C = structuredClone(S); ok(C, { type: 'endDay' }); for (const q of C.quests.list) seen.add(q.id); assert.equal(C.quests.list.length, 3); } return seen; };
  const S = newGame(6); assert.ok(list(S).has('land')); for (const t of S.map) if (t.land && t.owner === -1) { t.owner = 1; t.gate = null; } for (const t of W.owned(S)) t.b = { type: 'market', lv: 3 }; assert.ok(!list(S).has('land'), 'nothing left to claim or build');
  W.owned(S)[0].b.lv = 2; assert.ok(list(S).has('land'), 'something to improve will do');
});

test('once everything is researched, insight teaches you something yourself', () => {
  const S = newGame(6), study = () => buttons(U.techView(S)).find(b => b.a?.type === 'study'); assert.equal(study(), undefined); assert.match(act(S, { type: 'study' }).err, /research/i);
  S.tech.done = Object.keys(TECH); S.tech.bank = 0; assert.match(words(U.techView(S)), /everything there is to research/); assert.doesNotMatch(words(U.techView(S)), /Choose something to research/); assert.ok(study().off); assert.ok(study().says.includes(`1 stat point for ${studyCost(0)} of your 0 insight`), study().says); assert.match(act(S, { type: 'study' }).err, /insight/);
  S.tech.bank = 1000; const had = S.hunter.points; ok(S, { type: 'study' }); assert.equal(S.hunter.points, had + 1); assert.equal(S.tech.bank, 1000 - studyCost(0)); assert.ok(studyCost(1) > studyCost(0)); assert.ok(study().says.includes(`${studyCost(1)} of your`));
});

test('nothing small happens on the morning the Last Gate opens', () => {
  let other = 0; for (let seed = 1; seed < 40; seed++) for (const day of [FINAL_DAY - 1, FINAL_DAY]) { const S = newGame(seed); S.story.done = ['left', ...SCENES.filter(s => s.day).map(s => s.id)]; S.story.last = S.day = day - 1; S.story.did = { shade: 'kept', called: 'Noon' }; ok(S, { type: 'endDay' }); assert.equal(S.day, day); if (day === FINAL_DAY) { assert.equal(S.event, null); assert.match(S.report.say || '', /It's today/); } else if (S.event) other++; }
  assert.ok(other > 5);
});

test('a copy that needs a connection says so, and that nothing gets lost', () => {
  assert.equal(U.offlineText({ offline: 'none' }), 'This copy needs a connection to open. Your campaign stays on this phone, also when the connection drops.');
});

test('a twist and the story have colours of their own', () => {
  const help = words(U.sheet(newGame(3), { type: 'help' }, {})); assert.match(help, /violet frame means the gate has a twist/i); assert.match(help, /gate of the story has a gold mark/); assert.doesNotMatch(help, /gold frame/i);
  const S = newGame(3), t = S.map.find(t => t.gate); Object.assign(t.gate, { first: false, twist: 'hoard' }); assert.match(U.panel(S, t.i), new RegExp(`class="violet">${TWISTS.hoard.name}`));
});

test('a damaged count of what you have studied is put right, not thrown away', () => {
  for (const bad of ['x', null, -3, {}]) { const S = newGame(3); S.tech.done = Object.keys(TECH); S.tech.bank = 500; S.hunter.read = bad; const T = G.validSave(JSON.parse(JSON.stringify(S))); assert.ok(T); assert.match(words(U.techView(T)), /1 stat point for 120 of your 500 insight/); ok(T, { type: 'study' }); assert.equal(T.hunter.read, 1); }
});

test('whoever may have to go is shown with picture, element and level, and again before it is gone', () => {
  const S = newGame(9); S.stats.bound = 3; S.story.done.push('first'); for (const sp of ['boar', 'bat', 'jelly', 'candle', 'spider', 'crab', 'stag', 'crow']) add(S, sp, { lv: 2 + S.shadows.length });
  ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); fell(S); Object.assign(S.raid.bind, { sure: true, tries: 1 }); ok(S, { type: 'bind', boost: false }); const up = S.raid.bind, el = sp => ELEMENTS[SPECIES[sp].el].name;
  const out = buttons(R.raidView(S)).filter(b => b.a?.type === 'release'); assert.deepEqual(out.map(b => b.a.id), S.shadows.map(s => s.id), 'the lowest level first');
  for (const sh of S.shadows) {
    const b = out.find(b => b.a.id === sh.id); assert.ok(pictures(b.html).some(p => p.includes(`${sh.sp}-${sh.form}-shadow`)), `${sh.sp}: no picture`);
    assert.match(b.says, new RegExp(`${SPECIES[sh.sp].names[0]}.*${el(sh.sp)}.*Level ${sh.lv}`)); assert.equal(/in party/i.test(b.says), S.party.includes(sh.id), sh.sp);
  }
  const ask = U.sheet(S, { type: 'release', id: S.shadows[2].id }, {}); // and then both of them, side by side
  for (const one of [S.shadows[2], up]) { assert.ok(pictures(ask).some(p => p.includes(`${one.sp}-${one.form}-shadow`)), one.sp); assert.match(words(ask), new RegExp(`${el(one.sp)}.*Level ${one.lv}`)); }
  ok(S, { type: 'leave' }); onward(S); ok(S, { type: 'finish' }); const home = U.sheet(S, { type: 'release', id: S.shadows[2].id }, {}); assert.deepEqual(pictures(home).map(p => p.replace(/.*\//, '')), ['jelly-0-shadow.webp'], 'at home there is nobody it makes room for'); assert.match(words(home), /Storm/);
});
