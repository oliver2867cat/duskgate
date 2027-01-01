// The whole game as one JSON state and one function, act(state, action).
import { SPECIES, GUILDS, SKILLS, TECH, TECH_COST, TERRAIN, BUILDINGS, QUESTS, LEVELS, EVOLVE_LEVEL, EVOLVE_COST, STATS, GEAR, PIECES, GIFT, CARRY, SKILL_PRICE, CROWN, TEMPER_COST, pieceOf, the, gearCost, absorbCost, studyCost, FINAL_DAY, LAST_DAY, rankOf } from './data.js';
export { studyCost };
import { int, pick, chance, shuffle } from './rng.js';
import { xpNeed, levelUp, bump, shadowName, kindName } from './battle.js';
import * as W from './world.js';
import * as R from './raid.js';
import { EVENTS, morning, answer } from './events.js';
import { newStory, TALK, wake, dueToday, whisper, cleanName, mendStory } from './story.js';

export const VERSION = 1;
const has = (S, t) => S.tech.done.includes(t);

export function newGame(seed, level = 'standard') {
  const S = {
    v: VERSION, seed: seed | 0, level, day: 1, gold: 90, ess: 20, raids: 2, dread: 0, nextId: 1,
    hunter: { lv: 1, xp: 0, str: 0, vit: 0, agi: 0, wil: 0, points: 3, skills: ['cut'], gear: { blade: 0, coat: 0, banner: 0 }, found: {}, worn: { blade: null, coat: null, banner: null }, fed: 0 },
    shadows: [], party: [], seen: [], tech: { done: [], cur: null, bank: 0 },
    quests: null, report: null, event: null, heard: [], raid: null, finale: null, over: null,
    stats: { raids: 0, gates: [0, 0, 0, 0, 0, 0], bound: 0, best: 1 }, story: newStory(),
  };
  W.makeWorld(S);
  // Three starter gates beside the hall, each with a different first shadow.
  const hall = S.map.find(t => t.hall), near = shuffle(S, W.landNear(S, hall.i)).slice(0, 3);
  const starters = shuffle(S, [pick(S, ['hound', 'candle']), pick(S, ['stag', 'stag']), pick(S, ['bat', 'boar']), pick(S, ['crow', 'duelist']), pick(S, ['serpent', 'angler'])]);
  near.forEach((t, k) => { t.owner = -1; const g = W.openGate(S, t, 1, starters[k], 7); g.first = true; delete g.gear; }); // what you find in the first one stands behind its doors: a spider and a crab
  newQuests(S);
  return S;
}

// Nobody is told to claim or build where there is nothing left to claim or build.
const room = S => S.map.some(t => t.land && !t.gate && (t.owner === 0 ? (t.b?.lv || 0) < 3 : t.owner === -1 && t.i !== S.finale?.tile && W.touches(S, t)));
function newQuests(S) {
  const ids = shuffle(S, Object.keys(QUESTS)).filter(id => id !== 'land' || room(S)).slice(0, 3);
  S.quests = { list: ids.map(id => ({ id, n: 0 })), paid: false };
}
export const questsDone = S => S.quests.list.every(q => q.n >= QUESTS[q.id].n);
function payQuests(S, ev) {
  if (S.quests.paid || !questsDone(S)) return;
  S.quests.paid = true;
  S.hunter.points += 1; S.ess += 8 + Math.round(S.day * 0.5);
  ev.push({ t: 'toast', s: `Daily orders complete: 1 stat point and ${8 + Math.round(S.day * 0.5)} essence` });
}

/* ---------- lookups the screen also uses ---------- */

