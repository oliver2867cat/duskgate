// The map: regions, gates, income, rival guilds and the passing of a day.
import { TERRAIN, BUILDINGS, BUILD_COST, GUILDS, SPECIES, SPECIES_KEYS, LEVELS, RANKS, TWISTS, PIECES, CARRY, LENT, GATE_PACE, KEEP_UP, SEND_EACH, CROWN, pieceOf, armOf, oneOfAKind, the, rankOf, beats, FINAL_DAY, LAST_DAY } from './data.js';
import { rnd, int, pick, chance, shuffle, weighted } from './rng.js';
import { xpNeed, levelUp, deed } from './battle.js';

export const COLS = 6, ROWS = 9;
const has = (S, t) => S.tech.done.includes(t);

export function neighbours(i) {
  const c = i % COLS, r = (i / COLS) | 0, o = r % 2;
  return [[c - 1, r], [c + 1, r], [c - 1 + o, r - 1], [c + o, r - 1], [c - 1 + o, r + 1], [c + o, r + 1]]
    .filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS).map(([x, y]) => y * COLS + x);
}
export const landNear = (S, i) => neighbours(i).map(n => S.map[n]).filter(t => t.land);
export const owned = (S, o = 0) => S.map.filter(t => t.owner === o);
export const touches = (S, t, o = 0) => landNear(S, t.i).some(n => n.owner === o);
export const rivalOf = (S, o) => S.rivals.find(r => r.id === o);

/* ---------- making a world ---------- */

function connected(map) {
  const land = map.filter(t => t.land), seen = new Set([land[0].i]), q = [land[0].i];
  while (q.length) for (const n of neighbours(q.pop())) if (map[n].land && !seen.has(n)) { seen.add(n); q.push(n); }
  return seen.size === land.length;
}
const PRE = ['Ash', 'Bram', 'Cold', 'Dun', 'Elder', 'Fal', 'Grim', 'Hollow', 'Iron', 'Kest', 'Lorn', 'Mar', 'Nether', 'Oak', 'Pale', 'Raven', 'Salt', 'Tarn', 'Under', 'Wither', 'Gull', 'Amber'];
const SUF = ['mere', 'ford', 'wick', 'stead', 'moor', 'fell', 'haven', 'reach', 'combe', 'holt', 'cross', 'barrow'];

export function makeWorld(S) {
  const map = Array.from({ length: COLS * ROWS }, (_, i) => ({ i, land: true, terrain: 'plain', name: '', owner: -1, b: null, gate: null, ruin: false, guard: null, hall: false }));
  S.map = map;
  const hall = 7 * COLS + int(S, 2, 3);
  const seats = [hall, COLS + int(S, 0, 1), COLS + int(S, 4, 5), 4 * COLS + pick(S, [0, 5])];
  const keep = new Set(seats.flatMap(i => [i, ...neighbours(i)]));
  let sea = 0;
  for (const i of shuffle(S, map.map(t => t.i))) {
    if (sea >= 11) break;
    const edge = neighbours(i).length < 6;
    if (seats.includes(i) || (keep.has(i) && (landNear(S, i).length < 5 || neighbours(hall).includes(i))) || (!edge && chance(S, 0.6))) continue;
    map[i].land = false;
    if (connected(map)) sea++; else map[i].land = true;
  }
  const names = shuffle(S, PRE.flatMap(p => shuffle(S, SUF).slice(0, 3).map(s => p + s))), used = new Set();
  // Terrain grows in patches so the map reads as country, not confetti.
  const land = map.filter(t => t.land);
  for (const t of land) {
    const near = landNear(S, t.i).filter(n => n.name).map(n => n.terrain);
    t.terrain = near.length && chance(S, 0.45) ? pick(S, near) : weighted(S, [['plain', 5], ['forest', 5], ['hill', 4], ['marsh', 3], ['ruin', 2.4]]);
    t.name = names.find(n => !used.has(n)); used.add(t.name);
  }
  map[hall].owner = 0; map[hall].hall = true; map[hall].terrain = 'plain'; map[hall].name = 'Duskhall';
  const keys = shuffle(S, Object.keys(GUILDS)).slice(0, 3);
  S.rivals = keys.map((key, k) => {
    const r = { id: k + 1, key, rel: GUILDS[key].start, stance: 'peace', power: 5, plan: null, calm: 6, gifted: false, seat: seats[k + 1] };
    map[seats[k + 1]].owner = r.id;
    const n = landNear(S, seats[k + 1]).filter(t => t.owner === -1);
    if (n.length) pick(S, n).owner = r.id;
    return r;
  });
}

