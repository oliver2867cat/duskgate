// The raid screens and the playback of battle events.
import { SPECIES, ELEMENTS, RANKS, SKILLS, TWISTS, PIECES, twistText, LAST_DAY } from './data.js';
import { movesOf, enemyMove, expected, elementOf, skillBlow, cuts, costOf, held, matchup, manaMax, shadowName, staggers, nextCoat, TOLL, BANDAGE, COUNT } from './battle.js';
import { bindChance, boostCost, cap, haul, storyPic } from './raid.js';
import { formFor, carried } from './world.js';
import { FEET } from './feet.js';
import { GATES, DOORS, DROPS } from './script.js';
import { img, pic, place, heroImg, btn, dot, elTag, elColor, bar, hpCol, esc, shown, piece, beside, offer } from './ui.js';
import { icon } from './icons.js';
import { sound } from './sound.js';

// How far from the left its eyes are in a creature's picture. The big ones carry their heads high, where their plate is, so the stage moves them aside until you can see them.
const EYES = { hound: .23, crow: .32, serpent: .33, bat: .35, stag: .37, golem: .37, angler: .43, spider: .43, hunter: .44, briar: .47, jelly: .48, duelist: .49, candle: .51 };
export const foeImg = u => u.crown ? img('sovereign', 0, u.el) : u.pic ? pic(u.pic) : img(u.sp, u.form);
const unitImg = (S, u) => u.ref === 'hunter' ? heroImg(S) : img(u.sp, u.form, 'shadow', true);
// On its feet: every picture has its own margin, so each one is let down onto the floor (see feet.js), with the dark right under it. Some never touch the ground.
const FLOATS = ['bat', 'jelly', 'angler'];
const stand = one => {
  const [, name, sp] = /img\/((\w+)-\d)/.exec(one), [x, w, b] = FEET[name], up = FLOATS.includes(sp);
  return `<i class="ground${up ? ' far' : ''}" style="--x:${one.includes('class="flip"') ? 100 - x : x}%;--w:${w}%;--b:${b}%"></i>${one.replace('<img', `<img style="--b:${up ? 0 : b}%"`)}`;
};
const ahead = (S, u) => `${stand(unitImg(S, u))}${beside(u)}`; // whoever is in front, and what it carries
const STATES = [['burn', 'Burning'], ['weak', 'Weak'], ['crack', 'Cracked'], ['sunder', 'Sundered'], ['rally', 'Emboldened'], ['stun', 'Stunned'], ['dodge', 'Will dodge']];
// Staggered: it is going to lose its move. Off balance: it has lost that already, and still takes half again as much.
const states = u => `${u.rage ? '<span class="bad">Cornered</span>' : ''}${u.st.open ? `<span>${u.st.stun ? 'Staggered' : 'Off balance'}</span>` : ''}${u.st.venom?.length ? '<span>Poisoned</span>' : ''}${STATES.filter(([k]) => u.st[k] && !(k === 'stun' && u.st.open)).map(([, n]) => `<span>${n}</span>`).join('')}`;

const pct = n => Math.round(n * 100);
// How this one fights, for as long as it fights that way.
const TRICK = {
  brace: u => u.st.open ? '' : 'Braced: blows do half', toll: u => `Tolls on three: ${['one', 'two', 'three'][u.beat - 1]}`, tally: u => u.count ? `Count ${u.count}: hits ${pct(u.count * COUNT)}% harder` : 'It starts to count',
  turn: (u, front) => { const el = nextCoat(u, front); return u.beat < 3 ? `Can change in ${4 - u.beat} rounds` : el ? `${ELEMENTS[el].name} after this round` : `Stays ${ELEMENTS[u.el].name} for now`; }, mirror: () => 'Does what you did last',
};
const trick = (u, front) => { const s = u.trick && TRICK[u.trick](u, front); return s ? `<span class="trick">${s}</span>` : ''; };
const poise = u => u.pips ? `<span class="poise" role="img" aria-label="Balance ${u.pip} of ${u.pips}">${Array.from({ length: u.pips }, (_, k) => `<i class="${k < u.pip ? 'on' : ''}"></i>`).join('')}</span>` : '';
export function plate(u, foe, front) {
  return `<div class="row spread" style="gap:6px"><span class="n">${esc(u.name)}</span><span class="n">${u.lv}</span></div><div class="row small" style="gap:6px">${dot(u.el)}<span style="flex:1">${u.el ? ELEMENTS[u.el].name : 'Hunter'}</span>${poise(u)}<span class="hpn">${u.hp}${foe ? '' : `/${u.max}`}</span></div>${bar(u.hp, u.max, hpCol(u.hp / u.max), u.st.shield, u.hold ? '<u class="half"></u>' : '')}<div class="st">${u.crown ? `<span class="bad">${u.crown} crown${u.crown > 1 ? 's' : ''} left</span>` : ''}${u.hold ? '<span>Holds at half health</span>' : ''}${trick(u, front)}${states(u)}</div>`;
}
function intentText(S, B) {
  const e = B.enemy, p = B.party[B.lead];
  if (B.intent === 'none') return ['Silenced: no move', ''];
  if (e.st.stun) return [`${e.st.open ? 'Staggered' : 'Stunned'}: no move`, ''];
  if (S.raid.twist === 'dark') return ['Too dark to see its next move', ''];
  if (B.intent === 'wind') return ['Next: winding up', 'danger'];
  if (B.intent === 'guard') return ['Next: guard, takes 60% less', ''];
  if (B.intent === 'listen') return ['Next: it listens, no move', ''];
  if (B.intent === 'toll') return [`Next: the toll. Guard, or all lose ${pct(TOLL)}%`, 'danger'];
  const m = enemyMove(e, B.intent), n = Math.round(expected(S, e, p, m)), k = matchup(S, m.el, p);
  return [`Next: ${m.name}, about ${n}${k > 1 ? ', strong' : k < 1 ? ', weak' : ''}`, B.intent === 'heavy' || n >= p.hp ? 'danger' : ''];
}
const raidbar = (R, still) => `<div class="raidbar"><div><span class="n">${esc(R.title)}</span><small class="mute">${R.phase === 'battle' || R.phase === 'doors' ? (R.idx >= R.rooms && (R.phase === 'doors' || ['boss', 'sovereign'].includes(R.battle?.enemy.kind)) ? 'Boss' : R.kind === 'final' && R.rooms === 1 ? 'The way in' : `Room ${Math.min(R.rooms, R.idx + (R.phase === 'doors' ? 1 : 0))} of ${R.rooms}`) : ''}</small></div>${!still && (R.phase === 'doors' || R.phase === 'battle') ? btn({ ui: 'sheet', type: 'retreat' }, 'Leave', 'plain') : '<span style="height:44px"></span>'}</div>`;