export const techCost = id => TECH_COST[TECH[id].tier];
export function techOpen(S, id) {
  const t = TECH[id];
  return !has(S, id) && (t.tier === 0 || Object.entries(TECH).some(([k, x]) => x.branch === t.branch && x.tier === t.tier - 1 && has(S, k)));
}
export const evolveLevel = (S, sh) => EVOLVE_LEVEL[sh.form] - (has(S, 'quick') ? 3 : 0);
export const evolveCost = (S, sh) => Math.round(EVOLVE_COST[sh.form] * (has(S, 'quick') ? 0.6 : 1));
export const trainCost = sh => Math.round(4 + sh.lv * 1.3);
export const releaseGain = sh => Math.round(5 + sh.lv * 1.2 + sh.form * 25);
// The skills you did not choose where you have chosen. They can still be learned, for gold, and each one costs more than the last.
export const passedOver = S => Object.keys(SKILLS).filter(k => !S.hunter.skills.includes(k) && S.hunter.skills.some(s => SKILLS[s].rank === SKILLS[k].rank));
export const skillCost = S => SKILL_PRICE[0] + SKILL_PRICE[1] * (S.hunter.skills.length - new Set(S.hunter.skills.map(s => SKILLS[s].rank)).size);
// Skill choices the hunter has earned but not made, as a rank number.
export function skillDue(S) {
  for (let r = 1; r <= rankOf(S.hunter.lv); r++) if (!S.hunter.skills.some(s => SKILLS[s].rank === r)) return r;
  return 0;
}
export const guardOf = (S, sh) => S.map.find(t => t.guard === sh.id);

function research(S, ev) {
  const c = S.tech.cur;
  if (c && S.tech.bank >= techCost(c)) {
    S.tech.bank -= techCost(c); S.tech.done.push(c); S.tech.cur = null;
    if (c === 'march') S.raids++; // the first extra raid is today's
    if (S.report) S.report.news.unshift({ k: 'good', s: `Research finished: ${TECH[c].name}. ${TECH[c].text}` });
    else ev.push({ t: 'toast', s: `Research finished: ${TECH[c].name}` });
    return true;
  }
}

/* ---------- actions ---------- */

const need = (ok, err) => { if (!ok) throw { err }; };
const pay = (S, k, n) => { need(S[k] >= n, k === 'gold' ? 'Not enough gold.' : 'Not enough essence.'); S[k] -= n; };
const shadow = (S, id) => { const s = S.shadows.find(s => s.id === id); need(s, 'No such shadow.'); return s; };
const rival = (S, id) => { const r = W.rivalOf(S, id); need(r && r.stance !== 'gone', 'That guild is gone.'); return r; };
const useRaid = S => { need(S.raids > 0, 'No raids left today. End the day to rest.'); S.raids--; };

