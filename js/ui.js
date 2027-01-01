// Home screens: map, shadows, hunter, research, guilds and the sheets that slide over them. Everything returns HTML text.
import { SPECIES, ELEMENTS, SKILLS, STATS, TERRAIN, BUILDINGS, TECH, GUILDS, QUESTS, LEVELS, RANKS, GEAR, PIECES, WORN, GIFT, SKILL_PRICE, TWISTS, CROWN, twistText, TEMPER_COST, EVOLVE_LEVEL, FINAL_DAY, LAST_DAY, WHEEL, gearCost, absorbCost, beatenBy, beats, rankOf, does, the, oneOfAKind } from './data.js';
import { EVENTS, optionsOf, describe, possible } from './events.js';
import { soundOn } from './sound.js';
import * as W from './world.js';
import { cap, muster, sovereignLevel, heroForm, storyPic, list } from './raid.js';
import { hunterStats, shadowStats, shadowName, kindName, shadowUnit, movesOf, xpNeed, manaMax, critChance, rankNow, gearUp } from './battle.js';
import { techCost, techOpen, studyCost, evolveLevel, evolveCost, trainCost, releaseGain, skillDue, passedOver, skillCost, guardOf, putOn, questsDone, score, encodeSave } from './game.js';
import { icon } from './icons.js';
import { ownerColor } from './map.js';
import { ENDINGS, WHO, GATES } from './script.js';
import { recap, journal, met, nameOf, roleOf } from './story.js';
import { nameField } from './sceneui.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Every picture is a file: creature, form (0 to 2), and look (wild, shadow, or a sovereign's element). They face left; flip turns them right.
export const src = (key, form, look = 'wild') => `img/${key}-${form}-${look}.webp`;
export const img = (key, form, look = 'wild', flip = false) => `<img${flip ? ' class="flip"' : ''} src="${src(key, form, look)}" alt="" draggable="false">`;
export const pic = (name, flip = false) => `<img${flip ? ' class="flip"' : ''} src="img/${name}.webp" alt="" draggable="false">`; // one that has a name of its own
export const place = (name, cls = '') => `<img class="place ${cls}" src="img/${name === 'title' ? 'title' : `place-${name}`}.webp" alt="" draggable="false">`;
export const elColor = el => el ? ELEMENTS[el].color : '#b9c8e2';
export const shImg = sh => img(sh.sp, sh.form, 'shadow', true);
export const heroImg = S => img('hunter', heroForm(S), S.hunter.worn.blade ? `wild-${S.hunter.worn.blade}` : 'wild', true); // with the blade you use
export const face = (S, who) => who === 'shade' ? pic(`who-shade-${heroForm(S)}`, true) : pic(`who-${WHO[who].pic}`); // your shadow stands on your side
// data-a holds the action; anything with "ui" only changes the screen.
export const btn = (a, label, cls = '', off = false, small = '') => `<button class="${cls}" data-a='${JSON.stringify(a)}' ${off ? 'disabled' : ''}>${label}${small ? `<small>${small}</small>` : ''}</button>`;
export const dot = el => `<span class="el" style="color:${elColor(el)}">${icon(el || 'none')}</span>`;
export const elTag = el => `<span class="tag">${dot(el)}${ELEMENTS[el].name}</span>`;
export const bar = (v, max, col = 'var(--ice)', shield = 0, more = '') => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%;--c:${col}"></i>${shield ? `<b style="width:${Math.min(100, shield / max * 100)}%"></b>` : ''}${more}</div>`;
export const hpCol = k => k > 0.5 ? '#3fc98c' : k > 0.22 ? '#f0a840' : '#ff4152';
const stars = n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${icon('star').repeat(n)}</span>`;
// Something that beasts carry: what sort of thing it is, how good, and what it does. big: its picture stands somewhere else, by itself.
const PLUS = { blade: 'attack', coat: 'health', banner: 'shadow attack' };
export const sortOf = (id, rank) => { const { slot, only } = PIECES[id]; return slot === 'held' ? `For a shadow, ${RANKS[rank]}-rank` : `${GEAR[slot].name}, ${RANKS[rank]}-rank${only ? '' : `, +${WORN[slot] * (rank + 1)}% ${PLUS[slot]}`}`; };
export const piece = (id, rank, { title = PIECES[id].name, dry = false, more = '', cls = '' } = {}) => `<div class="piece ${cls}">${cls === 'big' ? '' : pic(`gear-${id}`)}<div><h3>${title}</h3><small class="sun">${sortOf(id, rank)}</small><p>${does(id, rank)}</p>${dry ? `<p class="dry">${PIECES[id].dry}</p>` : ''}${more}</div></div>`;
// What a shadow carries floats beside it, wherever you see the two of them.
export const beside = sh => PIECES[sh.holds] ? `<span class="thing">${pic(`gear-${sh.holds}`)}</span>` : '';
// On a narrow card a long name folds where its two words meet. One that you gave stays as you wrote it.
const fold = s => s.replace(/^(Bramble|Mountain|Thunder|Hedge|Thorn|Storm|Root|Burr|Lamp|Beacon|Quarry|Cairn)(?=[a-z]{3})/, '$1\u00ad'), called = sh => `<span class="n">${sh.name ? esc(sh.name) : fold(kindName(sh))}</span>`;
// Somebody who could carry something, with what it carries now.
const hands = (sh, a) => `<button class="card" style="--c:${elColor(SPECIES[sh.sp].el)}" data-a='${JSON.stringify(a)}'>${shImg(sh)}${beside(sh)}${called(sh)}<small class="mute">${sh.holds ? PIECES[sh.holds].name : 'Carries nothing'}</small></button>`;
// What you can do with something that has just turned up: use it, hand it to one of those who are there, or keep it for later.
export function offer(S, id, there, keep) {
  const { slot } = PIECES[id], now = S.hunter.worn[slot], later = btn(keep, 'Keep it for later', '', false, slot === 'held' ? 'Give it to anyone, under Shadows' : ''), use = btn({ type: 'wear', id }, 'Use it', 'go', false, now ? 'You keep both' : '');
  if (now === id || S.shadows.some(s => s.holds === id)) return btn(keep, 'Go on', 'go');
  if (slot === 'held') { const all = there.map(k => S.shadows.find(s => s.id === k)).filter(Boolean); return `${all.length ? `<h3>Who gets it?</h3><div class="hands">${all.map(sh => hands(sh, { type: 'give', ...(keep.type === 'keep' ? {} : { id }), to: sh.id })).join('')}</div>` : '<p class="small">None of your shadows is here to take it.</p>'}${later}`; }
  return now ? `<div class="now">${piece(now, rankNow(S, now), { title: `You're using ${the(now)}` })}</div><div class="row">${use}${later}</div>` : use;
}
const kv = o => `<div class="kv">${Object.entries(o).map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join('')}</div>`;
const plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;

/* ---------- advice ---------- */

const idle = (S, sh) => !S.party.includes(sh.id) && !guardOf(S, sh) && !W.awayAt(S, sh);
// A place where you wear nothing although you have something for it.
const bare = S => S.waiting ? null : Object.keys(GEAR).find(k => !S.hunter.worn[k] && Object.keys(S.hunter.found).some(id => PIECES[id].slot === k));
// Something for a shadow that nobody has, while somebody in the party carries nothing.
const spare = S => S.waiting || inParty(S).every(s => s.holds) ? null : Object.keys(S.hunter.found).find(id => PIECES[id].slot === 'held' && !S.shadows.some(s => s.holds === id));
const learned = S => Object.keys(TECH).every(k => S.tech.done.includes(k)), canStudy = S => learned(S) && S.tech.bank >= studyCost(S.hunter.read || 0);
export function advice(S) {
  const land = W.owned(S);
  if (!S.shadows.length) return 'Tap a gate beside your hall and raid it. Its boss becomes your first shadow.';
  if (S.hunter.points) return `You have ${plural(S.hunter.points, 'stat point')} to spend. Open Hunter.`;
  if (skillDue(S)) return 'You reached a new rank. Choose a skill in Hunter.';
  if (bare(S)) return `You have a ${bare(S)} and don't use it. Open Hunter.`;
  if (spare(S)) return `Nobody carries the ${PIECES[spare(S)].name}. Open Shadows and hand it to somebody.`;
  if (!S.tech.cur && Object.keys(TECH).some(k => techOpen(S, k))) return 'Nothing is being researched. Open Research and choose.';
  if (canStudy(S)) return 'You have enough insight for a stat point. Open Research.';
  if (S.finale) return `The Last Gate is open at ${esc(S.map[S.finale.tile].name)}. Beat it by day ${LAST_DAY}.`;
  const plan = S.rivals.find(r => r.plan);
  if (plan) return `${GUILDS[plan.key].name} is marching on ${esc(S.map[plan.plan.i].name)}. Post a guard or meet them in the field.`;
  const gate = land.find(t => t.gate && t.gate.days <= 2);
  if (gate) return `The gate at ${esc(gate.name)} bursts in ${plural(gate.gate.days, 'day')}.`;
  const worn = S.raids && S.map.find(t => t.gate?.twist === 'crown' && W.canReach(S, t));
  if (worn) return `The gate at ${esc(worn.name)} is crowned. Take the splinter out of it, and the Dusk Sovereign weakens.`;
  if (land.length < 3 && S.map.some(t => t.owner === -1 && t.land && !t.gate && W.touches(S, t) && S.gold >= W.claimCost(S, t))) return 'You can afford more land. Tap a region next to yours and claim it.';
  if (S.shadows.some(sh => sh.form < 2 && sh.lv >= evolveLevel(S, sh) && S.ess >= evolveCost(S, sh))) return 'One of your shadows can evolve. Open Shadows.';
  if (S.day > 2 && Object.values(S.hunter.gear).every(n => !n) && S.gold >= gearCost(0)) return 'The smith can improve your gear for gold. Open Hunter and tap a piece.';
  if (passedOver(S).length && skillCost(S) === SKILL_PRICE[0] && S.gold >= SKILL_PRICE[0]) return 'You can afford a skill that you passed over. Open Hunter.'; // once: whoever does not want it is not asked again
  if (!S.raids && S.shadows.some(s => idle(S, s)) && S.map.some(t => t.gate && !t.gate.sent?.length && t.gate.twist !== 'crown' && W.canReach(S, t))) return 'Out of raids, but not of shadows. Tap a gate and send the ones who are resting.';
  if (!S.raids) return 'You are out of raids today. End the day to rest.';
  return null;
}
export const badges = S => ({
  shadows: !!spare(S) || S.shadows.some(sh => sh.form < 2 && sh.lv >= evolveLevel(S, sh) && S.ess >= evolveCost(S, sh)) || (S.party.length < Math.min(3, S.shadows.filter(s => !guardOf(S, s)).length)),
  hunter: S.hunter.points > 0 || !!skillDue(S) || !!bare(S), tech: canStudy(S) || (!S.tech.cur && Object.keys(TECH).some(k => techOpen(S, k))),
  guilds: S.rivals.some(r => (r.stance === 'peace' && r.rel >= 30) || (r.stance === 'pact' && r.rel >= 65)),
});

