// The days before the Last Gate have a point: beasts with a splinter of its crowns, gates that keep up with you, something to buy, and a page that says who will be with you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, validSave, skillCost, passedOver, skillDue } from '../js/game.js';
import { SPECIES, SKILLS, TWISTS, CROWN, LEVELS, FINAL_DAY, LAST_DAY, rankOf } from '../js/data.js';
import * as W from '../js/world.js';
import { muster } from '../js/raid.js';
import { SCENES } from '../js/script.js';
import * as bot from './bot.mjs';
import { newGame, read, sweep, staged, onward } from './stage.mjs';
import { U, R, words, buttons } from './see.mjs';
import { xpNeed } from '../js/battle.js';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
// A hunter with three grown shadows on any day, with every morning of the story behind them and nothing of it left to tell before the Last Gate.
function ready(day, { lv = 40, level, seed = 5, kinds = ['golem', 'crow', 'angler'] } = {}) {
  const S = newGame(seed, level); S.day = day; S.story.last = day; S.story.done = [...new Set([...S.story.done, 'left', 'swing', 'sway', 'first', ...SCENES.filter(s => (s.day || ['door', 'shut'].includes(s.at)) && s.id !== 'open').map(s => s.id)])]; S.story.shut = ['warden', 'bell', 'understudy', 'tally', 'mirror']; S.story.did.shade = 'kept'; S.hunter.lv = lv; S.hunter.wil = 30; S.hunter.vit = 20; S.raids = 9;
  S.hunter.skills = ['cut', 'mend', 'rally', 'silence', 'brand', 'eclipse'].filter(k => SKILLS[k].rank <= rankOf(lv));
  S.shadows = kinds.map((sp, k) => ({ id: 100 + k, sp, form: 2, lv, xp: 0, mettle: 3 })); S.party = S.shadows.map(s => s.id); return S;
}
const night = S => { ok(S, { type: 'endDay' }); for (let n = 0; n < 4; n++) { if (S.story.at) read(S); if (S.report) ok(S, { type: 'closeReport' }); } return S; };
const crowned = S => S.map.filter(t => t.gate?.twist === 'crown');
const word = (S, t) => /<b class="small [a-z]+">([^<]+)<\/b>/.exec(U.panel(S, t.i))[1];
const quiet = S => { S.map.forEach(t => { if (t.gate && !t.gate.story) t.gate = null; }); return S; };
// Opens a crowned gate the way a morning does.
function crown(day = 40, o) { const S = quiet(ready(day - 1, o)); night(S); const t = crowned(S)[0]; assert.ok(t, `none on day ${day}`); return [S, t]; }

test('from day 34 a beast with a splinter turns up every third day, within reach and one at a time, until you have five', () => {
  for (const seed of [2, 9, 31]) {
    const S = ready(28, { seed }), days = [];
    while (S.day < 58) {
      night(S); const all = crowned(S); assert.ok(all.length < 2, 'one at a time');
      if (S.day < CROWN.from) assert.equal(all.length, 0, `day ${S.day}`);
      if (all.length) { const t = all[0]; assert.ok(W.canReach(S, t), 'within reach'); assert.ok(t.owner <= 0 && !t.hall); days.push(S.day); t.gate = null; S.crown.won++; } // as if it had been beaten the same day
    }
    assert.deepEqual(days, [0, 1, 2, 3, 4].map(k => CROWN.from + k * CROWN.every), `seed ${seed}`);
  }
  assert.equal(CROWN.from, 34); assert.equal(CROWN.most, 5);
  const S = quiet(ready(40)); night(S); const [t] = crowned(S), was = t.gate.days; for (let n = 1; n < was; n++) { night(S); assert.equal(crowned(S).length, 1, 'while one stands there is no second'); }
  night(S); night(S); assert.equal(crowned(S).length, 1, 'and one you missed is not the last');
});