const HOME = {
  claim(S, a) {
    const t = S.map[a.i];
    need(t?.land && t.owner === -1, 'You cannot claim that.');
    need(W.touches(S, t), 'Too far from your land.');
    need(!t.gate && S.finale?.tile !== t.i, 'Clear the gate first.');
    pay(S, 'gold', W.claimCost(S, t));
    t.owner = 0; t.ruin = false; t.since = S.day; bump(S, 'land');
  },
  build(S, a) {
    const t = S.map[a.i];
    need(t?.owner === 0 && BUILDINGS[a.b], 'You can only build on your own land.');
    need(!t.gate, 'Clear the gate first.');
    const lv = t.b && t.b.type === a.b ? t.b.lv + 1 : 1;
    need(lv <= 3, 'Already as large as it gets.');
    pay(S, 'gold', W.buildCost(S, lv));
    t.b = { type: a.b, lv }; bump(S, 'land');
  },
  guard(S, a, ev) {
    const t = S.map[a.i];
    need(t?.owner === 0, 'You can only guard your own land.');
    if (a.id == null) { t.guard = null; return; }
    recall(S, shadow(S, a.id), ev); t.guard = a.id;
  },
  // Puts a shadow into the group for a gate, or takes it out again.
  send(S, a, ev) {
    const t = S.map[a.i], sh = shadow(S, a.id);
    need(t?.gate, 'No gate there.');
    need(!t.gate.story, 'They will not go in there alone.'); need(t.gate.twist !== 'crown', 'They will not go near a crown without you.');
    need(W.canReach(S, t), 'Too far away. Claim land next to it first.');
    const there = t.gate.sent || [], was = there.includes(sh.id);
    need(was || there.length < 3, 'Three at most.');
    need(was || !S.party.includes(sh.id), 'It is in your party. Take it out first.');
    if (was) { t.gate.sent = there.filter(id => id !== sh.id); return; }
    recall(S, sh, ev); t.gate.sent = [...there, sh.id];
  },
  gate(S, a) {
    const t = S.map[a.i];
    need(t?.gate, 'No gate there.');
    need(W.canReach(S, t), 'Too far away. Claim land next to it first.');
    useRaid(S); R.beginRaid(S, 'gate', t);
  },
  siege(S, a) {
    const t = S.map[a.i], r = rival(S, t?.owner);
    need(r.stance === 'war', 'You are not at war with them.');
    need(W.touches(S, t), 'Too far from your land.');
    useRaid(S); R.beginRaid(S, 'siege', t);
  },
  field(S, a) {
    const t = S.map[a.i];
    need(S.rivals.some(r => r.plan?.i === a.i), 'Nobody is marching there.');
    useRaid(S); R.beginRaid(S, 'field', t);
  },
  final(S) {
    need(S.finale, 'The Last Gate is still closed.');
    useRaid(S); R.beginRaid(S, 'final', S.map[S.finale.tile]);
  },
  gift(S, a) {
    const r = rival(S, a.r);
    need(!r.gifted, 'One gift a day.'); need(r.stance !== 'war', 'Make peace first.');
    pay(S, 'gold', W.giftCost(r)); r.gifted = true; W.like(r, W.giftGain(S, r)); r.gifts = (r.gifts || 0) + 1;
  },
  pact(S, a) { const r = rival(S, a.r); need(r.stance === 'peace' && r.rel >= 30, 'They do not trust you enough yet.'); r.stance = 'pact'; r.plan = null; },
  ally(S, a) { const r = rival(S, a.r); need(r.stance === 'pact' && r.rel >= 65, 'They do not trust you enough yet.'); r.stance = 'ally'; for (const o of S.rivals) if (o !== r && o.stance !== 'gone') W.like(o, -12); },
  war(S, a) {
    const r = rival(S, a.r);
    need(r.stance !== 'war', 'You are already at war.');
    if (r.stance === 'ally' || r.stance === 'pact') for (const o of S.rivals) if (o !== r) W.like(o, -15);
    r.stance = 'war'; r.rel = Math.min(r.rel, -60); r.calm = 2;
  },
  peace(S, a) { const r = rival(S, a.r); need(r.stance === 'war', 'You are not at war.'); pay(S, 'gold', W.peaceCost(r)); r.stance = 'peace'; r.rel = -5; r.plan = null; r.calm = 5; },
  research(S, a, ev) { need(TECH[a.id] && techOpen(S, a.id), 'Not available yet.'); S.tech.cur = a.id; research(S, ev); },
  party(S, a, ev) {
    const sh = shadow(S, a.id);
    if (S.party.includes(sh.id)) { S.party = S.party.filter(id => id !== sh.id); return; }
    need(S.party.length < 3, 'Your party is full. Take someone out first.');
    recall(S, sh, ev); S.party.push(sh.id);
  },
  lead(S, a) { need(S.party.includes(a.id), 'Not in your party.'); S.party = [a.id, ...S.party.filter(id => id !== a.id)]; },
  evolve(S, a, ev) {
    const sh = shadow(S, a.id);
    need(sh.form < 2, 'Already in its final form.');
    need(sh.lv >= evolveLevel(S, sh), `Needs level ${evolveLevel(S, sh)}.`);
    const old = kindName(sh); pay(S, 'ess', evolveCost(S, sh)); sh.form++; const now = kindName(sh);
    ev.push({ t: 'toast', s: sh.name ? `${sh.name} is ${/^[AEIOU]/.test(now) ? 'an' : 'a'} ${now} now` : `${old} became ${now}` });
  },
  train(S, a) {
    const sh = shadow(S, a.id);
    need(sh.lv < S.hunter.lv + 3, 'It cannot outgrow you by more than 3 levels.');
    pay(S, 'ess', trainCost(sh)); sh.lv++;
  },
  temper(S, a) { const sh = shadow(S, a.id); need(sh.mettle < 5, 'It has every star.'); pay(S, 'ess', TEMPER_COST[sh.mettle - 1]); sh.mettle++; },
  gear(S, a) { need(GEAR[a.k], 'No such gear.'); pay(S, 'gold', gearCost(S.hunter.gear[a.k])); S.hunter.gear[a.k]++; },
  wear(S, a) { need(mine(S, a.id) && PIECES[a.id].slot in S.hunter.worn, 'You have not found that.'); S.hunter.worn[PIECES[a.id].slot] = a.id; unwrap(S, a.id); },
  give(S, a, ev) { need(mine(S, a.id) && PIECES[a.id].slot === 'held', 'You have not found that.'); hand(S, a.id, a.to, ev); unwrap(S, a.id); },
  // What somebody brought you, one thing after the other. Or what they had in their pockets all along: whatever you have nothing else for, you wear.
  unpack(S) { need(S.waiting, 'Nothing is waiting for you.'); const { how, ids } = S.waiting; if (how !== 'pockets') return unwrap(S, ids[0]); S.hunter.worn = putOn(S); delete S.waiting; },
  absorb(S) { pay(S, 'ess', absorbCost(S.hunter.fed)); S.hunter.fed++; S.hunter.points++; },
  study(S) { need(Object.keys(TECH).every(k => has(S, k)), 'There is still something to research.'); const n = S.hunter.read || 0; need(S.tech.bank >= studyCost(n), 'Not enough insight.'); S.tech.bank -= studyCost(n); S.hunter.read = n + 1; S.hunter.points++; },
  answer(S, a, ev) { need(S.event, 'Nobody is asking.'); const s = answer(S, a.k); need(s, 'You cannot do that right now.'); if (s !== 'Nothing changes') ev.push({ t: 'toast', s }); },
  release(S, a, ev) { freeShadow(S, a.id, ev); },
  name(S, a) { const sh = shadow(S, a.id), n = cleanName(a.s); if (n) sh.name = n; else delete sh.name; },
  stat(S, a) { need(STATS[a.k], 'No such stat.'); const n = Math.min(a.n || 1, S.hunter.points); need(n > 0, 'No points to spend.'); S.hunter[a.k] += n; S.hunter.points -= n; },
  skill(S, a) { const s = SKILLS[a.id]; need(s && s.rank === skillDue(S), 'Not available yet.'); know(S, a.id); },
  learn(S, a, ev) { need(passedOver(S).includes(a.id), 'Not available yet.'); pay(S, 'gold', skillCost(S)); know(S, a.id); ev.push({ t: 'toast', s: `You learned ${SKILLS[a.id].name}` }); },
  endDay(S, a, ev) {
    const { dread } = S, { news, got } = W.nextDay(S);
    S.tech.bank += got.ins;
    // Resting and guarding shadows learn at training yards.
    const yard = W.owned(S).reduce((n, t) => n + (t.b?.type === 'yard' && !W.stops(t) ? W.buildingValue(t) : 0), 0);
    for (const sh of S.shadows) {
      const pct = Math.min(60, yard) + (guardOf(S, sh) ? 12 : 0);
      if (pct && sh.lv < S.hunter.lv + 3) { sh.xp += Math.round(xpNeed(sh.lv) * pct / 100); levelUp(sh, S.hunter.lv + 3); }
    }
    newQuests(S);
    S.report = { day: S.day, got, news };
    research(S, ev);
    if (dueToday(S)) { S.event = null; S.story.saw = {}; } // tomorrow it is too late to speak of yesterday
    else { if (S.day === FINAL_DAY) S.event = null; else morning(S); const say = whisper(S, S.dread > dread); if (say) S.report.say = say; }
    if (S.day > LAST_DAY && !S.over) S.over = 'lost';
  },
  closeReport(S) { S.report = null; },
};
const mine = (S, id) => Object.hasOwn(PIECES, id) && S.hunter.found[id] >= 0;
const unwrap = (S, id) => { const w = S.waiting; if (w && !(w.ids = w.ids.filter(k => k !== id)).length) delete S.waiting; };
// What you would wear of it, where you wear nothing yet.
export const putOn = S => { const on = { ...S.hunter.worn }; for (const id of S.waiting.ids) if (PIECES[id].slot in on) on[PIECES[id].slot] ||= id; return on; };
// A shadow carries one thing, and each thing is with one of them. What it had before, you have back.
function hand(S, id, to, ev) { const sh = to == null ? null : shadow(S, to); if (sh?.holds && sh.holds !== id) ev.push({ t: 'toast', s: `${shadowName(sh)} gives you back ${the(sh.holds)}` }); for (const s of S.shadows) if (s === sh || s.holds === id) delete s.holds; if (sh) sh.holds = id; }
const know = (S, id) => { const all = Object.keys(SKILLS); S.hunter.skills.push(id); S.hunter.skills.sort((a, b) => all.indexOf(a) - all.indexOf(b)); };
// Takes a shadow off whatever it is doing. Nobody leaves a post unnoticed.
function recall(S, sh, ev) {
  const g = guardOf(S, sh), t = W.awayAt(S, sh);
  if (g) { g.guard = null; ev.push({ t: 'toast', s: `${shadowName(sh)} left its post at ${g.name}` }); }
  if (t) { t.gate.sent = t.gate.sent.filter(id => id !== sh.id); ev.push({ t: 'toast', s: `${shadowName(sh)} is no longer going to ${t.name}` }); }
  S.party = S.party.filter(id => id !== sh.id);
}
function freeShadow(S, id, ev) {
  const sh = shadow(S, id);
  recall(S, sh, ev); S.ess += releaseGain(sh);
  S.shadows = S.shadows.filter(s => s !== sh);
}
const RAID = {
  door: (S, a) => { need(S.raid.phase === 'doors', 'Finish this first.'); return R.openDoor(S, a.k); },
  move: (S, a) => fightOnly(S, { type: 'move', id: a.id }),
  swap: (S, a) => fightOnly(S, { type: 'swap', k: a.k }),
  cast: (S, a) => fightOnly(S, { type: 'skill', id: a.id }),
  front: (S, a) => { const u = S.raid.party[a.k]; need(S.raid.phase === 'doors' && u?.hp > 0, 'They cannot lead right now.'); S.raid.lead = a.k; return { ev: [] }; },
  bind: (S, a) => { need(S.raid.phase === 'bind', 'Nothing to bind.'); return R.tryBind(S, a.boost); },
  wear: (S, a) => { need(S.raid.phase === 'loot' && a.id === S.raid.find.id && PIECES[a.id].slot !== 'held', 'Not during a raid.'); S.hunter.worn[PIECES[a.id].slot] = a.id; R.dress(S); R.seen(S); return { ev: [] }; },
  give: (S, a) => { need(S.raid.phase === 'loot' && PIECES[S.raid.find.id].slot === 'held', 'Not during a raid.'); const ev = []; hand(S, S.raid.find.id, shadow(S, a.to).id, ev); R.dress(S); R.seen(S); return { ev }; },
  keep: S => { need(S.raid.phase === 'loot', 'Nothing was found.'); R.seen(S); return { ev: [] }; },
  leave: S => { need(S.raid.phase === 'bind', 'Nothing to leave.'); R.spoils(S); return { ev: [] }; },
  release: (S, a) => { need(S.raid.phase === 'bind' && S.raid.bind.up, 'Not during a raid.'); need(!shadow(S, a.id).from, 'That makes no room.'); const ev = []; freeShadow(S, a.id, ev); if (S.shadows.length < R.cap(S)) R.join(S); return { ev }; },
  retreat: S => { need(S.raid.phase === 'doors' || S.raid.phase === 'battle', 'The raid is over.'); return R.retreat(S); },
  finish: S => { need(S.raid.phase === 'done', 'The raid is not over.'); S.raid = null; return { ev: [] }; },
};
// After the end: to the last choice, or to the last day if you ran out of them.
function goBack(S) { if (S.over === 'won') R.backToChair(S); else Object.assign(S, { over: null, day: LAST_DAY, raids: W.raidsADay(S), report: null, event: null }); }
const fightOnly = (S, a) => { need(S.raid.phase === 'battle', 'No fight right now.'); return R.raidAct(S, a); };