/* ---------- frame ---------- */

// How long you have. The top of the map says it, and the title screen when you come back.
const STORY = S => S.over ? 'Your story' : 'The story so far';
export const clock = S => S.day < FINAL_DAY ? `Last Gate in ${plural(FINAL_DAY - S.day, 'day')}` : `Last Gate: ${S.day < LAST_DAY ? plural(LAST_DAY - S.day, 'more day') : 'last day'}`;
const timeLeft = S => S.day < FINAL_DAY ? `The Last Gate opens in ${plural(FINAL_DAY - S.day, 'day')}.` : `${S.day < LAST_DAY ? plural(LAST_DAY - S.day, 'more day') : 'Last day'} to close the Last Gate.`;
// A number with its picture. The name and "a day" are there for people who listen to the screen.
const sum = (pic, name, n, inc, cls = '') => `<span class="${cls}">${icon(pic)}<span class="sr">${name} </span>${n}${inc == null ? '' : `<small>+${inc}<span class="sr"> a day</span></small>`}</span>`;
export function hud(S, env = {}) {
  const inc = W.income(S), max = Math.max(S.raids, W.raidsADay(S));
  return `<header class="hud"><div class="row spread"><span class="day">Day ${S.day}</span>${env.unsaved ? btn({ ui: 'sheet', type: 'menu' }, 'Not saving. Open the menu.', 'plain clock bad') : btn({ ui: 'sheet', type: 'last' }, clock(S), `plain clock ${S.finale ? 'bad' : ''}`)}${btn({ ui: 'sheet', type: 'menu' }, icon('menu'), 'plain').replace('<button', '<button aria-label="Menu"')}</div>
  <div class="res">${sum('gold', 'Gold', S.gold, inc.gold, 'sun')}${sum('ess', 'Essence', S.ess, inc.ess, 'ice')}${sum('ins', 'Insight', S.tech.bank, inc.ins)}${sum('dread', 'Dread', S.dread, null, 'bad')}<span role="img" aria-label="${plural(S.raids, 'raid')} left today">${icon('raid')}<span class="pips">${Array.from({ length: max }, (_, k) => `<i class="${k < S.raids ? 'on' : ''}"></i>`).join('')}</span></span></div></header>`;
}
export function nav(S, tab) {
  const b = badges(S);
  return `<nav>${[['map', 'Map'], ['shadows', 'Shadows'], ['hunter', 'Hunter'], ['tech', 'Research'], ['guilds', 'Guilds']].map(([k, n]) => `<button data-a='{"ui":"tab","to":"${k}"}' aria-current="${tab === k}">${icon(k)}${n}${b[k] ? '<em></em>' : ''}</button>`).join('')}</nav>`;
}

/* ---------- map panel ---------- */