test('the morning the Last Gate opens belongs to it alone', () => {
  for (const seed of [2, 9, 31]) { const S = quiet(ready(49, { seed })); S.crown = { day: 40, n: 2, won: 2 }; ok(S, { type: 'endDay' }); assert.equal(S.day, FINAL_DAY); assert.equal(crowned(S).length, 0); assert.doesNotMatch(S.report.say || '', /crown on/); read(S); if (S.report) ok(S, { type: 'closeReport' }); if (S.story.at) read(S); night(S); assert.equal(crowned(S).length, 1, 'the next one is there the morning after'); }
});

test('it is hard for the hunter you are, whatever your level and however forgiving the campaign', () => {
  const seen = {};
  for (const level of Object.keys(LEVELS)) for (const lv of [28, 40, 52]) for (let seed = 1; seed < 9; seed++) { const [S, t] = crown(40, { level, lv, seed }); (seen[word(S, t)] ??= []).push(`${level} ${lv}`); }
  assert.deepEqual(Object.keys(seen).filter(w => !['Hard', 'Deadly'].includes(w)), [], JSON.stringify(seen)); assert.ok(seen.Hard.length >= 20, `${seen.Hard.length} of 72 are hard rather than deadly`);
  // Weaklings in the party on the evening before do not make it any easier.
  const S = quiet(ready(39)); S.shadows.push(...[1, 2, 3].map(k => ({ id: 200 + k, sp: 'bat', form: 0, lv: 1, xp: 0, mettle: 1 }))); S.party = [201, 202, 203]; night(S); assert.ok(crowned(S)[0].gate.lv >= 40);
});

test('your allies leave it to you as well', () => {
  for (let seed = 1; seed < 25; seed++) { const [S, t] = crown(40, { seed }); S.rivals.forEach(r => { r.stance = 'ally'; }); W.landNear(S, t.i).forEach((n, k) => { if (n.owner === -1 && !n.hall) { n.owner = S.rivals[k % 3].id; n.gate = null; } }); t.gate.days = 2; night(S); assert.equal(t.gate?.twist, 'crown', `seed ${seed}`); }
});

test('no shadow goes near a crown without you, and it says what the splinter is good for', () => {
  const [S, t] = crown(); S.shadows.push({ id: 300, sp: 'bat', form: 2, lv: 60, xp: 0, mettle: 5 }); const was = JSON.stringify(S);
  assert.match(act(S, { type: 'send', i: t.i, id: 300 }).err, /without you/); assert.equal(JSON.stringify(S), was);
  const html = U.panel(S, t.i), says = words(html); assert.match(says, /Crowned\. .*splinter.*Sovereign/); assert.ok(!buttons(html).some(b => /Send/.test(b.says)), 'so there is nobody to send'); assert.ok(buttons(html).some(b => /Shadows refuse/.test(b.says) && b.off));
  t.owner = 0; t.since = 0; t.b = { type: 'market', lv: 2 }; assert.match(words(U.panel(S, t.i)), /−\d+ gold.* a day\./, 'on your own land it says what it costs you as well'); t.b = { type: 'yard', lv: 1 }; for (const gear of [undefined, 'glass']) { t.gate.gear = gear; assert.match(words(U.panel(S, t.i)), /a day, no training\./); } t.owner = -1; t.b = null;
  const far = S.map.find(x => x.land && x.owner === -1 && !x.hall && !W.canReach(S, x)); if (far) { far.gate = t.gate; assert.doesNotMatch(words(U.panel(S, far.i)), /refuse/, 'from far away there is nobody to ask'); far.gate = null; }
  assert.ok(buttons(html).some(b => b.a.type === 'gate' && !b.off));
});

test('the morning it opens, the report and your shadow both speak of it', () => {
  const S = quiet(ready(39)); ok(S, { type: 'endDay' });
  const n = S.report.news.filter(n => /crown/i.test(n.s)); assert.equal(n.length, 1); assert.match(n[0].s, new RegExp(crowned(S)[0].name)); assert.match(S.report.say || '', /crown/); assert.match(words(U.sheet(S, { type: 'report' }, {})), /crown/);
});