// Changes S. Returns {ev: [...]} or {err: 'message'}; on an error nothing has changed.
export function act(S, a) {
  try {
    const ev = [];
    if (S.over && !S.raid && a.type !== 'back') return { err: 'This campaign is over.' };
    if (S.story.at) {
      need(TALK[a.type], 'Hear them out first.');
      TALK[a.type](S, a, ev);
    } else if (S.raid) {
      need(RAID[a.type], 'Finish the raid first.');
      const out = RAID[a.type](S, a);
      if (out.err) return out;
      ev.push(...out.ev);
      research(S, ev);
    } else if (S.over) goBack(S);
    else {
      need(HOME[a.type], 'Not possible right now.');
      HOME[a.type](S, a, ev);
    }
    payQuests(S, ev);
    wake(S, ev);
    S.stats.best = Math.max(S.stats.best, W.owned(S).length);
    return { ev };
  } catch (e) {
    if (e && e.err) return e;
    throw e;
  }
}

export function score(S) {
  return S.stats.gates.reduce((n, g, k) => n + g * (k + 1) * 10, 0) + W.owned(S).length * 25 + S.shadows.reduce((n, s) => n + s.lv * (s.form + 1), 0) + S.hunter.lv * 10
    + (S.over === 'won' ? 1000 + Math.max(0, LAST_DAY - S.day) * 40 : 0);
}

