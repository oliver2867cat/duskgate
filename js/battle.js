// Turn-based fights. Pure rules: takes the state, changes it, returns events for the screen to play back.
import { SPECIES, ELEMENTS, SIGS, SKILLS, FORM_MULT, LEVELS, FOES, GEAR, PIECES, WORN, oneOfAKind, rankOf, beats, beatenBy } from './data.js';
import { rnd, chance, weighted } from './rng.js';

export const growth = lv => 1.05 ** (lv - 1);
export const xpNeed = lv => Math.round(26 * 1.1 ** (lv - 1));
// Turns saved up experience into levels and says how many.
export function levelUp(who, top = 60) { let n = 0; while (who.lv < top && who.xp >= xpNeed(who.lv)) { who.xp -= xpNeed(who.lv); who.lv++; n++; } return n; }
const has = (S, t) => S.tech.done.includes(t);

/* ---------- units ---------- */

// What you wear: the rank it has, and what that and the smith have made of its place.
export const rankNow = (S, id) => oneOfAKind(id) ? rankOf(S.hunter.lv) : S.hunter.found[id];
export const worn = (S, slot) => S.hunter.worn?.[slot] || null;
export const gearUp = (S, k) => { const id = worn(S, k); return 1 + (S.hunter.gear[k] * GEAR[k].per + (id && !PIECES[id].only ? WORN[k] * (rankNow(S, id) + 1) : 0)) / 100; };
export function hunterStats(S) {
  const h = S.hunter, g = 1.035 ** (h.lv - 1), v = has(S, 'vanguard') ? 1.12 : 1;
  return {
    hp: Math.round(50 * g * (1 + 0.03 * h.vit) * v * gearUp(S, 'coat')), atk: 13 * g * (1 + 0.03 * h.str) * v * gearUp(S, 'blade'),
    def: 10 * g * (1 + 0.025 * h.vit), spd: 11 * g * (1 + 0.02 * h.agi),
  };
}
export function shadowStats(S, sh) {
  const b = SPECIES[sh.sp], star = 1 + 0.05 * (sh.mettle - 1), g = growth(sh.lv) * FORM_MULT[sh.form] * star, v = has(S, 'vanguard') ? 1.12 : 1;
  return {
    hp: Math.round(b.hp * g * v * gearUp(S, 'coat')), atk: b.atk * g * (1 + 0.006 * S.hunter.wil) * v * gearUp(S, 'banner'), def: b.def * g, spd: b.spd * growth(sh.lv) * star,
  };
}
export const manaMax = S => 9 + Math.floor(S.hunter.wil / 6);
export const critChance = S => Math.min(0.4, 0.05 + 0.004 * S.hunter.agi);

export const kindName = sh => SPECIES[sh.sp].names[sh.form], shadowName = sh => sh.name || kindName(sh);
const again = st => ({ ...fresh(), saved: st.saved || 0 }); // up once more in the same fight
// front: the how manieth round in front this is. ready: it has just stepped there. crack: rounds it is hit harder. saved: the lid has done its work.
const fresh = () => ({ burn: 0, burnDmg: 0, weak: 0, sunder: 0, rally: 0, stun: 0, dodge: 0, shield: 0, open: 0, crack: 0, front: 0, ready: 0, saved: 0 });

export function hunterUnit(S) {
  const s = hunterStats(S);
  return { ref: 'hunter', name: 'You', el: null, lv: S.hunter.lv, max: s.hp, hp: s.hp, atk: s.atk, def: s.def, spd: s.spd, cd: {}, st: fresh() };
}
export function shadowUnit(S, sh) {
  const s = shadowStats(S, sh);
  return { ref: sh.id, name: shadowName(sh), sp: sh.sp, form: sh.form, el: SPECIES[sh.sp].el, ...(sh.holds ? { holds: sh.holds } : {}), lv: sh.lv, max: s.hp, hp: s.hp, atk: s.atk, def: s.def, spd: s.spd, cd: {}, st: fresh() };
}
// kind: 'fight' | 'elite' | 'boss' | 'sovereign'
export function enemyUnit(S, sp, form, lv, kind, name) {
  const b = SPECIES[sp], D = LEVELS[S.level], l = Math.max(1, lv), g = growth(l) * FORM_MULT[form];
  // Later gates also have to keep up with your skills, stat points, gear and research.
  const ramp = ([from, to]) => from + (to - from) * Math.min(1, (l - 1) / 39) ** FOES.bend;
  const keep = ([more, by, bend]) => S.raid?.old || S.raid?.first ? 1 : 1 + more * Math.min(1, (l - 1) / (by - 1)) ** bend; // not in a raid that was on before there was any gear, and not in the first ones
  const hpx = ramp(FOES.hp[kind]) * keep(FOES.geared.hp), atx = ramp(FOES.atk[kind]) * keep(FOES.geared.atk) * D.atk;
  const hp = Math.round(b.hp * g * hpx * D.hp);
  return { sp, form, kind, name: name || b.names[form], el: b.el, lv: l, max: hp, hp, atk: b.atk * g * atx, def: b.def * g, spd: b.spd * growth(l), cd: {}, st: fresh(), pips: POISE[kind] || 0, pip: POISE[kind] || 0 };
}
// How many strong hits a big foe can take before it staggers, and how much harder everything lands on it while it does.
export const POISE = { elite: 2, boss: 3, sovereign: 4 }, OPEN = 1.5;