test('its boss holds once at half its health and does what one of the three crowns does, a different one each time', () => {
  const ways = [];
  for (let n = 0; n < 3; n++) {
    const S = quiet(ready(39)); S.crown = { day: 30, n, won: 0 }; night(S); const [t] = crowned(S); ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; S.raid.doors = null; ok(S, { type: 'door', k: 0 });
    const e = S.raid.battle.enemy; ways.push(e.trick); assert.equal(e.hold, true); assert.match(words(R.raidView(S)), /Holds at half health/);
    Object.assign(e, { hp: Math.ceil(e.max / 2) + 1, atk: 0, spd: 0 }); e.st.dodge = 0; S.raid.battle.intent = 'strike'; const r = ok(S, { type: 'move', id: 'strike' }); assert.ok(r.ev.some(x => x.t === 'hold'), 'the first blow is held'); assert.equal(S.raid.battle.enemy.hp, Math.ceil(e.max / 2));
    for (let k = 0; k < 30 && S.raid.battle; k++) { const B = S.raid.battle; if (B.phase === 'replace') { ok(S, { type: 'swap', k: S.raid.party.findIndex(u => u.hp > 0) }); continue; } B.enemy.atk = 0; B.party[B.lead].st.stun = 0; ok(S, { type: 'move', id: 'strike' }); if (S.raid.battle && k === 8) assert.ok(S.raid.battle.enemy.hp < Math.ceil(e.max / 2), 'and only once'); if (k > 12 && S.raid.battle) { S.raid.battle.enemy.hp = 1; S.raid.battle.enemy.st.shield = 0; } }
    assert.equal(S.raid.won, true);
  }
  assert.deepEqual([...ways].sort(), ['tally', 'toll', 'turn']);
});

test('a splinter that has lost its habit in a damaged save still makes a fight', () => {
  for (const way of [undefined, 'crown', 7]) { const [S, t] = crown(); t.gate.way = way; ok(S, { type: 'gate', i: t.i }); while (S.raid.phase === 'doors' || S.story.at) { if (S.story.at) { read(S); continue; } S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); } assert.ok(['tally', 'toll', 'turn'].includes(S.raid.battle.enemy.trick), `${way}`); assert.match(R.raidView(S), /class="trick"/); }
});

test('what it does has the same name at the door and in the fight', () => {
  const [S, t] = crown(); t.gate.way = 'toll'; assert.match(words(U.panel(S, t.i)), /It tolls\./); ok(S, { type: 'gate', i: t.i }); while (S.raid.phase === 'doors' || S.story.at) { if (S.story.at) { read(S); continue; } S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); }
  const said = n => { S.raid.battle.enemy.beat = n; return words(R.raidView(S)); }; assert.match(said(1), /Tolls on three: one/); assert.match(said(3), /Tolls on three: three/); assert.doesNotMatch(said(2), /It counts/);
});

test('late in the campaign, a gate far above its day teaches no more than the hardest that day would have had', () => {
  const total = S => S.hunter.xp + Array.from({ length: S.hunter.lv - 1 }, (_, k) => xpNeed(k + 1)).reduce((a, b) => a + b, 0);
  const learned = (day, lv) => { const S = quiet(ready(day, { lv: 30 })), t = S.map.find(t => t.land && !t.hall && t.owner === -1 && W.touches(S, t)); W.openGate(S, t, lv, 'boar', 5); delete t.gate.twist; ok(S, { type: 'gate', i: t.i }); S.raid.idx = S.raid.rooms; ok(S, { type: 'door', k: 0 }); const before = total(S); sweep(S); return total(S) - before; };
  assert.equal(learned(40, 60), learned(40, 50)); assert.ok(learned(40, 36) > learned(40, 34)); assert.ok(learned(12, 24) > learned(12, 20), 'early on, daring pays as it always did');
});