/* ---------- save codes ---------- */

function sum(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
export function encodeSave(S) { const j = JSON.stringify(S); return `DUSK1.${sum(j)}.${btoa(unescape(encodeURIComponent(j)))}`; }
export function decodeSave(code) {
  const m = /^DUSK1\.([0-9a-z]+)\.([A-Za-z0-9+/=]+)$/.exec(String(code).replace(/\s+/g, ''));
  if (!m) return null;
  try {
    const j = decodeURIComponent(escape(atob(m[2])));
    if (sum(j) !== m[1] || /[<>&]/.test(j)) return null; // names are shown on screen, so no markup
    return validSave(JSON.parse(j));
  } catch { return null; }
}
// What you found, wear and gave away. Somebody who has been in gates before beasts carried anything finds something waiting, and a gate within reach has more.
function mendGear(S) {
  const h = S.hunter, r = S.raid, old = !('found' in h), known = k => Object.hasOwn(PIECES, k), real = d => d && known(d.id) && Number.isInteger(d.rank) && d.rank >= 0 && d.rank <= 5;
  h.found = Object.fromEntries(Object.entries(h.found && typeof h.found === 'object' ? h.found : {}).filter(([id, rank]) => real({ id, rank })));
  if (old && S.stats.raids && !S.over) { for (const id of [...GIFT, ...S.story.shut.map(pieceOf)]) if (id) h.found[id] = rankOf(h.lv); S.waiting = { how: 'pockets', ids: Object.keys(h.found) }; }
  h.worn = Object.fromEntries(Object.keys(GEAR).map(k => [k, known(h.worn?.[k]) && h.worn[k] in h.found && PIECES[h.worn[k]].slot === k ? h.worn[k] : null]));
  S.shadows.forEach((s, k) => { if ('holds' in s && !(known(s.holds) && PIECES[s.holds].slot === 'held' && s.holds in h.found && S.shadows.findIndex(x => x.holds === s.holds) === k)) delete s.holds; });
  for (const t of S.map) if (t.gate && 'gear' in t.gate && !known(t.gate.gear)) delete t.gate.gear; if (old) { const { seed } = S; for (const t of S.map) if (t.gate && !t.gate.story && !t.gate.first) W.load(S, t.gate, ['hoard', 'crown'].includes(t.gate.twist) ? 1 : CARRY); W.promise(S); S.seed = seed; }
  if ('waiting' in S && !(S.waiting?.how && Array.isArray(S.waiting.ids) && S.waiting.ids.length && S.waiting.ids.every(k => known(k) && k in h.found))) delete S.waiting; if ('last' in S && !(S.last >= 0)) delete S.last;
  if (!r) return; if (old) r.old = 1;
  if ('got' in r) r.got = Array.isArray(r.got) ? r.got.filter(real) : []; if ('met' in r && !Array.isArray(r.met)) delete r.met;
  for (const { st } of [r.battle?.enemy, ...(r.party || []), ...(r.battle?.party || [])].filter(u => u?.st)) if ('venom' in st && !(Array.isArray(st.venom) && st.venom.every(d => Array.isArray(d) && d.length === 2 && d.every(Number.isFinite)))) delete st.venom;
  for (const u of [...(r.party || []), ...(r.battle?.party || [])]) { const sh = S.shadows.find(s => s.id === u.ref); delete u.holds; if (sh?.holds) u.holds = sh.holds; }
  for (const d of [...(Array.isArray(r.doors) ? r.doors : []), r]) if (d?.prize?.k === 'gear' && !real(d.prize)) delete d.prize;
  if (r.left && !real(r.left)) delete r.left; if (r.phase === 'loot' && !(real(r.find) && r.find.id in h.found)) R.seen(S);
}
// Opens a save or a code only if the game can really play it: the right shape, known kinds, real numbers.
// Small things are put right instead, such as a post held by a shadow that is gone.
export function validSave(S) {
  const nums = (o, ...keys) => keys.every(k => Number.isFinite(o[k])), all = (list, f) => Array.isArray(list) && list.every(f);
  try {
    const good = S.v === VERSION && LEVELS[S.level] && nums(S, 'seed', 'day', 'gold', 'ess', 'raids', 'dread', 'nextId')
      && nums(S.hunter, 'lv', 'xp', 'str', 'vit', 'agi', 'wil', 'points', 'fed') && nums(S.hunter.gear, ...Object.keys(GEAR)) && all(S.hunter.skills, k => SKILLS[k])
      && all(S.shadows, s => SPECIES[s.sp] && [0, 1, 2].includes(s.form) && s.mettle >= 1 && s.mettle <= 5 && nums(s, 'id', 'lv', 'xp')) && Array.isArray(S.party)
      && S.map.length === W.COLS * W.ROWS && S.map.some(t => t.hall) && all(S.map, (t, i) => t.i === i && TERRAIN[t.terrain] && (t.owner <= 0 || W.rivalOf(S, t.owner)) && (!t.b || BUILDINGS[t.b.type]?.vals[t.b.lv - 1]) && (!t.gate || (SPECIES[t.gate.sp] && nums(t.gate, 'lv', 'rank', 'days'))))
      && S.rivals.length === 3 && all(S.rivals, r => GUILDS[r.key] && nums(r, 'id', 'rel', 'power', 'calm')) && nums(S.tech, 'bank') && all(S.tech.done, k => TECH[k]) && (!S.tech.cur || TECH[S.tech.cur])
      && all(S.quests.list, q => QUESTS[q.id] && nums(q, 'n')) && Array.isArray(S.seen) && Array.isArray(S.heard) && (!S.event || EVENTS[S.event.id]) && (!S.finale || S.map[S.finale.tile]) && nums(S.stats, 'raids', 'bound', 'best') && S.stats.gates.length === 6;
    if (!good) return null;
    const here = id => S.shadows.some(s => s.id === id);
    S.party = S.party.filter(here); if ('read' in S.hunter && !(S.hunter.read >= 0)) delete S.hunter.read;
    if (S.beaten && !(typeof S.beaten === 'object' && Object.values(S.beaten).every(Number.isFinite))) delete S.beaten;
    if ('crown' in S && !(S.crown && nums(S.crown, 'day', 'n', 'won') && S.crown.won >= 0 && S.crown.won <= CROWN.most)) delete S.crown;
    for (const t of S.map) { if (t.guard != null && !here(t.guard)) t.guard = null; if (t.gate?.sent) t.gate.sent = t.gate.sent.filter(here); }
    mendStory(S); mendGear(S);
    return S;
  } catch { return null; }
}