/* ---------- foes with a way of their own ---------- */

// brace: blows do half until it staggers, and it swings often. toll: on every third round everybody is hurt.
// turn: after every third round it becomes what beats your lead. tally: hits harder for each round the same one stands in front.
// mirror: does next what you did last.
export const TOLL = 0.22, BANDAGE = 0.15, COUNT = 0.2, COUNT_MAX = 5, TURNS = { flame: 'candle', thorn: 'briar', stone: 'golem', storm: 'duelist', tide: 'angler' };
export function teach(e, trick) { Object.assign(e, { trick, beat: 1, count: 0 }); if (trick === 'brace' || trick === 'mirror') e.pip = e.pips = 2; return e; }
// Takes health away, and says if a crown held: each does so once, at half its health, and nothing more gets through until the round is over.
function wound(u, n) {
  const half = Math.ceil(u.max / 2), held = !!u.hold && u.hp >= half && u.hp - n <= half;
  u.hp = held ? half : Math.max(0, u.hp - n); if (held) u.held = true; return held;
}
const stance = (from, to) => (to.trick === 'brace' && !to.st.open ? 0.5 : 1) * (from.trick === 'tally' ? 1 + COUNT * from.count : 1);

// Every shadow has a record of what it has done.
export function deed(S, id, k) { const sh = S.shadows.find(s => s.id === id); if (sh) (sh.deeds ||= {})[k] = (sh.deeds[k] || 0) + 1; }

/* ---------- moves ---------- */

export function movesOf(u) {
  const list = [{ id: 'strike', name: u.el ? 'Strike' : 'Twin daggers', power: 1, cd: 0, el: PIECES[u.holds]?.orb || null, text: 'Always ready' }];
  if (u.el) list.push({ id: 'elem', name: ELEMENTS[u.el].move, power: 1.25, cd: 2, el: u.el, text: ELEMENTS[u.el].text });
  else list.push({ id: 'elem', name: 'Echo strike', power: 1.35, cd: 2, el: u.echo || null, text: 'Borrows your first shadow\'s element' });
  if (u.sp) {
    const sig = SIGS[SPECIES[u.sp].sig];
    list.push({ id: 'sig', name: SPECIES[u.sp].move, el: u.el, ...sig, locked: u.form === 0 });
  } else list.push({ id: 'sig', name: 'Execution', power: 2, cd: 4, el: null, text: 'One huge blow' });
  list.push({ id: 'guard', name: 'Guard', cd: 0, power: 0, text: 'Take 60% less, gain 2 mana' });
  return list;
}
export const moveOf = (u, id) => movesOf(u).find(m => m.id === id);
const HEAVY = { id: 'heavy', name: 'Heavy blow', power: 2.3, el: null };
export const enemyMove = (u, id) => id === 'heavy' ? { ...HEAVY, el: u.el } : moveOf(u, id);

export function matchup(S, el, target) {
  if (!el || !target.el) return 1;
  const strong = has(S, 'lore') && target.kind ? 1.75 : 1.5;
  return beats(el) === target.el ? strong : beats(target.el) === el ? 0.67 : 1;
}

/* ---------- what you wear, and what your shadows carry ---------- */

