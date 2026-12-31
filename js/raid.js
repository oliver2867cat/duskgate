// Raids: doors, rooms, loot, experience and raising a fallen boss.
import { SPECIES, SPECIES_KEYS, GUILDS, LEVELS, FOES, TWISTS, CROWN, KEEP_UP, TEACH, LAST_DAY, rankOf } from './data.js';
import { rnd, int, pick, chance, shuffle, weighted } from './rng.js';
import { xpNeed, levelUp, hunterUnit, shadowUnit, hunterStats, shadowStats, enemyUnit, teach, startBattle, battleAct, manaMax, bump, deed } from './battle.js';
import { formFor, gateLevel, owned, rivalOf, like, touches } from './world.js';
import { GATES, DOORS } from './script.js';

const has = (S, t) => S.tech.done.includes(t);
// Whoever comes out of a gate of the story takes up nobody's place.
export const cap = S => 8 + Math.floor(S.hunter.wil / 8) + (has(S, 'shade') ? 4 : 0) + S.shadows.filter(sh => sh.from).length;
const ROOMS = [1, 2, 2, 3, 3, 3];

export function beginRaid(S, kind, t) {
  const g = t?.gate;
  const R = { kind, i: t.i, idx: 0, loot: { gold: 0, ess: 0, ins: 0 }, phase: 'doors', doors: null, battle: null, mana: manaMax(S), oathUsed: false, riseUsed: false, ups: [] };
  if (kind === 'gate') Object.assign(R, { lv: g.lv, sp: g.sp, rank: g.rank, rooms: g.first ? 1 : ROOMS[g.rank] + (g.twist === 'deep' ? 1 : 0), first: !!g.first, twist: g.twist || null, title: `${t.name} gate`, ...(g.way ? { way: g.way } : {}) });
  if (g?.story && kind === 'gate') Object.assign(R, { story: g.story, rooms: g.worn ? 0 : 2, title: GATES[g.story].name, ...(g.worn ? { note: 'The way in is still clear. It is waiting where you left it.' } : {}) });
  if (kind === 'siege' || kind === 'field') {
    const r = rivalOf(S, kind === 'siege' ? t.owner : S.rivals.find(r => r.plan?.i === t.i).id);
    Object.assign(R, { rival: r.id, lv: Math.round(r.power + (kind === 'siege' && t.i === r.seat ? 4 : 0)), sp: pick(S, SPECIES_KEYS), rooms: 1, title: kind === 'siege' ? `Siege of ${t.name}` : `Battle for ${t.name}` });
    R.rank = rankOf(R.lv);
  }
  if (kind === 'final') Object.assign(R, { lv: sovereignLevel(S), sp: 'stag', rank: 5, rooms: 1, title: 'The Last Gate' });
  R.party = [hunterUnit(S), ...S.party.map(id => shadowUnit(S, S.shadows.find(s => s.id === id)))];
  R.lead = R.party.length > 1 ? 1 : 0;
  S.raid = R;
  for (const u of R.party) { const s = backed(S, { hp: u.max, atk: u.atk }); u.hp = u.max = s.hp; u.atk = s.atk; }
  advance(S);
}
export const sovereignLevel = S => FOES.king + Math.min(8, Math.floor(S.dread / 5));
// Your land stands behind you at the Last Gate, and goes on doing so after a level.
const backed = (S, s) => { const m = S.raid.kind === 'final' ? muster(S) : { hp: 0, atk: 0 }; return { ...s, hp: Math.round(s.hp * (1 + m.hp)), atk: s.atk * (1 + m.atk) }; };
// What your land, your allies and the people you met are worth there, and in words who they are.
export function muster(S) {
  const { did, shut } = S.story, land = Math.min(0.25, owned(S).length * 0.012), allies = S.rivals.filter(r => r.stance === 'ally').length, named = S.shadows.filter(s => s.name).map(s => s.name);
  const m = { land, allies, hp: land, atk: land, cut: 0.1 * allies, who: [] }, add = (who, k, n) => { m[k] += n; m.who.push([who, `${k === 'cut' ? '−' : '+'}${Math.round(n * 100)}% ${{ hp: 'health', atk: 'attack', cut: 'Sovereign health' }[k]}`]); };
  if (did.hask === 'kept' || (did.hask === 'sent' && shut.includes('tally'))) add('Captain Hask holds the door open', 'hp', 0.06);
  if (did.tamsin === 'told') add('Tamsin has been up all night, sharpening', 'atk', 0.06);
  if (did.ledger === 'read' && shut.includes('tally')) add('212 people stand behind you', 'cut', 0.08);
  const bits = S.crown?.won || 0; if (bits) add(bits > 1 ? `${bits} splinters of its crowns` : 'A splinter of its crown', 'cut', CROWN.cut * bits);
  if (named.length) add(named.length > 5 ? `${named.length} shadows know their names` : `${list(named)} ${named.length > 1 ? 'know their names' : 'knows its name'}`, 'hp', 0.01 * Math.min(5, named.length));
  return m;
}
export const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

