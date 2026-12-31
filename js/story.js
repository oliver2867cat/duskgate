// The story: which scene comes up, how far it has been read, and what your decisions leave behind. The words are in script.js.
import { SCENES, WHO, INSIDE, GATES, CHAPTERS, WHISPERS } from './script.js';
import { FINAL_DAY, RANKS, rankOf } from './data.js';
import { describe, apply } from './events.js';
import { gateLevel, touches, owned } from './world.js';
import { stays, kindName } from './battle.js';
import { epilogue, list } from './raid.js';
import { pick } from './rng.js';

const need = (ok, err) => { if (!ok) throw { err }; };
export const sceneOf = id => SCENES.find(s => s.id === id);
// at: the scene on screen, how many of its steps lie behind you, and the shadow it is about if it is about one (sh, and asks if that
// one had no name when it began). done: scenes read. did: what you decided.
// where: the region each story gate opened in. shut: the ones you have closed. last: the last day the story had its morning.
// said: whispers already heard, hush: the day of the last one, saw: what happened since the morning that it may speak of.
export const newStory = () => ({ at: { id: 'left', n: 0 }, done: [], did: {}, where: {}, shut: [], last: 1, said: [], hush: 0, saw: {}, late: false });

/* ---------- when a scene comes up ---------- */

// The next scene that comes on a morning. While a story gate is open, the story waits for you there. An aside is told in its place or
// not at all, and only to those who have the mornings left for it, counting two for every gate still to come.
function nextMorning(S) {
  const told = s => S.story.done.includes(s.id), left = SCENES.reduce((n, s) => n + (s.day && !s.aside && !told(s) ? s.opens ? 2 : 1 : 0), 0);
  for (const [k, s] of SCENES.entries()) if (!told(s)) { if (s.at === 'shut') return null; if (s.day && !(s.aside && (left >= FINAL_DAY - S.day || SCENES.some((x, n) => n > k && told(x))))) return s; }
  return null;
}
export function dueToday(S) { const s = nextMorning(S); return s && S.day >= s.day && S.story.last < S.day ? s.id : null; }
// What should be told now, going by nothing but the state of the game, so closing the app can never lose a scene.
function due(S) {
  const y = S.story, R = S.raid, fresh = id => !y.done.includes(id) && id;
  if (R) {
    if (R.kind === 'final') return R.phase === 'doors' ? (y.done.includes('understudy-shut') && fresh('row')) || fresh('supper') || fresh('enter') : R.phase === 'battle' ? R.battle.enemy.crown && (fresh(['ebbe', 'corrie', 'throne'][R.battle.enemy.crown - 1]) || (R.battle.enemy.crown === 3 && S.finale.met && fresh('again'))) : R.phase === 'throne' && fresh('end');
    if (R.story && R.phase === 'battle' && R.battle.enemy.kind === 'boss') return fresh(`${R.story}-door`);
    if (R.story && R.phase === 'done' && R.won) return fresh(`${R.story}-shut`); // while you still stand in it
    const e = R.battle?.phase === 'act' && !y.done.includes('warden-door') && R.battle.enemy; // the Door Warden teaches it for good
    if (e?.pips) return (e.pip < e.pips && fresh('sway')) || (R.battle.intent === 'heavy' && R.twist !== 'dark' && !y.done.includes('sway') && fresh('swing'));
    return R.phase === 'done' && R.bound && !R.story && !fresh('left') && fresh('first'); // whoever stood in a gate of the story has a name already
  }
  if (S.report || S.over) return null;
  if (!y.done.includes('left')) return 'left'; // a campaign from before there was a story
  if (S.finale && S.day === FINAL_DAY && fresh('open')) return 'open';
  const told = y.shut.find(k => !y.done.includes(`${k}-shut`));
  return told ? `${told}-shut` : dueToday(S);
}
export function wake(S, ev = []) {
  for (const k in S.story.where) if (!S.raid && !S.over && !S.story.shut.includes(k) && !S.map.some(t => t.gate?.story === k)) openGateFor(S, k); // it waits for you, whatever happens
  for (let n = 0; !S.story.at && n < 9; n++) { const id = due(S); if (!id) break; begin(S, id, ev); }
  if (S.raid?.phase === 'throne' && S.story.done.includes('end')) epilogue(S);
  if (!S.raid && !S.report) S.story.last = S.day;
}

/* ---------- the gates of the story ---------- */