/* ---------- gates ---------- */

export const formFor = lv => lv >= 30 ? 2 : lv >= 14 ? 1 : 0;
export const gateLevel = day => GATE_PACE[0] + day * GATE_PACE[1];
// How strong you are at your best, in levels: you and the three of your shadows who are furthest along, whoever is in the party just now.
const best = S => { const l = S.shadows.map(s => s.lv).sort((a, b) => b - a).slice(0, 3); return l.reduce((a, b) => a + b, S.hunter.lv) / (l.length + 1) - (l.length < 2 ? 1.5 : 0); };
// Gates grow with the days, and from the middle of a campaign on with a hunter who is ahead of them.
function pace(S) {
  const by = gateLevel(S.day), k = Math.max(0, Math.min(1, (S.day - KEEP_UP[0]) / (KEEP_UP[1] - KEEP_UP[0])));
  return by + k * Math.max(0, best(S) - 1 + Math.min(0, LEVELS[S.level].edge) - by);
}
// What stands in a new gate: nobody who is out there already or fell in the last two days, sooner a kind you have never raised, and of
// an element the map is short of. Where there is a wish, it comes first.
function kindFor(S, wish = () => true) {
  const open = S.map.filter(t => t.gate && !t.gate.story).map(t => t.gate.sp), els = open.map(k => SPECIES[k].el);
  return weighted(S, SPECIES_KEYS.map(k => [k, (wish(k) ? 1 : 1e-15) * (open.includes(k) ? 1e-12 : 1) * (S.day - (S.beaten?.[k] ?? -9) < 3 ? 1e-6 : 1) * (S.seen.includes(k) ? 1 : 3) * [6, 2, 1][Math.min(2, els.filter(e => e === SPECIES[k].el).length)]]));
}
// What a gate of the story has taught you is what you meet next, and more of the others have a twist the more you know.
function twistFor(S) {
  const learned = k => !TWISTS[k].rare && (!TWISTS[k].after || S.story.shut.includes(TWISTS[k].after)), known = Object.keys(TWISTS).filter(learned);
  return chance(S, 0.4 + 0.05 * known.filter(k => TWISTS[k].after).length) ? weighted(S, known.map(k => [k, TWISTS[k].after ? 2 : 1])) : null;
}
// What a gate's boss carries, if that would be any use to you: what only a boss of the story has, or whatever it was given when the gate opened. The first
// gates have the first weapon, as soon as there is a shadow to carry it.
export const better = (S, id, rank) => !(S.hunter.found[id] >= (oneOfAKind(id) ? 0 : rank)), armed = S => Object.keys(S.hunter.found).some(k => PIECES[k].arm);
export const inUse = (S, id) => Object.values(S.hunter.worn).includes(id) || S.shadows.some(s => s.holds === id);
// What turns up, though, is worth the trouble: a better one of what somebody uses, and of what lies in your bag only one that is two ranks better, or the best there is.
export const wanted = (S, id, rank) => better(S, id, rank) && (!(id in S.hunter.found) || rank === 5 || rank > S.hunter.found[id] + 1 || inUse(S, id));
const rankIn = g => Math.min(5, rankOf(g.lv) + (g.twist === 'crown' ? 1 : 0));
export function carried(S, g) {
  const id = g && (g.story ? pieceOf(g.story) : g.gear || (g.first && S.shadows.length && !armed(S) ? 'sword' : null));
  return id && better(S, id, rankIn(g)) ? { id, rank: rankIn(g) } : null;
}
const wares = (S, g) => [pieceOf(g.sp), ...(S.shadows.length ? [armOf(SPECIES[g.sp].el)] : [])].filter(id => wanted(S, id, rankIn(g)));
export function load(S, g, chances) {
  delete g.gear; const l = wares(S, g);
  if (l.length && chance(S, chances)) { const any = pick(S, l); g.gear = l.find(id => inUse(S, id)) || any; }
}
// Until a shadow of yours has a weapon there is always a gate within reach whose boss has the first one.
export function promise(S) {
  const near = S.shadows.length && !armed(S) ? S.map.filter(t => t.gate && !t.gate.story && t.gate.twist !== 'crown' && canReach(S, t)) : [];
  if (near.length && !near.some(t => PIECES[carried(S, t.gate)?.id]?.arm)) near.sort((a, b) => a.gate.lv - b.gate.lv)[0].gate.gear = 'sword';
}
export function openGate(S, t, lv, sp, days) {
  lv = Math.max(1, Math.round(lv));
  t.gate = null; t.gate = { rank: rankOf(lv), lv, sp: sp || kindFor(S), days: days ?? 5 + int(S, 0, 2) };
  const twist = lv > 3 && t.owner !== 0 && twistFor(S); if (twist) t.gate.twist = twist; // on your own land its price is enough to think about
  if (t.owner === 0 && has(S, 'wardens')) t.gate.days += 2;
  load(S, t.gate, twist === 'hoard' ? 1 : CARRY);
  return t.gate;
}
export function canReach(S, t) {
  if (!t.land) return false;
  if (t.gate?.story) return true;
  if (t.owner === 0 || touches(S, t)) return true;
  const r = rivalOf(S, t.owner);
  return !!r && (r.stance === 'pact' || r.stance === 'ally');
}
// Land you have only just taken stays quiet for three nights.
const settled = (S, t) => t.owner !== 0 || !(S.day - t.since <= 3);
const opened = (S, t) => ({ k: 'gate', i: t.i, s: t.owner === 0 ? `${RANKS[t.gate.rank]}-rank gate opened on your land at ${t.name}. The region gives you nothing until it is closed.` : `${RANKS[t.gate.rank]}-rank gate opened at ${t.name}.` });
// A beast with a splinter of a crown: next to your land, one at a time, and nothing your shadows would go near without you.
function spawnCrown(S, news) {
  const c = S.crown || { day: -CROWN.every, n: 0, won: 0 }, close = S.map.filter(t => t.land && !t.hall && !t.gate?.story && t.i !== S.finale?.tile && (t.owner === 0 || (t.owner === -1 && touches(S, t))));
  if (S.day < CROWN.from || S.day === FINAL_DAY || S.day - c.day < CROWN.every || c.won >= CROWN.most || !close.length || S.map.some(t => t.gate?.twist === 'crown')) return;
  // in the wild if it can, then on land you have held for a while; and where every place is taken, it takes one from another gate
  const t = pick(S, [t => !t.gate && t.owner, t => !t.gate && settled(S, t), t => !t.gate, () => true].map(f => close.filter(f)).find(l => l.length));
  const lv = best(S) + LEVELS[S.level].edge + CROWN.more, sp = kindFor(S, sp => wares(S, { sp, lv, twist: 'crown' }).length); // somebody who still has something for you
  load(S, Object.assign(openGate(S, t, lv, sp, CROWN.days), { twist: 'crown', way: Object.keys(CROWN.ways)[c.n % 3] }), 1);
  S.crown = { day: S.day, n: c.n + 1, won: c.won };
  news.push({ k: 'crown', i: t.i, s: `A crowned gate opened ${t.owner === 0 ? 'on your land ' : ''}at ${t.name}. What stands in it wears a splinter from the Last Gate, and no shadow will go in there without you.` });
}
function spawnGates(S, news) {
  spawnCrown(S, news);
  const open = S.map.filter(t => t.gate && !t.gate.story).length;
  // There is always a gate within reach that suits the hunter, so nobody gets stuck.
  const L = S.hunter.lv, suited = S.map.filter(t => t.gate && !t.gate.story && canReach(S, t) && t.gate.lv <= L + 1).length;
  for (let k = suited; k < 2; k++) {
    const near = S.map.filter(t => t.land && !t.gate && !t.hall && t.i !== S.finale?.tile && (t.owner === 0 || (t.owner === -1 && touches(S, t))));
    if (!near.length) break;
    const calm = near.filter(t => settled(S, t)), t = pick(S, calm.length ? calm : near); openGate(S, t, Math.min(L, gateLevel(S.day)) + int(S, -2, 1));
    news.push(opened(S, t));
  }
  let n = open < 3 ? 2 : open < 7 ? 1 : 0;
  if (open < 7 && chance(S, S.level === 'hard' ? 0.55 : 0.35)) n++;
  for (; n > 0; n--) {
    const free = S.map.filter(t => t.land && !t.gate && !t.hall && settled(S, t) && t.i !== S.finale?.tile && !S.rivals.some(r => r.seat === t.i && r.id === t.owner));
    const close = free.filter(t => t.owner === 0 || touches(S, t));
    const t = close.length && chance(S, 0.62) ? pick(S, close) : free.length ? pick(S, free) : null;
    if (!t) return;
    const surge = chance(S, 0.09) ? 6 : 0;
    openGate(S, t, pace(S) + int(S, -4, 3) + surge);
    if (t.owner === 0 || touches(S, t)) news.push(opened(S, t));
  }
}
// Only a gate you could have closed raises Dread. The first time, it is said what that is.
function burst(S, t, news) {
  const mine = t.owner === 0, r = rivalOf(S, t.owner), n = mine ? 2 : canReach(S, t) ? 1 : 0, rose = n ? ` Dread rose by ${n}${S.dread ? '' : ', and Dread makes the Dusk Sovereign stronger'}.` : '';
  t.gate = null; t.ruin = true; t.b = null; t.owner = -1; S.dread += n;
  if (mine) { t.guard = null; news.push({ k: 'bad', i: t.i, s: `The gate at ${t.name} burst. You lost the region.${rose}` }); }
  else if (r) { r.power = Math.max(3, r.power - 1); news.push({ k: n ? 'dread' : 'gate', i: t.i, s: `A gate burst on ${GUILDS[r.key].name} land at ${t.name}.${rose || ' They are weaker for it.'}` }); }
  else if (n) news.push({ k: 'dread', i: t.i, s: `The gate at ${t.name} burst in the wilds.${rose}` });
}