function makeDoors(S) {
  const R = S.raid, met = R.met ||= [];
  if (R.kind === 'final') { R.doors = [{ type: 'rope' }, { type: 'bag' }]; return; } // nobody is in the way. Two people left something here for you.
  // Behind every door is somebody new: nobody you have seen in here, and not the one at the end. Half of the first ones share its element.
  const foe = () => { const sp = weighted(S, SPECIES_KEYS.map(k => [k, k === R.sp || met.includes(k) ? 0 : SPECIES[k].el === SPECIES[R.sp].el ? 6 : 1])); met.push(sp); return sp; };
  const one = other => {
    const type = weighted(S, [['fight', 62], ['elite', R.lv > 4 ? 18 : 0], ['spring', other === 'spring' ? 0 : R.idx ? 10 : 3], ['cache', other === 'cache' ? 0 : 11]]);
    return { type, ...(type === 'fight' || type === 'elite' ? { sp: foe(), lv: Math.max(1, R.lv - 2 + int(S, -1, 1)) } : {}) };
  };
  if (R.first) { R.doors = [{ type: 'fight', sp: foe(), lv: 1 }, { type: 'cache' }]; return; }
  const a = one(); R.doors = [a, one(a.type)];
}

/* ---------- experience ---------- */

export function giveXp(S, unit, amount, ups) {
  if (unit.ref === 'hunter') {
    S.hunter.xp += amount;
    const n = levelUp(S.hunter);
    if (n) { S.hunter.points += 3 * n; ups?.push({ name: 'You', lv: S.hunter.lv }); }
    refresh(unit, backed(S, hunterStats(S)), S.hunter.lv);
  } else {
    const sh = S.shadows.find(s => s.id === unit.ref);
    if (!sh) return;
    sh.xp += amount;
    if (levelUp(sh)) ups?.push({ name: unit.name, lv: sh.lv });
    refresh(unit, backed(S, shadowStats(S, sh)), sh.lv);
  }
}
function refresh(u, s, lv) {
  if (u.lv === lv) return;
  const k = s.hp / u.max || 1;
  u.lv = lv; u.max = s.hp; u.hp = u.hp > 0 ? Math.max(1, Math.min(s.hp, Math.round(u.hp * k))) : 0;
  u.atk = s.atk; u.def = s.def; u.spd = s.spd;
}
const XP = { fight: 0.1, elite: 0.17, boss: 0.23, sovereign: 0.5 };

function onKill(S) {
  return (e, ev) => {
    const R = S.raid, lv = S.day < KEEP_UP[0] ? e.lv : Math.min(e.lv, gateLevel(S.day) + TEACH), amount = Math.round(xpNeed(lv) * XP[e.kind] * LEVELS[S.level].xp * (R.twist === 'frenzy' ? 1.5 : 1)), ups = [];
    for (const u of R.party) giveXp(S, u, u.hp > 0 ? amount : Math.round(amount * 0.5), ups);
    const by = R.party[R.battle.lead].ref; deed(S, by, 'kills'); if (e.kind === 'boss' || e.kind === 'sovereign') deed(S, by, 'bosses');
    const k = { fight: 1, elite: 2.2, boss: 3, sovereign: 6 }[e.kind];
    R.loot.gold += Math.round((6 + e.lv * 0.9) * k); R.loot.ess += Math.round((2 + e.lv * 0.3) * k);
    if (e.kind === 'boss') R.loot.ins += Math.round(3 + e.lv * 0.2);
    if (R.twist && e.kind === 'boss' && !R.battle.queue.length) { const x = TWISTS[R.twist].loot; for (const w in x) R.loot[w] *= x[w]; }
    ev.push({ t: 'xp', ups });
  };
}