// The words follow thousands of measured raids: Easy is won 99 times in 100, Even over 90, Hard over 70, Deadly less.
// Somebody in the party who beats the element there is worth two levels. Two who are weak to it, and nobody who beats it, cost one.
const elOf = sh => SPECIES[sh.sp].el, inParty = S => S.party.map(id => S.shadows.find(s => s.id === id));
function danger(S, lv, twist, el) {
  const team = inParty(S), mine = [S.hunter.lv, ...team.map(s => s.lv)], avg = mine.reduce((a, b) => a + b, 0) / mine.length - (mine.length < 3 ? 1.5 : 0);
  const help = !el ? 0 : team.some(s => elOf(s) === beatenBy(el)) ? 2 : team.filter(s => elOf(s) === beats(el)).length > 1 ? -1 : 0;
  const d = Math.round(avg - lv) + help + LEVELS[S.level].edge - (TWISTS[twist]?.risk || 0);
  return d >= 2 ? ['Easy', 'ice'] : d >= 0 ? ['Even fight', 'ice'] : d >= -2 ? ['Hard', 'sun'] : ['Deadly', 'bad'];
}
export function panel(S, sel) {
  const end = btn({ type: 'endDay' }, 'End day', S.raids ? '' : 'go');
  const t = sel != null ? S.map[sel] : null;
  if (!t || !t.land) {
    const tip = advice(S), tale = S.map.find(t => t.gate?.story), two = tale && S.event, wait = [tale && btn({ ui: 'find', i: tale.i }, GATES[tale.gate.story].name, 'tale', false, `${two ? 'At' : 'The story waits at'} ${esc(tale.name)}`), S.event && btn({ ui: 'sheet', type: 'event' }, EVENTS[S.event.id].name, 'cold', false, two ? 'Answer today' : 'Waiting for your answer today')].filter(Boolean);
    return `<section class="panel"><div class="body">${wait.length ? `<div class="row wait ${two ? 'two' : ''}">${wait.join('')}</div>` : tip ? `<p class="tip">${tip}</p>` : ''}<div class="row spread"><h3>Daily orders</h3><small class="${S.quests.paid ? 'ice' : 'mute'}">${S.quests.paid ? 'Complete' : 'All three pay a stat point'}</small></div><div class="orders">${S.quests.list.map(q => { const n = QUESTS[q.id].n, k = Math.min(q.n, n); return `<div class="${k >= n ? 'ice' : ''}">${bar(k, n)}<b>${k >= n ? 'Done' : `${k} of ${n}`}</b><small>${QUESTS[q.id].text}</small></div>`; }).join('')}</div></div><div class="foot">${end}</div><div class="sr">${S.map.filter(t => t.land && !t.gate?.story && (t.gate ? W.canReach(S, t) : t.owner === 0 || (t.owner === -1 && W.touches(S, t)))).map(t => btn({ ui: 'find', i: t.i }, `${esc(t.name)}, ${t.gate ? `gate, level ${t.gate.lv}` : t.owner === 0 ? 'yours' : 'free to claim'}`)).join('')}</div></section>`; // the last part is the map, for whoever has the screen read to them
  }
  const mine = t.owner === 0, r = W.rivalOf(S, t.owner), g = t.gate, last = S.finale?.tile === t.i, plan = S.rivals.find(r => r.plan?.i === t.i), y = W.yieldOf(S, t), guard = S.shadows.find(s => s.id === t.guard);
  const gives = [y.gold && `${y.gold} gold`, y.ess && `${y.ess} essence`, y.ins && `${y.ins} insight`].filter(Boolean).join(', ');
  let h = last || g?.story ? `<h2 class="far">${last ? 'The Last Gate' : GATES[g.story].name}</h2>` : `<div class="row spread"><h2>${esc(t.name)}</h2>${g ? `<span class="tag ${g.days <= 2 ? 'bad' : 'mute'}">${RANKS[g.rank]}-rank, bursts in ${plural(g.days, 'day')}</span>` : `<span class="tag" style="color:${ownerColor(S, t.owner) || 'var(--mute)'}">${mine ? 'Yours' : r ? GUILDS[r.key].name : t.ruin ? 'Wrecked' : 'Wild'}</span>`}</div>`;
  const acts = [];
  if (last) {
    h += `<div class="foe">${img('sovereign', 0, 'final')}<div><h3>Dusk Sovereign, level ${sovereignLevel(S)}</h3><p class="small ${S.day >= LAST_DAY ? 'bad">This is the last day. If you lose here, it is over.' : S.story.done.includes('mirror-shut') ? 'mute">Losing ends the day but not the campaign.' : `sun">Not everybody has finished talking to you. This gate stays open until day ${LAST_DAY}.`}</p></div></div>`;
    acts.push(btn({ ui: 'sheet', type: 'last' }, 'Go up to it', 'gate'));
  } else if (g?.story) {
    const G = GATES[g.story], [word, cls] = danger(S, g.lv, null, G.self || G.trick === 'turn' ? null : SPECIES[g.sp].el);
    h += `<div class="foe">${pic(storyPic(S, g.story), !!G.self)}<div><h3>${G.boss}</h3><div class="row wrap" style="gap:4px 8px;margin:4px 0">${G.self ? '<span class="small">No element</span>' : elTag(SPECIES[g.sp].el)}<b class="small ${cls}">${word}</b><span class="small mute">Level ${g.lv}, ${RANKS[g.rank]}-rank</span></div><p class="small mute">${g.worn ? `Still hurt, it starts at ${100 - g.worn}% health.` : `It waits for you until day ${LAST_DAY}.`}${W.carried(S, g) ? ' What it carries, nobody else has.' : ''}</p></div></div>`;
    acts.push(btn({ type: 'gate', i: t.i }, S.raids ? 'Go in' : 'No raids left', 'gate', !S.raids));
  } else if (g) {
    const s = SPECIES[g.sp], [word, cls] = g.first ? ['Faint', 'ice'] : danger(S, g.lv, g.twist, s.el), can = W.canReach(S, t), good = beatenBy(s.el), helps = all => all.filter(sh => elOf(sh) === good).sort((a, b) => b.lv - a.lv)[0], by = helps(inParty(S)), rests = by ? null : helps(S.shadows.filter(sh => idle(S, sh)));
    const crown = g.twist === 'crown', w = mine && W.worth(S, t), yard = t.b?.type === 'yard', own = W.carried(S, g), gift = own && `Carries the <b class="sun">${PIECES[own.id].name}</b>`, beat = `${ELEMENTS[good].name} beats it.`, who = by || rests ? `${esc(shadowName(by || rests))} is ${by ? 'with you' : 'resting'}.` : '';
    const cost = w && [['gold', 'gold'], ['ess', 'essence'], ['ins', 'insight']].filter(([k]) => w[k]).map(([k, n]) => [w[k], n]), halt = yard ? 'Nobody trains here.' : '', less = !cost?.length ? halt : `${cost.map(([n, k]) => `−${n} ${k}`).join(', ')} a day${yard ? ', no training' : ''}.`;
    // There is room for five lines, so the more there is to say, the shorter it is said.
    const p = s => `<p class="small">${s}</p>`, twist = g.twist && p(`<b class="violet">${TWISTS[g.twist].name}.</b> ${twistText(g.twist, g.way)}`), toll = cost && p(`<span class="bad">${[cost.length && `It costs you ${list(cost.map(([n, k]) => `${n} ${k}`))} a day.`, halt].filter(Boolean).join(' ')}</span>`);
    const facts = twist && cost ? [p(`${own ? `${gift.replace('Carries', 'Has')}.` : beat} <span class="bad">${less}</span>`), twist] : twist || cost ? [p(`${beat} ${own ? `${gift}.` : who}`), twist || toll] : [p(`${beat} ${who}`), own && p(`${gift}, ${own.id in S.hunter.found ? 'better than yours' : PIECES[own.id].slot === 'held' ? 'for a shadow' : `a new ${PIECES[own.id].slot}`}.`)];
    h += `<div class="foe">${img(g.sp, W.formFor(g.lv))}<div class="facts"><div class="row wrap">${elTag(s.el)}<b class="small ${cls}">${word}</b><span class="small mute">Level ${g.lv}</span></div>${facts.filter(Boolean).join('')}</div></div>`;
    acts.push(btn({ type: 'gate', i: t.i }, !can ? 'Too far to raid' : S.raids ? 'Raid' : 'No raids left', 'gate', !can || !S.raids, can ? '' : 'Claim land beside it'));
    if (crown && can) acts.push(btn({ ui: 'close' }, 'Shadows refuse', '', true));
    else if (can && (g.sent?.length || S.shadows.length > S.party.length)) acts.push(btn({ ui: 'sheet', type: 'send', i: t.i }, g.sent?.length ? `${g.sent.length} sent` : 'Send shadows', g.sent?.length ? 'cold' : '', false, g.sent?.length ? `${Math.round(W.sendOdds(S, t) * 100)}% chance` : ''));
  } else {
    h += `<p class="small mute">${TERRAIN[t.terrain].name}. ${gives} a day${mine ? '' : ' if you hold it'}.${t.b ? ` ${BUILDINGS[t.b.type].name} ${t.b.lv}: ${W.buildingValue(t)}${BUILDINGS[t.b.type].unit[0] === '%' ? '' : ' '}${BUILDINGS[t.b.type].unit}.` : ''}</p>`;
    if (t.owner === -1 && W.touches(S, t)) acts.push(btn({ type: 'claim', i: t.i }, 'Claim', 'go', S.gold < W.claimCost(S, t), `${W.claimCost(S, t)} gold`));
    else if (t.owner === -1) h += '<small class="mute">Claim the regions between here and your land first.</small>';
    if (mine) acts.push(btn({ ui: 'sheet', type: 'build', i: t.i }, t.b ? 'Improve' : 'Build', S.gold >= W.buildCost(S, (t.b?.lv || 0) + 1) && (t.b?.lv || 0) < 3 ? 'go' : ''));
  }
  if (plan) h += `<p class="small bad"><b>${GUILDS[plan.key].name}</b> arrives in ${plural(plan.plan.days, 'day')} with strength near ${Math.round(plan.power)}. Defence here is ${W.defence(S, t)}.</p>`;
  if (mine && !t.hall) {
    if (!plan && !g) h += `<p class="small">Defence ${W.defence(S, t)}. ${guard ? `Guarded by ${esc(shadowName(guard))}, level ${guard.lv}.` : 'No guard.'}</p>`;
    if (!g || plan || guard) acts.push(btn({ ui: 'sheet', type: 'guard', i: t.i }, guard ? 'Change guard' : 'Post guard'));
  }
  if (plan) acts.push(btn({ type: 'field', i: t.i }, 'Meet them', 'gate', !S.raids));
  if (r) {
    if (r.stance === 'war' && W.touches(S, t) && !g) acts.push(btn({ type: 'siege', i: t.i }, 'Attack', 'gate', !S.raids, `Captain level ${Math.round(r.power + (t.i === r.seat ? 4 : 0))}`));
    else if (!g) h += `<small class="mute">${r.stance === 'war' ? 'You need land next to it to attack.' : `You are ${{ peace: 'at peace with', pact: 'in a pact with', ally: 'allied with' }[r.stance]} them.`}</small>`;
  }
  return `<section class="panel"><div class="body">${h}</div><div class="foot">${acts.join('')}${acts.length < 3 ? end : ''}</div></section>`;
}

/* ---------- shadows ---------- */