function bench(S, party, lead, swap) {
  return `<div class="bench">${party.map((u, k) => `<button class="${u.hp > 0 ? '' : 'down'}" aria-label="${esc(u.name)}, ${u.hp} of ${u.max} health" aria-pressed="${k === lead}" data-a='${JSON.stringify(swap(k))}' ${u.hp > 0 && k !== lead ? '' : 'disabled'}>${unitImg(S, u)}${dot(u.el)}${bar(u.hp, u.max, hpCol(u.hp / u.max))}</button>`).join('')}</div>`;
}

export const setOf = R => R.story ? GATES[R.story].set : R.kind === 'final' ? 'final' : SPECIES[R.sp].el;
export function raidView(S) {
  const R = S.raid;
  return `<div class="raid">${place(R.story && R.won && R.phase === 'done' ? 'hall' : setOf(R))}${raidbar(R)}${({ doors, battle, loot, bind, done }[R.phase] || (() => ''))(S, R)}</div>`; // at the throne somebody is always talking
}

// Who is in the fight, how they are, and what the foe does next.
function arena(S, R) {
  const B = R.battle, p = R.party[B.lead], e = B.enemy, [say, cls] = intentText(S, B);
  return `<div class="stage"><div id="foe" class="unit ${e.crown ? 'crown' : e.kind !== 'fight' ? 'big' : ''}${R.twist === 'crown' && e.kind === 'boss' ? ' worn' : ''}" style="--eyes:${EYES[(e.pic || e.sp).split('-')[0]] || 1}">${stand(foeImg(e))}</div>${p.ref === 'hunter' ? '' : `<div id="you" class="unit">${stand(heroImg(S))}</div>`}<div id="lead" class="unit" ${p.hp > 0 ? '' : 'style="visibility:hidden"'}>${ahead(S, p)}</div><div id="foeinfo"><div id="foeplate" class="plate">${plate(e, true, p)}</div><div id="intent" class="${cls}">${say}</div></div><div id="leadplate" class="plate">${plate(p)}</div></div>`;
}
// The same while somebody talks about it.
export const watched = S => `<div class="raid" data-who="fight" aria-hidden="true">${place(setOf(S.raid))}${raidbar(S.raid, true)}${arena(S, S.raid)}</div>`;
function battle(S, R) {
  const B = R.battle, p = R.party[B.lead], e = B.enemy, choose = B.phase === 'replace', out = p.st.stun, who = p.ref === 'hunter' ? 'You are' : `${esc(p.name)} is`, knife = S.hunter.worn.blade, orb = PIECES[p.holds]?.orb && p.holds;
  // Your blade is on every button that hits with it, and what it does is said once, on the plainest of them. What an orb does stands on the Strike of whoever carries it.
  const chip = (id, s) => `<span class="does">${pic(`gear-${id}`)}${s}</span>`, nth = `Hit ${(R.hits || 0) % 3 + 1} of 3`, edge = knife ? chip(knife, knife === 'foil' && p.ref !== 'hunter' ? nth : '') : '', with_ = m => p.ref === 'hunter' && m.power && m.id !== 'strike' && edge ? ` ${edge}` : '', note = m => p.ref === 'hunter' ? (m.id === 'strike' && knife ? chip(knife, knife === 'foil' ? nth : PIECES[knife].short) : '') : orb && m.id === 'strike' ? chip(orb, PIECES[orb].short.replace(/^Strike (.)/, (_, c) => c.toUpperCase())) : '';
  const moves = out ? `<button class="lost" data-a='{"type":"move","id":"strike"}'>Lose this turn<small>${who} stunned. You can still use a skill${R.party.some((u, k) => u.hp > 0 && k !== B.lead) ? ' or swap' : ''}.</small></button>` : movesOf(p).map(m => {
    const n = Math.round(expected(S, p, e, m) * (S.raid.twist === 'dark' ? 1 : held(B, m))), el = elementOf(S, p, e, m), k = matchup(S, el, e), by = note(m), cd = p.cd[m.id], kill = n >= e.hp + e.st.shield && !e.hold;
    return `<button data-a='{"type":"move","id":"${m.id}"}' style="--c:${m.id === 'guard' ? '#8fb4e8' : elColor(m.el)}" class="${m.id !== 'guard' && kill && !cd && !m.locked ? 'go' : ''}" ${m.locked || cd ? 'disabled' : ''}><span class="top"><span class="row" style="gap:6px">${m.id === 'guard' ? icon('shield') : dot(m.el)}${m.name}</span>${m.power && !m.locked && !cd ? `<span>${n}</span>` : ''}</span><small>${m.locked ? 'Evolve to unlock' : cd ? `Ready in ${cd} round${cd > 1 ? 's' : ''}` : m.power && staggers(S, e, m) ? `<span class="good">${by ? '' : 'Strong. '}Staggers it.</span> ${by}${with_(m)}` : `${k > 1 && el === m.el ? '<span class="good">Strong.</span> ' : k < 1 ? '<span class="weak">Weak.</span> ' : ''}${by || m.text}${with_(m)}`}</small></button>`;
  }).join('');
  const blow = k => B.skillUsed ? 0 : Math.round(skillBlow(S, B, k));
  return `${arena(S, R)}
  <div class="log" id="log" aria-live="polite">${choose ? `${esc(p.name)} has fallen. Who steps in?` : e.keeper && B.round === 1 ? `${esc(e.keeper)} sends in ${esc(e.name)}.` : p.ref === 'hunter' && R.party.length > 1 && R.party.some(u => u.ref !== 'hunter' && u.hp > 0) ? 'You are in front. If you fall, the raid ends.' : out ? `${who} stunned, and cannot move this turn.` : `What will ${p.ref === 'hunter' ? 'you' : esc(p.name)} do?`}</div>
  <div class="controls" id="controls">${choose ? '' : `<div class="moves">${moves}</div><div class="skills"><span class="mana"><span class="row" style="gap:4px">${icon('mana')}${B.mana}/${manaMax(S)}</span></span>${S.hunter.skills.map(k => btn({ type: 'cast', id: k }, `${SKILLS[k].name}${blow(k) ? ` <b>${blow(k)}</b>` : ''}`, 'cold', B.skillUsed || B.mana < costOf(S, B, k) || (k === 'rise' && (R.riseUsed || !R.party.some(u => u.hp <= 0))), B.skillUsed ? 'One each round' : `${costOf(S, B, k) ? `${costOf(S, B, k)} mana` : 'Free now'}${cuts(k) && edge ? ` ${edge}` : ''}`).replace('<button', `<button title="${SKILLS[k].text}"`)).join('')}</div>`}${bench(S, R.party, choose ? -1 : B.lead, k => ({ type: 'swap', k }))}</div>`;
}

