// The screens of the story: what they show, what they let you press, and that nothing of the old game got lost behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { act } from '../js/game.js';
import { SCENES, GATES, WHO, CHAPTERS, ENDINGS } from '../js/script.js';
import { EVENTS } from '../js/events.js';
import * as Y from '../js/story.js';
import { beginRaid, storyFoe } from '../js/raid.js';
import { SKILLS, TWISTS, rankOf } from '../js/data.js';
import { newGame, staged, read, sweep, gateOf } from './stage.mjs';
import { U, R, C, words, buttons, pictures } from './see.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const add = (S, sp, o = {}) => { const sh = { id: S.nextId++, sp, form: 1, lv: 12, xp: 0, mettle: 1, ...o }; S.shadows.push(sh); return sh; };
const root = html => JSON.parse((/^<div class="scene[^>]*? data-a='([^']*)'>/.exec(html.slice(0, html.indexOf('>') + 1)) || [])[1] || 'null');
const wanted = new Set(), look = html => { pictures(html).forEach(p => wanted.add(p)); return html; };
const LAST = { hask: ['kept', 'sent'], candle: ['burn', 'out'], tamsin: ['told', 'kept'], ledger: ['read', 'sold', 'signed'], shade: ['kept', 'free'] };
const mixes = Object.keys(LAST).reduce((list, k) => list.flatMap(d => LAST[k].map(is => ({ ...d, [k]: is }))), [{}]);

test('every line is on screen with who says it, and a tap anywhere goes on', () => {
  for (const s of SCENES) for (const [n, d] of mixes.entries()) {
    const S = staged(newGame(1), s.id, s.day || 40, { ...d, you: n % 2 ? 'Wren' : undefined, called: d.shade === 'kept' ? 'Noon' : undefined, named: d.tamsin === 'told' }); let taps = 0;
    while (S.story.at?.id === s.id && taps++ < 60) {
      const v = Y.view(S), html = look(C.sceneView(S)), seen = words(html), b = buttons(html), last = Y.spoken(S).at(-1);
      assert.ok(seen.includes(last[1]), `${s.id}: ${seen}`); assert.ok(html.includes(`<span class="sr">${U.esc(last[1])}</span>`), 'read aloud as one line and not word by word'); if (v.who) assert.ok(seen.includes(Y.nameOf(S, v.who)), `${s.id}: who says "${v.text}"?`); assert.equal(pictures(html).filter(p => p.startsWith('img/place-')).length, 1, `${s.id} is somewhere`);
      if (v.pick) {
        assert.equal(root(html), null, 'a stray tap decides nothing'); const c = b.filter(x => x.a?.type === 'choose'); assert.equal(c.length, v.pick.length);
        c.forEach((x, k) => { assert.deepEqual(x.a, { type: 'choose', k }); assert.equal(x.off, v.pick[k].off); assert.ok(x.says.includes(v.pick[k].label) && x.says.includes(v.pick[k].note), x.says); });
        ok(S, { type: 'choose', k: v.pick.findIndex((o, k) => !o.off && (k + n) % 2 === 0) >= 0 ? v.pick.findIndex((o, k) => !o.off && (k + n) % 2 === 0) : v.pick.findIndex(o => !o.off) });
      } else if (v.ask) {
        assert.equal(root(html), null); assert.match(html, new RegExp(`<input[^>]*id="name"[^>]*maxlength="${Y.NAME_MAX}"`)); assert.ok(seen.includes(v.ask.text));
        assert.deepEqual(b.filter(x => x.a?.type === 'call').map(x => [x.says, x.a.field || null]), [[v.ask.yes, 'name'], [v.ask.no, null]]); ok(S, { type: 'call', s: null });
      } else { assert.deepEqual(root(html), { type: 'next' }); assert.ok(b.some(x => x.a?.type === 'skip')); assert.ok(b.some(x => x.a?.type === 'next'), 'somebody who cannot tap the picture has a button too'); ok(S, { type: 'next' }); }
    }
  }
});

test('people stand where they speak, and are gone when the scene moves on', () => {
  const S = staged(newGame(2), 'end', 50, { named: true }); const at = () => pictures(C.sceneView(S)).filter(p => /who-/.test(p));
  while (!Y.view(S).pick) ok(S, { type: 'next' }); assert.deepEqual(at(), ['img/who-king.webp']); ok(S, { type: 'choose', k: 1 }); while (S.story.at && Y.view(S).place !== 'dawn') ok(S, { type: 'next' }); assert.deepEqual(at(), [], 'he is not standing in the sunrise after you broke the chair');
  const T = staged(newGame(2), 'six', 5); assert.deepEqual(pictures(C.sceneView(T)).filter(p => /who-/.test(p)), ['img/who-hask.webp']);
  const D = staged(newGame(2), 'arch', 19); while (Y.view(D).who !== 'shade') ok(D, { type: 'next' }); const both = C.sceneView(D); assert.deepEqual(pictures(both).filter(p => /who-/.test(p)).map(p => p.replace(/-\d/, '')).sort(), ['img/who-man.webp', 'img/who-shade.webp']); assert.equal((both.match(/class="actor[^"]*\bquiet\b/g) || []).length, 1, 'the one who is listening steps back into the dark');
});

test('a chapter says its name once, when it begins', () => {
  const titles = []; for (const s of SCENES) { const S = staged(newGame(3), s.id, s.day || 40, { named: true }); for (let n = 0; S.story.at?.id === s.id && n < 60; n++) { const m = /<h1 class="chapter">([^<]*)<\/h1>/.exec(C.sceneView(S)); if (m) titles.push([s.id, n, m[1]]); const v = Y.view(S); ok(S, v.pick ? { type: 'choose', k: 0 } : v.ask ? { type: 'call', s: null } : { type: 'next' }); } }
  assert.deepEqual(titles.map(t => t[2]), CHAPTERS); assert.ok(titles.every(t => t[1] === 0));
});

test('a scene in a gate shows what is standing there', () => {
  for (const key of Object.keys(GATES)) {
    const S = staged(newGame(4), `${key}-opens`, 30, { named: true }); while (S.story.at) ok(S, { type: 'next' }); const t = gateOf(S, key), g = GATES[key]; S.raids = 2; for (const x of S.map) if (x.land && !x.gate) x.owner = 0;
    const panel = look(U.panel(S, t.i)), seen = words(panel); for (const w of [g.name, g.boss]) assert.ok(seen.includes(w), `${w}: ${seen}`); assert.doesNotMatch(seen, /99|Bursts|Send shadows/); assert.ok(buttons(panel).some(b => b.a?.type === 'gate' && !b.off));
    const home = buttons(U.panel(S, null)).find(b => b.a?.ui === 'find'); assert.deepEqual(home?.a, { ui: 'find', i: t.i }, 'the map says where it is'); assert.ok(home.says.includes(g.name) && home.says.includes(t.name));
    ok(S, { type: 'gate', i: t.i }); assert.ok(look(R.raidView(S)).includes(`img/place-${g.set}.webp`)); S.raid.idx = S.raid.rooms; S.raid.doors = null; const door = R.raidView(S); assert.ok(words(door).includes(g.boss)); const pic = storyFoe(S, key, S.raid.lv).pic; assert.ok(look(door).includes(`img/${pic}.webp`), pic);
    ok(S, { type: 'door', k: 0 }); assert.equal(S.story.at?.id, `${key}-door`); const talk = look(C.sceneView(S)); assert.ok(talk.includes(`img/${pic}.webp`), 'you see what it is talking about'); assert.ok(talk.includes(`img/place-${g.set}.webp`)); if (g.self) assert.ok(!/who-shade/.test(talk), 'there is only one of it');
    while (S.story.at) ok(S, { type: 'next' }); const B = S.raid.battle, plate = () => words(R.plate(B.enemy, true)); assert.ok(plate().includes(g.boss)); assert.equal((R.plate(B.enemy, true).match(/<i class="on">/g) || []).length, B.enemy.pips, 'its balance is on its plate');
  }
});

test('whoever is to be named is the one you are looking at', () => {
  const front = html => [...html.matchAll(/<div class="actor ([^"]*)" data-who="([^"]*)">/g)].filter(m => !/quiet/.test(m[1])).map(m => m[2]);
  const S = newGame(5); ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); sweep(S, true); while (!Y.view(S).ask) ok(S, { type: 'next' }); const first = look(C.sceneView(S)); assert.deepEqual(front(first), ['risen']); assert.ok(first.includes(U.shImg(S.shadows[0]).match(/src="([^"]+)"/)[1]));
  const T = newGame(5); add(T, 'stag', { lv: 20, name: 'Ash' }); add(T, 'boar', { lv: 14 }); staged(T, 'call', 35); while (!Y.view(T).ask) ok(T, { type: 'next' }); const night = look(C.sceneView(T)); assert.deepEqual(front(night), ['risen']); assert.match(night, /img\/boar-1-shadow/, 'the one with the door open');
});

test('nobody loses a shadow by one tap, whether there is room for it or not', () => {
  for (const full of [false, true]) {
    const S = newGame(5); S.stats.bound = 1; S.story.done.push('first'); if (full) while (S.shadows.length < 8) add(S, 'boar'); ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i });
    for (let n = 0; S.raid.phase !== 'bind' && n < 60; n++) { if (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); else { const B = S.raid.battle; Object.assign(B.enemy, { hp: 1, spd: 0 }); B.enemy.st.dodge = 0; B.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); } }
    assert.deepEqual(buttons(R.raidView(S)).find(b => b.says === 'Let it go').a, { ui: 'sheet', type: 'leave' }, full ? 'no room for it' : 'room for it'); const ask = U.sheet(S, { type: 'leave' }, {}); assert.match(words(ask), /gone for good/); assert.match(words(ask), /Keep trying/);
    if (full) { Object.assign(S.raid.bind, { sure: true, tries: 1 }); ok(S, { type: 'bind', boost: false }); assert.deepEqual(buttons(R.raidView(S)).find(b => b.says === 'Let it go').a, { ui: 'sheet', type: 'leave' }); const now = words(U.sheet(S, { type: 'leave' }, {})); assert.match(now, /gone for good/); assert.doesNotMatch(now, /Keep trying|tries/); for (const b of buttons(R.raidView(S)).filter(b => b.a?.type === 'release')) assert.equal(b.a.ui, 'sheet', 'nobody goes by one tap either'); }
  }
});