/* ---------- moving through the raid ---------- */

function fight(S, enemies) {
  const R = S.raid;
  if (R.twist === 'frenzy') for (const e of enemies) e.atk *= 1.25;
  R.battle = startBattle(S, R.party, R.lead, enemies, R.mana);
  R.phase = 'battle';
}
export function openDoor(S, k) {
  const R = S.raid, ev = [];
  if (R.idx >= R.rooms) { bossRoom(S); return { ev }; }
  const d = R.doors?.[k];
  if (!d) return { err: 'No such door.' };
  R.idx++;
  if (d.type === 'fight' || d.type === 'elite') { const e = enemyUnit(S, d.sp, formFor(d.lv), d.lv, d.type); if (R.first && !S.shadows.length) soften(e, 0.46, 0.48); fight(S, [e]); return { ev }; }
  if (d.type === 'rope' || d.type === 'bag') { R.took = d.type; R.note = DOORS.final[d.type](S.story.done.includes('bell-opens')); advance(S); return { ev }; }
  if (d.type === 'spring') {
    for (const u of R.party) if (u.hp > 0) u.hp = Math.min(u.max, Math.round(u.hp + u.max * 0.4));
    R.mana = manaMax(S); R.note = 'A clear spring. The party heals 40% and your mana is full.';
  } else {
    const ins = chance(S, 0.4), n = ins ? Math.round(5 + R.lv * 0.4) : Math.round(18 + R.lv * 2);
    if (ins) R.loot.ins += n; else R.loot.gold += n;
    R.note = `A forgotten cache: ${n} ${ins ? 'insight' : 'gold'}.`;
  }
  advance(S);
  return { ev };
}
function advance(S) { const R = S.raid; R.phase = 'doors'; if (R.idx < R.rooms) makeDoors(S); else R.doors = null; }

// The gates beside the hall go easy, above all before the first shadow: anyone who keeps tapping should get one.
function soften(e, hp, atk) { e.max = e.hp = Math.round(e.max * hp); e.atk *= atk; }
// A boss of the story: pale, named, and with a trick of its own.
export const storyPic = (S, key) => { const g = GATES[key]; return g.self ? `hunter-${heroForm(S)}-shadow` : `${g.sp}-${g.trick === 'turn' ? 1 : 2}-pale`; };
export function storyFoe(S, key, lv) {
  const g = GATES[key], e = teach(enemyUnit(S, g.sp, Math.max(1, formFor(lv)), lv, 'boss', g.boss), g.trick);
  e.pic = storyPic(S, key);
  if (g.self) e.sp = e.el = null;
  e.max = e.hp = Math.round(e.max * g.hp); e.atk *= g.atk;
  return e;
}
export const heroForm = S => { const r = rankOf(S.hunter.lv); return r >= 4 ? 2 : r >= 2 ? 1 : 0; };
function bossRoom(S) {
  const R = S.raid;
  if (R.story) { const e = storyFoe(S, R.story, R.lv); e.hp = Math.max(1, Math.round(e.max * (1 - worn(S) / 100))); return fight(S, [e]); }
  if (R.kind === 'final') {
    const cut = 1 - muster(S).cut;
    fight(S, ['duelist', 'golem', 'candle'].map((sp, k) => {
      const u = enemyUnit(S, sp, 2, R.lv, 'sovereign', 'Dusk Sovereign');
      u.crown = 3 - k; u.hold = true; teach(u, ['tally', 'toll', 'turn'][k]); if (k === 1 && R.took === 'rope') u.listens = true; u.max = Math.round(u.max * cut * (k === 2 ? 1.15 : 1)); u.hp = u.max;
      return u;
    }));
    return;
  }
  let name = null;
  if (R.rival) name = `Captain of ${GUILDS[rivalOf(S, R.rival).key].name}`;
  const e = enemyUnit(S, R.sp, formFor(R.lv), R.lv, 'boss');
  if (R.first) soften(e, ...(S.shadows.length ? [0.52, 0.7] : [0.4, 0.44]));
  if (name) e.keeper = name;
  if (R.twist === 'hoard') e.max = e.hp = Math.round(e.max * 1.25);
  const w = TWISTS[R.twist]; if (w?.hp) { const crown = R.twist === 'crown', way = !crown ? R.twist : CROWN.ways[R.way] ? R.way : 'tally'; teach(e, way); e.max = e.hp = Math.round(e.max * w.hp * (crown ? CROWN.hp[way] : 1)); if (w.hold) e.hold = true; if (w.swing) e.swing = w.swing; if (w.pips) e.pip = e.pips = w.pips; }
  if (R.twist === 'twins') { e.max = e.hp = Math.round(e.max * 0.62); return fight(S, [e, structuredClone(e)]); }
  fight(S, [e]);
}