/* ---------- sending shadows ---------- */

// Shadows outside your party can close a gate on their own while you sleep: less loot, and nothing to raise.
export const awayAt = (S, sh) => S.map.find(t => t.gate?.sent?.includes(sh.id));
const lent = sh => sh.holds ? 1 + LENT : 1;
export function sendAdds(S, t, sh) { // whoever is far below the gate is of little use there
  const a = SPECIES[sh.sp].el, b = SPECIES[t.gate.sp].el;
  return SEND_EACH * Math.min(sh.lv / t.gate.lv, 0.9 ** (t.gate.lv - sh.lv)) * (1 + 0.12 * (sh.form - formFor(t.gate.lv)) + 0.04 * (sh.mettle - 1)) * (beats(a) === b ? 1.3 : beats(b) === a ? 0.75 : 1) * lent(sh);
}
export const sendOdds = (S, t) => Math.min(0.95, (t.gate.sent || []).reduce((n, id) => n + sendAdds(S, t, S.shadows.find(s => s.id === id)), 0));
export const sendLoot = t => ({ gold: Math.round(10 + t.gate.lv * 2), ess: Math.round(3 + t.gate.lv * 0.6) });
function comeHome(S, news) {
  for (const t of S.map) {
    if (!t.gate?.sent?.length) continue;
    const won = chance(S, sendOdds(S, t)), who = t.gate.sent.map(id => S.shadows.find(s => s.id === id)), L = sendLoot(t);
    for (const sh of who) { sh.xp += Math.round(xpNeed(t.gate.lv) * (won ? 0.35 : 0.15)); levelUp(sh, Math.max(sh.lv, S.hunter.lv + 3)); }
    if (won) {
      for (const sh of who) deed(S, sh.id, 'gates');
      const r = rivalOf(S, t.owner), got = carried(S, t.gate); if (r) like(r, 10);
      if (got) { if (!(got.id in S.hunter.found)) S.waiting = { how: 'sent', ...S.waiting, ids: [...(S.waiting?.ids || []), got.id] }; S.hunter.found[got.id] = got.rank; S.last = S.day; }
      S.gold += L.gold; S.ess += L.ess; S.stats.gates[t.gate.rank]++; t.gate = null;
      news.push({ k: 'good', i: t.i, s: `Your shadows closed the gate at ${t.name} and brought back ${L.gold} gold${got ? `, ${L.ess} essence and something they found there: ${PIECES[got.id].name}, ${RANKS[got.rank]}-rank` : ` and ${L.ess} essence`}.${r ? ` ${GUILDS[r.key].name} will remember this.` : ''}`, ...(got ? { piece: got.id } : {}) });
    } else { t.gate.sent = []; news.push({ k: 'bad', i: t.i, s: `Your shadows were driven back from the gate at ${t.name}. They learned something.` }); }
  }
}