// On open land beside yours if there is any, and where no other gate of the story has been. Only your shadow goes back to where you
// were left. It never counts down, and nobody else can close it.
function openGateFor(S, key) {
  const y = S.story, g = GATES[key], used = Object.keys(y.where).filter(k => k !== key).map(k => y.where[k]), lv = Math.max(2, Math.min(Math.round(gateLevel(S.day)) + 1, S.hunter.lv + 2));
  const free = S.map.filter(t => t.land && !t.hall && !t.gate?.first && !t.gate?.story && t.i !== S.finale?.tile && !S.rivals.some(r => r.seat === t.i)), wild = t => t.owner === -1, near = t => touches(S, t), calm = t => !t.gate;
  const wish = [t => wild(t) && near(t) && calm(t), t => t.owner === 0 && calm(t), t => wild(t) && near(t), t => t.owner === 0, t => wild(t) && calm(t), () => true];
  const spots = [free.filter(t => !used.includes(t.i)), free].flatMap(l => wish.map(f => l.filter(f))).find(l => l.length);
  const t = (key === 'mirror' && free.find(t => t.i === y.where.warden)) || pick(S, spots || S.map.filter(t => t.land && !t.hall)); y.where[key] = t.i;
  t.gate = { rank: rankOf(lv), lv, sp: g.sp, days: 99, story: key };
}

/* ---------- what a scene can speak of ---------- */

const pay = S => (base, day) => Math.round(base + day * S.day), byName = sh => sh.name || `The ${kindName(sh)}`;
export function context(S, s = {}) {
  const y = S.story, d = y.did, done = id => y.done.includes(id), about = y.at?.sh ?? S.raid?.bound, front = S.raid?.battle && S.shadows.find(x => x.id === S.raid.battle.party[S.raid.battle.lead]?.ref);
  return {
    d, late: y.late, you: d.you || 'Porter', called: d.called, days: FINAL_DAY - S.day, at: S.map[s.at === 'open' ? S.finale?.tile : y.where?.[s.opens || s.gate]]?.name || 'the edge of the map',
    shade: stays(S) || !done('mirror-opens'), waiting: done('mirror-opens') && !y.shut.includes('mirror'), sh: S.shadows.find(x => x.id === about), asks: !!y.at?.asks,
    named: S.shadows.filter(x => x.name).map(x => x.name), held: S.shadows.filter(x => x.name && x.id !== about).map(x => x.name), shadows: S.shadows.length, letter: RANKS[rankOf(S.hunter.lv)], party: S.party.length, lead: front && byName(front),
    guilds: S.rivals.filter(r => r.stance !== 'gone' && r.stance !== 'war').length, dread: S.dread, bits: S.crown?.won || 0, done, pay: pay(S), list,
  };
}

/* ---------- reading ---------- */

const steps = S => { const s = sceneOf(S.story.at.id); return s.lines(context(S, s)).filter(Boolean); };
const said = x => typeof x === 'string' ? [null, x] : Array.isArray(x) ? x : x?.line ? said(x.line) : null, asks = x => !!(x?.pick || x?.ask);
export const spoken = S => S.story.at ? steps(S).slice(0, S.story.at.n + 1).map(said).filter(Boolean) : [];

// What is on screen: the line, who says it, who stands there, and what is being asked. A line right before a decision shares its screen.
// Whoever spoke stays until the scene moves somewhere else. A line can call its speaker something of its own. still: it is the room it was, looking different. shade: your shadow has spoken here. chapter: its name, on the first line of it you hear.
export function view(S) {
  const y = S.story; if (!y.at) return null;
  const s = sceneOf(y.at.id), all = steps(S), now = all[y.at.n], past = all.slice(0, y.at.n + 1), lines = past.map(said).filter(Boolean), [who, text, as] = lines[lines.length - 1];
  const moved = past.findLastIndex(x => x.place && !x.line), here = past.slice(moved + 1).map(said).filter(Boolean).map(([w]) => w).reverse();
  const shown = past.findLast(x => x.place), place = shown?.place || s.place || null, stands = w => w && w !== 'shade' && w !== INSIDE[place], by = here.find(stands) || (moved < 0 && stands(s.who) && s.who) || null;
  const v = { id: s.id, ch: s.ch, chapter: lines.length === 1 && !y.done.some(id => sceneOf(id).ch === s.ch) ? CHAPTERS[s.ch] : null, shade: here.includes('shade'), place, still: !!shown?.line, who, name: who && (as || nameOf(S, who)), voice: who && INSIDE[place] === who ? 'man' : who, text, by };
  if (now.pick) Object.assign(v, { key: now.pick, pick: now.of.map(o => ({ is: o.is, label: o.label, off: !!o.needs && !y.did[o.needs], note: noteOf(S, o) })) });
  if (now.ask) Object.assign(v, { key: now.ask, ask: { text: now.text, yes: now.yes, no: now.no } });
  return v;
}
// Every picture the scene on screen is going to need, before it needs them: ['who', id] or ['place', name].
export function cast(S) {
  const s = sceneOf(S.story.at.id), all = steps(S), who = [s.who, ...all.map(said).filter(Boolean).map(([w]) => w)], places = [s.place, ...all.map(x => x.place)];
  return [...[...new Set(who)].map(w => ['who', w]), ...[...new Set(places)].map(p => ['place', p])].filter(([, n]) => n);
}
const noteOf = (S, o) => o.needs && !S.story.did[o.needs] ? o.else : [o.give && `${describe(S, o.give)}.`, o.note].filter(Boolean).join(' ');
const about = key => (S, who) => { const x = WHO[who]?.[key]; return typeof x === 'function' ? x(S.story.did, id => S.story.done.includes(id)) : x; };
export const nameOf = about('name'), roleOf = about('role');