const canEvolve = (S, sh) => sh.form < 2 && sh.lv >= evolveLevel(S, sh);
// Where it is stands in words, whatever the badge says, since tapping it may call it away from there.
function card(S, sh, a, badge = '', on = null) {
  const at = guardOf(S, sh) ? 'On guard' : !on && W.awayAt(S, sh) ? 'Sent out' : '';
  return `<button class="card" ${on === null ? '' : `aria-pressed="${on}"`} style="--c:${elColor(SPECIES[sh.sp].el)}" data-a='${JSON.stringify(a)}'>${shImg(sh)}${beside(sh)}${called(sh)}<small class="row" style="gap:4px">${dot(SPECIES[sh.sp].el)}Level ${sh.lv}</small>${at ? `<small class="at">${at}</small>` : ''}${badge ? `<span class="badge">${badge}</span>` : canEvolve(S, sh) ? '<span class="badge sunny">Can evolve</span>' : ''}</button>`;
}
// A shadow where you decide about it: what it looks like, what it is made of, and how far along it is.
export const shown = (sh, more = '') => `${shImg(sh)}${beside(sh)}${called(sh)}<small>${elTag(SPECIES[sh.sp].el)}</small><small>Level ${sh.lv}</small>${stars(sh.mettle)}${more}`;
const facing = (sh, more) => `<div class="card" style="--c:${elColor(SPECIES[sh.sp].el)}">${shown(sh, more)}</div>`;
const HELD = Object.keys(PIECES).filter(id => PIECES[id].slot === 'held');
export function shadowsView(S) {
  const party = S.party.map(id => S.shadows.find(s => s.id === id)), rest = S.shadows.filter(s => !S.party.includes(s.id)).sort((a, b) => b.lv - a.lv);
  return `<main><div class="row spread"><h2>Your party</h2><span class="small mute">The first one stands in front</span></div><div class="party">${[0, 1, 2].map(k => party[k] ? card(S, party[k], { ui: 'sheet', type: 'shadow', id: party[k].id }) : '<div class="card empty small">Empty place</div>').join('')}</div>
  <div class="row spread"><h2>Resting</h2><span class="small mute">${S.shadows.length} of ${cap(S)} shadows</span></div>${rest.length ? `<div class="grid">${rest.map(sh => card(S, sh, { ui: 'sheet', type: 'shadow', id: sh.id })).join('')}</div>` : `<p class="mute">${S.shadows.length ? 'Everyone is in the party. Beat a gate boss to raise another.' : 'No shadows yet. Raid a gate, beat its boss, and tell it to get up.'}</p>`}
  <div class="row spread"><h2>What they can carry</h2><span class="small mute">${HELD.filter(id => id in S.hunter.found).length} of ${HELD.length} found</span></div><div class="things">${HELD.map(id => { const has = S.shadows.find(s => s.holds === id), own = id in S.hunter.found; return `<button class="card${own ? '' : ' dark'}" aria-label="${PIECES[id].name}${has ? `, with ${esc(shadowName(has))}` : own ? ', nobody has it' : ', not found yet'}" data-a='{"ui":"sheet","type":"thing","id":"${id}"}'>${pic(`gear-${id}`)}${has ? `<span class="with">${shImg(has)}</span>` : own && spare(S) ? '<i class="free"></i>' : ''}</button>`; }).join('')}</div>
  <h2>Element wheel</h2><div class="stack small">${WHEEL.map(e => `<div class="row">${elTag(e)}<span class="mute">beats</span>${elTag(beats(e))}</div>`).join('')}</div></main>`;
}
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const record = ({ deeds: d = {} }) => [d.at && `Raised on day ${d.day} at ${d.at}.`, d.kills && `Put down ${d.kills === 1 ? `one${d.bosses ? ', a boss' : ''}` : `${d.kills}${d.bosses ? `, ${d.bosses === 1 ? 'one of them a boss' : `${d.bosses} of them bosses`}` : ''}`}.`, d.gates && `Closed ${d.gates === 1 ? 'one gate' : `${d.gates} gates`} without you.`, d.fell && `Fallen ${times(d.fell)}.`].filter(Boolean).join(' ');
function shadowSheet(S, id) {
  const sh = S.shadows.find(s => s.id === id);
  if (!sh) return null;
  const sp = SPECIES[sh.sp], st = shadowStats(S, sh), inP = S.party.includes(id), lead = S.party[0] === id, g = guardOf(S, sh), away = W.awayAt(S, sh), ev = canEvolve(S, sh), star = TEMPER_COST[sh.mettle - 1], any = HELD.some(k => k in S.hunter.found), hand = { ui: 'sheet', type: 'hand', id };
  return `<div class="portrait">${place(sp.el)}${shImg(sh)}${beside(sh)}${close}<div class="who"><div class="row spread"><h2>${esc(shadowName(sh))}</h2>${btn({ ui: 'sheet', type: 'name', id }, sh.name ? 'Rename' : 'Name it', 'plain line')}</div><div class="row" style="gap:12px"><span class="n">Level ${sh.lv}</span>${elTag(sp.el)}${stars(sh.mettle)}</div>${bar(sh.xp, xpNeed(sh.lv), 'var(--sun)')}</div></div>
  <p class="small mute">${sh.name ? `${kindName(sh)}. ` : ''}${sp.lore}${g ? ` Guarding ${esc(g.name)}.` : away ? ` Sent to the gate at ${esc(away.name)}.` : ''}</p>
  ${record(sh) ? `<p class="small">${esc(record(sh))}</p>` : ''}
  ${sh.holds ? `<button class="item take" data-a='${JSON.stringify(hand)}'>${piece(sh.holds, rankNow(S, sh.holds))}<span class="ice">Change</span></button>${inP ? '' : '<p class="small mute">With this it counts for a fifth more when it is sent out or on guard.</p>'}` : any ? btn(hand, 'Give it something to carry', spare(S) ? 'cold' : '') : ''}
  ${kv({ Health: st.hp, Attack: `${Math.round(st.atk)}${sh.holds === 'sword' ? ` <i class="sun">+${PIECES.sword.v[rankNow(S, 'sword')]}%</i>` : ''}`, Defence: Math.round(st.def), Speed: Math.round(st.spd) })}
  <div class="stack small" style="gap:5px">${movesOf(shadowUnit(S, sh)).filter(m => m.id !== 'guard').map(m => `<div><b>${m.name}</b> <span class="mute">${m.locked ? 'Unlocked by the first evolution. ' : ''}${m.text}.</span></div>`).join('')}</div>
  ${sh.form < 2 ? btn({ type: 'evolve', id }, `Evolve into ${sp.names[sh.form + 1]}`, 'go', !ev || S.ess < evolveCost(S, sh), sh.lv < evolveLevel(S, sh) ? `Needs level ${evolveLevel(S, sh)}` : `${evolveCost(S, sh)} of your ${S.ess} essence`) : '<p class="small ice">In its final form.</p>'}
  <div class="row">${btn({ type: 'party', id }, inP ? 'Take out of party' : 'Add to party', inP ? '' : 'cold', !inP && S.party.length >= 3, !inP && S.party.length >= 3 ? 'Party is full' : '')}${inP && !lead ? btn({ type: 'lead', id }, 'Put in front') : ''}</div>
  <div class="row">${btn({ type: 'train', id }, 'Train', '', S.ess < trainCost(sh) || sh.lv >= S.hunter.lv + 3, sh.lv >= S.hunter.lv + 3 ? 'Level up yourself first' : `+1 level, ${trainCost(sh)} essence`)}${btn({ type: 'temper', id }, star ? 'Add a star' : 'Five stars', '', !star || S.ess < star, star ? `+5% to everything, ${star} essence` : 'As strong as it gets')}</div>
  ${btn({ ui: 'sheet', type: 'release', id }, 'Release', 'plain', false, `It fades and leaves ${releaseGain(sh)} essence`)}`;
}

/* ---------- hunter ---------- */