// How much a piece does for whoever wears or carries it, and 0 if nobody does. Your own blows are those with your blade: your skills, and your moves when you
// stand in front. Coats look after whoever is in front, banners after shadows.
export const on = (S, id) => worn(S, PIECES[id].slot) === id ? PIECES[id].v[rankNow(S, id)] : 0;
const inHand = (S, u, id) => u.holds === id ? PIECES[id].v[rankNow(S, id)] || 0 : 0;
// Your blade may take the element its target fears.
export const elementOf = (S, from, to, move) => from.ref === 'hunter' && to.el && on(S, 'stage') ? beatenBy(to.el) : move.el;
// What makes this blow harder or softer, piece by piece. All of it is in the number on the button.
function touches(S, from, to, move) {
  const l = [], add = (id, k) => { if (k && k !== 1) l.push([id, k]); }, R = S.raid, more = n => 1 + n / 100;
  if (from.ref === 'hunter') {
    if ((R?.hits || 0) % 3 === 2) add('foil', on(S, 'foil'));
    if (to.hp < to.max / 2) add('thorn', on(S, 'thorn'));
  } else if (from.ref) {
    add('pack', more(on(S, 'pack') * (R?.party || []).filter(u => u.ref !== 'hunter' && u.hp > 0).length));
    const id = from.holds, n = id ? inHand(S, from, id) : 0;
    if (id === 'sword' || (id === 'spear' && from.st.ready && !move.step && move.id !== 'cut')) add(id, more(n));
  } else if (to.ref && to.hp < to.max / 2) add('flint', 1 - on(S, 'flint') / 100);
  if (from.ref) { add('tally', more(on(S, 'tally') * (from.st.front || 0))); if (to.st.crack) add('shard', more(on(S, 'shard'))); }
  return l;
}
// Expected damage with no luck involved. The screen shows this number.
function blow(S, from, to, move) {
  if (!move.power) return 0;
  const a = from.atk * (from.st.weak ? 0.75 : 1) * (from.st.rally ? 1.35 : 1), d = to.def * (to.st.sunder ? 0.6 : 1);
  return Math.max(1, move.power * (a * a) / (a + d) * matchup(S, elementOf(S, from, to, move), to) * (to.st.open ? OPEN : 1) * stance(from, to) * touches(S, from, to, move).reduce((n, [, k]) => n * k, 1)) * (move.hits || 1);
}
export const expected = (S, from, to, move) => blow(S, from, to, move) * (from.ref === 'hunter' ? 1 + on(S, 'other') / 100 : 1);
// The first quick cut of a fight is free for whoever has a blade worth drawing.
export const costOf = (S, B, id) => id === 'cut' && !B.cut && worn(S, 'blade') ? 0 : SKILLS[id].cost;
// A fire as hot as this blow makes it. A smaller one leaves what burns already as it is.
function ignite(u, n) { n = Math.max(1, Math.round(n)); if (u.st.burn && u.st.burnDmg > n) return; u.st.burn = 2; u.st.burnDmg = n; }
// What a blow sets off beside the harm it does.
function after(S, B, ev, from, to, n, side) {
  const p = B.party[B.lead], note = (s, who, id) => ev.push({ t: 'status', s, side: who, by: [id], ...snap(B) });
  if (side === 'p') {
    if (from.ref === 'hunter') {
      S.raid.hits = (S.raid.hits || 0) + 1;
      if (on(S, 'needle') && to.hp > 0) { (to.st.venom ||= []).push([Math.max(1, Math.round(n * on(S, 'needle') / 100)), 3]); note('Poisoned', 'e', 'needle'); }
      if (on(S, 'shard') && to.hp > 0) { to.st.crack = 2; note('Cracked', 'e', 'shard'); }
      heal(B, ev, p, p.max * on(S, 'eelglass') / 100, 'p', 'eelglass');
    }
    heal(B, ev, from, n * inHand(S, from, 'cup') / 100, 'p', 'cup');
  } else if (on(S, 'kiln') && to === p && from.hp > 0) { ignite(from, n * on(S, 'kiln') / 100); note('Burning', 'e', 'kiln'); }
}

// The skills that hurt: who strikes, and with what. The screen shows what that comes to.
const BLOWS = { cut: () => 0.95, brand: e => e.hp < e.max * 0.35 ? 3.9 : 1.3, eclipse: () => 3.2 };
const blows = (B, id) => id === 'legion' ? B.party.filter(u => u.ref !== 'hunter' && u.hp > 0).map(u => [u, { id: 'cut', power: 0.95, el: u.el }]) : BLOWS[id] ? [[B.party.find(u => u.ref === 'hunter'), { id: 'cut', power: BLOWS[id](B.enemy), el: null }]] : [];
export const cuts = id => id in BLOWS; // the skills with which you strike yourself
export const skillBlow = (S, B, id) => blows(B, id).reduce((n, [u, m]) => n + expected(S, u, B.enemy, m), 0);

// A guard goes up before anything else that round, on both sides. Only moves that always go first are quicker.
const GUARDED = 0.4;
export const held = (B, move) => B.intent === 'guard' && !B.enemy.st.stun && !move.first ? GUARDED : 1;

