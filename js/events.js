// Mornings that ask something of you. An event picks its targets when it appears and waits in the save until it is answered.
// Every option is plain data, so the button can say exactly what it does.
import { GUILDS, SPECIES, SPECIES_KEYS, BUILDINGS, GEAR, STATS, rankOf } from './data.js';
import { int, pick, chance, rnd } from './rng.js';
import { owned, touches, canReach, rivalOf, like, claimCost, formFor } from './world.js';
import { shadowName } from './battle.js';
import { cap } from './raid.js';

const guilds = S => S.rivals.filter(r => r.stance !== 'gone' && r.stance !== 'war');
const one = (S, list) => list.length ? pick(S, list) : null;
const G = (S, id) => GUILDS[rivalOf(S, id).key].name;
const at = (S, i) => S.map[i].name;
const lead = S => S.shadows.find(s => s.id === S.party[0]);
const aGuild = S => { const r = one(S, guilds(S)); return r && { a: r.id }; };
const twoGuilds = S => { const l = guilds(S); if (l.length < 2) return null; const a = pick(S, l); return { a: a.id, b: pick(S, l.filter(r => r !== a)).id }; };
// People of the story come by between these two scenes only, and what is said about them follows it too.
const during = (S, from, to) => (!from || S.story.done.includes(from)) && !S.story.done.includes(to);
const after = (S, id) => S.story.done.includes(id);
const d = (S, base, day) => Math.round(base + day * S.day);