const skillChoice = due => `${Object.keys(SKILLS).filter(k => SKILLS[k].rank === due).map(k => btn({ type: 'skill', id: k }, SKILLS[k].name, 'cold', false, `${SKILLS[k].text} ${SKILLS[k].cost} mana.`)).join('')}<small class="mute">You keep it for the whole campaign. The other one can be learned later, for gold.</small>`;
const heroTop = (S, title, under) => `<div class="portrait">${place('storm')}${heroImg(S)}${close}<div class="who"><h2>${title}</h2>${under}</div></div>`;
const MINE = Object.keys(PIECES).filter(id => PIECES[id].slot !== 'held');
export function hunterView(S) {
  const h = S.hunter, st = hunterStats(S), rank = rankOf(h.lv), due = skillDue(S), missed = passedOver(S), fee = skillCost(S);
  const effect = { str: `Attack ${Math.round(st.atk)}`, vit: `Health ${st.hp}, defence ${Math.round(st.def)}`, agi: `Critical ${Math.round(critChance(S) * 100)}%, speed ${Math.round(st.spd)}`, wil: `Mana ${manaMax(S)}, shadows +${Math.round(h.wil * 0.6)}% attack` };
  return `<main><div class="portrait">${place('storm')}${heroImg(S)}<div class="who"><h2>${RANKS[rank]}-rank hunter</h2><div class="row spread"><span class="n">Level ${h.lv}</span><small>${rank < 5 ? `${RANKS[rank + 1]}-rank at level ${[8, 16, 24, 32, 40][rank]}` : 'Highest rank'}</small></div>${bar(h.xp, xpNeed(h.lv), 'var(--sun)')}</div></div>
  ${due ? `<section class="stack"><h2>Choose a skill</h2>${skillChoice(due)}</section>` : ''}
  <div class="row spread"><h2>Gear</h2><span class="small mute">${MINE.filter(id => id in h.found).length} of ${MINE.length} found</span></div><div class="places">${Object.keys(GEAR).map(k => {
    const id = h.worn[k], own = MINE.filter(p => PIECES[p].slot === k && p in h.found).length, all = Math.round((gearUp(S, k) - 1) * 100);
    return `<button class="card${id ? '' : ' empty'}" data-a='{"ui":"sheet","type":"gearall","slot":"${k}"}'>${id ? `${pic(`gear-${id}`)}<span class="n">${PIECES[id].name}</span><small>${PIECES[id].short}</small><small class="sun">${RANKS[rankNow(S, id)]}-rank${all ? `, +${all}%` : ''}</small>` : `<span class="n">${own ? `Choose a ${k}` : GEAR[k].old}</span><small>${own ? `You have ${own}` : 'Beasts carry better ones'}</small>${all ? `<small class="sun">+${all}% from the smith</small>` : ''}`}</button>`;
  }).join('')}</div>
  <div class="row spread"><h2>Stats</h2><span class="${h.points ? 'sun' : 'mute'}">${plural(h.points, 'point')} to spend</span></div>
  ${Object.entries(STATS).map(([k, s]) => `<div class="item stat"><div><h3>${s.name}</h3><small class="mute">${s.text}</small><br><small class="ice">${effect[k]}</small></div><span class="n">${h[k]}</span>${btn({ type: 'stat', k }, '+', h.points ? 'go' : '', !h.points).replace('<button', `<button aria-label="Add a point to ${s.name}"`)}</div>`).join('')}
  ${btn({ type: 'absorb' }, 'Take in essence', '', S.ess < absorbCost(h.fed), `1 stat point for ${absorbCost(h.fed)} of your ${S.ess} essence`)}
  <h2>Skills</h2>${h.skills.map(k => `<div class="item"><div class="row spread"><h3>${SKILLS[k].name}</h3><span class="ice small">${SKILLS[k].cost} mana</span></div><small class="mute">${SKILLS[k].text}</small></div>`).join('')}<small class="mute">You can use one skill each round without losing your turn. A new choice comes with each rank.</small>
  ${missed.length ? `<h2>Skills you passed over</h2>${missed.map(k => `<div class="item stat gear"><div><h3>${SKILLS[k].name}</h3><small class="mute">${SKILLS[k].text} ${SKILLS[k].cost} mana.</small></div>${btn({ type: 'learn', id: k }, `${icon('gold')} ${fee}`, S.gold >= fee ? 'go' : '', S.gold < fee).replace('<button', `<button aria-label="Learn ${SKILLS[k].name} for ${fee} gold"`)}</div>`).join('')}<small class="mute">Each one you learn makes the next one dearer.</small>` : ''}</main>`;
}

/* ---------- research ---------- */

export function techView(S) {
  const inc = W.income(S).ins, cur = S.tech.cur, days = cur ? Math.max(1, Math.ceil((techCost(cur) - S.tech.bank) / inc)) : 0;
  return `<main>${cur ? `<div class="item on"><div class="row spread"><h2>${TECH[cur].name}</h2><span class="small">about ${plural(days, 'day')}</span></div>${bar(S.tech.bank, techCost(cur), 'var(--sun)')}<small>${S.tech.bank} of ${techCost(cur)} insight, ${inc} more each day</small></div>` : learned(S) ? `<p class="tip">You have learned everything there is to research. Insight can still teach you something yourself, and you gain ${inc} a day.</p>${btn({ type: 'study' }, 'Study', canStudy(S) ? 'go' : '', !canStudy(S), `1 stat point for ${studyCost(S.hunter.read || 0)} of your ${S.tech.bank} insight`)}` : `<p class="tip">Choose something to research. You have ${S.tech.bank} insight and gain ${inc} a day.</p>`}
  ${['Raiding', 'Shadows', 'Guild'].map(b => `<h2>${b}</h2><div class="stack" style="gap:6px">${Object.entries(TECH).filter(([, t]) => t.branch === b).map(([k, t]) => {
    const done = S.tech.done.includes(k), open = techOpen(S, k);
    return `<div class="item ${done ? 'on' : open ? '' : 'off'}"><div class="row spread"><div style="flex:1"><h3>${t.name}</h3><small class="${done || open ? '' : 'mute'}">${t.text}</small></div>${done ? `<span class="ice">${icon('tick')}</span>` : open ? (cur === k ? '<span class="tag sun">Now</span>' : btn({ type: 'research', id: k }, `${icon('ins')} ${techCost(k)}`, cur ? '' : 'go').replace('<button', `<button aria-label="Research ${t.name} for ${techCost(k)} insight" style="flex:none;min-width:64px"`)) : `<span class="mute">${icon('lock')}</span>`}</div></div>`;
  }).join('')}</div>`).join('')}</main>`;
}

/* ---------- guilds ---------- */

const STANCE = { peace: ['At peace', 'mute'], pact: ['Pact', 'sun'], ally: ['Allied', 'ice'], war: ['At war', 'bad'], gone: ['Defeated', 'mute'] };
export function guildsView(S) {
  return `<main>${S.rivals.map(r => {
    const G = GUILDS[r.key], [word, cls] = STANCE[r.stance], land = W.owned(S, r.id).length, p = W.pactIncome(S, r), a = [];
    if (r.stance === 'gone') return `<section class="item off"><h2>${G.name}</h2><small>Their halls are empty now.</small></section>`;
    if (r.stance === 'war') a.push(btn({ type: 'peace', r: r.id }, 'Buy peace', 'go', S.gold < W.peaceCost(r), `${W.peaceCost(r)} gold`));
    else a.push(btn({ type: 'gift', r: r.id }, r.gifted ? 'Gift sent' : 'Send gift', '', r.gifted || S.gold < W.giftCost(r), `${W.giftCost(r)} gold, +${W.giftGain(S, r)} trust`));
    if (r.stance === 'peace') a.push(btn({ type: 'pact', r: r.id }, 'Offer pact', 'go', r.rel < 30, r.rel < 30 ? 'Needs 30 trust' : `+${p.gold} gold a day`));
    if (r.stance === 'pact') a.push(btn({ type: 'ally', r: r.id }, 'Ally', 'cold', r.rel < 65, r.rel < 65 ? 'Needs 65 trust' : 'Others trust you less'));
    if (r.stance !== 'war') a.push(btn({ ui: 'sheet', type: 'war', r: r.id }, 'War'));
    return `<section class="item"><div class="row spread"><h2 style="color:${G.color}">${G.name}</h2><b class="small ${cls}">${word}</b></div><small class="mute">${G.trait}. ${plural(land, 'region')}, strength ${Math.round(r.power)}. "${G.line}"</small><div class="row"><div class="meter" style="flex:1"><i style="left:${(r.rel + 100) / 2}%"></i></div><span class="n">Trust ${Math.floor(r.rel)}</span></div><div class="row">${a.join('')}</div></section>`;
  }).join('')}<p class="small mute">Shared borders wear trust down. Closing a gate on a guild's land earns 10 trust. Pacts bring gold and insight. Allies guard your regions, close gates for you and weaken the Dusk Sovereign.</p></main>`;
}

/* ---------- sheets ---------- */