/* ---------- one hit ---------- */

function snap(B) {
  const p = B.party[B.lead];
  return { lead: B.lead, ehp: B.enemy.hp, eshield: Math.round(B.enemy.st.shield), php: p.hp, pshield: Math.round(p.st.shield), pip: B.enemy.pip, open: B.enemy.st.open, stun: B.enemy.st.stun };
}
// by: whatever you wear or a shadow carries that is the reason for this blow. What made it harder is added to that.
function strike(S, B, ev, from, to, move, side, by = []) {
  let total = 0; const hits = move.hits || 1, twin = from.ref === 'hunter' ? on(S, 'other') / 100 : 0;
  for (let i = 0; i < hits * (twin ? 2 : 1); i++) {
    if (to.hp <= 0) break;
    if (to.st.dodge) { to.st.dodge = 0; ev.push({ t: 'miss', side, ...snap(B) }); continue; }
    const el = elementOf(S, from, to, move), m = matchup(S, el, to), why = [...by, ...touches(S, from, to, move).map(([id]) => id), ...(el !== move.el ? ['stage'] : []), ...(i % 2 && twin ? ['other'] : [])];
    const crit = chance(S, (side === 'p' ? critChance(S) : 0.05) + (move.crit || 0));
    let n = blow(S, from, to, { ...move, hits: 1 }) * (i % 2 && twin ? twin : 1) * (0.93 + rnd(S) * 0.14) * (crit ? 1.6 : 1) * (to.guard ? GUARDED : 1);
    n = Math.max(1, Math.round(n));
    const soak = Math.min(to.st.shield, n), before = to.held;
    to.st.shield -= soak;
    const holds = wound(to, n - soak);
    total += n;
    if (side === 'p' && m > 1) bump(S, 'strong');
    if (!(holds && before)) ev.push({ t: 'hit', side, n, crit, eff: m > 1 ? 1 : m < 1 ? -1 : 0, el, ...(why.length ? { by: why } : {}), ...snap(B) });
    if (holds) ev.push({ t: 'hold', ...snap(B) });
    after(S, B, ev, from, to, n, side);
    if (holds) break;
  }
  return total;
}
const big = (e, move) => move.id === 'heavy' || (e.trick === 'mirror' && move.id === 'sig');
// A strong hit, or a heavy blow that meets a guard, costs a big foe some of its balance. When that is gone it loses its next move.
// What the stage dagger makes strong does not count: it is a prop.
export const staggers = (S, e, move) => !!e.pips && !e.st.open && e.pip === 1 && matchup(S, move.el, e) > 1;
function shake(B, ev) {
  const e = B.enemy;
  if (!e.pips || e.st.open || e.hp <= 0) return;
  e.pip -= e.trick === 'brace' && B.party[B.lead].guard ? 2 : 1; // the one that leans into its swing falls over it
  if (e.pip > 0) { ev.push({ t: 'poise', ...snap(B) }); return; }
  e.pip = 0; e.st.open = 2; e.st.stun = 1; e.wind = false; // until the end of the next round
  ev.push({ t: 'stagger', name: e.name, ...snap(B) });
}
function heal(B, ev, u, n, side, by) {
  n = Math.min(Math.round(n), u.max - u.hp);
  if (n > 0) { u.hp += n; if (!u.ref || u === B.party[B.lead]) ev.push({ t: 'heal', side, n, ...(by ? { by: [by] } : {}), ...snap(B) }); } // whoever is further back heals out of sight
}
function useMove(S, B, ev, from, to, move, side) {
  const other = side === 'p' ? 'e' : 'p';
  ev.push({ t: 'use', side, name: from.name, move: move.name, id: move.id, el: move.el });
  const note = (s, who, by) => ev.push({ t: 'status', s, side: who, ...(by ? { by: [by] } : {}), ...snap(B) }), cairn = side === 'p' && on(S, 'cairn');
  if (move.id === 'guard') {
    from.guard = true; ev.push({ t: 'guard', side });
    if (cairn) { const n = Math.round(from.max * cairn / 100 / 2 ** (B.stones || 0)); B.stones = (B.stones || 0) + 1; if (n > from.st.shield) { from.st.shield = n; note('Shielded', side, 'cairn'); } } // some of the stones come off every time
    return;
  }
  const heavy = side === 'e' && to.guard && big(from, move), back = heavy && on(S, 'door') ? expected(S, from, to, move) * on(S, 'door') / 100 : 0;
  const orb = move.id === 'strike' && PIECES[from.holds]?.orb ? inHand(S, from, from.holds) : 0, dealt = strike(S, B, ev, from, to, move, side, orb ? [from.holds] : []);
  if (move.cd) from.cd[move.id] = move.cd;
  if (side === 'p') { from.st.ready = 0; if (move.cd && inHand(S, from, 'glass') && chance(S, inHand(S, from, 'glass') / 100)) { from.cd[move.id] = 0; ev.push({ t: 'again', name: move.name, by: ['glass'] }); } }
  if (side === 'p' ? dealt && matchup(S, move.el, to) > 1 : heavy) shake(B, ev); // a guard counts, also when the blow goes past it
  if (!dealt) return;
  if (back) { const n = Math.max(1, Math.round(back)), holds = wound(from, n); ev.push({ t: 'hit', side: 'p', n, crit: false, eff: 0, el: null, by: ['door'], ...snap(B) }); if (holds) ev.push({ t: 'hold', ...snap(B) }); }
  if (move.id === 'elem' || orb) { // what an element does, and how much of it an orb gives to a strike
    if (move.el === 'flame') { ignite(to, dealt * (orb || 22) / 100); note('Burning', other); }
    if (move.el === 'thorn') heal(B, ev, from, dealt * (orb || 50) / 100, side);
    if (move.el === 'stone') { from.st.shield = Math.max(from.st.shield, Math.round(from.max * (orb || 13) / 100)); note('Shielded', side); }
    if (move.el === 'storm' && to.hp > 0 && chance(S, (orb || 30) / (to.kind === 'sovereign' ? 200 : 100))) { to.st.stun = 1; note('Stunned', other); }
    if (move.el === 'tide' && (!orb || chance(S, orb / 100))) { to.st.weak = 2; note('Weakened', other); }
  }
  if (move.shield) { from.st.shield = Math.max(from.st.shield, Math.round(from.max * move.shield)); note('Shielded', side); }
  if (move.heal) heal(B, ev, from, dealt * move.heal, side);
  if (move.weak) { to.st.weak = move.weak; to.st.sunder = move.sunder; note('Hexed', other); }
}