const DOOR = { spring: ['spring', 'Spring', 'Heal 40%, refill mana', '#58e6c8'], cache: ['cache', 'Cache', 'Gold or insight', '#f0c67a'], rope: ['rope', 'Bell rope', 'One crown tolls. It misses the first.', '#9ab6ff'], bag: ['bag', 'Packed bag', `Everyone heals ${BANDAGE * 100}% when a crown breaks`, '#f0c67a'] };
// What is said at this door. It goes by the place and the day, so it stays the same while you look, and after you have been away.
function atDoor(S, R) {
  const last = R.idx >= R.rooms, one = list => list[(R.i + S.day + (last ? 0 : R.idx)) % list.length], own = R.first ? DOORS.first : DOORS[R.kind];
  if (R.kind === 'final') return last ? DOORS.final.last : DOORS.final.into;
  if (last) return R.story ? GATES[R.story].doors[2] : own ? own[1] : one(DOORS.last[R.sp]);
  if (R.idx) return `${R.story ? GATES[R.story].doors[1] : one(DOORS.on)} Choose one.`;
  return `${R.story ? GATES[R.story].doors[0] : R.twist ? `${TWISTS[R.twist].name}. ${twistText(R.twist, R.way)}` : own ? own[0] : one(DOORS.into[SPECIES[R.sp].el])} ${R.kind === 'field' ? 'Choose one.' : 'Choose a way in.'}`;
}
// What the beast behind it carries, and what that is good for.
const SORT = { gold: ['gold', 'For building'], ess: ['essence', 'For your shadows'], ins: ['insight', 'For research'] };
const carries = (S, p) => !p ? '' : p.k === 'gear' ? `<span class="prize">${pic(`gear-${p.id}`)}<span><b>${PIECES[p.id].name}</b><small>${PIECES[p.id].short}</small>${p.id in S.hunter.found ? '<small class="ice">Better than yours</small>' : ''}</span></span>` : `<span class="prize">${icon(p.k)}<span><b>${haul(S, p.k, p.n)} ${SORT[p.k][0]}</b><small>${SORT[p.k][1]}</small></span></span>`;
function doors(S, R) {
  const boss = R.idx >= R.rooms, e = R.sp, own = boss && R.kind === 'gate' && carried(S, S.map[R.i].gate), gift = !own ? '' : R.story ? '<span class="prize">It carries something nobody else has.</span>' : carries(S, { k: 'gear', ...own });
  const foe = d => `${img(d.sp, formFor(d.lv))}<span>${SPECIES[d.sp].names[formFor(d.lv)]}</span><small class="who">${dot(SPECIES[d.sp].el)}<span>${ELEMENTS[SPECIES[d.sp].el].name}${d.type === 'elite' ? ' elite<i class="more">, tougher</i>' : ''}</span></small>${carries(S, d.prize)}`;
  return `<div class="stage"><div id="lead" class="unit" style="left:50%;translate:-50%;width:min(80cqw,100cqh)">${ahead(S, R.party[R.lead])}</div></div><div class="log">${R.note ? esc(R.note) : atDoor(S, R)}</div>
  <div class="controls"><div class="doors">${boss ? `<button class="gate one" data-a='{"type":"door","k":0}'>${R.kind === 'final' ? img('sovereign', 0, 'final') : R.story ? pic(storyPic(S, R.story)) : img(e, formFor(R.lv))}<span style="text-align:left">Face the boss<small>${R.kind === 'final' ? 'Dusk Sovereign, three crowns' : R.story ? `${GATES[R.story].boss}, level ${R.lv}` : `${SPECIES[e].names[formFor(R.lv)]}, ${ELEMENTS[SPECIES[e].el].name}, level ${R.lv}`}</small></span>${gift}</button>` : R.doors.map((d, k) => `<button style="--c:${DOOR[d.type] ? DOOR[d.type][3] : elColor(SPECIES[d.sp].el)}" data-a='{"type":"door","k":${k}}'>${DOOR[d.type] ? `${icon(DOOR[d.type][0])}<span>${DOOR[d.type][1]}</span><small>${DOOR[d.type][2]}</small>` : foe(d)}</button>`).join('')}</div>${bench(S, R.party, R.lead, k => ({ type: 'front', k }))}<small class="mute center">Tap a portrait to choose who fights first.</small></div>`;
}