test('a gate of the story says how long it waits, and the Last Gate which try is the last', () => {
  const S = staged(newGame(4), 'warden-opens', 7); read(S); const t = gateOf(S, 'warden'); assert.match(words(U.panel(S, t.i)), /never bursts.* until day 60/);
  const T = staged(newGame(4), 'end', 59); T.story.at = null; T.finale = { tile: T.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 1 }; T.raids = 2; const panel = () => words(U.panel(T, T.finale.tile)); assert.match(panel(), /Losing ends the day but not the campaign/); T.day = 60; assert.match(panel(), /last day.* it is over/); assert.doesNotMatch(panel(), /not the campaign/);
  for (const day of [59, 60]) { const X = structuredClone(T); X.day = day; X.story.done.push('supper', 'enter'); ok(X, { type: 'final' }); assert.equal(/The gate stays open/.test(words(R.retreatSheet(X))), day < 60, 'leaving'); ok(X, { type: 'retreat' }); assert.equal(/come back by day 60/.test(words(R.raidView(X))), day < 60, 'losing'); }
});

test('the last evening, the last fight and the end all have a picture', () => {
  for (const end of [0, 1, 2]) {
    const S = newGame(5); S.hunter.lv = 40; Object.assign(S.story, { done: SCENES.filter(s => s.ch < 6).map(s => s.id), shut: Object.keys(GATES), did: { named: true, shade: 'kept', called: 'Noon' } }); S.day = 50; S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; look(U.panel(S, S.finale.tile)); ok(S, { type: 'final' });
    for (let n = 0; !S.over && n < 200; n++) {
      if (S.story.at) { look(C.sceneView(S)); look(R.raidView(S)); const v = Y.view(S); ok(S, v.pick ? { type: 'choose', k: end } : { type: 'next' }); continue; }
      look(R.raidView(S)); if (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); else { const B = S.raid.battle; B.enemy.hp = 1; B.enemy.spd = 0; B.enemy.st.dodge = 0; B.intent = 'none'; ok(S, { type: 'move', id: 'strike' }); }
    }
    assert.equal(S.over, 'won'); const seen = words(look(U.overView(S, { endings: ['seat', S.story.did.end] }))); assert.match(seen, new RegExp(S.story.did.end === 'seat' ? '1 of 4' : '2 of 4')); for (const k of [S.story.did.end, 'seat']) assert.ok(seen.includes(ENDINGS[k].name)); const hidden = Object.keys(ENDINGS).find(k => k !== 'seat' && k !== S.story.did.end); assert.ok(!seen.includes(ENDINGS[hidden].name), 'the ones you have not seen stay a surprise');
  }
});