export function begin(S, id, ev = []) {
  const s = sceneOf(id); if (s.opens) openGateFor(S, s.opens);
  // The shadow that is called away: one that is at home rather than out on a wall, without a name rather than with one, and strong.
  const sh = s.calls && [...S.shadows].sort((a, b) => posted(S, a) - posted(S, b) || !!a.name - !!b.name || b.lv - a.lv)[0];
  S.story.at = { id, n: 0, ...(sh ? { sh: sh.id, asks: !sh.name } : {}) }; settle(S, ev);
}
const posted = (S, sh) => S.map.some(t => t.guard === sh.id);
// Goes on from where the scene stands to the next thing there is to see. Whatever is handed over on the way is handed over once.
function settle(S, ev, quick = false) {
  const y = S.story;
  for (;;) {
    const all = steps(S), x = all[y.at.n];
    if (!x) {
      const s = sceneOf(y.at.id); y.done.push(s.id); if (s.hush) y.hush = S.day + 1; y.at = null; // after some scenes it would rather not talk
      if (s.id === 'left' && S.stats.bound && !y.done.includes('first')) y.done.push('first'); // whoever has shadows by now has seen the first one get up
      if (quick && s.gist) ev.push({ t: 'toast', s: gist(S, s.id) }); // whoever skips the words still hears what happened
      return;
    }
    if (asks(x)) return;
    if (x.give) { apply(S, x.give); ev.push({ t: 'toast', s: describe(S, x.give) }); }
    if (x.note) y.did[x.note] = true;
    if (said(x) && !quick && !asks(all[y.at.n + 1])) return;
    y.at.n++;
  }
}

/* ---------- in between ---------- */

// Now and then your shadow says something on a morning with nothing else to tell: about yesterday if it can, or whatever fits.
// It is picked by the state of the game and not by its dice, so it changes nothing.
export function whisper(S, burst) {
  const y = S.story, { hurt, lost, sent } = y.saw || {}; y.saw = {};
  if (!y.done.includes('left') || (y.done.includes('mirror-opens') && !stays(S))) return null;
  const of = id => { const sh = S.shadows.find(s => s.id === id); return sh && { is: byName(sh), name: sh.name, deeds: sh.deeds, form: sh.form }; };
  const c = { ...context(S), said: id => y.said.includes(id), sh: of(S.party[0]), hurt: of(hurt), lost, sent, burst, rank: rankOf(S.hunter.lv), land: owned(S).length, war: S.rivals.some(r => r.stance === 'war'), crown: S.map.some(t => t.gate?.twist === 'crown') };
  const fits = WHISPERS.filter(w => !y.said.includes(w.id) && !y.done.includes(w.till) && (!w.when || w.when(c))), must = fits.filter(w => w.must); if (!must.length && S.day - y.hush < 2) return null;
  const from = [must, fits.filter(w => w.now), S.day < 10 ? [] : fits.filter(w => w.when), fits].find(l => l.length); if (!from) return null; // after the first days, small talk only when nothing better comes to mind
  const w = from[Math.abs(S.seed) % from.length]; y.said.push(w.id); y.hush = S.day;
  return w.say(c);
}
const gist = (S, id) => { const s = sceneOf(id); return s.gist?.(context(S, s)); };
// One line for coming back after a break: the gate of the story that waits for you, or else the last thing that was told.
export function recap(S) {
  const y = S.story, won = y.shut.find(k => !y.done.includes(`${k}-shut`)); if (won) return GATES[won].won;
  const open = Object.keys(y.where).find(k => !y.shut.includes(k)), id = open ? `${open}-opens` : [...y.done].reverse().find(id => sceneOf(id).gist);
  return id ? gist(S, id) : '';
}
export function journal(S) {
  const out = CHAPTERS.map((name, ch) => ({ ch, name, lines: S.story.done.filter(id => sceneOf(id).ch === ch).map(id => gist(S, id)).filter(Boolean) }));
  return out.filter(c => c.lines.length);
}
// Everyone who has spoken to you.
export const met = S => Object.keys(WHO).filter(who => S.story.done.some(id => sceneOf(id).lines(context(S, sceneOf(id))).some(x => Array.isArray(x) && x[0] === who)));