// Somebody notices every new rank. While Pell is at the registry, he writes the cards.
function rankLine(S) {
  const pell = !['read', 'signed'].includes(S.story.did.ledger);
  return [
    pell ? 'A card comes from the registry, in beautiful handwriting. It has a D on it. Under trade it still says porter.' : 'A card comes from the registry, written in a hurry. It has a D on it. Under trade it still says porter.',
    pell ? 'A new card, in the same beautiful handwriting. Under trade it says hunter. You read that line twice.' : 'A new card from the registry, with a thumbprint on it. Under trade it says hunter. You read that line twice.',
    S.shadows.length ? "You haven't carried your own bags for a week. Something large takes them off you at the door and won't discuss it." : "You haven't carried your own bags for a week. People keep taking them off you at the door.",
    'The boy who brings the card leaves it on the gatepost, knocks once, and runs.',
    "There is no card for this. They send a list of the others. It's short, and most of it is crossed out.",
  ][skillDue(S) - 1];
}
const close = `<button class="plain" data-a='{"ui":"close"}' aria-label="Close">${icon('x')}</button>`;
// A thing by itself: large, in front of a place, with its name below it.
const alone = (id, under, where = 'hall', out = close) => `<div class="portrait alone">${place(where)}${pic(`gear-${id}`)}${out}<div class="who"><h2>${PIECES[id].name}</h2>${under}</div></div>`;
const SHEETS = {
  // One of your three places: what you use there, what the smith adds to it, and everything else there is. What you have not found yet is a dark shape beside whoever carries it.
  gearall(S, o) {
    const k = o.slot, g = GEAR[k], h = S.hunter, id = h.worn[k], all = MINE.filter(p => PIECES[p].slot === k), mine = all.filter(p => p in h.found && p !== id), rest = all.filter(p => !(p in h.found)), cost = gearCost(h.gear[k]), can = S.gold >= cost;
    const sum = Math.round((gearUp(S, k) - 1) * 100), paid = h.gear[k] * g.per, smith = `${paid ? `${paid === sum ? 'All of it' : `${paid}%`} comes from the smith and` : 'What the smith adds'} stays, whatever you use.`;
    return `${id ? `${alone(id, `<small class="sun">${sortOf(id, rankNow(S, id))}</small>`)}<div><p>${does(id, rankNow(S, id))}</p><p class="dry">${PIECES[id].dry}</p></div>` : `<header><h2>${g.old}</h2>${close}</header><p>It does nothing special. ${mine.length ? 'You have better.' : 'Beasts carry better ones, and a door shows what is behind it.'}</p>`}
    <div class="item stat smith"><h3>${g.up[0].toUpperCase() + g.up.slice(1)} +${sum}%</h3>${btn({ type: 'gear', k }, 'Improve', can ? 'go' : '', !can, `+${g.per}% for ${cost} gold`)}<small class="mute">${id ? `${g.text} ` : ''}${smith}</small></div>
    ${mine.length ? `<h3>${id ? 'You also have' : 'Yours'}</h3>${mine.map(p => `<div class="item have">${piece(p, rankNow(S, p))}${btn({ type: 'wear', id: p }, 'Use it')}</div>`).join('')}` : ''}
    ${rest.length ? `<h3>Still out there</h3><div class="rest">${rest.map(p => { const P = PIECES[p], sp = SPECIES[P.by]; return `<div class="piece dark">${pic(`gear-${p}`)}<div>${sp ? `<b>${P.name}</b><small>${P.short}</small><small class="mute">${sp.names[0]} and its kind carry it.</small>` : '<b>Something nobody else has</b><small class="mute">Whoever carries it has a gate to themselves.</small>'}</div>${sp ? img(P.by, 0) : ''}</div>`; }).join('')}</div>` : '<p class="small ice">You have all of them.</p>'}`;
  },
  // What a shadow carries. You see what there is, and who has it now.
  hand(S, o) {
    const sh = S.shadows.find(s => s.id === o.id), all = HELD.filter(k => k in S.hunter.found);
    return sh && all.length ? `<header><h2>What should ${esc(shadowName(sh))} carry?</h2>${close}</header>${all.map(k => { const has = S.shadows.find(s => s.holds === k), own = has === sh; const it = piece(k, rankNow(S, k), { more: has && !own ? `<small class="mute">With ${esc(shadowName(has))} now</small>` : '' }); return own ? `<div class="item have on">${it}${btn({ type: 'give', id: k, to: null }, 'Take it back')}</div>` : `<button class="item take" data-a='${JSON.stringify({ type: 'give', id: k, to: sh.id })}'>${it}<span class="ice">Give it this</span></button>`; }).join('')}` : null;
  },
  // One of the ten things for shadows.
  thing(S, o) {
    const { id } = o, P = PIECES[id], el = P.orb || P.arm, has = S.shadows.find(s => s.holds === id), rest = S.shadows.filter(s => s !== has).sort((a, b) => S.party.includes(b.id) - S.party.includes(a.id) || b.lv - a.lv);
    if (!(id in S.hunter.found)) return `${alone(id, `<small class="sun">${P.short}</small>`, el).replace('alone', 'alone shut')}<p>${P.orb ? `${ELEMENTS[el].name} elites often carry it. A door shows it before you go in.` : `Some ${ELEMENTS[el].name} bosses carry it. The map says so before you go in.`}</p>`;
    return `${alone(id, `<small class="sun">${sortOf(id, rankNow(S, id))}</small>`, el)}<div><p>${does(id, rankNow(S, id))}</p><p class="dry">${P.dry}</p></div><p class="small mute">Sent out or on guard, whoever carries it counts for a fifth more.</p>${has ? `<div class="row spread keeps"><span>${esc(shadowName(has))} carries it.</span>${btn({ type: 'give', id, to: null }, 'Take it back', 'line')}</div>` : ''}${rest.length ? `<h3>${has ? 'Give it to somebody else' : 'Who gets it?'}</h3><div class="hands">${rest.map(sh => hands(sh, { type: 'give', id, to: sh.id })).join('')}</div>` : ''}`;
  },
  // What came to you while you were not looking: from shadows you sent, or from before beasts carried anything.
  waiting(S) {
    const w = S.waiting; if (!w) return null; const id = w.ids[0], big = S.map.find(t => t.gate && W.canReach(S, t) && PIECES[W.carried(S, t.gate)?.id]?.arm);
    if (w.how !== 'pockets') return `${alone(id, `<small class="sun">${sortOf(id, rankNow(S, id))}</small>`, 'hall', '')}<p class="small mute">The shadows you sent found this and brought it to you.</p><div><p>${does(id, rankNow(S, id))}</p><p class="dry">${PIECES[id].dry}</p></div>${offer(S, id, S.party, { type: 'unpack' })}`;
    const on = putOn(S), yours = w.ids.filter(id => on[PIECES[id].slot] === id), paid = Object.keys(GEAR).filter(k => S.hunter.gear[k]), blade = Object.keys(S.hunter.found).some(id => PIECES[id].slot === 'blade');
    return `<div class="long"><header><h2>It turns out they had pockets</h2></header><p>Your shadows went back through the gates you closed and turned everything over. They found a coat and a banner${w.ids.length > GIFT.length ? ', and the bosses of the story left you something, too' : ''}.</p>${w.ids.map(id => piece(id, rankNow(S, id))).join('')}
    <p>From now on, a door shows what the beast behind it carries: gold, essence, insight or gear. Beat it, and it is yours to keep.${blade ? '' : ' You still have your old dagger. The next gate has a better one.'}${big ? ` And the boss at ${esc(big.name)} has something far too big for you. One of your shadows will want it.` : ''}</p>${yours.length < w.ids.length ? `<p>You use one of each kind${yours.length ? `, for now ${list(yours.map(the))}. The rest is` : '. These are'} on your Hunter page.</p>` : ''}${paid.length ? `<p>What you paid the smith for stays, whatever you use: ${list(paid.map(k => `${GEAR[k].up} +${GEAR[k].per * S.hunter.gear[k]}%`))}.</p>` : ''}<div class="stay">${btn({ type: 'unpack' }, yours.length > 1 ? 'Put them on' : yours.length ? 'Put it on' : 'Go on', 'go')}</div></div>`;
  },
  name(S, o) { const sh = S.shadows.find(s => s.id === o.id); return sh && `<header><h2>${sh.name ? 'A new name' : `Name this ${kindName(sh)}`}</h2>${close}</header>${nameField('What will you call it?', sh.name || '')}<div class="row">${btn({ type: 'name', id: sh.id, field: 'name' }, 'Save name', 'go')}${sh.name ? btn({ type: 'name', id: sh.id }, `Back to ${kindName(sh)}`) : ''}</div>`; },
  rank: S => skillDue(S) ? `${heroTop(S, `${RANKS[rankOf(S.hunter.lv)]}-rank hunter`, `<p class="small">${rankLine(S)} Choose a skill.</p>`)}${skillChoice(skillDue(S))}` : null,
  shadow: (S, o) => shadowSheet(S, o.id),
  release(S, o) { const sh = S.shadows.find(s => s.id === o.id), up = S.raid?.bind?.up && S.raid.bind; return sh && `<header><h2>Release ${esc(shadowName(sh))}?</h2>${close}</header><div class="trade">${facing(sh, up ? '<span class="badge sunny">Goes</span>' : '')}${up ? facing(up, '<span class="badge">Stays</span>') : ''}</div><p>It fades for good and leaves ${releaseGain(sh)} essence.${sh.name ? ` There is only one ${esc(sh.name)}.` : ''}${sh.holds ? ` The ${PIECES[sh.holds].name} stays with you.` : ''}</p>${sh.name && record(sh) ? `<p class="small mute">${esc(record(sh))}</p>` : ''}<div class="row">${btn(S.raid ? { ui: 'close' } : { ui: 'sheet', type: 'shadow', id: o.id }, 'Keep it')}${btn({ type: 'release', id: o.id }, 'Release', 'gate')}</div>`; },
  leave: S => S.raid?.phase === 'bind' ? `<header><h2>Let ${S.raid.bind.up ? SPECIES[S.raid.bind.sp].names[S.raid.bind.form] : 'it'} go?</h2>${close}</header><div class="trade">${facing(S.raid.bind, '')}</div><p>This shadow will be gone for good.${S.raid.bind.name || S.raid.bind.up ? '' : ` You have ${plural(S.raid.bind.tries, 'try').replace('trys', 'tries')} left.`}</p><div class="row">${btn({ ui: 'close' }, S.raid.bind.name || S.raid.bind.up ? 'Not yet' : 'Keep trying', 'go')}${btn({ type: 'leave' }, 'Let it go', 'gate')}</div>` : null,
  war(S, o) { const r = W.rivalOf(S, o.r); return `<header><h2>Go to war with ${GUILDS[r.key].name}?</h2>${close}</header><p>You can attack their regions that touch yours, and they will march on you. Their strength is ${Math.round(r.power)}.${r.stance === 'peace' ? '' : ' Breaking your word costs 15 trust with everyone else.'}</p><div class="row">${btn({ ui: 'close' }, 'Not now')}${btn({ type: 'war', r: o.r }, 'Declare war', 'gate')}</div>`; },
  build(S, o) {
    const t = S.map[o.i];
    return `<header><h2>${t.b ? `${BUILDINGS[t.b.type].name} at ${esc(t.name)}` : `Build at ${esc(t.name)}`}</h2>${close}</header>${Object.entries(BUILDINGS).sort((a, b) => (b[0] === t.b?.type) - (a[0] === t.b?.type) || (b[1].best === t.terrain) - (a[1].best === t.terrain)).map(([k, b]) => {
      const same = t.b?.type === k, lv = same ? t.b.lv + 1 : 1, max = lv > 3, val = !max && Math.round(b.vals[lv - 1] * (b.best === t.terrain ? 1.5 : 1)), cost = !max && W.buildCost(S, lv);
      return `<div class="item ${same ? 'on' : ''}"><div class="row spread"><div style="flex:1"><h3>${b.name}${lv > 1 && !max ? ` ${lv}` : ''}</h3><small class="mute">${max ? 'As large as it gets.' : `${val}${b.unit[0] === '%' ? '' : ' '}${b.unit}${b.best === t.terrain ? `. ${TERRAIN[t.terrain].name} bonus` : ''}${t.b && !same ? '. Replaces what is here' : ''}`}</small></div>${max ? '' : btn({ type: 'build', i: t.i, b: k }, `${icon('gold')} ${cost}`, S.gold >= cost ? 'go' : '', S.gold < cost).replace('<button', `<button aria-label="Build ${b.name} for ${cost} gold" style="flex:none;min-width:70px"`)}</div></div>`;
    }).join('')}`;
  },
  guard(S, o) {
    const t = S.map[o.i], free = S.shadows.filter(s => s.id !== t.guard).sort((a, b) => b.lv - a.lv);
    return `<header><div><h2>Guard ${esc(t.name)}</h2><small class="mute">Guards add their strength to the defence and slowly gain levels. They cannot raid.</small></div>${close}</header>${t.guard ? btn({ type: 'guard', i: t.i, id: null }, 'Call the guard home') : ''}${free.length ? `<div class="grid">${free.map(sh => card(S, sh, { type: 'guard', i: t.i, id: sh.id }, S.party.includes(sh.id) ? 'In party' : '')).join('')}</div>` : '<p>You have no other shadows. Raise more from gate bosses.</p>'}`;
  },
  last(S) {
    if (S.raid) return null;
    const open = !!S.finale, lv = sovereignLevel(S), more = [
      W.owned(S).length * 0.012 < 0.25 && ['Each region you add', '+1.2% health and attack'],
      S.rivals.some(r => !['ally', 'gone'].includes(r.stance)) && ['Each guild allied with you', '−10% Sovereign health'],
      S.shadows.filter(s => s.name).length < 5 && ['Each shadow with a name, up to five', '+1% health'],
      (S.crown?.won || 0) < CROWN.most && [S.day < CROWN.from ? `Each splinter of its crowns, from day ${CROWN.from} on` : `Each splinter of its crowns, up to ${['', 'one', 'two', 'three', 'four', 'five'][CROWN.most]}`, `−${CROWN.cut * 100}% Sovereign health`]].filter(Boolean);
    const rows = list => `<div class="with">${list.map(([a, b]) => `<div class="row spread"><span>${esc(a)}</span><b class="ice">${b}</b></div>`).join('')}</div>`;
    const m = muster(S), n = W.owned(S).length, pct = k => `${Math.round(k * 100)}%`, who = [[n > 1 ? `Your ${n} regions` : `Your region`, `+${pct(m.land)} health and attack`], ...m.allies ? [[m.allies > 1 ? `${m.allies} allied guilds` : 'An allied guild', `−${pct(m.allies * 0.1)} Sovereign health`]] : [], ...m.who];
    return `<div class="portrait${open ? '' : ' shut'}">${place('final')}${img('sovereign', 0, 'final')}${close}<div class="who"><h2>${open ? 'The Dusk Sovereign' : 'The Last Gate'}</h2><p class="small">${open ? `Level ${lv}. It wears three crowns, each with an element of its own. Each holds once, at half its health.` : `It opens in ${plural(FINAL_DAY - S.day, 'day')}, and you have until day ${LAST_DAY} to close it. What waits inside is level ${lv}.`}</p></div></div>
    <h3>Who is with you</h3>${rows(who)}${open ? `<div class="row">${btn({ ui: 'close' }, 'Not yet')}${btn({ type: 'final' }, 'Enter the Last Gate', 'gate', !S.raids, S.raids ? '' : 'No raids left today')}</div>` : ''}${more.length ? `<h3>What would help</h3>${rows(more)}` : ''}`;
  },
  event(S) {
    if (!S.event) return null;
    const E = EVENTS[S.event.id], who = E.who?.(S);
    return `<div class="portrait event${who ? ' met' : ''}">${place(E.art)}${who ? `<div class="face">${face(S, who)}</div>` : ''}${close}<div class="who"><h2>${E.name}</h2></div></div><p>${esc(E.text(S, S.event))}</p>${optionsOf(S).map((o, k) => btn({ type: 'answer', k }, esc(o.label), '', !possible(S, o), esc(o.join && S.shadows.length >= cap(S) ? `You can hold ${cap(S)} shadows. Release one first.` : describe(S, o)))).join('')}<small class="mute">Close this to think it over. The moment passes when the day ends.</small>`;
  },
  send(S, o) {
    const t = S.map[o.i];
    if (!t.gate) return null;
    const L = W.sendLoot(t), own = W.carried(S, t.gate), there = t.gate.sent || [], odds = Math.round(W.sendOdds(S, t) * 100), free = S.shadows.filter(s => !S.party.includes(s.id)).sort((a, b) => W.sendAdds(S, t, b) - W.sendAdds(S, t, a));
    return `<header><div><h2>Send shadows to ${esc(t.name)}</h2><small class="mute">Up to three go tonight and are back by morning. If they close the gate they bring ${own ? `${L.gold} gold, ${L.ess} essence and ${the(own.id)}` : `${L.gold} gold and ${L.ess} essence`}, but no new shadow.</small></div>${close}</header>
    <div class="odds"><b class="n ${!there.length ? 'mute' : odds >= 70 ? 'ice' : odds >= 40 ? 'sun' : 'bad'}">${odds}%</b><div>${bar(odds, 100, hpCol(odds / 100))}<small>${there.length ? 'chance to close it. If they fail, they come home and the gate stays.' : 'Tap the ones to send. Each adds its share.'}</small></div></div>
    <div class="grid">${free.map(sh => card(S, sh, { type: 'send', i: t.i, id: sh.id }, `+${Math.round(W.sendAdds(S, t, sh) * 100)}%`, there.includes(sh.id))).join('')}</div>${btn({ ui: 'close' }, 'Done', 'go')}`;
  },
  report(S) {
    const R = S.report;
    return `<header><h2>Day ${R.day}</h2></header><p class="small mute">Overnight: ${R.got.gold} gold, ${R.got.ess} essence, ${R.got.ins} insight.</p><div class="news">${R.news.map(n => `<p class="${{ bad: 'bad', war: 'bad', dread: 'sun', good: 'ice', crown: 'violet' }[n.k] || ''}${PIECES[n.piece] ? ' brought' : ''}">${icon({ bad: 'x', war: 'raid', dread: 'dread', good: 'tick', gate: 'dread', crown: 'crown' }[n.k] || 'tick')}<span>${esc(n.s).replace(/[EDCBAS]-rank/g, '<b class="whole">$&</b>')}</span>${PIECES[n.piece] ? pic(`gear-${n.piece}`) : ''}</p>`).join('') || '<p><span></span><span>A quiet night.</span></p>'}</div>${R.say ? `<div class="whisper"><div class="face">${face(S, 'shade')}</div><p><b class="by shade">${esc(nameOf(S, 'shade'))}</b> <span>${esc(R.say)}</span></p></div>` : ''}${btn({ type: 'closeReport' }, 'Begin the day', 'go')}`;
  },
  menu(S, o, env) {
    return `<header><h2>Menu</h2>${close}</header>${env.unsaved ? '<p class="small bad">This browser is not saving the game. Copy a save code before you leave, and load it when you come back.</p>' : `<p class="small mute">The game saves after every tap. ${offlineText(env)}</p>`}${btn({ ui: 'sheet', type: 'story' }, STORY(S))}${btn({ ui: 'sheet', type: 'help' }, 'How to play')}${btn({ ui: 'sound' }, soundOn() ? 'Turn sound off' : 'Turn sound on')}${btn({ ui: 'sheet', type: 'code' }, 'Save code', '', false, 'Copy your campaign to another device')}${btn({ ui: 'title' }, 'Title screen')}`;
  },
  story: S => `<header><h2>${STORY(S)}</h2>${close}</header>${journal(S).map(c => `<section><h3>${c.name}</h3>${c.lines.map(l => `<p class="small">${esc(l)}</p>`).join('')}</section>`).join('') || '<p class="mute">It has only just begun.</p>'}${met(S).length ? `<h2>People</h2>${met(S).map(who => `<div class="person"><div class="face">${face(S, who)}</div><div><h3>${esc(nameOf(S, who))}</h3><small class="mute">${esc(roleOf(S, who))}</small></div></div>`).join('')}` : ''}`,
  code: S => `<header><h2>Save code</h2>${close}</header><p class="small">Copy this and paste it into Duskgate on another device.</p><textarea id="code" aria-label="Save code" readonly>${encodeSave(S)}</textarea>${btn({ ui: 'copy' }, 'Copy code', 'go')}`,
  load: () => `<header><h2>Load a save code</h2>${close}</header><p class="small">Paste a code from Duskgate. It replaces the campaign on this device.</p><textarea id="paste" aria-label="Save code" placeholder="DUSK1."></textarea>${btn({ ui: 'load' }, 'Load', 'go')}`,
  fresh: S => `<header><h2>New campaign</h2>${close}</header>${!S ? '' : S.over ? '<p class="small mute">This replaces the campaign you finished.</p>' : `<p class="small bad">This replaces your campaign on day ${S.day}.</p>`}${Object.entries(LEVELS).map(([k, l]) => btn({ ui: 'new', level: k }, l.name, k === 'standard' ? 'go' : '', false, l.text)).join('')}`,
  help: () => `<header><h2>How to play</h2>${close}</header><div class="stack">
    <p><b class="sun">Goal.</b> On day ${FINAL_DAY} the Last Gate opens. Beat the Dusk Sovereign by day ${LAST_DAY}. Tap the line at the top of the map to see who is with you, and what would help.</p>
    <p><b class="sun">Each day.</b> You get two raids. Clear gates near your land, claim regions, build, then end the day.</p>
    <p><b class="sun">Gates.</b> The number beside a gate is the days until it bursts. A burst wrecks the region and raises Dread, and Dread makes the Sovereign stronger. A gate too far away to raid does you no harm. While a gate stands on your own land, that region gives you nothing. A violet frame means the gate has a twist: tap it to see which. A crown over a gate, from day ${CROWN.from} on, means a hard fight that nobody can have for you, and it makes the last one easier.</p>
    <p><b class="sun">Fights.</b> The enemy shows its next move. Guard against heavy blows, or swap in a shadow that resists it. Whoever is stunned loses a turn, but you can still swap or use a skill. If you fall yourself, the raid ends.</p>
    <p><b class="sun">Elements.</b> Flame beats Thorn, Thorn beats Stone, Stone beats Storm, Storm beats Tide, Tide beats Flame.</p>
    <p><b class="sun">Gear.</b> Beasts carry it, and a door shows what. A blade works when you hit something yourself: with a skill, or when you stand in front. A coat looks after whoever is in front, a banner mostly after your shadows. You use one of each, and change them on the Hunter page between raids.</p>
    <p><b class="sun">Things for your shadows.</b> Elites are tougher, and carry twice as much or an orb. Some bosses carry weapons. You choose who gets what, and each shadow carries one. A glint beside a gate on the map means that its boss carries something you can use.</p>
    <p><b class="sun">Staggering.</b> The small gold marks beside a big foe are its balance. A hit with the element that beats it puts one out, and so does guarding against its heavy blow. When none are left it staggers and loses its next move. Until it has found its feet, everything lands half again as hard: if it says off balance, it hits back, but it still takes more. A boss that falls like that is easier to raise.</p>
    <p><b class="sun">The story.</b> People come to your hall in the mornings. A gate of the story has a gold mark on the map. It never bursts and the story waits with it. Its boss stays hurt from one try to the next.</p>
    <p><b class="sun">Shadows.</b> Beat a boss and you get three tries to raise its shadow. Shadows evolve at levels ${EVOLVE_LEVEL[0]} and ${EVOLVE_LEVEL[1]}. A kind you never raised before is worth a stat point.</p>
    <p><b class="sun">The rest of your army.</b> Shadows outside your party can guard a region, or be sent to close a gate while you sleep. Sent out or on guard, whoever carries something counts for a fifth more.</p>
    <p><b class="sun">Spending.</b> Gold buys land, buildings, the smith's work, gifts for the other guilds, and skills that you passed over. Essence trains shadows, evolves them, adds stars, or goes into you as stat points.</p>
    <p><b class="sun">Losing a raid</b> costs that raid and half the loot. Gear that you found stays yours.</p></div>`,
};
export function sheet(S, o, env) {
  const body = SHEETS[o.type](S, o, env);
  return body ? `<div class="veil${o.type === 'name' ? ' top' : ''}" ${o.type === 'report' ? '' : `data-a='{"ui":"veil"}'`}><section class="sheet" role="dialog" aria-modal="true" aria-label="${(/<h2[^>]*>(.*?)<\/h2>/.exec(body)?.[1] || '').replace(/<[^>]*>/g, '')}">${body}</section></div>` : '';
}

