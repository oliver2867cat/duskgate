// The story: scenes you can put down between any two lines, decisions that stay made, gates that wait for you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, encodeSave, decodeSave } from '../js/game.js';
import { SCENES, GATES, WHO, CHAPTERS } from '../js/script.js';
import { EVENTS } from '../js/events.js';
import * as W from '../js/world.js';
import * as Y from '../js/story.js';
import { stays } from '../js/battle.js';
import { newGame as begun, read, staged, sweep, gateOf } from './stage.mjs';

const ok = (S, a) => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
const no = (S, a) => { const before = JSON.stringify(S), r = act(S, a); assert.ok(r.err, `${JSON.stringify(a)} should be refused`); assert.equal(JSON.stringify(S), before, 'a refused action changed the game'); return r.err; };
const JUNK = /undefined|NaN|\[object|null|false/;
test('a campaign opens on the story, and one tap is one line', () => {
  const S = newGame(1); assert.equal(S.story.at.id, 'left');
  const seen = read(S), said = seen.map(v => v.text);
  assert.ok(seen.length >= 8, `${seen.length} lines`); assert.equal(new Set(said).size, said.length, 'every tap shows something new');
  assert.equal(S.story.at, null); assert.deepEqual(S.story.done, ['left']);
  assert.ok(seen.some(v => v.who === 'shade'), 'your shadow speaks'); assert.ok(seen.every(v => v.place), 'there is always somewhere to be');
  assert.ok(new Set(seen.map(v => v.place)).size > 1, 'the scene moves home');
});

test('while somebody is talking nothing else happens', () => {
  const S = newGame(2);
  for (const a of [{ type: 'endDay' }, { type: 'gate', i: S.map.find(t => t.gate).i }, { type: 'stat', k: 'str' }, { type: 'choose', k: 0 }, { type: 'call', s: 'Wren' }]) no(S, a);
  read(S); for (const type of ['next', 'choose', 'call', 'skip']) no(S, { type, k: 0 });
  ok(S, { type: 'stat', k: 'str' });
});

test('a scene can be put down between any two lines', () => {
  const whole = newGame(3), all = read(whole);
  for (let n = 0; n < all.length; n++) {
    let S = newGame(3); for (let k = 0; k < n; k++) ok(S, { type: 'next' });
    S = decodeSave(encodeSave(S)); assert.ok(S, 'the code opens'); assert.deepEqual(Y.view(S), all[n], `after ${n} taps`);
    assert.deepEqual(read(S), all.slice(n)); assert.deepEqual(S, whole);
  }
});

test('skipping leaves out words, never a decision or what comes of it', () => {
  const slow = staged(newGame(4), 'six', 5), quick = structuredClone(slow);
  read(slow, { hask: 'sent' });
  ok(quick, { type: 'skip' }); assert.ok(Y.view(quick).pick, 'skip stops at the decision'); no(quick, { type: 'skip' }); no(quick, { type: 'next' }); no(quick, { type: 'choose', k: 9 });
  ok(quick, { type: 'choose', k: 1 }); assert.ok(quick.story.at, 'what comes of it is still told'); ok(quick, { type: 'skip' });
  assert.equal(quick.story.at, null); assert.deepEqual(quick, slow);
  const pay = staged(newGame(4), 'clerk', 3), had = pay.gold; ok(pay, { type: 'skip' }); ok(pay, { type: 'call', s: null }); ok(pay, { type: 'skip' }); assert.equal(pay.gold, had + 30, 'skipped, but still paid');
});

// Every scene in every state of the decisions that came before it.
const LAST = { hask: ['kept', 'sent'], candle: ['burn', 'out'], tamsin: ['told', 'kept'], ledger: ['read', 'sold', 'signed'], shade: ['kept', 'free'], end: ['home', 'break', 'seat'] };
const raised = (id, lv, name) => ({ id, sp: 'golem', form: 1, lv, xp: 0, mettle: 1, ...(name ? { name } : {}) });
const mixes = keys => keys.reduce((list, k) => list.flatMap(d => LAST[k].map(is => ({ ...d, [k]: is }))), [{}]);
test('every scene reads well whatever was decided, and a decision never changes what was already said', () => {
  let lines = 0; const base = newGame(5), long = ['Wilhelmina-Ann', 'Lintel', 'Maximilian-Joe', 'Vesper', 'Bartholomew IV', 'Encore', 'Remainder'];
  for (const s of SCENES) for (const [k, d] of mixes(['hask', 'candle', 'tamsin', 'ledger', 'shade']).entries()) for (const late of [false, true]) {
    const S = structuredClone(base), you = [undefined, 'Wren', 'Constantinople'][(k + late) % 3], many = [0, 2, 9][(k >> 1) % 3]; S.shadows = Array.from({ length: many }, (_, n) => raised(60 + n, 9 + n, k % 4 ? long[n] : undefined)); S.party = S.shadows.slice(0, 3).map(s => s.id);
    staged(S, s.id, s.day || 30, { ...d, you, late, bag: k % 2 ? 'carry' : 'back', named: d.tamsin === 'told' || d.ledger === 'read' || undefined });
    for (let n = 0; S.story.at?.id === s.id; n++) {
      assert.ok(n < 60, `${s.id} never ends`); const v = Y.view(S), so = Y.spoken(S); lines++;
      assert.ok(v.text.length > 1 && v.text.length <= 175 && !JUNK.test(v.text), `${s.id}: ${v.text.length} letters: ${v.text}`); assert.ok(!/[—–<>&]/.test(v.text), `${s.id}: ${v.text}`);
      if (v.who) assert.ok(WHO[v.who], `${s.id}: who is ${v.who}?`);
      if (v.pick) { assert.ok(v.pick.length >= 2); for (const o of v.pick) assert.ok(o.label.length <= 34 && o.note && o.note.length <= 110 && !JUNK.test(o.note), `${s.id}, ${o.label}: ${o.note}`); }
      const can = v.pick?.map((o, i) => i).filter(i => !v.pick[i].off); ok(S, v.pick ? { type: 'choose', k: can[(k + n) % can.length] } : v.ask ? { type: 'call', s: lines % 2 ? 'Ash' : null } : { type: 'next' });
      if (S.story.at?.id === s.id) assert.deepEqual(Y.spoken(S).slice(0, so.length), so, `${s.id}: something said has changed`);
    }
  }
  assert.ok(lines > 5000, `${lines} lines read`);
  assert.equal(new Set(SCENES.map(s => s.id)).size, SCENES.length); for (const s of SCENES) assert.ok(CHAPTERS[s.ch], s.id); for (const k in GATES) for (const x of ['opens', 'door', 'shut']) assert.ok(SCENES.some(s => s.id === `${k}-${x}`), `${k}-${x}`);
});

// Lets a day go by. Returns the scene that comes up in the morning.
const night = S => { ok(S, { type: 'endDay' }); ok(S, { type: 'closeReport' }); return S.story.at?.id || null; };
const shut = (S, key) => { const t = gateOf(S, key); assert.ok(t, `no gate for ${key}`); S.raids = Math.max(1, S.raids); ok(S, { type: 'gate', i: t.i }); sweep(S); assert.equal(S.story.at?.id, `${key}-shut`, 'told while you still stand in it'); read(S); ok(S, { type: 'finish' }); };

test('the story comes one morning at a time, in its own order, and waits for its gates', () => {
  const S = begun(6, 'story'), came = [];
  while (S.day < 49) {
    const id = night(S); if (!id) continue; if (!S.shadows.length) S.shadows.push(raised(S.nextId++, 9));
    assert.equal(S.event, null, 'nobody else calls on such a morning');
    came.push([id, S.day]); read(S); assert.equal(S.story.at, null, 'one scene a morning');
    const key = Y.sceneOf(id).opens; if (!key || S.day > 40) continue;
    for (let n = 0; n < 2; n++) assert.equal(night(S), null, 'the story does not go on without you');
    shut(S, key); assert.equal(S.story.at, null); assert.ok(!gateOf(S, key));
  }
  const due = SCENES.filter(s => s.day && s.day <= S.day).map(s => s.id); assert.deepEqual(came.map(c => c[0]), due.slice(0, came.length)); assert.ok(came.length >= 18, `${came.length} scenes`); assert.ok(['bag', 'call', 'flinch', 'row'].every(id => came.some(c => c[0] === id)));
  for (const [id, day] of came) assert.ok(day >= Y.sceneOf(id).day && day <= Y.sceneOf(id).day + 9, `${id} came on day ${day}`);
});

test('a story gate waits for you, whatever goes on around it', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const S = begun(seed * 7, 'hard'); staged(S, 'warden-opens', 7); read(S); const t = gateOf(S, 'warden'), name = t.name; assert.ok(t && t.land && !t.hall && W.canReach(S, t), `seed ${seed}`);
    assert.ok(t.gate.lv <= S.hunter.lv + 2, `level ${t.gate.lv} at your level ${S.hunter.lv}`); const g = JSON.stringify(t.gate), r = S.rivals[seed % 3];
    const sh = { id: S.nextId++, sp: 'golem', form: 0, lv: 9, xp: 0, mettle: 1 }; S.shadows.push(sh); assert.match(no(S, { type: 'send', i: t.i, id: sh.id }), /alone/);
    if (seed % 2) t.owner = r.id; r.stance = seed % 4 ? 'ally' : 'pact'; // a rival may own the place, or be asked to help
    for (let day = 0; day < 48; day++) {
      ok(S, { type: 'endDay' }); assert.equal(JSON.stringify(t.gate), g, `day ${S.day}`); assert.ok(W.canReach(S, t)); assert.notEqual(S.finale?.tile, t.i, 'the Last Gate opens somewhere else');
      for (const id of ['moon', 'whisper']) { const e = EVENTS[id].set(S); if (e) { S.event = { id, ...e }; assert.notEqual(e.i, t.i); ok(S, { type: 'answer', k: 0 }); assert.equal(JSON.stringify(t.gate), g, id); } }
    }
    r.stance = 'war'; t.owner = r.id; if (!W.touches(S, t)) W.landNear(S, t.i)[0].owner = 0; S.raids = 1; S.report = null; ok(S, { type: 'siege', i: t.i }); sweep(S); ok(S, { type: 'finish' }); assert.equal(JSON.stringify(t.gate), g, 'taking the land leaves the gate'); assert.equal(t.name, name);
  }
});