export const EVENTS = {
  letter: { name: 'A letter in the wrong hands', art: 'storm', set: twoGuilds,
    text: (S, e) => `A courier dies on your steps. The letter in the coat is from ${G(S, e.a)}, and it is about ${G(S, e.b)}.`,
    options: (S, e) => [{ label: 'Send it back unread', rel: [[e.a, 12]] }, { label: `Show it to ${G(S, e.b)}`, gold: d(S, 50, 4), rel: [[e.b, 8], [e.a, -14]] }] },
  wounded: { name: 'Blood on the steps', art: 'tide', set: aGuild,
    text: (S, e) => `A hunter from ${G(S, e.a)} is bleeding against your door. Nobody else knows they are here.`,
    options: (S, e) => [{ label: 'Carry them in', gold: -d(S, 15, 1.5), rel: [[e.a, 11]] }, { label: 'Ask what they saw first', ins: d(S, 12, 0.7), rel: [[e.a, -5]] }] },
  smith: { name: 'The quiet smith', art: 'flame', who: () => 'tamsin', set: S => during(S, null, 'kettle') || during(S, 'understudy-shut', 'supper') ? { g: pick(S, Object.keys(GEAR)) } : null,
    text: S => !after(S, 'kettle') ? 'She works by candlelight and does not ask what the stains are. One night, one piece, then she moves on.' : S.story.did.tamsin === 'told' ? 'Tamsin is back for a night. There is a voice out in the dark, telling her she is holding the file wrong.' : 'She is back for a night. She works without looking up. She does not ask you again, and you can hear her not asking.',
    options: (S, e) => [{ label: 'Pay her', gold: -d(S, 30, 4), gear: e.g }, { label: 'Pay her in essence', ess: -d(S, 25, 3), gear: e.g }, { label: 'Let her pass' }] },
  merchant: { name: 'The man with no shadow', art: 'final', who: () => 'man', set: S => during(S, 'arch', 'supper') ? {} : null,
    text: S => !after(S, 'understudy-shut') ? 'He sells small bottles with a light in them, and he will not step into it. He buys them too.' : S.story.did.tamsin === 'told' ? 'Osmund Tarry has a few bottles left. He says he will not be needing them, and then he stands there as if you might tell him he is wrong.' : 'He is just out of the light, where he always is, with his tray. He asks if she has been by. You both know who.',
    options: S => [{ label: 'Buy a bottle', gold: -d(S, 45, 5), ess: d(S, 40, 5) }, { label: 'Sell him one', ess: -d(S, 30, 4), gold: d(S, 60, 7) }, { label: 'Send him away' }] },
  miners: { name: 'Knocking underground', art: 'stone', set: S => { const t = one(S, owned(S).filter(t => !t.hall)); return t && { i: t.i }; },
    text: (S, e) => `Three knocks, a pause, three knocks. The old shaft at ${at(S, e.i)} fell in last night with people inside.`,
    options: S => [{ label: 'Dig them out yourself', raids: -1, points: 2 }, { label: 'Pay for diggers', gold: -d(S, 30, 4), relAll: 6 }, { label: 'Listen until it stops', dread: 1 }] },
  moon: { name: 'A red moon', art: 'flame', set: S => S.map.filter(t => t.gate && !t.gate.story && canReach(S, t)).length > 1 ? {} : null,
    text: () => 'Every gate you can reach is humming the same note.',
    options: () => [{ label: 'Hunt while it lasts', raids: 1, gates: { lv: 2 } }, { label: 'Bar the doors', raids: -1, gates: { days: 2 } }] },
  stray: { name: 'A shadow with no master', art: 'thorn', set: S => ({ sp: one(S, SPECIES_KEYS.filter(k => !S.seen.includes(k))) || pick(S, SPECIES_KEYS), mettle: int(S, 2, 4) }),
    text: (S, e) => `It has been sitting outside your hall for days, like a dog that has made up its mind. It was a ${SPECIES[e.sp].names[0]} once.`,
    options: (S, e) => [{ label: 'Let it in', ess: -d(S, 15, 2), points: S.seen.includes(e.sp) ? 0 : 1, join: { sp: e.sp, form: Math.max(0, formFor(S.hunter.lv) - 1), lv: Math.max(1, S.hunter.lv - 1), mettle: e.mettle } }, { label: 'Take what it is made of', ess: d(S, 25, 3) }] },
  graves: { name: 'Unquiet graves', art: 'thorn', set: S => { const t = one(S, owned(S).filter(t => !t.hall)); return t && S.dread > 0 && { i: t.i }; },
    text: (S, e) => `The dead at ${at(S, e.i)} are awake. They are very polite about it.`,
    options: S => [{ label: 'Lay them to rest', gold: -d(S, 35, 4), dread: -Math.min(2, S.dread) }, { label: 'Offer them work', gold: d(S, 50, 6), dread: 1 }] },
  dagger: { name: 'Still warm', art: 'storm', set: S => S.stats.raids > 3 ? {} : null,
    text: () => 'You find a ring on your table. The gate it came from has been shut for days.',
    options: S => [{ label: 'Wear it', str: 3 }, { label: 'Melt it down', ess: d(S, 30, 4) }] },
  spring: { name: 'The cold spring', art: 'tide', set: S => S.party.length ? {} : null,
    text: () => 'The water is black and very clean. Your reflection is a few years older than you are.',
    options: () => [{ label: 'Drink', vit: 3 }, { label: 'Let your shadows drink', party: 1 }] },
  dream: { name: 'The same dream', art: 'final', set: () => ({}),
    text: S => !after(S, 'noon') ? 'A chair, three crowns, and the back of someone who is about to turn round.' : 'The same chair. Whoever sits in it has turned round by now. It does not look angry. It looks as if it has not slept.',
    options: S => [{ label: 'Stay and look', ins: d(S, 25, 1.5), dread: 1 }, { label: 'Wake up', wil: 2 }] },
  masons: { name: 'Stonecutters out of work', art: 'stone', set: S => { const r = one(S, guilds(S)), t = one(S, owned(S).filter(t => !t.gate && (t.b?.lv || 0) < 3)); return r && t && { a: r.id, i: t.i }; },
    text: (S, e) => `${G(S, e.a)} stopped paying them. They have their own tools and nowhere to be.`,
    options: (S, e) => [{ label: `Put them to work at ${at(S, e.i)}`, gold: -d(S, 20, 2), build: e.i }, { label: 'Talk them into going back', rel: [[e.a, 10]] }] },
  clerk: { name: 'The city wants its share', art: 'storm', who: S => ['read', 'signed'].includes(S.story.did.ledger) ? null : 'pell', set: S => S.gold > 80 && during(S, 'clerk', 'supper') ? {} : null,
    text: S => !after(S, 'ledger') ? 'Pell has come about the city\'s share. He has brought his own chair again. He reads you a number and waits.' : ({ read: 'It is a new clerk. She has ink on her cuffs. She reads you a number, and she looks sorry about it.', signed: 'It is a new clerk. She stands the whole time, although there is a chair by the door with nobody in it. She asks how your name is spelled, twice.' })[S.story.did.ledger] || 'Pell reads you a number and waits. Neither of you mentions the other number.',
    options: S => [{ label: 'Pay', gold: -Math.round(S.gold * 0.15), relAll: 7 }, { label: 'Show the clerk a gate', risk: 0.55, win: { points: 1 }, lose: { relAll: -6 } }] },
  whisper: { name: 'A gate that whispers', art: 'final', set: S => { const t = one(S, S.map.filter(t => t.gate && t.owner !== 0 && !t.gate.first && !t.gate.story && !t.gate.twist && canReach(S, t))); return t && { i: t.i }; },
    text: (S, e) => `The gate at ${at(S, e.i)} knows your name. It gets it slightly wrong.`,
    options: (S, e) => [{ label: 'Whisper back', gate: { i: e.i, lv: 3, twist: 'deep' } }, { label: 'Hang iron on it', gold: -d(S, 15, 1.5), gate: { i: e.i, days: 4 } }, { label: 'Walk away' }] },
  duel: { name: 'A friendly match', art: 'flame', set: S => { const e = aGuild(S), sh = lead(S); return e && sh && { ...e, sh: sh.id }; },
    text: (S, e) => `The champion of ${G(S, e.a)} wants a bout with ${(sh => sh ? shadowName(sh) : 'one of your shadows')(S.shadows.find(s => s.id === e.sh) || lead(S))}. No stakes, they say, and then they name the stakes.`,
    options: (S, e) => [{ label: 'Accept', risk: Math.max(0.2, Math.min(0.85, 0.55 + ((lead(S)?.lv || 1) - rivalOf(S, e.a).power) * 0.03)), win: { gold: d(S, 60, 6), rel: [[e.a, 14]] }, lose: { gold: -d(S, 25, 3), rel: [[e.a, 4]] } }, { label: 'Decline', rel: [[e.a, -3]] }] },
  deserters: { name: 'Open hands', art: 'thorn', set: aGuild,
    text: (S, e) => `Six fighters walk in from ${G(S, e.a)} with their weapons on the ground behind them.`,
    options: (S, e) => [{ label: 'Take them in', power: [e.a, -2], rel: [[e.a, -9]] }, { label: 'March them home', rel: [[e.a, 10]] }] },
  noon: { name: 'A day with no morning', art: 'final', set: S => S.party.length ? {} : null,
    text: () => 'The sun comes up black. Your shadows are standing a little straighter.',
    options: S => [{ label: 'Let them hunt under it', party: 1, dread: 1 }, { label: 'Keep everyone inside', raids: -1, ess: d(S, 40, 5) }] },
  deed: { name: 'An honest map', art: 'stone', set: S => { const t = one(S, S.map.filter(t => t.land && t.owner === -1 && !t.gate && touches(S, t) && t.i !== S.finale?.tile)), r = one(S, guilds(S)); return t && r && { i: t.i, a: r.id }; },
    text: (S, e) => `Old, hand drawn, and it shows ${at(S, e.i)} with your name already written on it.`,
    options: (S, e) => [{ label: 'Buy the deed', gold: -Math.round(claimCost(S, S.map[e.i]) * 0.5), claim: e.i }, { label: `Sell the map to ${G(S, e.a)}`, gold: d(S, 40, 4), rel: [[e.a, 6]], cede: [e.i, e.a] }] },
};