// What it was carrying, as large as the beast was. If a shadow holds it out to you, that stands behind it. What is said goes by the place and the day, as at a door.
function found(S, R) {
  const { was } = R.find, one = list => list[(R.i + S.day + R.idx) % list.length];
  return was >= 0 ? DROPS.better(RANKS[was]) : Object.keys(S.hunter.found).length === 1 ? DROPS.first : !R.won ? one(DROPS.beast) : GATES[R.story]?.self ? DROPS.own : !R.bound ? DROPS.gone : R.story ? DROPS.tale : one(DROPS.up);
}
function loot(S, R) {
  const { id, rank } = R.find, sh = R.won && R.bound && S.shadows.find(s => s.id === R.bound);
  return `<div class="stage">${sh ? `<div class="unit giver">${stand(img(sh.sp, sh.form, 'shadow'))}</div>` : ''}<div id="prize" class="find">${pic(`gear-${id}`)}</div></div><div class="log" id="log">${found(S, R)}</div>
  <div class="controls" id="controls">${piece(id, rank, { cls: 'big', dry: true })}${offer(S, id, S.party, { type: 'keep' })}</div>`; // whoever has just got up is one of them already, if there was room
}

const fallen = R => pic(`${R.bind.pic || `${R.bind.sp}-${formFor(R.lv)}`}-fell`);
function bind(S, R) {
  const b = R.bind, names = SPECIES[b.sp].names, was = formFor(R.lv), fell = b.name ? GATES[R.story].boss : names[was], full = !b.name && S.shadows.length >= cap(S), up = b.up, odds = bindChance(S, false), more = bindChance(S, true), pct = p => `${Math.round(p * 100)}%`;
  return `<div class="stage"><div id="prize" class="${up ? 'unit' : 'fell'}">${up ? stand(img(b.sp, b.form, 'shadow')) : fallen(R)}</div></div><div class="log" id="log">${up ? 'It gets up, and looks for a place to stand.' : b.tries === 3 ? b.open ? `${fell} fell off balance, so its shadow is easier to raise.` : `${fell} has fallen. Its shadow is still here.` : 'It stirs, and lies still. Tell it again.'}</div>
  <div class="controls${up ? ' pick' : ''}" id="controls"><div class="row spread"><div><h2>${b.name || names[b.form]}</h2>${b.name ? `<small class="mute">${names[b.form]}</small>` : full && !up ? '<small>Your hall is full. If it gets up, somebody has to make room.</small>' : was > b.form ? '<small class="mute">It rises one form weaker. Evolve it back.</small>' : ''}<div class="row" style="gap:8px;margin-top:4px">${elTag(SPECIES[b.sp].el)}<span class="small">Level ${b.lv}</span><span class="stars">${icon('star').repeat(b.mettle)}</span></div></div>${b.name || up ? '' : `<span class="tries" role="img" aria-label="${b.tries} ${b.tries === 1 ? 'try' : 'tries'} left">${[0, 1, 2].map(k => `<i class="${k < b.tries ? 'on' : ''}"></i>`).join('')}</span>`}</div>
  ${up ? `<p>Who makes room? You can hold ${cap(S)} shadows.</p><div class="room">${S.shadows.filter(sh => !sh.from).sort((x, y) => x.lv - y.lv).map(sh => `<button class="card" style="--c:${elColor(SPECIES[sh.sp].el)}" data-a='{"ui":"sheet","type":"release","id":${sh.id}}'>${shown(sh, S.party.includes(sh.id) ? '<span class="badge">In party</span>' : '')}</button>`).join('')}</div>` : `${btn({ type: 'bind', boost: false }, `Tell it to get up${odds < 1 ? `, ${pct(odds)}` : ''}`, 'cold', false, odds < 1 ? '' : 'It will.')}${more > odds ? btn({ type: 'bind', boost: true }, `Pour in essence first, ${pct(more)}`, '', S.ess < boostCost(S), `${boostCost(S)} of your ${S.ess} essence`) : ''}`}${btn({ ui: 'sheet', type: 'leave' }, up ? `Let ${names[b.form]} go` : 'Let it go')}</div>`;
}