/* ---------- battle flow ---------- */

export const bump = (S, k, n = 1) => { const q = S.quests?.list.find(q => q.id === k); if (q) q.n = Math.min(q.n + n, 99); };

export function pickIntent(S, B) {
  const e = B.enemy, big = e.kind !== 'fight';
  if (e.trick === 'mirror') { e.echo = B.last?.el || null; return B.last?.id || 'strike'; }
  if (e.wind) { e.wind = false; return 'heavy'; }
  if (e.trick === 'toll' && e.beat === 3) return e.listens ? 'listen' : 'toll';
  if (e.trick === 'brace' && !e.cd.heavy) return 'wind';
  const opts = [['strike', 4]];
  if (!e.cd.elem) opts.push(['elem', 5]);
  if (e.form > 0 && big && !e.cd.sig) opts.push(['sig', 3]);
  if (big && !e.cd.heavy && e.trick !== 'toll') opts.push(['wind', 3]);
  if (e.kind !== 'fight' && e.hp < e.max * 0.6 && !e.cd.guard) opts.push(['guard', 1]);
  return weighted(S, opts);
}
export function startBattle(S, party, lead, enemies, mana) {
  const [enemy, ...queue] = enemies;
  const first = party.find(u => u.el);
  for (const u of party) { if (!u.el) u.echo = first ? first.el : null; u.cd = {}; u.st = fresh(); u.guard = false; }
  if (party[lead].hp <= 0) lead = party.findIndex(u => u.hp > 0);
  Object.assign(party[lead].st, { ready: 1, front: 1 }); party[lead].st.shield = Math.round(party[lead].max * on(S, 'barnacle') / 100);
  const B = { enemy, queue, party, lead, mana: Math.min(manaMax(S), mana + on(S, 'storm')), round: 1, phase: 'act', skillUsed: false, freeSwap: false, intent: null };
  B.intent = pickIntent(S, B);
  return B;
}