test('its splinter is kept, said and counted, and five of them take fifteen in a hundred off the Sovereign', () => {
  const [S, t] = crown(); const before = muster(S).cut; ok(S, { type: 'gate', i: t.i }); sweep(S); assert.equal(S.raid.won, true); assert.equal(S.crown.won, 1);
  assert.match(words(R.raidView(S)), /splinter/); assert.ok(Math.abs(muster(S).cut - before - CROWN.cut) < 1e-9); ok(S, { type: 'finish' });
  const row = n => { S.crown.won = n; return muster(S).who.find(([a]) => /splinter/.test(a)); }; assert.match(row(1)[0], /^A splinter/); assert.match(row(5)[0], /^5 splinters/); assert.match(row(5)[1], /15% Sovereign health/); assert.equal(row(0), undefined);
  // and what gets up out of there is worth having
  const [T, u] = crown(43); ok(T, { type: 'gate', i: u.i }); for (let n = 0; T.raid.phase !== 'bind' && n < 60; n++) { if (T.story.at) { read(T); continue; } if (T.raid.phase === 'loot') onward(T); else if (T.raid.phase === 'doors') ok(T, { type: 'door', k: 0 }); else { const B = T.raid.battle; Object.assign(B.enemy, { hp: 1, hold: false, spd: 0 }); B.enemy.st.dodge = B.enemy.st.shield = 0; ok(T, { type: 'move', id: 'strike' }); } } assert.ok(T.raid.bind.mettle >= 3);
  // at the Last Gate it is really weaker
  const boss = won => { const S = ready(52); S.finale = { tile: S.map.find(t => t.land && !t.hall && !t.gate).i, tries: 0 }; if (won) S.crown = { day: 46, n: 5, won }; ok(S, { type: 'final' }); for (let n = 0; !S.raid.battle && n < 40; n++) S.story.at ? read(S) : ok(S, { type: 'door', k: 0 }); return S.raid.battle.enemy.max; };
  assert.ok(Math.abs(boss(5) / boss(0) - 0.85) < 0.01, `${boss(5)} of ${boss(0)}`);
});

test('the crown at the Last Gate shows the pieces you took', () => {
  const S = staged(ready(52), 'throne', 52, {}); S.crown = { day: 46, n: 3, won: 2 }; S.raid = null; const seen = read(S).map(v => v.text).join(' '); assert.match(seen, /pieces|missing/);
  const T = staged(ready(52), 'throne', 52, {}); assert.doesNotMatch(read(T).map(v => v.text).join(' '), /pieces|missing/);
});

test('the clock over the map opens a page on the Last Gate from the first day on, and that page says what would help', () => {
  const S = newGame(3), clock = S => buttons(U.hud(S)).find(b => b.a?.type === 'last'); assert.match(clock(S).says, /Last Gate in 49 days/);
  const page = (S, o = {}) => U.sheet(S, { type: 'last' }, o); let says = words(page(S)); assert.match(says, /The Last Gate/); assert.match(says, /49 days/); assert.match(says, /Your region/); assert.match(says, /region.*1\.2%/); assert.match(says, /guild.*10%/); assert.match(says, /name.*1%/); assert.match(says, /splinter.*3%/); assert.match(says, /day 34/); assert.doesNotMatch(says, /undefined|NaN|null/);
  assert.ok(!buttons(page(S)).some(b => b.a.type === 'final'), 'nobody goes in before it opens');
  // what you have is not on the list of what would help
  const T = ready(44); T.shadows = ['Ash', 'Wren', 'Moth', 'Quill', 'Fen'].map((name, k) => ({ id: 400 + k, sp: 'bat', form: 1, lv: 30, xp: 0, mettle: 1, name })); T.party = []; T.rivals.forEach(r => { r.stance = 'ally'; }); T.map.filter(t => t.land && !t.gate).slice(0, 24).forEach(t => { t.owner = 0; }); T.crown = { day: 43, n: 5, won: 5 };
  says = words(page(T)); assert.match(says, /5 splinters/); assert.match(says, /3 allied guilds/); assert.doesNotMatch(says, /What would help/, 'with everything there is, nothing is left to say');
  const F = ready(52); F.finale = { tile: F.map.find(t => t.land && !t.hall && !t.gate).i, tries: 0 }; assert.match(clock(F).says, /Last Gate: 8 more days/); assert.ok(buttons(page(F)).some(b => b.a.type === 'final' && !b.off)); assert.match(words(page(F)), /The Dusk Sovereign/);
  assert.equal(words(U.hud(S, { unsaved: true })).includes('Not saving'), true);
});

