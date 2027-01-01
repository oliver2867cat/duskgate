// Plays the game through act() only, the way a person would.
import { act, techOpen, studyCost, evolveLevel, evolveCost, trainCost, skillDue, passedOver, skillCost, questsDone } from '../js/game.js';
import { SKILLS, TECH, SPECIES, PIECES, TEMPER_COST, gearCost, absorbCost, beats } from '../js/data.js';
import { optionsOf, possible } from '../js/events.js';
import * as W from '../js/world.js';
import { view } from '../js/story.js';
import { cap } from '../js/raid.js';
import { movesOf, enemyMove, expected, held, manaMax, matchup, rankNow, shadowStats, hunterStats, costOf } from '../js/battle.js';

export const might = (S, sh) => { const s = shadowStats(S, sh); return Math.sqrt(s.hp * s.atk); };
const once = (S, a, log) => { const r = act(S, a); if (r.err && globalThis.process?.env.DBG) console.log('refused', a, r.err); log?.(a, r); return !r.err; };
// Hears people out: reads every line, and decides by the seed, so that every way through the story gets played.
const NAMES = ['Wren', null, 'Ash', 'Quill', null, 'Moth'];
export function listen(S, log) {
  for (let n = 0; S.story.at && n < 400; n++) {
    const v = view(S), r = Math.abs(Math.imul(S.seed ^ v.text.length * 40503, 2654435761) >> 8);
    if (v.pick) { const can = v.pick.map((o, k) => [o, k]).filter(([o]) => !o.off); once(S, { type: 'choose', k: can[r % can.length][1] }, log); }
    else if (v.ask) once(S, { type: 'call', s: NAMES[r % NAMES.length] }, log);
    else once(S, { type: 'next' }, log);
  }
}
const go = (S, a, log) => { const done = once(S, a, log); listen(S, log); return done; };