// A share of everyone's health. Those at the back are never finished by it, and a guard keeps it from them altogether.
function toll(S, B, ev) {
  const p = B.party[B.lead];
  ev.push({ t: 'toll', name: B.enemy.name, still: p.guard });
  for (const u of p.guard ? [p] : B.party) {
    if (u.hp <= 0) continue;
    if (u.st.dodge) { u.st.dodge = 0; ev.push({ t: 'miss', side: 'e', ...snap(B) }); continue; }
    const n = Math.max(1, Math.round(u.max * TOLL * (u.guard ? GUARDED : 1) * (u === p && u.hp < u.max / 2 ? 1 - on(S, 'flint') / 100 : 1))), soak = Math.min(u.st.shield, n);
    u.st.shield -= soak; u.hp = Math.max(u === p ? 0 : 1, u.hp - (n - soak));
    if (u === p) { ev.push({ t: 'hit', side: 'e', n, crit: false, eff: 0, el: null, ...snap(B) }); after(S, B, ev, B.enemy, p, n, 'e'); }
  }
  if (p.guard) shake(B, ev);
}
// What the Understudy turns into for whoever stands in front, if it turns at all.
export const nextCoat = (e, front) => { const el = front?.el && beatenBy(front.el); return el && el !== e.el ? el : null; };
function turnCoat(B, ev) {
  const e = B.enemy, el = nextCoat(e, B.party[B.lead]);
  if (!el) return;
  e.el = el; e.sp = TURNS[el]; e.cd = {}; if (e.pic) e.pic = `${e.sp}-1-pale`;
  ev.push({ t: 'turn', enemy: structuredClone(e) });
}
function enemyTurn(S, B, ev) {
  const e = B.enemy, p = B.party[B.lead];
  if (e.hp <= 0 || p.hp <= 0) return;
  if (e.st.stun) { e.st.stun = 0; if (B.intent === 'heavy') e.wind = false; ev.push({ t: 'text', s: `${e.name} ${e.st.open ? 'staggers' : 'is stunned'} and loses its move` }); return; }
  if (B.intent === 'none') { ev.push({ t: 'text', s: `${e.name} cannot act` }); return; }
  if (B.intent === 'toll') return toll(S, B, ev);
  if (B.intent === 'listen') { e.listens = false; ev.push({ t: 'text', s: 'It hears the rope, and forgets to toll' }); return; }
  if (B.intent === 'wind') { e.wind = true; e.cd.heavy = e.swing || (e.trick === 'brace' ? 3 : 4); ev.push({ t: 'wind', s: `${e.name} is winding up a heavy blow` }); return; }
  const m = enemyMove(e, B.intent);
  useMove(S, B, ev, e, p, m, 'e');
  if (B.intent === 'guard') e.cd.guard = 3;
}

// Your own shadow stays with you if you gave it your hand, or if it was free to go, had its candle left burning, and came back.
export const stays = S => { const { did, done } = S.story; return did.shade === 'kept' || (did.shade === 'free' && did.candle === 'burn' && done.includes('supper')); };

// Returns 'won' | 'lost' | null once somebody has fallen.
function settle(S, B, ev, onKill) {
  const p = B.party[B.lead], R = S.raid;
  if (B.enemy.hp <= 0) {
    ev.push({ t: 'down', side: 'e', name: B.enemy.name });
    bump(S, 'win');
    onKill(B.enemy, ev);
    if (!B.queue.length) return 'won';
    B.enemy = B.queue.shift();
    ev.push({ t: 'next', enemy: structuredClone(B.enemy) });
    B.fresh = true; // it stepped up during this very round, so it does not strike yet
    if (R.took === 'bag') { for (const u of B.party) if (u.hp > 0) u.hp = Math.min(u.max, Math.round(u.hp + u.max * BANDAGE)); ev.push({ t: 'text', s: `There are bandages in the bag. Everyone heals ${BANDAGE * 100}%`, ...snap(B) }); }
  }
  if (p.hp <= 0 && B.phase !== 'replace') {
    if (inHand(S, p, 'lid') && !p.st.saved) {
      p.st.saved = 1; p.hp = Math.max(1, Math.round(p.max * inHand(S, p, 'lid') / 100));
      ev.push({ t: 'text', s: `The coffin lid takes the blow, and ${p.name} stands`, by: ['lid'], ...snap(B) });
      return null;
    }
    if (p.ref !== 'hunter' && has(S, 'oath') && !R.oathUsed) {
      R.oathUsed = true;
      p.hp = Math.round(p.max * 0.4); p.st = again(p.st);
      ev.push({ t: 'text', s: `Grave oath: ${p.name} stands back up`, ...snap(B) });
      return null;
    }
    if (p.ref === 'hunter' && !R.shadeUsed && stays(S)) {
      R.shadeUsed = true;
      p.hp = Math.round(p.max * 0.3); p.st = again(p.st);
      ev.push({ t: 'text', s: `${S.story.did.called || 'Your shadow'} takes the blow for you`, ...snap(B) });
      return null;
    }
    ev.push({ t: 'down', side: 'p', name: p.name });
    if (p.ref === 'hunter') return 'lost';
    B.phase = 'replace'; deed(S, p.ref, 'fell'); S.story.saw.hurt = p.ref;
  }
  return null;
}