test('the clock fits beside the day on a small phone, and the title screen says it in a sentence', () => {
  for (const day of [1, 9, 34, 49, 50, 58, 59, 60]) {
    const S = ready(day); if (day >= FINAL_DAY) S.finale = { tile: S.map.find(t => t.land && !t.hall && !t.gate).i, tries: 0 };
    const says = buttons(U.hud(S, {})).find(b => b.a?.type === 'last').says; assert.ok(says.length <= 23, `${says.length}: ${says}`); assert.match(says, day < 50 ? /^Last Gate in \d+ days?$/ : day < 59 ? /^Last Gate: \d+ more days$/ : day < 60 ? /^Last Gate: 1 more day$/ : /^Last Gate: last day$/);
    if (day >= FINAL_DAY) assert.match(words(U.titleView(S, {})), /to close the Last Gate\./);
  }
});

test('a skill you passed over can be learned later for gold, each one dearer than the last', () => {
  const S = ready(30, { lv: 26 }); S.hunter.skills = ['cut', 'mend']; S.gold = 9999; assert.equal(skillDue(S), 2);
  assert.deepEqual(passedOver(S), ['step'], 'only from a rank where you have chosen'); assert.match(act(S, { type: 'learn', id: 'sunder' }).err, /./); assert.match(act(S, { type: 'learn', id: 'mend' }).err, /./); assert.equal(S.gold, 9999);
  const first = skillCost(S); ok(S, { type: 'learn', id: 'step' }); assert.equal(S.gold, 9999 - first); assert.deepEqual(S.hunter.skills, ['cut', 'step', 'mend'], 'they stay in order of rank'); assert.equal(skillDue(S), 2, 'and the choice of the next rank is still free'); assert.ok(skillCost(S) > first);
  ok(S, { type: 'skill', id: 'rally' }); assert.deepEqual(passedOver(S), ['sunder']); S.gold = skillCost(S) - 1; const was = JSON.stringify(S); assert.match(act(S, { type: 'learn', id: 'sunder' }).err, /gold/); assert.equal(JSON.stringify(S), was);
  const b = buttons(U.hunterView(S)).find(b => b.a?.type === 'learn'); assert.equal(b.a.id, 'sunder'); assert.equal(b.off, true); assert.match(words(U.hunterView(S)), /passed over/i);
  S.gold += 1; ok(S, { type: 'learn', id: 'sunder' }); assert.ok(!buttons(U.hunterView(S)).some(b => b.a?.type === 'learn')); assert.doesNotMatch(words(U.hunterView(S)), /passed over/i);
  assert.doesNotMatch(words(U.hunterView(Object.assign(ready(30, { lv: 26 }), {}))), /You keep this one for the whole campaign/); assert.ok(validSave(JSON.parse(JSON.stringify(S))));
});

test('what you left out at a rank is said to be for sale later, where you choose', () => {
  const S = ready(9, { lv: 9 }); S.hunter.skills = ['cut']; assert.match(words(U.sheet(S, { type: 'rank' }, {})), /later.*gold/);
});