function done(S, R) {
  const sh = R.bound && S.shadows.find(s => s.id === R.bound), L = R.loot, won = R.won;
  const head = R.kind === 'final' ? (won ? 'The last crown breaks' : 'Driven back') : sh ? `${esc(shadowName(sh))} is yours` : won ? 'Gate closed' : R.fled ? 'You slip away' : 'The raid failed';
  return `<div class="stage"><div id="prize" class="unit">${stand(sh ? img(sh.sp, sh.form, 'shadow') : heroImg(S))}${sh ? beside(sh) : ''}</div></div><div class="log">${R.note ? esc(R.note) : sh ? SPECIES[sh.sp].lore : won ? 'The air is still again.' : `You keep ${(R.got || []).length ? 'the gear and half of everything else' : 'half of what you found'}, and everyone recovers.`}</div>
  <div class="controls"><h2>${R.kind === 'siege' || R.kind === 'field' ? (won ? 'Victory' : head) : head}</h2><div class="res"><span class="sun">${icon('gold')}+${L.gold}</span><span class="ice">${icon('ess')}+${L.ess}</span><span>${icon('ins')}+${L.ins}</span></div>${(R.got || []).length ? `<div class="got">${R.got.map(g => `<span>${pic(`gear-${g.id}`)}<b>${PIECES[g.id].name}</b><small>${RANKS[g.rank]}-rank</small></span>`).join('')}</div>` : ''}${R.points ? `<p class="small sun">Nobody else could have closed this one: ${R.points} stat points.</p>` : ''}${R.fresh ? '<p class="small sun">You had never raised this kind before. That is worth a stat point.</p>' : ''}${sh && !S.party.includes(sh.id) ? '<p class="small mute">Your party is full, so it is resting in Shadows.</p>' : ''}${btn({ type: 'finish' }, won && R.kind === 'final' ? 'Step into the light' : 'Back to the map', 'go')}</div>`;
}
export const retreatSheet = S => `<header><h2>Leave the raid?</h2></header><p>You keep ${(S.raid.got || []).length ? 'the gear, and half of everything else so far' : 'half the loot so far'}. ${S.raid.kind !== 'final' ? 'The gate stays open and this raid is spent.' : S.day < LAST_DAY ? 'The gate stays open and this raid is spent. The day ends for raiding.' : 'There is no day left to come back.'}</p><div class="row">${btn({ ui: 'close' }, 'Stay', 'go')}${btn({ type: 'retreat' }, 'Leave', 'gate')}</div>`;

/* ---------- playback ---------- */

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// With less motion nothing moves, but whatever was going to stay as it ends is so at once.
const move = (el, frames, ms, o = {}) => { if (!el) return null; if (calm()) { if (o.fill) Object.assign(el.style, frames.at(-1)); return null; } return el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3, .7, .3, 1)', ...o }); };