export function raidAct(S, a) {
  const R = S.raid, B = R.battle;
  B.party = R.party; // a reloaded save holds two copies of the party; keep one
  const out = battleAct(S, B, a, onKill(S));
  if (out.err) return out;
  R.lead = B.lead; R.mana = B.mana;
  if (out.res === 'won') won(S, out.ev);
  if (out.res === 'lost') lose(S);
  return out;
}
function won(S) {
  const R = S.raid, e = R.battle.enemy, h = R.party[0];
  if (h.hp <= 0) h.hp = 1;
  R.battle = null;
  if (e.kind === 'boss' || e.kind === 'sovereign') return bossDown(S, e);
  const k = 0.08 + (has(S, 'medics') ? 0.15 : 0);
  for (const u of R.party) if (u.hp > 0) u.hp = Math.min(u.max, Math.round(u.hp + u.max * k));
  R.mana = Math.min(manaMax(S), R.mana + 2);
  R.note = null;
  advance(S);
}
function pay(S, share = 1) {
  const L = S.raid.loot;
  for (const k of ['gold', 'ess', 'ins']) L[k] = Math.round(L[k] * share);
  S.gold += L.gold; S.ess += L.ess; S.tech.bank += L.ins;
}
function bossDown(S, e) {
  const R = S.raid, t = S.map[R.i];
  R.won = true; R.note = null;
  S.stats.raids++; if (R.kind !== 'final') (S.beaten ||= {})[R.sp] = S.day; // it stays away for a while
  if (R.kind === 'gate') {
    t.gate = null; S.stats.gates[R.rank]++; bump(S, 'clear');
    if (R.story) { S.story.shut.push(R.story); S.hunter.points += R.points = 2; }
    const r = rivalOf(S, t.owner);
    if (r) { like(r, 10); R.note = `${GUILDS[r.key].name} will remember this.`; }
    if (R.twist === 'crown' && S.crown?.won < CROWN.most) { const n = ++S.crown.won; R.note = `${n === 1 ? 'You take the splinter out of its crown.' : n < CROWN.most ? `That is your ${['second', 'third', 'fourth'][n - 2]} splinter.` : 'That is the fifth splinter, and there are no more.'} The Dusk Sovereign has ${Math.round(n * CROWN.cut * 100)}% less health.`; }
    R.bind = { sp: R.sp, form: Math.max(0, formFor(R.lv) - 1), lv: Math.max(1, Math.min(R.lv - 1, S.hunter.lv + 6)), mettle: Math.max(TWISTS[R.twist]?.stars || 1, weighted(S, [[1, 30], [2, 32], [3, 22], [4, 11], [5, 5]])), tries: 3, sure: !S.shadows.length, open: !!e.st.open };
    if (R.story) Object.assign(R.bind, { mettle: 4, sure: true, name: GATES[R.story].bound, pic: e.pic });
    if (R.story && GATES[R.story].self) R.bind = null;
    R.phase = R.bind ? 'bind' : 'done';
    pay(S);
    return;
  }
  if (R.kind === 'siege') {
    const r = rivalOf(S, R.rival);
    t.owner = 0; t.since = S.day; if (!t.gate?.story) t.gate = null; t.guard = null; r.power = Math.max(3, r.power - 2); like(r, -8);
    if (t.i === r.seat) { const rest = owned(S, r.id); if (rest.length) r.seat = rest[0].i; }
    R.note = owned(S, r.id).length ? `${t.name} is yours.` : `${t.name} is yours. ${GUILDS[r.key].name} is no more.`;
    if (!owned(S, r.id).length) { r.stance = 'gone'; r.plan = null; }
  }
  if (R.kind === 'field') { const r = rivalOf(S, R.rival); r.plan = null; r.calm = 7; r.power -= 1.5; like(r, 8); R.note = `${GUILDS[r.key].name} turned back.`; }
  if (R.kind === 'final') { R.phase = 'throne'; return; } // the rest is told, and decided, before it is over
  pay(S);
  R.phase = 'done';
}
export function epilogue(S) { pay(S); S.raid = null; S.over = 'won'; }
// The last choice once more. What you found in there is yours already.
export function backToChair(S) {
  const y = S.story; S.over = null; delete y.did.end; y.done = y.done.filter(id => id !== 'end');
  S.raid = { kind: 'final', i: S.finale.tile, lv: sovereignLevel(S), sp: 'stag', rank: 5, title: 'The Last Gate', idx: 1, rooms: 1, phase: 'throne', won: true, loot: { gold: 0, ess: 0, ins: 0 }, party: [], lead: 0, battle: null, doors: null };
}
// It keeps half the harm of every try, and the way to it stays clear, so that nobody has to start over. There is always a fight left in it.
const worn = S => S.map[S.raid.i].gate?.worn || 0;
function bruise(S) { const R = S.raid, g = S.map[R.i].gate, e = R.battle?.enemy; if (g && e?.kind === 'boss') g.worn = Math.min(85, worn(S) + Math.round(50 * Math.max(0, 1 - worn(S) / 100 - e.hp / e.max))); }
function lose(S) {
  const R = S.raid, sent = !!R.battle?.enemy.crown; if (R.story) bruise(S);
  R.won = false; R.phase = 'done'; R.battle = null; R.note = null;
  pay(S, 0.5); S.story.saw.lost = true;
  if (R.story) R.note = `${GATES[R.story].hint}${worn(S) ? ` It has not got over you: next time it starts at ${100 - worn(S)}% of its health.` : ''}`;
  if (R.kind === 'final') { // met: the next time you are there, somebody remembers you
    S.finale.tries++; S.raids = 0; if (sent) S.finale.met = S.story.saw.sent = true;
    R.note = S.day < LAST_DAY ? `${sent ? 'The Dusk Sovereign sends you home, and sits back down. ' : ''}Rest, grow, and come back by day ${LAST_DAY}.` : sent ? `The Dusk Sovereign sends you home. This time it doesn't sit back down.` : 'There is no day left to come back.';
  }
}
export function retreat(S) { lose(S); S.raid.fled = true; return { ev: [] }; }