// What a piece is worth to a careful player, in hundredths of the party's health that it saves in a raid. A relaxed one goes by its rank, and likes whatever is new.
const LIKES = { needle: 14, foil: 12.5, eelglass: 14, thorn: 11, shard: 12, stage: 13, other: 12, kiln: 8.5, cairn: 12, flint: 7, barnacle: 10, moss: 10, door: 6, pack: 7.5, feather: 7, storm: 6, lure: 4, votive: 4, tally: 7, bell: 8, ember: 2.5, heart: 5, eye: 3, egg: 2, pearl: 2.5, sword: 5, spear: 4.5, lid: 2, glass: 2, cup: 5 };
const worth = (S, id) => LIKES[id] * (1 + 0.15 * rankNow(S, id));
const heldBy = (S, id) => S.shadows.find(s => s.holds === id), toCarry = id => PIECES[id].slot === 'held';
const suits = (S, id, skill) => { if (toCarry(id)) return false; const now = S.hunter.worn[PIECES[id].slot]; return now !== id && (!now || (skill === 'casual' ? rankNow(S, id) > rankNow(S, now) - (S.raid?.find?.id === id && S.raid.find.was == null) : worth(S, id) > worth(S, now))); };
// Who in the party should carry this: the strongest who has nothing, or whoever has what is worth least, if this is worth more.
function taker(S, id, skill) {
  const all = S.party.map(k => S.shadows.find(s => s.id === k)).sort((a, b) => might(S, b) - might(S, a)), free = all.find(s => !s.holds); if (free || !all.length) return free;
  const least = all.sort((a, b) => worth(S, a.holds) - worth(S, b.holds))[0]; return worth(S, id) > worth(S, least.holds) * (skill === 'casual' ? 1.2 : 1) ? least : null;
}
function dress(S, skill, log) {
  while (S.waiting) if (!go(S, { type: 'unpack' }, log)) break;
  for (const id of Object.keys(S.hunter.found)) if (suits(S, id, skill)) go(S, { type: 'wear', id }, log);
  for (const id of Object.keys(S.hunter.found).filter(id => toCarry(id) && !S.party.includes(heldBy(S, id)?.id)).sort((a, b) => worth(S, b) - worth(S, a))) { const to = taker(S, id, skill); if (to) go(S, { type: 'give', id, to: to.id }, log); }
}
const swapped = { R: null, at: -9 }; // the bot's own memory, kept out of the game state
export function playBattle(S, skill, log) {
  const B = S.raid.battle, p = B.party[B.lead], e = B.enemy;
  if (B.phase === 'replace') {
    const alive = B.party.map((u, k) => [u, k]).filter(([u]) => u.hp > 0);
    const best = alive.sort((a, b) => ((b[0].ref === 'hunter' ? 0 : 1) - (a[0].ref === 'hunter' ? 0 : 1)) || matchup(S, b[0].el, e) - matchup(S, a[0].el, e))[0];
    return go(S, { type: 'swap', k: best[1] }, log);
  }
  if (skill === 'casual') { // taps the first good button, never swaps or guards
    const m = movesOf(p).filter(m => m.power && !m.locked && !p.cd[m.id]);
    if (!B.skillUsed && (B.mana >= 6 || !costOf(S, B, 'cut'))) { const s = S.hunter.skills.filter(s => ['cut', 'mend', 'eclipse', 'brand'].includes(s) && costOf(S, B, s) <= (B.mana >= 6 ? B.mana : 0)).pop(); if (s && go(S, { type: 'cast', id: s }, log)) return true; }
    return go(S, { type: 'move', id: m[m.length - 1].id }, log);
  }
  const intent = S.raid.twist === 'dark' || ['wind', 'none', 'guard'].includes(B.intent) ? null : enemyMove(e, B.intent);
  const hurt = intent ? expected(S, e, p, intent) : 0;
  if (!B.skillUsed) for (const id of [...S.hunter.skills].reverse()) {
    const want = { cut: B.mana >= 6 || !costOf(S, B, 'cut'), step: B.intent === 'heavy', mend: p.hp < p.max * 0.5, sunder: e.kind !== 'fight' && B.round % 4 === 1, rally: e.kind !== 'fight' && B.round % 4 === 1, relay: false,
      silence: B.intent === 'heavy', rise: B.party.some(u => u.hp <= 0) && !S.raid.riseUsed, brand: e.hp < e.max * 0.35, legion: true, eclipse: true }[id];
    if (want && B.mana >= costOf(S, B, id) && go(S, { type: 'cast', id }, log)) return true;
  }
  const alive = B.party.map((u, k) => ({ u, k })).filter(x => x.u.hp > 0 && x.k !== B.lead);
  const mine = matchup(S, p.el, e), theirs = e.el && p.el ? matchup(S, e.el, p) : 1;
  if (e.kind !== 'fight' && (theirs > 1 || p.ref === 'hunter' || p.hp < p.max * 0.25)) {
    const better = alive.filter(x => x.u.ref !== 'hunter' && x.u.hp > x.u.max * 0.4 && matchup(S, e.el, x.u) <= 1).sort((a, b) => matchup(S, b.u.el, e) - matchup(S, a.u.el, e))[0];
    const key = `${S.day}-${S.raids}-${S.raid.idx}`;
    if (swapped.R !== key) Object.assign(swapped, { R: key, at: -9 });
    if (better && B.round > swapped.at + 2) { swapped.at = B.round; if (go(S, { type: 'swap', k: better.k }, log)) return true; }
  }
  if (hurt > p.hp * 0.45 && B.intent === 'heavy' && !p.st.dodge) return go(S, { type: 'move', id: 'guard' }, log);
  // Against a guard: something quicker than it, or a breather for mana, and the big moves wait.
  const seen = m => S.raid.twist === 'dark' ? 1 : held(B, m), ready = movesOf(p).filter(m => m.power && !m.locked && !p.cd[m.id]);
  if (ready.every(m => seen(m) < 1)) return go(S, { type: 'move', id: B.mana + 2 <= manaMax(S) ? 'guard' : 'strike' }, log);
  const best = ready.sort((a, b) => expected(S, p, e, b) * seen(b) - expected(S, p, e, a) * seen(a))[0];
  return go(S, { type: 'move', id: best.id }, log);
}
export function playRaid(S, skill, log) {
  listen(S, log);
  for (let n = 0; S.raid && n < 600; n++) {
    const R = S.raid;
    if (R.phase === 'battle') playBattle(S, skill, log);
    else if (R.phase === 'doors') {
      let k = 0;
      if (R.doors && skill !== 'casual') {
        const hurt = R.party.reduce((s, u) => s + u.hp, 0) / R.party.reduce((s, u) => s + u.max, 0);
        const want = ({ k, id }) => k !== 'gear' ? 3 + (k === ['gold', 'ess', 'ins'][S.day % 3] ? 1 : 0) : !(id in S.hunter.found) && !toCarry(id) && !S.hunter.worn[PIECES[id].slot] ? 9 : 5 + worth(S, id) / 10;
        const val = d => d.type === 'spring' ? (hurt < 0.6 ? 9 : 1) : d.type === 'cache' || d.type === 'rope' ? 2 : d.type === 'bag' ? 3 : (d.prize ? want(d.prize) : 3) + (d.type === 'elite' ? (hurt > 0.8 ? 1 : -4) : 0);
        k = val(R.doors[1]) > val(R.doors[0]) ? 1 : 0;
      } else if (R.doors) k = Math.max(0, R.doors.findIndex(d => d.prize?.k === 'gear')); // who wouldn't
      go(S, { type: 'door', k }, log);
    } else if (R.phase === 'loot') { const { id } = R.find, to = toCarry(id) && !heldBy(S, id) && taker(S, id, skill); go(S, to ? { type: 'give', to: to.id } : suits(S, id, skill) ? { type: 'wear', id } : { type: 'keep' }, log); }
    else if (R.phase === 'bind') {
      const worst = [...S.shadows].filter(s => !S.party.includes(s.id) && !s.from).sort((a, b) => might(S, a) - might(S, b))[0];
      if (R.bind.up) { go(S, { type: 'release', id: worst.id }, log); continue; }
      if (!R.bind.name && S.shadows.length >= cap(S) && (!worst || worst.lv >= R.bind.lv)) { go(S, { type: 'leave' }, log); continue; } // nobody worth less to make room
      if (!go(S, { type: 'bind', boost: skill !== 'casual' && S.ess > 60 && !R.bind.name }, log)) go(S, { type: 'leave' }, log);
    } else go(S, { type: 'finish' }, log);
  }
}
export function manage(S, skill, log) {
  listen(S, log);
  if (S.report) go(S, { type: 'closeReport' }, log);
  dress(S, skill, log);
  if (S.event) {
    const worth = o => o.risk ? o.risk * worth(o.win) + (1 - o.risk) * worth(o.lose) : (o.gold || 0) * 0.5 + (o.ess || 0) * 0.5 + (o.ins || 0) + (o.points || 0) * 25 + ((o.str || 0) + (o.vit || 0) + (o.wil || 0)) * 25 + (o.raids || 0) * 60 - (o.dread || 0) * 20 + (o.gear ? 90 : 0) + (o.party || 0) * 70 + (o.join ? 80 : 0) + (o.build != null ? 100 : 0) + (o.claim != null ? 120 : 0) + (o.relAll || 0) * 4 + (o.rel || []).reduce((n, r) => n + r[1] * 2, 0);
    const can = optionsOf(S).map((o, k) => [o, k]).filter(([o]) => possible(S, o));
    go(S, { type: 'answer', k: (skill === 'casual' ? can[S.day % can.length] : can.sort((a, b) => worth(b[0]) - worth(a[0]))[0])[1] }, log);
  }
  const r = skillDue(S);
  if (r) { const opts = Object.keys(SKILLS).filter(k => SKILLS[k].rank === r); go(S, { type: 'skill', id: opts[skill === 'casual' ? 0 : 1] }, log); }
  while (S.hunter.points > 0) go(S, { type: 'stat', k: ['wil', 'vit', 'str', 'agi'][S.hunter.points % 4] }, log);
  if (!S.tech.cur) {
    const order = skill === 'casual' ? Object.keys(TECH) : ['medics', 'roads', 'march', 'rites', 'lore', 'vanguard', 'shade', 'quick', 'oath', 'wardens', 'masonry', 'chancery'];
    const t = order.find(id => techOpen(S, id)); if (t) go(S, { type: 'research', id: t }, log);
    else while (S.tech.bank >= studyCost(S.hunter.read || 0) && go(S, { type: 'study' }, log)) go(S, { type: 'stat', k: 'vit' }, log);
  }
  for (const sh of [...S.shadows].sort((a, b) => might(S, b) - might(S, a)).slice(0, 4)) if (sh.form < 2 && sh.lv >= evolveLevel(S, sh) && S.ess >= evolveCost(S, sh)) go(S, { type: 'evolve', id: sh.id }, log);
  // party: strongest three, different elements if it costs little
  const rank = [...S.shadows].sort((a, b) => might(S, b) - might(S, a)), want = [];
  for (const sh of rank) if (want.length < 3 && (skill === 'casual' || !want.some(w => SPECIES[w.sp].el === SPECIES[sh.sp].el))) want.push(sh);
  for (const sh of rank) if (want.length < 3 && !want.includes(sh)) want.push(sh);
  for (const id of [...S.party]) if (!want.some(w => w.id === id)) go(S, { type: 'party', id }, log);
  for (const w of want) if (!S.party.includes(w.id)) go(S, { type: 'party', id: w.id }, log);
  if (skill !== 'casual') for (const id of S.party) { const sh = S.shadows.find(s => s.id === id); while (sh.lv < S.hunter.lv - 1 && S.ess > trainCost(sh) + 50) if (!go(S, { type: 'train', id }, log)) break; }
  for (const id of S.party) { const sh = S.shadows.find(s => s.id === id); while (sh.mettle < 5 && S.ess > TEMPER_COST[sh.mettle - 1] + (skill === 'casual' ? 400 : 150)) if (!go(S, { type: 'temper', id }, log)) break; }
  if (S.party.length === 3 && S.party.every(id => S.shadows.find(s => s.id === id).mettle === 5)) while (S.ess > absorbCost(S.hunter.fed) + 150 && go(S, { type: 'absorb' }, log)) go(S, { type: 'stat', k: 'wil' }, log);
  // guards on the border
  const free = S.shadows.filter(s => !S.party.includes(s.id) && !S.map.some(t => t.guard === s.id));
  for (const t of W.owned(S)) if (!t.guard && !t.hall && free.length && W.landNear(S, t.i).some(n => { const r = W.rivalOf(S, n.owner); return r && (r.stance === 'war' || (r.stance === 'peace' && r.rel < -10)); })) go(S, { type: 'guard', i: t.i, id: free.shift().id }, log);
  for (const r of S.rivals) {
    if (r.stance === 'peace' && r.rel >= 30) go(S, { type: 'pact', r: r.id }, log);
    if (r.stance === 'pact' && r.rel >= 65) go(S, { type: 'ally', r: r.id }, log);
    if (skill !== 'casual' && ['peace', 'pact'].includes(r.stance) && r.rel < 66 && S.gold > W.giftCost(r) * 3) go(S, { type: 'gift', r: r.id }, log);
  }
  for (let n = 0; n < 6; n++) {
    const c = S.map.filter(t => t.land && t.owner === -1 && !t.gate && W.touches(S, t) && t.i !== S.finale?.tile)[0];
    const b = W.owned(S).filter(t => !t.gate && (!t.b || t.b.lv < 3)).sort((a, b) => (a.b?.lv || 0) - (b.b?.lv || 0))[0];
    const type = b && (b.b?.type || { plain: 'market', marsh: 'shrine', ruin: 'archive', hill: 'tower', forest: 'yard' }[b.terrain]);
    if (c && S.gold >= W.claimCost(S, c) && (W.claimCost(S, c) < 130 || !b)) go(S, { type: 'claim', i: c.i }, log);
    else if (b && S.gold >= W.buildCost(S, (b.b?.lv || 0) + 1)) go(S, { type: 'build', i: b.i, b: type }, log);
    else break;
  }
  // the skills it passed over, and gear, with what land and buildings leave over
  const keep = skill === 'casual' ? 300 : 120 + S.day * 3;
  while (passedOver(S).length && S.gold >= skillCost(S) + keep) if (!go(S, { type: 'learn', id: passedOver(S).pop() }, log)) break;
  for (let n = 0; n < 40; n++) { const g = S.hunter.gear, k = ['banner', 'coat', 'blade'].sort((a, b) => g[a] - g[b])[0]; if (S.gold < gearCost(g[k]) + keep || !go(S, { type: 'gear', k }, log)) break; }
}
// Sends whoever is left to the gates nobody will raid today.
function dispatch(S, log) {
  const idle = () => S.shadows.filter(s => !S.party.includes(s.id) && !W.awayAt(S, s) && !S.map.some(t => t.guard === s.id));
  for (const t of reach(S).filter(t => t.gate.twist !== 'crown').sort((a, b) => a.gate.lv - b.gate.lv)) {
    const crew = idle().sort((a, b) => W.sendAdds(S, t, b) - W.sendAdds(S, t, a)).slice(0, 3);
    if (crew.reduce((n, s) => n + W.sendAdds(S, t, s), 0) > 0.5) for (const s of crew) go(S, { type: 'send', i: t.i, id: s.id }, log);
  }
}
export const reach = S => S.map.filter(t => t.gate && W.canReach(S, t));
const been = new WeakMap(), tries = S => { let b = been.get(S); if (!b || b.day !== S.crown.day) been.set(S, b = { day: S.crown.day, n: 0 }); return b; }; // how often it has been in the crowned gate that stands now: a relaxed player gives up after two tries, a careful one after three
export function playDay(S, skill, log) {
  manage(S, skill, log);
  while (S.raids > 0 && !S.over) {
    const mine = S.party.map(id => S.shadows.find(s => s.id === id)), avg = mine.length ? (mine.reduce((n, s) => n + s.lv, 0) + S.hunter.lv) / (mine.length + 1) : 1;
    if (S.finale && (avg >= 41 || S.day >= 57) && S.raids) { go(S, { type: 'final' }, log); playRaid(S, skill, log); if (S.over) return; continue; }
    const atk = S.rivals.find(r => r.plan && W.defence(S, S.map[r.plan.i]) < r.power && r.power < avg + 3);
    if (skill !== 'casual' && atk) go(S, { type: 'field', i: atk.plan.i }, log);
    else {
      const g = reach(S).filter(t => t.gate.twist === 'crown' ? tries(S).n < (skill === 'casual' ? 2 : 3) : t.gate.lv <= avg + (skill === 'casual' ? 2 : 4)).sort((a, b) => !!b.gate.story - !!a.gate.story || (b.gate.twist === 'crown') - (a.gate.twist === 'crown') || (b.owner === 0) - (a.owner === 0) || b.gate.lv - a.gate.lv)[0]; // the marked gate first, like anyone who wants to know how it goes on
      if (!g || !go(S, { type: 'gate', i: g.i }, log)) break;
      if (g.gate?.twist === 'crown') tries(S).n++;
    }
    playRaid(S, skill, log);
    manage(S, skill, log);
  }
  if (!S.over) { dispatch(S, log); go(S, { type: 'endDay' }, log); }
}