/* ---------- what an option does, in words and in fact ---------- */

const sign = (n, what) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${what}`;
const many = (n, one, more = `${one}s`) => sign(n, Math.abs(n) === 1 ? one : more);
export function describe(S, o) {
  if (o.risk) return `${Math.round(o.risk * 100)}%: ${describe(S, o.win)}. Otherwise: ${describe(S, o.lose)}`;
  const w = [];
  if (o.gold) w.push(sign(o.gold, 'gold')); if (o.ess) w.push(sign(o.ess, 'essence')); if (o.ins) w.push(sign(o.ins, 'insight'));
  if (o.points) w.push(many(o.points, 'stat point')); for (const k of ['str', 'vit', 'agi', 'wil']) if (o[k]) w.push(sign(o[k], STATS[k].name));
  if (o.raids) w.push(`${many(o.raids, 'raid')} today`); if (o.gear) w.push(`+${GEAR[o.gear].per * (o.gears || 1)}% to ${GEAR[o.gear].up}`); if (o.party) w.push('your party gains a level');
  if (o.join) w.push(`${SPECIES[o.join.sp].names[o.join.form]} joins you, level ${o.join.lv}, ${o.join.mettle} stars`);
  if (o.build != null) { const t = S.map[o.build], b = workAt(t); w.push(`${BUILDINGS[b.type].name} ${b.lv} at ${t.name}`); }
  if (o.claim != null) w.push(`${S.map[o.claim].name} is yours`); if (o.cede) w.push(`${G(S, o.cede[1])} takes ${S.map[o.cede[0]].name}`);
  if (o.gates?.lv) w.push(`gates in reach gain ${o.gates.lv} levels`); if (o.gates?.days) w.push(`gates in reach burst ${o.gates.days} days later`);
  if (o.gate?.lv) w.push(`one more room, its boss gains ${o.gate.lv} levels, its shadow has 3 stars or more`); if (o.gate?.days) w.push(`it bursts ${o.gate.days} days later`);
  if (o.power) w.push(`${G(S, o.power[0])} loses ${-o.power[1]} strength`);
  for (const [r, n] of o.rel || []) w.push(sign(n, `trust with ${G(S, r)}`)); if (o.relAll) w.push(sign(o.relAll, `trust with every guild${S.rivals.some(r => r.stance === 'war') ? ' you are not at war with' : ''}`));
  if (o.dread) w.push(sign(o.dread, 'Dread'));
  const s = w.join(', '); return s ? s[0].toUpperCase() + s.slice(1) : 'Nothing changes';
}
const workAt = t => t.b ? { type: t.b.type, lv: t.b.lv + 1 } : { type: Object.keys(BUILDINGS).find(k => BUILDINGS[k].best === t.terrain), lv: 1 };
// An event can wait until evening, so what it was about may have changed by the time you answer.
export function possible(S, o) {
  const worst = o.risk ? o.lose : o, T = i => S.map[i], wild = i => T(i).owner === -1 && !T(i).gate;
  if (o.build != null && (T(o.build).owner !== 0 || T(o.build).gate || (T(o.build).b?.lv || 0) >= 3)) return false;
  if ((o.claim != null && !wild(o.claim)) || (o.gate && !T(o.gate.i).gate)) return false;
  return S.gold + Math.min(0, worst.gold || 0) >= 0 && S.ess + Math.min(0, worst.ess || 0) >= 0 && S.raids + Math.min(0, worst.raids || 0) >= 0 && (!o.join || S.shadows.length < cap(S));
}
export function apply(S, o) {
  for (const k of ['gold', 'ess', 'raids']) if (o[k]) S[k] = Math.max(0, S[k] + o[k]);
  if (o.ins) S.tech.bank += o.ins; if (o.points) S.hunter.points += o.points; if (o.dread) S.dread = Math.max(0, S.dread + o.dread);
  for (const k of ['str', 'vit', 'agi', 'wil']) if (o[k]) S.hunter[k] += o[k];
  if (o.gear) S.hunter.gear[o.gear] += o.gears || 1;
  if (o.party) for (const id of S.party) { const sh = S.shadows.find(s => s.id === id); sh.lv = Math.min(60, sh.lv + o.party); }
  if (o.join) { const sh = { id: S.nextId++, xp: 0, ...o.join }; S.shadows.push(sh); if (S.party.length < 3) S.party.push(sh.id); if (!S.seen.includes(sh.sp)) S.seen.push(sh.sp); }
  if (o.build != null) S.map[o.build].b = workAt(S.map[o.build]);
  if (o.claim != null) Object.assign(S.map[o.claim], { owner: 0, ruin: false, since: S.day }); if (o.cede && !S.map[o.cede[0]].gate && S.map[o.cede[0]].owner === -1) S.map[o.cede[0]].owner = o.cede[1];
  const shift = (g, by) => { if (by.lv) { g.lv = Math.min(60, g.lv + by.lv); g.rank = rankOf(g.lv); } if (by.days) g.days += by.days; if (by.twist) g.twist = by.twist; };
  if (o.gates) for (const t of S.map) if (t.gate && !t.gate.first && !t.gate.story && canReach(S, t)) shift(t.gate, o.gates);
  if (o.gate && S.map[o.gate.i].gate) shift(S.map[o.gate.i].gate, o.gate);
  if (o.power) { const r = rivalOf(S, o.power[0]); r.power = Math.max(3, r.power + o.power[1]); }
  for (const [r, n] of o.rel || []) like(rivalOf(S, r), n); if (o.relAll) for (const r of guilds(S)) like(r, o.relAll);
}

/* ---------- coming and going ---------- */

export function morning(S) {
  S.event = null;
  if (S.day < 3 || !chance(S, 0.45)) return;
  const fresh = Object.keys(EVENTS).filter(k => !S.heard.slice(-12).includes(k));
  for (let n = 0; n < 6; n++) {
    const id = pick(S, fresh), got = EVENTS[id].set(S);
    if (got) { S.event = { id, ...got }; S.heard.push(id); return; }
  }
}
export const optionsOf = S => EVENTS[S.event.id].options(S, S.event);
// Returns what happened, for the message on screen.
export function answer(S, k) {
  const o = optionsOf(S)[k];
  if (!o || !possible(S, o)) return null;
  const won = o.risk ? rnd(S) < o.risk : null, deal = won === null ? o : won ? o.win : o.lose, said = describe(S, deal);
  apply(S, deal); S.event = null;
  return won === null ? said : `${won ? 'It went well' : 'It went badly'}. ${said}`;
}