test('a story gate takes nothing else away', () => {
  const S = begun(8); staged(S, 'warden-opens', 7); read(S); const t = gateOf(S, 'warden');
  t.owner = 0; const open = W.income(S); const g = t.gate; t.gate = null; assert.deepEqual(W.income(S), open, 'work goes on around it'); t.gate = g;
  let near = 0; for (let n = 0; n < 9; n++) { ok(S, { type: 'endDay' }); near = S.map.filter(x => x.gate && !x.gate.story && W.canReach(S, x) && x.gate.lv <= S.hunter.lv + 1).length; assert.ok(near >= 2, 'there are other gates to raid'); }
});

test('nobody at the registry ever shortens a word, and nobody talks like him', () => {
  const said = {}; for (const s of SCENES) for (const d of mixes(['hask', 'candle', 'tamsin', 'ledger', 'shade'])) for (const x of s.lines(Y.context(Object.assign(newGame(5), { story: { ...newGame(5).story, done: SCENES.map(s => s.id), did: { ...d, named: true, end: 'home' } } }), s))) if (Array.isArray(x)) (said[x[0]] ||= new Set()).add(x[1]);
  for (const t of said.pell) assert.doesNotMatch(t, /\w['’]\w/, t); for (const who in said) if (who !== 'pell' && who !== 'king') assert.ok([...said[who]].some(t => /\w['’]\w/.test(t)), who);
});