/* ---------- names ---------- */

export const NAME_MAX = 14;
// Letters of any language, digits, and the few marks names are written with. Nothing that cannot be seen.
export function cleanName(s) {
  const n = String(s ?? '').normalize('NFC').replace(/\p{DI}/gu, '').replace(/[^\p{L}\p{M}\p{N} '’.-]/gu, ' ').replace(/\s+/g, ' ').trim();
  return /[\p{L}\p{N}]/u.test(n) ? [...n].slice(0, NAME_MAX).join('').trim() : '';
}

/* ---------- actions while somebody is talking ---------- */

const now = S => steps(S)[S.story.at.n], on = (S, ev, quick) => { S.story.at.n++; settle(S, ev, quick); };
export const TALK = {
  next(S, a, ev) { need(!asks(now(S)), 'Decide first.'); on(S, ev); },
  skip(S, a, ev) { need(!asks(now(S)), 'Decide first.'); on(S, ev, true); },
  choose(S, a, ev) {
    const x = now(S), o = x.pick && x.of[a.k]; need(o, 'There is nothing to decide.'); need(!o.needs || S.story.did[o.needs], o.else);
    S.story.did[x.pick] = o.is;
    if (o.give) { ev.push({ t: 'toast', s: describe(S, o.give) }); apply(S, o.give); }
    on(S, ev);
  },
  call(S, a, ev) {
    const x = now(S), n = cleanName(a.s); need(x.ask, 'Nobody is asking for a name.');
    if (x.ask === 'shadow') { const sh = context(S).sh; if (sh && n) sh.name = n; }
    else if (n || x.else) S.story.did[x.ask] = n || x.else;
    on(S, ev);
  },
};

/* ---------- saves ---------- */

// Gives a campaign from before the story its place in it, and puts right whatever is damaged. The story never costs anyone a campaign.
export function mendStory(S) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : null, some = (x, ok) => Array.isArray(x) ? [...new Set(x)].filter(ok) : [], num = (n, or) => Number.isFinite(n) ? n : or;
  const had = obj(S.story), y = S.story = { ...newStory(), at: null, last: S.day, ...had };
  if (!had) {
    y.late = S.day > 1 || S.stats.raids > 0;
    if (!S.raid && !S.report && !S.over) y.at = { id: 'left', n: 0 };
  }
  y.done = some(y.done, sceneOf); y.shut = some(y.shut, k => GATES[k]); y.said = some(y.said, id => typeof id === 'string'); y.last = num(y.last, S.day); y.hush = num(y.hush, 0); y.did = obj(y.did) || {}; y.saw = obj(y.saw) || {};
  y.where = Object.fromEntries(Object.entries(obj(y.where) || {}).filter(([k, i]) => GATES[k] && S.map[i]?.land));
  for (const k of ['you', 'called']) if (y.did[k] !== undefined) { const n = typeof y.did[k] === 'string' && cleanName(y.did[k]); if (n) y.did[k] = n; else delete y.did[k]; }
  for (const sh of S.shadows) {
    if (sh.name !== undefined) { const n = typeof sh.name === 'string' && cleanName(sh.name); if (n) sh.name = n; else delete sh.name; }
    if (sh.deeds !== undefined && !obj(sh.deeds)) delete sh.deeds; if (sh.from !== undefined && !GATES[sh.from]) delete sh.from;
  }
  for (const t of S.map) if (t.gate?.story && !GATES[t.gate.story]) { delete t.gate.story; t.gate.days = 5; }
  if (S.raid?.story && !GATES[S.raid.story]) delete S.raid.story;
  y.at = obj(y.at) && sceneOf(y.at.id) ? { id: y.at.id, n: Math.max(0, Math.floor(num(y.at.n, 0))), ...(S.shadows.some(sh => sh.id === y.at.sh) ? { sh: y.at.sh, asks: !!y.at.asks } : {}) } : null;
  if (S.raid?.phase === 'throne' && !y.at) y.at = { id: 'end', n: 0 }; // nothing else can happen there
  if (y.at) y.at.n = Math.min(y.at.n, steps(S).length - 1);
  for (const k in GATES) if (!y.shut.includes(k) && (y.done.includes(`${k}-opens`) || y.at?.id === `${k}-opens`)) y.where[k] ??= S.map.find(t => t.land && !t.hall).i; // whatever you do next opens it again
}