// From one screen of a raid to the next the camera moves and nothing jumps: the room, and whoever has just got up, set out from where they were. Call it before the screen changes, and what it returns after.
export function camera() {
  const q = s => document.querySelector(s), room = q('.raid > .place'), top = room?.getBoundingClientRect().top, was = q('#prize .over img')?.getBoundingClientRect(), ms = 520;
  return () => {
    if (q('.scene')) return; const here = q('.raid > .place'), by = room && here?.src === room.src ? top - here.getBoundingClientRect().top : 0, one = was && q('#prize.unit, .giver');
    if (Math.abs(by) > 1) move(here, [{ translate: `0px ${by}px` }, { translate: '0px 0px' }], ms);
    if (!one) return; const box = one.getBoundingClientRect(), it = one.querySelector('img').getBoundingClientRect(), k = was.width / it.width, at = { transformOrigin: '0 0' };
    move(one, [{ ...at, scale: k, translate: `${was.x - box.x + (k - 1) * box.width / 2 - k * (it.x - box.x)}px ${was.y - box.y - k * (it.y - box.y)}px` }, { ...at, scale: 1, translate: '0px 0px' }], ms); // it is centred by its own transform, which comes after these
  };
}
export function flash(color, ms = 420) {
  if (calm()) return;
  const d = document.createElement('div'); d.className = 'flash'; d.style.setProperty('--c', color); document.getElementById('app').append(d);
  d.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => d.remove();
}
function slash(on, color, big) {
  if (!on || calm()) return;
  const d = document.createElement('div'), turn = `rotate(${-24 - Math.random() * 28}deg)`; d.className = 'slash'; d.style.setProperty('--c', color); on.append(d);
  d.animate([{ transform: `${turn} scaleX(0)`, opacity: 1 }, { transform: `${turn} scale(${big ? 1.25 : 1}, ${big ? 1.7 : 1})`, opacity: 1, offset: 0.4 }, { transform: `${turn} scale(1.3, .15)`, opacity: 0 }], { duration: big ? 380 : 280, easing: 'ease-out' }).onfinish = () => d.remove();
}