test('a shadow gets its name on a sheet of its own', () => {
  const S = newGame(6), sh = add(S, 'golem'); const open = () => buttons(U.sheet(S, { type: 'shadow', id: sh.id }, {})).find(b => b.a?.type === 'name'); assert.deepEqual(open().a, { ui: 'sheet', type: 'name', id: sh.id });
  const html = U.sheet(S, { type: 'name', id: sh.id }, {}); assert.match(html, /<input[^>]*id="name"[^>]*maxlength="14"/); assert.ok(buttons(html).some(b => b.a?.type === 'name' && b.a.id === sh.id && b.a.field === 'name')); assert.ok(!buttons(html).some(b => /back to/i.test(b.says)), 'it has no name to give up');
  ok(S, { type: 'name', id: sh.id, s: "O'Neil" }); const named = U.sheet(S, { type: 'name', id: sh.id }, {}); assert.match(named, /value="O&#39;Neil"/); const back = buttons(named).find(b => b.a?.type === 'name' && !b.a.field); ok(S, back.a); assert.ok(!('name' in sh)); assert.equal(U.sheet(S, { type: 'name', id: 999 }, {}), '');
});

test('people you know have a face when they come by', () => {
  const S = newGame(7); S.gold = 900; S.story.done = SCENES.filter(s => s.ch < 5).map(s => s.id); S.story.did = { tamsin: 'told', ledger: 'sold' };
  for (const [id, who] of [['smith', 'tamsin'], ['merchant', 'man'], ['clerk', 'pell']]) { S.event = { id, ...EVENTS[id].set(S) }; assert.ok(look(U.sheet(S, { type: 'event' }, {})).includes(`img/who-${who}.webp`), id); }
  for (const how of ['signed', 'read']) { S.story.did.ledger = how; S.event = { id: 'clerk' }; assert.ok(!/who-/.test(U.sheet(S, { type: 'event' }, {})), how); } S.event = { id: 'clerk' }; assert.ok(!/who-/.test(U.sheet(S, { type: 'event' }, {})), 'the new clerk is somebody else'); S.story.done = []; S.event = { id: 'smith', g: 'blade' }; look(U.sheet(S, { type: 'event' }, {})); const all = look(U.sheet(staged(newGame(7), 'supper', 49), { type: 'story' }, {})); assert.ok(pictures(all).length >= 6);
});