test('shadows sent out against something far above them mostly come home empty-handed', () => {
  const S = quiet(ready(40)), t = S.map.find(t => t.land && !t.hall && t.owner === -1 && W.touches(S, t)), odds = (lv, gate, sp = 'golem') => { W.openGate(S, t, gate, 'golem', 5); delete t.gate.twist; return 3 * W.sendAdds(S, t, { sp, form: 2, lv, mettle: 1 }); };
  assert.ok(odds(38, 38) > 0.8, `equals: ${odds(38, 38)}`); assert.ok(odds(30, 38) < 0.42, `eight levels below: ${odds(30, 38)}`); assert.ok(odds(28, 38) < 0.33, `ten below: ${odds(28, 38)}`); assert.ok(odds(36, 38) > 0.62, `two below: ${odds(36, 38)}`); assert.ok(odds(44, 38) >= odds(38, 38));
  for (let lv = 20; lv < 45; lv++) assert.ok(odds(lv + 1, 38) > odds(lv, 38), 'a level always helps');
});

test('from the middle of the campaign on, gates keep up with a hunter who is ahead of the calendar', () => {
  const tell = (level, ahead, day) => { const n = {}; let all = 0; for (let seed = 1; seed <= 14; seed++) { const S = quiet(ready(day, { level, seed, lv: Math.round(W.gateLevel(day)) + ahead })); for (let k = 0; k < 4; k++) night(S); for (const t of S.map) if (t.gate && !t.gate.story && t.gate.twist !== 'crown' && W.canReach(S, t)) { const w = word(S, t); n[w] = (n[w] || 0) + 1; all++; } } return w => (n[w] || 0) / all; };
  const late = tell('standard', 8, 40); assert.ok(late('Easy') < 0.8, `easy ${late('Easy')}`); assert.ok(late('Easy') > 0.35, `easy ${late('Easy')}`); assert.ok(late('Hard') + late('Deadly') > 0.06 && late('Deadly') < 0.12, `hard ${late('Hard')}, deadly ${late('Deadly')}`);
  const early = tell('standard', 3, 8), onTime = tell('standard', 0, 40); assert.ok(early('Easy') > 0.3, 'being early pays in the first weeks'); assert.ok(onTime('Easy') + onTime('Even fight') > 0.55, 'and whoever is behind is not pushed further');
});

test('a campaign that carries damaged splinters still opens, and an older one gets its first crown the next morning', () => {
  for (const bad of [7, 'x', [], { day: 'x', n: 1, won: 2 }, { day: 1, n: 1, won: -3 }, { day: 1, n: 1, won: 99 }, null]) { const S = ready(44); S.crown = bad; const T = validSave(JSON.parse(JSON.stringify(S))); assert.ok(T); night(T); const m = muster(T); assert.ok(Number.isFinite(m.cut) && m.cut <= 0.3 + 0.08 + 5 * CROWN.cut); }
  const S = quiet(ready(44)); assert.equal(S.crown, undefined); night(S); assert.equal(crowned(S).length, 1); assert.deepEqual(validSave(JSON.parse(JSON.stringify(S))), JSON.parse(JSON.stringify(S)), 'and saves as it is');
});

test('simulated players meet hard gates late in a campaign, take splinters, and spend their gold', () => {
  let won = 0, met = 0, tries = 0, learned = 0;
  for (const seed of [1, 2, 3, 4]) for (const skill of ['casual', 'keen']) { const S = newGame(seed * 977); while (!S.over && S.day < 50) bot.playDay(S, skill, (a, r) => { if (a.type === 'gate' && !r.err && S.raid?.twist === 'crown') tries++; }); met += S.crown?.n || 0; won += S.crown?.won || 0; learned += S.hunter.skills.length - 6; }
  assert.ok(met >= 32, `${met} met`); assert.ok(won >= met / 2, `${won} of ${met} won`); assert.ok(won / tries < 0.8, `${won} in ${tries} tries`); assert.ok(learned >= 6, `${learned} skills bought`);
});