/* ---------- your guild ---------- */

export function buildingValue(t) {
  if (!t.b) return 0;
  const b = BUILDINGS[t.b.type];
  return Math.round(b.vals[t.b.lv - 1] * (b.best === t.terrain ? 1.5 : 1));
}
// What the land itself gives in a day, before buildings.
export const yieldOf = (S, t) => { const y = TERRAIN[t.terrain]; return { gold: y.gold + (has(S, 'roads') ? 3 : 0), ess: y.ess, ins: y.ins }; };
// The same with whatever is built there.
export function worth(S, t) { const y = yieldOf(S, t), k = { market: 'gold', shrine: 'ess', archive: 'ins' }[t.b?.type]; if (k) y[k] += buildingValue(t); return y; }
export const stops = t => !!t.gate && !t.gate.story; // an open gate stops work in the region, unless it is waiting for you
export function income(S) {
  const out = { gold: 14, ess: 2, ins: 4 };
  for (const t of owned(S)) if (!stops(t)) { const y = worth(S, t); for (const k in out) out[k] += y[k]; }
  for (const r of S.rivals) if (r.stance === 'pact' || r.stance === 'ally') { const p = pactIncome(S, r); out.gold += p.gold; out.ins += p.ins; }
  return out;
}
export function pactIncome(S, r) {
  const k = (has(S, 'chancery') ? 1.5 : 1) * (r.key === 'salt' ? 1.5 : 1);
  return { gold: Math.round((8 + r.power * 0.5) * k), ins: Math.round((r.key === 'bell' ? 5 : 2) * (has(S, 'chancery') ? 1.5 : 1)) };
}
export const claimCost = (S, t) => Math.round((35 + 11 * owned(S).length) * (t.ruin ? 1.4 : 1));
export const buildCost = (S, lv) => Math.round(BUILD_COST[lv - 1] * (has(S, 'masonry') ? 0.7 : 1));
export function defence(S, t) {
  const g = S.shadows.find(s => s.id === t.guard);
  let d = 4 + TERRAIN[t.terrain].def + (t.b?.type === 'tower' ? buildingValue(t) : 0) + (has(S, 'masonry') ? 5 : 0) + (S.story.did.hask === 'kept' ? 4 : 0);
  if (g) d += g.lv * (0.75 + 0.12 * g.form) * lent(g);
  d += S.rivals.filter(r => r.stance === 'ally').length * 3;
  return Math.round(d);
}