// Something was left behind. The room goes dark, and it glints where the beast went down. What it is stands on the page that comes after.
async function glint(S, wait) {
  const st = document.querySelector('.stage'), log = document.getElementById('log'); if (!st || !log) return;
  for (const e of document.querySelectorAll('.raid > .place, #lead, #you, #prize')) move(e, [{ filter: 'none' }, { filter: 'brightness(.3)' }], 420, { fill: 'forwards' });
  for (const e of document.querySelectorAll('#foeinfo, #leadplate, #controls')) move(e, [{ opacity: 1 }, { opacity: 0 }], 300, { fill: 'forwards' });
  st.insertAdjacentHTML('beforeend', `<i class="glint${document.getElementById('foe') ? ' far' : ''}"></i>`); log.textContent = found(S, S.raid); sound('find');
  move(st.lastElementChild, [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.5) rotate(10deg)', offset: 0.35 }, { transform: 'scale(.8) rotate(30deg)', offset: 0.7 }, { transform: 'scale(1.1) rotate(45deg)' }], 900, { fill: 'forwards' });
  await wait(950); sound('rise');
}
// Plays events over the screen as it was before the action. `was` is a copy of the raid from then.
export async function play(S, was, ev, wait) {
  const $ = id => document.getElementById(id);
  if (was.phase === 'bind') {
    const b = ev.find(e => e.t === 'bind'), z = $('prize');
    if (!b || !z) return;
    $('controls')?.classList.add('busy');
    // Light wells up under the body and the body goes black. If the call works, its shadow climbs out of the light and stands.
    const body = z.firstElementChild, lit = { filter: 'none' }, black = { filter: 'brightness(.1) saturate(.3)' }; z.insertAdjacentHTML('afterbegin', '<i class="pool"></i>'); const pool = z.firstElementChild;
    move(body, [lit, black], 760, { fill: 'forwards', easing: 'ease-in' }); move(pool, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], 860, { fill: 'forwards' });
    $('log').textContent = 'You tell it to get up.'; sound('call');
    await wait(900);
    if (!b.ok) { sound('slip'); move(pool, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.4, .1)', opacity: 0 }], 420, { fill: 'forwards' }); if (b.left) move(body, [black, lit], 420, { fill: 'forwards' }); move(z, [{ transform: 'translateX(-50%)' }, { transform: 'translateX(-53%)' }, { transform: 'translateX(-47%)' }, { transform: 'translateX(-50%)' }], 260); $('log').textContent = b.left ? 'It stirs, and lies still.' : 'It is gone.'; if (!b.left) move(body, [{ opacity: 1 }, { opacity: 0 }], 700, { fill: 'forwards' }); await wait(b.left ? 460 : 950); if (S.raid?.phase === 'loot') await glint(S, wait); return; }
    z.insertAdjacentHTML('beforeend', `<div class="over"><div class="unit">${stand(img(was.bind.sp, was.bind.form, 'shadow'))}</div></div>`);
    const risen = z.lastElementChild.querySelector('img'); await Promise.race([risen.decode?.().catch(() => {}), wait(1500)]); // a slow picture never holds up the game
    $('log').textContent = 'It gets up.'; sound('rise');
    flash('#2f7dff', 700);
    move(body, [{ opacity: 1 }, { opacity: 0 }], 700, { delay: 500, fill: 'forwards' }); move(pool, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], 1500, { fill: 'forwards' });
    move(risen, [{ filter: 'brightness(6)', transform: 'translateY(92%)' }, { filter: 'brightness(2.6)', transform: 'translateY(14%)', offset: 0.55 }, { filter: 'brightness(1)', transform: 'none' }], 1300, { easing: 'cubic-bezier(.2, .6, .3, 1)' });
    await wait(1650); if (S.raid?.phase === 'loot') await glint(S, wait);
    return;
  }
  if (was.phase !== 'battle') return;
  const B = was.battle; B.party = was.party;
  const log = s => { const l = $('log'); if (l) l.textContent = s; };
  const paint = e => {
    if (e.lead == null) return;
    const u = B.party[e.lead];
    if (e.lead !== B.lead) { B.lead = e.lead; const l = $('lead'); if (l) { l.innerHTML = ahead(S, u); l.style.visibility = ''; } const y = $('you'); if (y) y.style.visibility = u.ref === 'hunter' ? 'hidden' : ''; }
    u.hp = e.php; u.st.shield = e.pshield; B.enemy.hp = e.ehp; B.enemy.st.shield = e.eshield; if (e.pip != null) { B.enemy.pip = e.pip; B.enemy.st.open = e.open; B.enemy.st.stun = e.stun; }
    if ($('foeplate')) { $('foeplate').innerHTML = plate(B.enemy, true, u); $('leadplate').innerHTML = plate(u); }
  };
  const float = (side, text, cls = '', by = []) => {
    const s = $(side === 'p' ? 'foe' : 'lead'), st = document.querySelector('.stage');
    if (!s || !st) return;
    const a = s.getBoundingClientRect(), b = st.getBoundingClientRect(), d = document.createElement('div');
    d.className = `float ${cls}`; d.textContent = text; if (by.length) d.insertAdjacentHTML('beforeend', by.slice(0, 2).map(id => pic(`gear-${id}`)).join('')); // the thing that did it, beside what it did
    d.style.left = `${a.left - b.left + a.width * (0.3 + Math.random() * 0.2)}px`; d.style.top = `${a.top - b.top + a.height * 0.15 + (/word|open/.test(cls) ? 48 : 0)}px`; // a word goes under the number of the blow
    st.append(d);
    const an = move(d, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'translateY(-14px)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-34px)', opacity: 0 }], 900, { easing: 'ease-out' });
    if (an) an.onfinish = () => d.remove(); else setTimeout(() => d.remove(), 700);
  };
  $('intent')?.remove();
  const who = side => side === 'p' ? (B.party[B.lead].ref === 'hunter' ? 'You use' : `${B.party[B.lead].name} uses`) : `${B.enemy.name} uses`;
  for (const e of ev) {
    if (e.t === 'use') {
      log(`${who(e.side)} ${e.move}`); if (e.id === 'guard') sound('guard');
      if (e.id !== 'guard') move($(e.side === 'p' ? 'lead' : 'foe'), [{ transform: 'none' }, { transform: e.side === 'p' ? 'translate(22%,-10%)' : 'translate(-22%,10%)' }, { transform: 'none' }], 300);
      await wait(e.id === 'guard' ? 320 : 170);
    } else if (e.t === 'hit') {
      paint(e);
      const tgt = $(e.side === 'p' ? 'foe' : 'lead');
      float(e.side, e.n, e.crit ? 'crit' : e.side === 'e' ? 'hurt' : '', e.by); sound(e.side === 'e' ? 'hurt' : e.crit || e.eff > 0 ? 'strong' : e.eff < 0 ? 'weak' : 'hit');
      if (e.eff > 0) log('Strong hit!'); else if (e.eff < 0) log('It barely scratches.');
      slash(tgt, elColor((e.side === 'p' ? B.party[B.lead] : B.enemy).el), e.crit || e.eff > 0);
      move(tgt?.querySelector('img'), [{ filter: 'brightness(3.5) saturate(.3)' }, { filter: 'none' }], 260);
      move(tgt, [{ transform: 'none' }, { transform: `translateX(${e.side === 'p' ? 5 : -5}%)` }, { transform: 'none' }], 240);
      if (e.crit || e.side === 'e') move(document.querySelector('.stage'), [{ transform: 'none' }, { transform: 'translate(-6px, 4px)' }, { transform: 'translate(5px, -3px)' }, { transform: 'translate(-2px, 2px)' }, { transform: 'none' }], 240);
      await wait(e.eff ? 430 : 330);
    } else if (e.t === 'prize') { log(`It was carrying ${e.n} ${SORT[e.k][0]}.`); sound('coin'); await wait(620); }
    else if (e.t === 'miss') { paint(e); float(e.side, 'Dodged', 'word'); sound('miss'); await wait(340); }
    else if (e.t === 'heal') { paint(e); float(e.side === 'p' ? 'e' : 'p', `+${e.n}`, 'heal', e.by); sound('heal'); await wait(300); }
    else if (e.t === 'burn') { paint(e); log('The fire keeps burning.'); float(e.side === 'e' ? 'p' : 'e', e.n); await wait(330); }
    else if (e.t === 'poison') { paint(e); log((e.side === 'e' ? e.ehp : e.php) > 0 ? 'The poison works.' : 'The poison finishes it.'); float(e.side === 'e' ? 'p' : 'e', e.n, 'venom', e.by); await wait(360); }
    else if (e.t === 'mana') { log('More mana.'); float('e', '+1 mana', 'word', e.by); await wait(260); }
    else if (e.t === 'again') { log(`${e.name} is ready again.`); float('e', 'Ready again', 'word', e.by); await wait(300); }
    else if (e.t === 'status') { paint(e); float(e.side === 'e' ? 'p' : 'e', e.s, 'word', e.by); await wait(300); }
    else if (e.t === 'skill') { log(`You use ${e.name}`); sound('skill'); move($('you') || $('lead'), [{ transform: 'none' }, { transform: 'translate(30%,-20%)' }, { transform: 'none' }], 260); await wait(230); }
    else if (e.t === 'text' || e.t === 'wind') { log(e.s); paint(e); if (e.by) float('e', '', 'word', e.by); sound('warn'); await wait(560); }
    else if (e.t === 'hold') { paint(e); log('The crown holds.'); float('p', 'Holds', 'word'); sound('guard'); flash('#8a35ff', 360); await wait(420); }
    else if (e.t === 'poise') { paint(e); log(`${B.enemy.name} sways.`); sound('crack'); move($('foe'), [{ transform: 'none' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'none' }], 300); await wait(320); }
    else if (e.t === 'stagger') { // the moment the fight turns
      paint(e); log(`${e.name} staggers. Everything lands half again as hard.`); float('p', 'Staggered', 'open'); sound('stagger'); flash('#f0b04a', 520);
      move(document.querySelector('.stage'), [{ transform: 'none' }, { transform: 'translate(-9px, 6px)' }, { transform: 'translate(8px, -5px)' }, { transform: 'translate(-4px, 3px)' }, { transform: 'none' }], 380);
      move($('foe'), [{ transform: 'none', filter: 'brightness(3)' }, { transform: 'rotate(7deg) translateY(4%)', filter: 'brightness(1.4)', offset: 0.35 }, { transform: 'none', filter: 'none' }], 760); await wait(900);
    } else if (e.t === 'toll') { log(e.still ? 'You raise a hand, and the toll stops at you.' : 'It tolls. All of you feel it.'); sound(e.still ? 'guard' : 'bell'); if (!e.still) { flash('#9ab6ff', 700); move(document.querySelector('.stage'), [{ transform: 'none' }, { transform: 'scale(1.02)' }, { transform: 'none' }], 700); } await wait(e.still ? 420 : 560); }
    else if (e.t === 'turn') { B.enemy = e.enemy; const f = $('foe'); if (f) { f.innerHTML = stand(foeImg(e.enemy)); $('foeplate').innerHTML = plate(e.enemy, true, B.party[B.lead]); move(f, [{ filter: 'brightness(5)', transform: 'scaleX(.2)' }, { filter: 'none', transform: 'none' }], 520); } log(`${e.enemy.name} is ${ELEMENTS[e.enemy.el].name} now.`); sound('rise'); flash(elColor(e.enemy.el), 480); await wait(760); }
    else if (e.t === 'enter') { paint(e); log(B.party[B.lead].ref === 'hunter' ? 'You step in' : `${B.party[B.lead].name} steps in`); move($('lead'), [{ transform: 'translateX(-60%)' }, { transform: 'none' }], 240); await wait(320); }
    else if (e.t === 'down') {
      const el = $(e.side === 'e' ? 'foe' : 'lead');
      log(e.name === 'You' ? 'You fall' : `${e.name} falls`); sound('fall');
      move(el, [{ filter: 'brightness(1)', transform: 'none', opacity: 1 }, { filter: 'brightness(.05)', transform: 'none', opacity: 1, offset: 0.5 }, { filter: 'brightness(0)', transform: 'translateY(9%) scale(.96)', opacity: 0 }], 620, { fill: 'forwards' }); await wait(700);
    } else if (e.t === 'next') { B.enemy = e.enemy; const f = $('foe'); if (f) { f.getAnimations().forEach(a => a.cancel()); f.innerHTML = stand(foeImg(e.enemy)); f.className = `unit ${e.enemy.crown ? 'crown' : e.enemy.kind !== 'fight' ? 'big' : ''}`; $('foeplate').innerHTML = plate(e.enemy, true, B.party[B.lead]); move(f, [{ opacity: 0, filter: 'brightness(0)' }, { opacity: 1, filter: 'brightness(1)' }], 520); if (e.enemy.crown) { flash(elColor(e.enemy.el), 600); sound('gate'); } } log(e.enemy.crown ? 'A crown breaks. It stands up again, changed.' : S.raid?.twist === 'twins' ? 'Its twin steps over the body.' : `${e.enemy.name} appears`); await wait(800); }
  }
  if (S.raid?.phase === 'loot') await glint(S, wait);
}