test('something calls your shadows by night, and a name holds one', () => {
  const at = (...list) => { const S = begun(3); S.shadows = list; S.party = list.slice(0, 3).map(s => s.id); return staged(S, 'call', 35); }, names = S => S.shadows.map(s => s.name || null), all = S => read(S, { shadow: 'Wren' }).map(v => v.text).join(' ');
  const S = at(raised(1, 9, 'Moth'), raised(2, 12), raised(3, 7)), T = structuredClone(S), told = all(S); assert.deepEqual(names(S), ['Moth', 'Wren', null], 'the strongest that has no name yet'); assert.match(told, /Wren/);
  let U = T; const again = []; for (let n = 0; U.story.at && n < 40; n++) { U = decodeSave(encodeSave(U)); const v = Y.view(U); again.push(v.text); ok(U, v.ask ? { type: 'call', s: 'Wren' } : { type: 'next' }); } assert.equal(again.join(' '), told, 'put down between any two lines it is the same night'); assert.deepEqual(names(U), names(S));
  const mute = at(raised(1, 9), raised(2, 12)); read(mute); assert.deepEqual(names(mute), [null, null], 'and it stays without a name as well');
  const known = at(raised(1, 9, 'Moth'), raised(2, 12, 'Ash')), heard = read(known).map(v => (assert.ok(!v.ask, 'nobody is asked for a name it already has'), v.text)).join(' '); assert.match(heard, /Nobody goes.*Moth and Ash/, 'and nobody with a name goes'); assert.match(told, /Moth stays where it is/); assert.match(mute.story.done.join(), /call/); const pair = read(at(raised(1, 9, 'Moth'), raised(2, 12))).map(v => v.text).join(' '); assert.match(pair, /Moth comes and stands next to you/, 'the one you have had longest helps');
  const alone = read(at()); assert.ok(alone.length >= 3 && !alone.some(v => v.ask || /every shadow/i.test(v.text)), 'there may be nobody to call');
});