test('every picture the story asks for is there', () => {
  assert.ok(wanted.size > 35, `${wanted.size}`); const gone = [...wanted].filter(p => !existsSync(new URL(`../${p}`, import.meta.url))); assert.deepEqual(gone, []);
});

test('somebody notices every new rank', () => {
  const at = (r, did = {}) => { const S = newGame(8); while (rankOf(S.hunter.lv) < r) S.hunter.lv++; S.hunter.skills = [1, 2, 3, 4, 5].filter(k => k < r).map(k => Object.keys(SKILLS).find(s => SKILLS[s].rank === k)); S.story.did = did; return words(U.sheet(S, { type: 'rank' }, {})); }, lines = [1, 2, 3, 4, 5].map(r => at(r));
  assert.equal(new Set(lines.map(l => l.replace(/^.*?hunter /, '').slice(0, 60))).size, 5); for (const l of lines) assert.match(l, /Choose a skill/);
  for (const r of [1, 2]) { assert.match(at(r), /beautiful handwriting/); for (const ledger of ['read', 'signed']) assert.doesNotMatch(at(r, { ledger }), /beautiful/, 'he does not write cards any more'); }
});

test('the Last Gate says when somebody still has something to tell you', () => {
  const S = newGame(9); S.day = 51; S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; const see = () => words(U.panel(S, S.finale.tile)); S.story.done = SCENES.slice(0, SCENES.findIndex(s => s.id === 'tally-shut')).map(s => s.id); assert.match(see(), /Not everybody has finished talking to you/); assert.match(see(), /day 60/);
  S.story.done = SCENES.filter(s => s.ch < 6).map(s => s.id); assert.doesNotMatch(see(), /finished talking/);
});