// Outside of a round: if that was its end, the next one steps up and thinks about what to do.
function cleared(S, B, ev, onKill) { const down = B.enemy.hp <= 0, res = down ? settle(S, B, ev, onKill) : null; if (down && !res) { B.fresh = false; B.intent = pickIntent(S, B); } return res; }

function endRound(S, B, ev, onKill) {
  const p = B.party[B.lead], e = B.enemy;
  for (const [u, side] of [[e, 'e'], [p, 'p']]) {
    if (u.st.burn > 0 && u.hp > 0) {
      const n = u.st.burnDmg;
      const held = wound(u, n); u.st.burn--;
      ev.push({ t: 'burn', side, n, ...snap(B) }); if (held) ev.push({ t: 'hold', ...snap(B) });
    }
    if (u.st.venom?.length && u.hp > 0) { // every wound of the needle for itself
      const n = u.st.venom.reduce((n, d) => n + d[0], 0), before = u.held, held = wound(u, n); u.st.venom = u.st.venom.map(([n, k]) => [n, k - 1]).filter(d => d[1]);
      if (!(held && before)) ev.push({ t: 'poison', side, n, by: ['needle'], ...snap(B) }); if (held && !before) ev.push({ t: 'hold', ...snap(B) });
    }
  }
  const res = (e.hp <= 0 || (p.hp <= 0 && B.phase !== 'replace')) ? settle(S, B, ev, onKill) : null;
  if (res) return res;
  if (e.kind === 'boss' && !e.rage && e.hp > 0 && e.hp < e.max * 0.4) { e.rage = true; e.atk *= 1.2; e.cd.heavy = 0; ev.push({ t: 'text', s: `${e.name} is cornered and hits harder` }); }
  const f = B.party[B.lead];
  if (f.hp > 0) { if (!f.guard) heal(B, ev, f, f.max * on(S, 'moss') / 100, 'p', 'moss'); f.st.front = Math.min(5, (f.st.front || 0) + 1); }
  if (on(S, 'bell') && B.round % 3 === 0) for (const u of B.party) if (u.hp > 0) heal(B, ev, u, u.max * on(S, 'bell') / 100, 'p', 'bell');
  for (const u of [B.enemy, ...B.party]) {
    u.guard = false;
    for (const k of Object.keys(u.cd)) if (u.cd[k] > 0) u.cd[k]--;
    for (const k of ['weak', 'sunder', 'rally', 'crack']) if (u.st[k] > 0) u.st[k]--;
    if (u.st.open > 0 && !--u.st.open) u.pip = u.pips; // it finds its feet
  }
  if (e.trick && e === B.enemy && !B.fresh) { // its clock, unless it has only just stepped up. A crown that held does at once what it is known for.
    if (e.held) { e.hold = e.held = false; if (e.trick === 'tally') e.count += 3; else e.beat = e.trick === 'toll' ? 2 : 3; }
    if (e.trick === 'turn' && e.beat === 3) turnCoat(B, ev);
    e.beat = e.beat % 3 + 1; e.count = Math.min(COUNT_MAX, e.count + 1);
  }
  if (S.raid?.twist !== 'still') B.mana = Math.min(manaMax(S), B.mana + 1);
  if (on(S, 'storm') && B.round % 2 === 0 && B.mana < manaMax(S)) { B.mana++; ev.push({ t: 'mana', by: ['storm'] }); }
  B.round++; B.skillUsed = false; B.freeSwap = false;
  B.intent = pickIntent(S, B);
  return null;
}

// Somebody steps in front, and whoever stood there is done. Under the crow banner that is a blow of its own, if it was your move, and it may be the last one.
function step(S, B, ev, k, move = false) {
  const was = B.party[B.lead], u = B.party[k], e = B.enemy; Object.assign(was.st, { front: 0, ready: 0 }); Object.assign(u.st, { front: 1, ready: 1 });
  B.lead = k; e.count = 0; ev.push({ t: 'enter', ...snap(B) });
  if (move && on(S, 'feather') && e.hp > 0) { const m = { ...moveOf(u, 'strike'), power: on(S, 'feather') / 100, step: true }, n = strike(S, B, ev, u, e, m, 'p', ['feather']); if (n && matchup(S, m.el, e) > 1) shake(B, ev); }
}

/* One player decision.
   a: {type:'move',id} | {type:'swap',k} | {type:'skill',id}
   Returns {ev, res} or {err}. */