test('the Last Gate opens on its own morning, whatever else is still to be told', () => {
  for (const done of [['left', 'first', 'clerk'], SCENES.slice(0, SCENES.findIndex(s => s.id === 'supper') + 1).map(s => s.id)]) {
    const S = begun(9); S.story.done = done; S.story.last = 49; S.day = 49; S.shadows.push(raised(80, 9)); assert.equal(night(S), 'open'); const text = read(S).map(v => v.text).join(' '); assert.ok(text.includes(S.map[S.finale.tile].name), text); assert.equal(S.story.at, null, 'and that is enough for one morning');
    for (let n = 0; n < 4; n++) { assert.notEqual(night(S), 'open'); if (S.story.at) read(S); }
  }
  const S = begun(9); S.day = 52; S.finale = { tile: S.map.find(t => t.land && t.owner === -1 && !t.gate).i, tries: 0 }; S.story.done = ['left']; for (let n = 0; n < 3; n++) { assert.notEqual(night(S), 'open', 'nobody is told on day 53 that it has just opened'); if (S.story.at) read(S); }
});

test('every gate of the story opens somewhere of its own, and the last one where you were left', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const S = begun(seed * 13), where = [];
    for (const key of Object.keys(GATES)) { staged(S, `${key}-opens`, 8 + where.length * 7); read(S); where.push(S.story.where[key]); assert.equal(gateOf(S, key).i, S.story.where[key]); gateOf(S, key).gate = null; S.story.shut.push(key); }
    assert.equal(new Set(where.slice(0, 4)).size, 4, `seed ${seed}: ${where}`); assert.equal(where[4], where[0], `seed ${seed}: ${where}`);
  }
  const S = begun(4); staged(S, 'warden-opens', 7); read(S); const was = S.story.where.warden; gateOf(S, 'warden').gate = null; S.story.shut.push('warden'); S.rivals[0].seat = was; staged(S, 'mirror-opens', 39); read(S); assert.ok(gateOf(S, 'mirror')); assert.notEqual(S.story.where.mirror, was, 'unless somebody lives there now');
});