/* ---------- title and ending ---------- */

// navigator.standalone is false only in Safari itself, which keeps its own campaign apart from the home-screen app's.
export const offlineText = env => env.offline && env.offline !== 'none' && navigator.standalone === false ? 'To play offline, tap Share, then Add to Home Screen, and start your campaign from there.'
  : { getting: 'Saving the game to this phone. Stay online for a moment.', broken: 'Part of the game is not on this phone yet. Open it again when you have a connection.', ready: 'Saved on this phone. It works without a connection.', newer: 'A new version is on this phone. Close Duskgate completely and open it again.', none: 'This copy needs a connection to open. Your campaign stays on this phone, also when the connection drops.' }[env.offline] || '';
export function titleView(S, env) {
  return `<div class="title">${place('title')}<div class="menu"><h1>Duskgate</h1>${S && !S.over && recap(S) ? `<p class="recap">${esc(recap(S))} <span>${timeLeft(S)}</span></p>` : ''}${!S ? '' : S.over ? btn({ ui: 'resume' }, 'See how it ended', '', false, S.over === 'won' ? `You won on day ${S.day}` : 'The days ran out') : btn({ ui: 'resume' }, 'Continue', 'go', false, `Day ${S.day}, ${S.raid ? esc(S.raid.title) : `${RANKS[rankOf(S.hunter.lv)]}-rank hunter`}`)}<div class="row">${S && journal(S).length ? btn({ ui: 'sheet', type: 'story' }, STORY(S)) : ''}${btn({ ui: 'sheet', type: 'fresh' }, 'New campaign', S && !S.over ? '' : 'go')}</div><div class="row">${btn({ ui: 'sheet', type: 'help' }, 'How to play')}${btn({ ui: 'sheet', type: 'load' }, 'Load code')}</div><p class="small center" id="offline">${offlineText(env)}</p></div></div>`;
}
export function overView(S, env = {}) {
  const win = S.over === 'won', g = S.stats.gates, top = g.findLastIndex(n => n > 0);
  const E = win ? ENDINGS[S.story.did.end] || { name: 'The gate is closed', set: 'dawn', text: `You broke all three crowns. The sun comes up over ${S.map.find(t => t.hall).name}.` } : { ...ENDINGS.lost, ...(S.finale?.tries ? ENDINGS.lost.beaten : {}) };
  const seen = Object.keys(ENDINGS).filter(k => env.endings?.includes(k)), ends = seen.length ? `<p class="center small">You have seen ${seen.length} of ${Object.keys(ENDINGS).length} endings: ${list(seen.map(k => ENDINGS[k].name))}.</p>` : '';
  return `<div class="title">${place(E.set)}${win ? '' : `<div class="unit" style="left:2%;right:2%;top:7%">${img('sovereign', 0, 'final')}</div>`}<div class="menu"><h1 class="end">${E.name}</h1><p class="center">${esc(E.text)}</p>${kv({ Day: S.day, Level: S.hunter.lv, Raids: S.stats.raids, Raised: S.stats.bound, Regions: S.stats.best })}<p class="center small mute">Highest gate cleared: ${top < 0 ? 'none' : `${RANKS[top]}-rank`}. ${LEVELS[S.level].name} campaign, ${score(S)} points.</p>${ends}${win ? btn({ type: 'back' }, 'Go back to the chair', 'cold', false, 'Choose again. The endings you have seen still count.') : btn({ type: 'back' }, `Go back to day ${LAST_DAY}`, 'cold', false, 'One more day for the Last Gate')}<div class="row">${btn({ ui: 'sheet', type: 'story' }, STORY(S))}${btn({ ui: 'sheet', type: 'fresh' }, 'New campaign', 'go')}</div></div></div>`;
}