test('what is said about people follows what became of them', () => {
  const S = newGame(9), role = (who, did) => { S.story.done = SCENES.map(s => s.id).filter(id => id !== 'end'); S.story.did = did; const html = U.sheet(S, { type: 'story' }, {}), at = html.indexOf(`who-${who}`); return words(html.slice(at, html.indexOf('</small>', at))); };
  assert.notEqual(role('hask', { hask: 'kept' }), role('hask', { hask: 'sent' })); assert.notEqual(role('pell', { ledger: 'sold' }), role('pell', { ledger: 'signed' })); assert.notEqual(role('tamsin', { tamsin: 'told', named: true }), role('tamsin', { tamsin: 'kept' })); assert.match(role('hask', { hask: 'kept' }), /Hask/);
});

test('one word for it everywhere: you raise a shadow', () => {
  const S = newGame(8), sh = add(S, 'golem', { deeds: { day: 2, at: 'Ashford' } }), said = []; S.party = [sh.id];
  for (const type of ['help', 'fresh', 'menu']) said.push(words(U.sheet(S, { type }, {}))); said.push(words(U.sheet(S, { type: 'shadow', id: sh.id }, {})));
  for (const view of ['shadowsView', 'hunterView', 'techView', 'guildsView']) said.push(words(U[view](S))); S.shadows = []; S.party = []; said.push(words(U.shadowsView(S)));
  for (const t of Object.values(TWISTS)) said.push(t.text); for (const over of ['won', 'lost']) said.push(words(U.overView({ ...S, over }, {})));
  for (const text of said) { assert.ok(text.length > 20, text); assert.doesNotMatch(text, /\b(bind|binds|binding|bound)\b/i, text); }
  assert.match(said.join(' '), /raise/i);
});

test('somebody who listens to the game hears what the numbers and the little marks mean', () => {
  const S = newGame(2); Object.assign(S, { gold: 123, ess: 45, dread: 7 }); S.tech.bank = 6; S.raids = 1; const top = words(U.hud(S));
  for (const s of [/Gold 123 \+\d+ a day/, /Essence 45 \+\d+ a day/, /Insight 6 \+\d+ a day/, /Dread 7/]) assert.match(top, s);
  assert.match(U.hud(S), /role="img" aria-label="1 raid left today"/);
  const sh = add(S, 'golem', { mettle: 3 }); S.party = [sh.id]; ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); while (S.raid.phase === 'doors') ok(S, { type: 'door', k: 0 }); while (S.story.at) ok(S, { type: 'skip' });
  const all = [U.hud(S), U.shadowsView(S), U.sheet(S, { type: 'shadow', id: sh.id }, {}), R.raidView(S)].join('');
  for (const [tag] of all.matchAll(/<(?:span|div|i|p|small)\b[^>]*aria-label=[^>]*>/g)) assert.match(tag, /role="/, `a label on a plain ${tag} is never read out`);
});

test('a button that is greyed out says why', () => {
  const S = newGame(3); S.ess = 999; S.event = { id: 'stray', sp: 'golem', mettle: 2 }; const answer = () => buttons(U.sheet(S, { type: 'event' }, {})).find(b => b.a?.type === 'answer' && /^Let it in/.test(b.says));
  assert.ok(!answer().off && /joins you/.test(answer().says), answer().says); while (S.shadows.length < 8) add(S, 'crow'); assert.ok(answer().off); assert.match(answer().says, /You can hold 8 shadows\. Release one first\./);
  const t = S.map.find(t => t.gate?.first); S.event = null; ok(S, { type: 'gate', i: t.i }); ok(S, { type: 'door', k: 0 }); S.hunter.skills = ['cut', 'mend']; const B = S.raid.battle; B.mana = 9; B.enemy.hp = B.enemy.max = 9999; B.party[B.lead].hp = 1; const skills = () => buttons(R.raidView(S)).filter(b => b.a?.type === 'cast');
  assert.ok(skills().every(b => !b.off && / mana$/.test(b.says)), JSON.stringify(skills())); ok(S, { type: 'cast', id: 'mend' }); assert.ok(skills().every(b => b.off && /One each round$/.test(b.says)), JSON.stringify(skills()));
});