test('while your shadow waits in its own gate, it says nothing anywhere else', () => {
  const upto = id => SCENES.slice(0, SCENES.findIndex(s => s.id === id) + 1).map(s => s.id), told = (id, done, did = {}, want = {}) => { const S = begun(5); S.shadows.push(raised(70, 9)); staged(S, id, 50, { named: true, ...did }); S.story.done = done; return { S, seen: read(S, want) }; };
  for (const id of ['supper', 'open', 'enter', 'row']) { const { S, seen } = told(id, upto('mirror-opens')); assert.ok(!seen.some(v => v.who === 'shade'), id); assert.equal(stays(S), false); if (id === 'enter') assert.match(seen.map(v => v.text).join(' '), /its own gate/); }
  for (const end of ['home', 'break', 'seat']) assert.ok(!told('end', upto('mirror-opens'), {}, { end }).seen.some(v => v.who === 'shade' || /small wave/.test(v.text)), end);
  for (const id of ['open', 'enter']) { assert.ok(told(id, upto('noon')).seen.some(v => v.who === 'shade'), `${id}: it has not left yet`); assert.ok(told(id, upto('supper'), { shade: 'kept' }).seen.some(v => v.who === 'shade'), `${id}: it stayed`); assert.ok(!told(id, upto('supper'), { shade: 'free', candle: 'out' }).seen.some(v => v.who === 'shade'), `${id}: it left`); }
  const back = told('mirror-shut', [...upto('mirror-door'), 'supper'], { candle: 'burn' }, { shade: 'free' }); assert.match(back.seen.at(-1).text, /some places/, 'let go after supper, it comes back the next morning'); assert.equal(stays(back.S), true);
  const early = told('mirror-shut', upto('mirror-door'), { candle: 'burn' }, { shade: 'free' }); assert.doesNotMatch(early.seen.map(v => v.text).join(' '), /some places/); assert.equal(stays(early.S), false);
});

test('a chapter says its name when it begins for you, not for the list', () => {
  const S = begun(5); staged(S, 'supper', 50, { shade: 'kept' }); assert.equal(Y.view(S).chapter, null); S.story.done = SCENES.filter(s => s.ch < 6).map(s => s.id); assert.equal(Y.view(S).chapter, CHAPTERS[6], 'nobody told you about the row'); S.story.done.push('open'); assert.equal(Y.view(S).chapter, null);
});

test('a campaign that joins late hears what matters in time, and leaves out what it can do without', () => {
  for (const [day, spare] of [[34, 0], [31, 1], [12, 3]]) {
    const S = begun(6, 'story'); Object.assign(S.story, { done: ['left', 'first'], late: true, last: day }); S.day = day; const came = [];
    while (S.day < 49) { const id = night(S); if (!id) continue; if (!S.shadows.length) S.shadows.push(raised(S.nextId++, 9)); came.push(id); read(S); const key = Y.sceneOf(id).opens; if (key) shut(S, key); }
    const asides = SCENES.filter(s => s.aside).map(s => s.id), main = SCENES.filter(s => s.day && !s.aside).map(s => s.id), heard = came.filter(id => !asides.includes(id)); assert.ok(asides.length >= 2);
    assert.deepEqual(heard, spare ? main : main.slice(0, 15), `from day ${day}`); assert.equal(came.length - heard.length, spare, `${came}`); assert.deepEqual(came, SCENES.map(s => s.id).filter(id => came.includes(id)), 'in their own order');
  }
});

test('every decision comes back later, and the story says so', () => {
  const base = { hask: 'kept', candle: 'out', tamsin: 'kept', bag: 'back', ledger: 'sold', shade: 'free' }, own = { hask: 'six', candle: 'wick', tamsin: 'kettle', bag: 'bag', ledger: 'ledger', shade: 'mirror-shut' };
  const told = d => Object.fromEntries(SCENES.map(s => { const S = begun(5); S.shadows.push(raised(70, 9, 'Lintel')); staged(S, s.id, s.day || 40, { ...d, named: d.tamsin === 'told' || d.ledger === 'read' || undefined }); return [s.id, read(S, { end: 'seat' }).map(v => v.text + JSON.stringify(v.pick || '')).join(' ')]; }));
  const was = told(base), from = id => SCENES.slice(SCENES.findIndex(s => s.id === id) + 1).map(s => s.id);
  for (const k in own) for (const is of { ...LAST, bag: ['carry', 'back'] }[k]) if (is !== base[k]) { const now = told({ ...base, [k]: is }), later = from(own[k]).filter(id => now[id] !== was[id]); assert.ok(later.length >= (k === 'bag' ? 1 : 2), `${k}, ${is}: only ${later}`); }
  // The bill for what you did says whose bill it is.
  assert.match(was.end, /You never learned it\. His daughter knew\. So did the ledger\./); assert.match(was.supper, /You did have that candle put out/); assert.match(was.supper, /Same handwriting/); assert.match(was['tally-shut'], /seen a list/); assert.match(was.end, /still raining/);
  assert.match(was.enter, /door to door/); const loud = told({ ...base, ledger: 'read' }), list = told({ ...base, ledger: 'signed' }); assert.match(loud.enter, /find their places/); assert.match(loud.ebbe, /says her own name/); assert.match(list.enter, /second column, for coming out/); for (const x of [was, list]) assert.doesNotMatch(x.ebbe, /own name/);
  assert.match(told({ ...base, hask: 'sent' }).paper, /She had asked you for a wall/); assert.doesNotMatch(was.paper, /asked you for a wall/); assert.doesNotMatch(told({ ...base, candle: 'burn' }).supper, /put out/);
});