/* ---------- raising what has fallen ---------- */

export function bindChance(S, boost) {
  const b = S.raid.bind;
  if (b.name || (b.sure && b.tries === 1)) return 1; // whoever stood in a gate of the story has been waiting to be asked
  const c = 0.5 - 0.035 * S.raid.rank + (S.hunter.lv - S.raid.lv) * 0.015 + S.hunter.wil * 0.004 + (has(S, 'rites') ? 0.12 : 0) + (S.raid.twist === 'twins' ? 0.15 : 0) + (b.open ? 0.15 : 0) + (boost ? 0.2 : 0);
  return Math.max(0.12, Math.min(0.95, c));
}
export const boostCost = S => Math.round(6 + S.raid.lv * 0.8);
export function tryBind(S, boost) {
  const R = S.raid, b = R.bind;
  if (b.up) return { err: 'It is up already. Somebody has to make room.' };
  if (boost && S.ess < boostCost(S)) return { err: 'Not enough essence.' };
  const p = bindChance(S, boost);
  if (boost) S.ess -= boostCost(S);
  b.tries--;
  const ok = chance(S, p);
  if (ok) { if (!b.name && S.shadows.length >= cap(S)) b.up = true; else join(S); } // in a full hall it stands there until you have chosen who goes
  else if (!b.tries) R.phase = 'done';
  return { ev: [{ t: 'bind', ok, left: b.tries }] };
}
// What you raised is yours.
export function join(S) {
  const R = S.raid, b = R.bind, sh = { id: S.nextId++, sp: b.sp, form: b.form, lv: b.lv, xp: 0, mettle: b.mettle, ...(b.name ? { name: b.name, from: R.story } : {}), deeds: { day: S.day, at: S.map[R.i].name } };
  S.shadows.push(sh);
  if (S.party.length < 3) S.party.push(sh.id);
  if (!S.seen.includes(b.sp)) { S.seen.push(b.sp); S.hunter.points++; R.fresh = true; }
  S.stats.bound++; R.bound = sh.id; R.phase = 'done';
}