test('older iPhones, which cannot mix colours, still get a background behind words', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), plain = (/@supports not \(color: color-mix\([^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/.exec(css) || [])[1] || '';
  const need = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /background:[^;]*color-mix/.test(m[2])).map(m => m[1].trim()); assert.ok(need.length >= 3, `${need}`);
  for (const what of need) assert.ok(plain.split('}').some(r => r.split('{')[0].split(',').map(s => s.trim()).includes(what) && /background:/.test(r)), `${what} has none`);
});

test('whoever cannot see the map can still choose a region', () => {
  const S = newGame(7), list = () => buttons(U.panel(S, null)).filter(b => b.a?.ui === 'find'), gates = S.map.filter(t => t.gate?.first); assert.equal(gates.length, 3);
  for (const t of gates) assert.ok(list().some(b => b.a.i === t.i && b.says.startsWith(t.name) && /gate, level 1/.test(b.says)), `${t.name}: ${JSON.stringify(list())}`);
  assert.ok(list().some(b => S.map[b.a.i].owner === 0), 'your own land'); assert.ok(list().some(b => S.map[b.a.i].owner === -1 && !S.map[b.a.i].gate), 'land to claim');
  assert.ok(!buttons(U.panel(S, gates[0].i)).some(b => b.a?.ui === 'find'), 'once one is chosen, the list is out of the way');
});

test('every sheet has a name for whoever has it read to them, and so has every box', () => {
  const S = newGame(3), sh = add(S, 'golem'); S.event = { id: 'moon' }; S.report = { day: 2, got: { gold: 1, ess: 1, ins: 1 }, news: [] }; S.finale = { tile: S.map.find(t => t.land && !t.gate && t.owner === -1).i, tries: 0 }; const gate = S.map.find(t => t.gate?.first).i, home = S.map.find(t => t.hall).i;
  for (const o of ['menu', 'story', 'code', 'load', 'fresh', 'help', 'report', 'event', 'last', { type: 'shadow', id: sh.id }, { type: 'name', id: sh.id }, { type: 'release', id: sh.id }, { type: 'guard', i: home }, { type: 'send', i: gate }]) {
    const html = U.sheet(S, typeof o === 'string' ? { type: o } : o, {}); assert.match(html, /<section class="sheet" role="dialog" aria-modal="true" aria-label="[^"<]+">/, JSON.stringify(o)); for (const [, box] of html.matchAll(/<(textarea|input)[^>]*>/g)) assert.ok(new RegExp(`<${box}[^>]*aria-label="`).test(html) || /<label for=/.test(html), `${JSON.stringify(o)} ${box}`);
  }
});

test('what your shadow explains in a fight stays in sight while it explains it', () => {
  const S = newGame(5); ok(S, { type: 'gate', i: S.map.find(t => t.gate?.first).i }); for (let n = 0; !S.story.at && n < 60; n++) ok(S, S.raid.phase === 'doors' ? { type: 'door', k: 0 } : { type: 'move', id: 'strike' }); assert.equal(S.story.at?.id, 'swing');
  const html = look(C.sceneView(S)), foe = S.raid.battle.enemy; assert.deepEqual(root(html), { type: 'next' }); assert.deepEqual([...new Set(buttons(html).map(b => b.a.type))].sort(), ['next', 'skip'], 'the fight waits');
  assert.match(html, /class="poise"/); assert.match(words(html), /Next: Heavy blow/); assert.ok(words(html).includes(foe.name)); assert.ok(words(html).includes('Your shadow')); assert.ok(words(html).includes(Y.view(S).text)); assert.ok(pictures(html).some(p => p.includes(`${foe.sp}-`)), 'and who it is about'); assert.ok(!pictures(html).some(p => /who-/.test(p)), 'nobody stands in front of it');
  while (S.story.at) ok(S, { type: 'next' }); assert.equal(S.raid.phase, 'battle'); assert.ok(buttons(R.raidView(S)).some(b => b.a?.type === 'move'));
});