test('people remember what they did, and the numbers agree', () => {
  const told = (id, d, day = 40, more = 1) => { const S = begun(5); for (let n = 0; n < more; n++) S.shadows.push(raised(70 + n, 9)); staged(S, id, day, d); return read(S).map(v => v.text).join(' '); };
  assert.match(told('row', { hask: 'sent' }), /sat in one already/); assert.match(told('row', { hask: 'kept' }), /have a captain for once/);
  const vault = told('tally-shut', { hask: 'sent', ledger: 'signed', tamsin: 'told' }); assert.doesNotMatch(vault, /two hundred and twelve/i); assert.match(vault, /last but one/, 'she comes out behind him'); assert.match(vault, /and the captain's/); const kept = told('tally-shut', { hask: 'kept', ledger: 'signed', tamsin: 'told' }); assert.match(kept, /Pell comes out last\./); assert.doesNotMatch(kept, /two hundred and twelve|captain's/i); assert.match(told('tally-shut', { hask: 'kept', ledger: 'read', tamsin: 'told' }), /two hundred and twelve candles/);
  assert.match(told('understudy-shut', { tamsin: 'kept' }), /Somebody will have written it down/, 'where to look for his name'); assert.doesNotMatch(told('understudy-shut', { tamsin: 'told' }), /written it down/);
  assert.doesNotMatch(told('bell-opens', {}), /before there were walls/, 'three people had supper in it nineteen years ago'); assert.match(told('open', { shade: 'kept' }, 50), /can't hold the gate shut any more/, 'or it would not be open'); assert.match(told('open', { shade: 'kept' }, 50), /Dusk Sovereign/, 'whoever you are going to fight has a name');
  const one = told('call', {}, 35); assert.doesNotMatch(one, /Every shadow|calling them|all of them/, 'there is only one'); assert.match(told('call', {}, 35, 3), /Every shadow/);
  const bags = ['carry', 'back'].map(bag => { const S = begun(5); staged(S, 'bag', 26); read(S, { bag }); return Y.journal(S).at(-1).lines.at(-1); }); assert.notEqual(bags[0], bags[1], 'the journal knows what you did with it');
});

test('somebody who skips a scene is told in one line what it was', () => {
  for (const [id, day] of [['clerk', 3], ['six', 5], ['noon', 37], ['warden-opens', 7]]) for (const quick of [true, false]) {
    const S = staged(begun(4), id, day); let ev = []; while (S.story.at?.id === id) { const v = Y.view(S); ev = ok(S, v.pick ? { type: 'choose', k: 0 } : v.ask ? { type: 'call', s: null } : { type: quick ? 'skip' : 'next' }).ev; }
    const line = Y.journal(S).flatMap(c => c.lines).at(-1); assert.ok(line.length > 20); assert.equal(ev.some(e => e.t === 'toast' && e.s === line), quick, `${id}: ${JSON.stringify(ev)}`);
  }
});

test('somebody notices how strong you have become, and the last fight says what you have seen before', () => {
  const S = begun(7); S.hunter.lv = 12; S.shadows.push(raised(70, 9)); staged(S, 'scales', 17); const gold = S.gold, seen = read(S).map(v => v.text).join(' '); assert.match(seen, /stops on D/); assert.ok(S.gold > gold);
  const crowns = shut => { const S = begun(5); S.shadows.push(raised(70, 9)); staged(S, 'throne', 51, { shade: 'kept' }); if (!shut) S.story.done = S.story.done.filter(id => id !== 'tally-shut'); return read(S).map(v => v.text).join(' '); };
  assert.match(crowns(true), /done this before/); assert.doesNotMatch(crowns(false), /done this before/);
});