export function battleAct(S, B, a, onKill) {
  const ev = [], p = B.party[B.lead];
  if (B.phase === 'replace') {
    const u = a.type === 'swap' && B.party[a.k];
    if (!u || u.hp <= 0) return { err: 'Choose who steps in.' };
    B.phase = 'act'; step(S, B, ev, a.k);
    return { ev, res: cleared(S, B, ev, onKill) };
  }
  if (a.type === 'skill') {
    const sk = SKILLS[a.id];
    if (!sk || !S.hunter.skills.includes(a.id)) return { err: 'You do not know that skill.' };
    if (B.skillUsed) return { err: 'One skill per round.' };
    const cost = costOf(S, B, a.id); if (B.mana < cost) return { err: 'Not enough mana.' };
    if (a.id === 'rise' && (S.raid.riseUsed || !B.party.some(u => u.hp <= 0))) return { err: S.raid.riseUsed ? 'Already used in this raid.' : 'Nobody has fallen.' };
    const e = B.enemy, hits = blows(B, a.id); let hard = false;
    B.mana -= cost; B.skillUsed = true; if (a.id === 'cut') B.cut = true; bump(S, 'skill');
    ev.push({ t: 'skill', name: sk.name, id: a.id });
    if (hits.length) B.struck = true;
    for (const [u, m] of hits) if (e.hp > 0) { strike(S, B, ev, u, e, m, 'p'); hard ||= matchup(S, m.el, e) > 1; }
    if (hard) shake(B, ev);
    if (a.id === 'step') { p.st.dodge = 1; ev.push({ t: 'status', s: 'Ready to dodge', side: 'p', ...snap(B) }); }
    if (a.id === 'mend') heal(B, ev, p, p.max * 0.35, 'p');
    if (a.id === 'sunder') { e.st.sunder = 3; ev.push({ t: 'status', s: 'Sundered', side: 'e', ...snap(B) }); }
    if (a.id === 'rally') { p.st.rally = 3; ev.push({ t: 'status', s: 'Emboldened', side: 'p', ...snap(B) }); }
    if (a.id === 'relay') B.freeSwap = true;
    if (a.id === 'silence') { B.intent = 'none'; e.wind = false; ev.push({ t: 'status', s: 'Silenced', side: 'e', ...snap(B) }); }
    if (a.id === 'rise') { const f = B.party.find(u => u.hp <= 0); f.hp = Math.round(f.max / 2); f.st = again(f.st); S.raid.riseUsed = true; ev.push({ t: 'text', s: `${f.name} rises again` }); }
    return { ev, res: cleared(S, B, ev, onKill) };
  }
  let mine;
  if (a.type === 'swap') {
    const u = B.party[a.k];
    if (!u || u.hp <= 0 || a.k === B.lead) return { err: 'They cannot step in.' };
    p.st.shield = p.st.stun = 0; p.guard = false; // stepping back has cost the turn already
    step(S, B, ev, a.k, !B.freeSwap); bump(S, 'swap');
    if (B.freeSwap) { B.freeSwap = false; return { ev, res: cleared(S, B, ev, onKill) }; }
  } else {
    mine = moveOf(p, a.id);
    if (!mine) return { err: 'No such move.' };
    if (mine.locked) return { err: 'Unlocked by evolving.' };
    if (p.cd[mine.id]) return { err: 'Still recovering.' };
  }
  const { struck } = B; B.fresh = B.struck = false; B.last = null;
  const me = B.party[B.lead];
  const first = !mine || mine.id === 'guard' || mine.first || (me.spd >= B.enemy.spd && held(B, mine) === 1);
  const act = () => {
    if (!mine || me.hp <= 0 || B.enemy.hp <= 0) return;
    if (me.st.stun) { me.st.stun = 0; ev.push({ t: 'text', s: `${me.name} ${me.ref === 'hunter' ? 'are' : 'is'} stunned` }); return; }
    B.last = { id: mine.id === 'guard' && struck ? 'strike' : mine.id, el: mine.el }; // hurting it from behind a guard is a blow all the same
    useMove(S, B, ev, me, B.enemy, mine, 'p');
    if (mine.id === 'guard') { B.mana = Math.min(manaMax(S), B.mana + 2); bump(S, 'guard'); }
  };
  if (first) act(); else enemyTurn(S, B, ev);
  let res = settle(S, B, ev, onKill);
  if (res) return { ev, res };
  if (!B.fresh && B.phase === 'act') {
    if (first) enemyTurn(S, B, ev); else act();
    res = settle(S, B, ev, onKill);
    if (res) return { ev, res };
  }
  res = endRound(S, B, ev, onKill);
  return { ev, res };
}