/* ---------- rivals ---------- */

export const giftCost = r => Math.round((25 + r.power * 3) * (1 + 0.12 * (r.gifts || 0)));
// Each gift impresses them a little less than the last.
export const giftGain = (S, r) => Math.round(Math.max(4, (r.key === 'salt' ? 15 : 11) * 0.88 ** (r.gifts || 0)) * (has(S, 'chancery') ? 1.5 : 1));
export const peaceCost = r => Math.round(50 + r.power * 6);
export const like = (r, n) => { r.rel = Math.max(-100, Math.min(100, Math.round((r.rel + n) * 10) / 10)); };

// Whoever closes a gate has what was in it. You only read about it where you could have had it.
const kept = (S, t) => { const own = canReach(S, t) && carried(S, t.gate); return own ? ` and kept ${the(own.id)}` : ''; };
function shutBy(S, r, t, news) { const k = kept(S, t); t.gate = null; if (k) news.push({ k: 'gate', i: t.i, s: `${GUILDS[r.key].name} closed the gate at ${t.name}${k}.` }); }
function rivalDay(S, r, news) {
  const G = GUILDS[r.key], D = LEVELS[S.level], land = owned(S, r.id);
  if (!land.length) return;
  r.power += 0.6 + Math.min(land.length, 10) * 0.018;
  r.gifted = false;
  if (r.calm > 0) r.calm--;
  for (const t of land) if (t.gate && !t.gate.story && chance(S, r.key === 'vigil' ? 0.5 : 0.33)) shutBy(S, r, t, news);
  if (r.stance === 'ally') for (const t of S.map) if (t.gate && !t.gate.story && t.gate.twist !== 'crown' && t.gate.days <= 1 && t.owner <= 0 && (t.owner === 0 || touches(S, t, r.id)) && chance(S, 0.4)) {
    const k = kept(S, t); t.gate = null; news.push({ k: 'good', i: t.i, s: `${G.name} closed the gate at ${t.name} for you${k}.` });
  }
  if (chance(S, G.grow)) {
    const opts = [...new Set(land.flatMap(t => landNear(S, t.i)))].filter(t => t.owner === -1 && !t.gate && !t.ruin);
    if (opts.length) pick(S, opts).owner = r.id;
  }
  const border = owned(S).filter(t => !t.hall && touches(S, t, r.id));
  if (r.stance === 'peace') like(r, border.length ? -0.55 * G.anger * D.war : r.rel < 0 ? 0.3 : 0);
  if (r.stance === 'pact') like(r, 0.25);
  if (r.plan) {
    const t = S.map[r.plan.i];
    if (t.owner !== 0) { r.plan = null; return; }
    if (--r.plan.days > 0) return;
    r.plan = null; r.calm = 5;
    const d = defence(S, t), atk = r.power + int(S, -3, 3), g = S.shadows.find(s => s.id === t.guard);
    if (d >= atk) {
      r.power -= 1.2; like(r, 6);
      if (g) g.xp += Math.round(xpNeed(g.lv) * 0.5);
      news.push({ k: 'good', i: t.i, s: `${t.name} held against ${G.name}. They respect you a little more.` });
    } else {
      t.owner = r.id; t.guard = null; r.power += 0.3;
      news.push({ k: 'bad', i: t.i, s: `${G.name} took ${t.name}${g ? '. Your guard made it home' : ''}.` });
    }
  } else if (border.length && !r.calm && S.day > 8 && (r.stance === 'war' || (r.stance === 'peace' && r.rel <= -25)) && chance(S, (r.stance === 'war' ? 0.3 : 0.14) * D.war)) {
    const t = [...border].sort((a, b) => defence(S, a) - defence(S, b))[chance(S, 0.7) ? 0 : int(S, 0, border.length - 1)];
    r.plan = { i: t.i, days: 2 }; r.stance = 'war';
    news.push({ k: 'war', i: t.i, s: `${G.name} is marching on ${t.name}. They arrive in 2 days.` });
  }
}

/* ---------- a day passes ---------- */

export const raidsADay = S => 2 + (has(S, 'march') ? 1 : 0);
export function nextDay(S) {
  const news = [], got = income(S);
  S.day++;
  S.gold += got.gold; S.ess += got.ess;
  S.raids = raidsADay(S);
  comeHome(S, news);
  for (const t of S.map) if (t.gate && !t.gate.story && --t.gate.days <= 0) {
    // rivals get one last chance at their own gates
    if (t.owner > 0 && chance(S, 0.45)) shutBy(S, rivalOf(S, t.owner), t, news); else burst(S, t, news);
  }
  for (const r of S.rivals) rivalDay(S, r, news);
  if (S.day === FINAL_DAY) {
    const spot = S.map.filter(t => t.land && !t.hall && !t.gate?.story && !S.rivals.some(r => r.seat === t.i)).sort((a, b) => Math.abs(a.i - 27) - Math.abs(b.i - 27))[0];
    spot.gate = null;
    S.finale = { tile: spot.i, tries: 0 };
    news.unshift({ k: 'dread', i: spot.i, s: `The Last Gate has opened at ${spot.name}. Close it by the end of day ${LAST_DAY}.` });
  }
  spawnGates(S, news); promise(S);
  return { news, got };
}
