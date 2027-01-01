// Start-up, saving, taps.
import { newGame, act, decodeSave, validSave, skillDue } from './game.js';
import { formFor, carried } from './world.js';
import * as U from './ui.js';
import { raidView, retreatSheet, play, flash, setOf, camera } from './raidui.js';
import { sceneView } from './sceneui.js';
import { view, cast, cleanName, TALK } from './story.js';
import { storyPic } from './raid.js';
import { GATES } from './script.js';
import { drawMap, onReady, tileAt, MAP_W, MAP_H } from './map.js';
import { sound, voice, wake, setSound, soundOn } from './sound.js';

const app = document.getElementById('app'), toasts = document.getElementById('toast'), heard = document.getElementById('heard');
const KEY = 'duskgate.save', PREV = 'duskgate.yesterday', UI = 'duskgate.ui', ENDS = 'duskgate.endings';
const HOME = { tab: 'map', sel: null, sheet: null, title: false, rank: false }; // rank: the card of a new rank was up when the app was closed
let S = null, ui = { ...HOME, title: true }, busy = false, skip = false, tick = 0, waiting = []; // waiting: news from a fight, kept until everybody has had their say
// offline: 'getting' while files are being stored, 'broken' if that was cut off, then 'ready', or 'none' where that is not allowed
const env = { offline: '', unsaved: false, endings: [] };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const talking = () => !ui.title && S?.story.at;
document.documentElement.classList.toggle('home', navigator.standalone === true); // from an iPhone's home screen: see #edge in the style sheet

/* ---------- saving ---------- */

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const parse = s => { try { return JSON.parse(s); } catch { return null; } };
const write = (k, s) => { try { localStorage.setItem(k, s); return true; } catch { return false; } };
function save() {
  const kept = !S || write(KEY, JSON.stringify(S));
  if (!kept && !env.unsaved) toast('This browser is not saving. Copy a save code from the menu before you leave.');
  env.unsaved = !kept; // the screen goes on saying so until a save works again
  write(UI, JSON.stringify({ tab: ui.tab, sel: ui.sel, rank: ui.rank || ui.sheet?.type === 'rank', at: Date.now() }));
}

/* ---------- drawing ---------- */

const map = document.createElement('canvas');
map.width = MAP_W * 6; map.height = MAP_H * 6;
const redrawMap = () => map.isConnected && S && drawMap(map, S, ui.sel, tick);
onReady(redrawMap);
map.setAttribute('role', 'img'); map.setAttribute('aria-label', 'Map of regions. Tap one to see what is there.');
function look(e) {
  const r = map.getBoundingClientRect(), k = Math.min(r.width / MAP_W, r.height / MAP_H);
  const i = tileAt((e.clientX - r.left - (r.width - MAP_W * k) / 2) / k, (e.clientY - r.top - (r.height - MAP_H * k) / 2) / k);
  ui.sel = i >= 0 && S.map[i].land && ui.sel !== i ? i : null;
  save(); render();
}
// While people talk, whoever stays is the same element from line to line, so stepping back into the dark is a movement and not a cut.
// So is the button that goes on, or VoiceOver would lose its place with every line. A room that looks different comes up over what it was before.
function goOn(old, next) {
  let over = false; const here = new Set(), box = old.querySelector('.says'), says = next.querySelector('.says'), on = box.querySelector('.on');
  old.className = next.className; old.style.cssText = next.style.cssText; if (next.dataset.a) old.dataset.a = next.dataset.a; else delete old.dataset.a;
  if (on && says.querySelector('.on')) {
    for (const c of [...box.children]) if (c !== on) c.remove();
    box.prepend(...[...says.children].filter(c => !c.matches('.on'))); says.remove(); here.add(box); for (const a of on.getAnimations()) { a.cancel(); a.play(); }
  }
  for (const n of [...next.children]) {
    const same = [...old.children].find(o => n.dataset.who ? o.dataset.who === n.dataset.who && o.innerHTML === n.innerHTML : n.matches('.place') && o.getAttribute('src') === n.getAttribute('src'));
    if (same) same.className = n.className; else { old.append(n); over ||= n.matches('.still'); } here.add(same || n);
  }
  for (const c of [...old.children]) if (!here.has(c) && !(over && c.matches('.place'))) c.remove();
}
// Puts new HTML on the screen but keeps picture elements that are still wanted, so nothing flickers.
function show(html) {
  const kept = new Map(), box = document.createElement('div'), told = app.querySelector(':scope > .scene:only-child');
  if (told) { box.innerHTML = html; const next = box.firstElementChild; if (box.children.length === 1 && next.matches('.scene')) return goOn(told, next); }
  for (const i of app.querySelectorAll('img')) { const k = i.getAttribute('src'); if (!kept.has(k)) kept.set(k, []); kept.get(k).push(i); }
  box.innerHTML = html;
  for (const n of box.querySelectorAll('img')) {
    const o = kept.get(n.getAttribute('src'))?.shift(); if (!o) continue;
    o.getAnimations().forEach(a => a.cancel()); o.className = n.className; o.style.cssText = n.style.cssText; n.replaceWith(o);
  }
  app.replaceChildren(...box.childNodes);
}
const loaded = new Map(); // fetched before they are needed: the boss, and what it looks like fallen and bound
function preload() {
  const R = S.raid, f = R && formFor(R.lv), all = S.story.at ? cast(S).map(([kind, n]) => kind === 'place' ? `img/place-${n}.webp` : /src="([^"]+)/.exec(U.face(S, n))[1]) : [];
  if (R) all.push(`img/place-${setOf(R)}.webp`, ...(R.kind === 'final' ? ['flame', 'thorn', 'stone', 'storm', 'tide'].map(e => U.src('sovereign', 0, e)) : R.story ? ['img/place-hall.webp', `img/${storyPic(S, R.story)}.webp`, U.src(R.sp, Math.max(0, f - 1), 'shadow'), ...(GATES[R.story].self ? [] : [`img/${R.battle?.enemy.pic || storyPic(S, R.story)}-fell.webp`])] : [U.src(R.sp, f), U.src(R.sp, f, 'fell'), U.src(R.sp, Math.max(0, f - 1), 'shadow')]));
  if (R) for (const g of [...(Array.isArray(R.doors) ? R.doors.map(d => d?.prize) : []), R.prize, R.left, R.find, carried(S, S.map[R.i]?.gate)]) if (g?.id) all.push(`img/gear-${g.id}.webp`);
  for (const s of all) if (!loaded.has(s)) { const i = new Image(); i.src = s; loaded.set(s, i); }
}
// How far down you are is kept while the same page or the same sheet is drawn again. Another one opens at its top.
let lastSheet = null, lastPage = null;
const pageNow = () => `${ui.tab} ${ui.sel}`, scrolls = () => [...app.querySelectorAll('main,.body,.sheet,.skills')].map(e => [e.matches('.sheet') ? `sheet ${lastSheet}` : `${e.className.split(' ')[0]} ${lastPage}`, e]);
function render() {
  const at = Object.fromEntries(scrolls().map(([k, e]) => [k, [e.scrollTop, e.scrollLeft]]));
  let h;
  const talk = talking();
  if (S?.over && !ui.title) remember(S.over === 'won' ? S.story.did.end : 'lost');
  if (ui.title || !S) h = U.titleView(S, env);
  else if (talk) h = sceneView(S);
  else if (S.raid) h = raidView(S);
  else if (S.over) h = U.overView(S, env);
  else h = (ui.tab === 'map' ? '' : U.place('tide', 'dim')) + U.hud(S, env) + (ui.tab === 'map' ? `<div class="mapview"><div class="mapbox"></div>${U.panel(S, ui.sel)}</div>` : { shadows: U.shadowsView, hunter: U.hunterView, tech: U.techView, guilds: U.guildsView }[ui.tab](S)) + U.nav(S, ui.tab);
  const home = !ui.title && S && !S.raid && !S.over, open = talk ? null : home && S.report ? { type: 'report' } : ui.sheet || (home && S.waiting ? { type: 'waiting' } : null); // a sheet waits until everything is said, and what somebody brought you until the others are closed
  if (open) h += open.type === 'retreat' ? (S.raid ? `<div class="veil" data-a='{"ui":"veil"}'><section class="sheet" role="dialog" aria-modal="true" aria-label="Leave the raid">${retreatSheet(S)}</section></div>` : '') : U.sheet(S, open, env);
  if (open && open.type === lastSheet) h = h.replace('class="sheet"', 'class="sheet still"');
  lastSheet = open?.type ?? null; lastPage = pageNow();
  show(h);
  hear(talk ? view(S) : null);
  if (talk) full = performance.now() + (still.matches ? 250 : app.querySelectorAll('.line [style]').length * WORD + 180);
  if (S && (S.raid || talk)) preload();
  const box = app.querySelector('.mapbox');
  if (box) { box.append(map); drawMap(map, S, ui.sel, tick); }
  for (const [k, e] of scrolls()) if (at[k]) [e.scrollTop, e.scrollLeft] = at[k];
}
// A screen reader says each new line of a scene once, with what is asked, and in a fight what the foe does next. The place it listens to has to outlive the screen.
function hear(v) {
  const s = v ? `${v.who ? `${v.name}: ` : ''}${v.text}${v.ask ? ` ${v.ask.text}` : v.pick ? ` You decide: ${v.pick.filter(o => !o.off).map(o => o.label).join(', or: ')}.` : ''}` : document.getElementById('intent')?.textContent || '';
  if (heard.textContent !== s) heard.textContent = s;
}
function toast(s) {
  const p = document.createElement('p'); p.textContent = s; toasts.append(p);
  while (toasts.children.length > 3) toasts.firstChild.remove();
  setTimeout(() => p.remove(), Math.max(2600, s.length * 55));
}

// Which endings this phone has seen, whatever campaign they belonged to.
function remember(end) { if (!end || env.endings.includes(end)) return; env.endings.push(end); write(ENDS, JSON.stringify(env.endings)); }

/* ---------- taps ---------- */

const pause = ms => skip ? Promise.resolve() : new Promise(r => { const t0 = performance.now(), f = () => skip || performance.now() - t0 >= ms ? r() : setTimeout(f, 24); f(); });
// A burst of taps, say to hurry a fight along, must not press anything on the screen that comes after it.
// Once the screen has changed, taps count again after the thumb has rested for a moment, or after two seconds whatever it does.
// A decision in the story is made once, so for that the thumb has to have rested longer, however long it has been at it.
// The second half of a double tap must not press what its first half brought up under the thumb. A switch or a keyboard presses at no place at all.
const REST = 350, LONG = 2000, NEAR = 40, THINK = 700, asks = () => !!app.querySelector('.scene.asks'), scene = () => [S.raid?.phase, S.raid?.idx, S.raid?.battle?.phase, S.raid?.bind?.tries, !!S.report, S.over, S.story.at?.id].join();
let lastTap = -THINK, rested = true, shown = 0, first = { on: null };
const WORD = 22; let full = 0; // the words of a line come one after the other, this many milliseconds apart, and are all there at `full`
const KEEP = new Set(['train', 'temper', 'party', 'lead', 'evolve', 'send', 'wear', 'give', 'gear', 'unpack', ...Object.keys(TALK)]); // these leave their sheet open, or waiting
async function doAct(a) {
  if (a.field) { a = { ...a, s: document.getElementById(a.field).value }; delete a.field; if (!cleanName(a.s)) return toast('A name needs at least one letter or number.'); }
  const was = S.raid && !S.story.at && structuredClone(S.raid), at = scene(), before = a.type === 'endDay' ? JSON.stringify(S) : null, form = a.type === 'evolve';
  const out = act(S, a);
  if (out.err) return toast(out.err);
  if (scene() !== at) rested = false;
  if (before) write(PREV, before);
  // The result is saved before the animation plays, so closing the app mid-animation loses nothing.
  if (!KEEP.has(a.type)) ui.sheet = a.type === 'name' ? { type: 'shadow', id: a.id } : null; else if (a.type === 'give' && ui.sheet?.type === 'hand') ui.sheet = { type: 'shadow', id: ui.sheet.id };
  if (['gate', 'final', 'siege', 'field', 'endDay'].includes(a.type)) ui.sel = null;
  if (a.type === 'finish' && !S.over && skillDue(S)) ui.sheet = { type: 'rank' };
  if (a.type === 'closeReport' && S.event) ui.sheet = { type: 'event' };
  save();
  if (was && out.ev.length) {
    busy = true; skip = false;
    try { await play(S, was, out.ev, pause); } catch (e) { console.error(e); }
    busy = false;
  }
  const cut = was ? camera() : null; render(); cut?.(); shown = performance.now();
  if (talking()) voice(view(S).voice);
  if (['gate', 'final', 'siege', 'field', 'back'].includes(a.type)) { flash(['final', 'back'].includes(a.type) ? '#8a35ff' : '#2f8dff', 700); sound('gate'); }
  if (a.type === 'endDay') sound('day');
  const ups = {}, say = [];
  for (const e of out.ev) { if (e.t === 'toast') say.push(e.s); if (e.t === 'xp') for (const u of e.ups) ups[u.name] = u.lv; }
  if (Object.keys(ups).length) say.push(`Level up: ${Object.entries(ups).map(([n, l]) => `${n} ${l}`).join(', ')}`);
  if (talking() && !TALK[a.type]) { waiting.push(...say.splice(0)); toasts.replaceChildren(); } else if (!talking()) { if (!S.over) say.unshift(...waiting); waiting = []; }
  say.forEach(toast);
  if (say.some(s => /^Level up/.test(s)) || ['stat', 'train', 'temper', 'gear', 'absorb'].includes(a.type)) sound('level');
  if (['wear', 'give'].includes(a.type)) sound('guard');
  if (form) { sound('rise'); flash('#8a4dff', 900); }
}
const VIEW = {
  tab(a) { ui.tab = a.to; ui.sheet = null; },
  sheet(a) { ui.sheet = a; },
  close() { ui.sheet = null; },
  veil() { if (ui.sheet?.type === 'name') { document.getElementById('name').blur(); return true; } ui.sheet = null; }, // beside a name being typed: only the keyboard goes
  title() { ui.sheet = null; ui.title = true; },
  sound() { setSound(!soundOn()); },
  resume() { ui.title = false; ui.sheet = ui.rank ? { type: 'rank' } : null; ui.rank = false; },
  new(a) { S = newGame((Math.random() * 2 ** 31) | 0, a.level); ui = { ...HOME }; waiting = []; },
  find(a) { ui.sel = a.i; },
  copy() {
    const t = document.getElementById('code'); t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
    const fall = () => { let ok = false; try { ok = document.execCommand('copy'); } catch { /* shown below */ } toast(ok ? 'Copied' : 'Press and hold the code to copy it'); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t.value).then(() => toast('Copied'), fall); else fall();
    return true;
  },
  load() {
    const mine = S && JSON.stringify(S);
    if (!open(decodeSave(document.getElementById('paste').value), HOME)) { toast('That code is damaged or incomplete. Copy the whole thing and try again.'); return true; }
    if (mine) write(PREV, mine); // the campaign it replaces stays as the older copy
    toast(`Loaded day ${S.day}`);
  },
};
// Asks the phone, without a prompt, not to clear the campaign when it runs low on space.
const keep = () => { try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch { /* optional */ } };
app.addEventListener('click', keep, { once: true });
app.addEventListener('click', e => {
  wake();
  const b = e.target.closest('[data-a]'), on = e.target === map ? 'map' : b?.dataset.a, gap = e.timeStamp - lastTap, quick = gap < REST; lastTap = e.timeStamp;
  if (busy) { skip = true; return; } // a tap during an animation finishes it
  if (quick && first.on && (e.clientX || e.clientY) && (on !== first.on || on === 'map') && Math.hypot(e.clientX - first.x, e.clientY - first.y) < NEAR && e.timeStamp - first.t < LONG) return;
  first = { on, x: e.clientX, y: e.clientY, t: e.timeStamp };
  if (quick && !rested && e.timeStamp - shown < LONG) return;
  rested = true;
  if (on === 'map') return look(e);
  if (talking() && e.timeStamp < full && !/"skip"/.test(b?.dataset.a)) { full = 0; app.querySelector('.scene').classList.add('full'); return; } // so does a tap while words are still coming
  if (!b || b.disabled) return;
  if (gap < THINK && asks()) { if (!toasts.children.length) toast('Wait a moment before you answer.'); return; }
  const a = JSON.parse(b.dataset.a);
  if (a.ui === 'veil' && e.target !== b) return;
  if (!a.ui) return void doAct(a);
  if (!VIEW[a.ui](a)) { save(); render(); }
});
document.addEventListener('gesturestart', e => e.preventDefault());
// The keyboard's own button does the same as the one beside the name.
app.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.id !== 'name') return; e.preventDefault(); const b = app.querySelector('[data-a*="field"]'); e.target.blur(); if (e.target.value.trim()) doAct(JSON.parse(b.dataset.a)); });
app.addEventListener('focusout', e => { if (e.target.id === 'name') scrollTo(0, 0); }); // a phone may leave the page pushed up after typing

/* ---------- start ---------- */

// Opens a campaign if the game can play it and draw it. If not, everything stays as it was.
function open(got, view) {
  const was = [S, ui];
  if (!validSave(got)) return false;
  try { S = got; waiting = []; ui = { ...view, title: false }; render(); if (view.title) { ui.title = true; render(); } return true; } catch (e) { console.error(e); [S, ui] = was; render(); return false; }
}
// Away for longer than this, you see where you were before you go on, whether the app was closed or only put away.
const LONG_AWAY = 30 * 60e3; let left = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { left = Date.now(); return; }
  if (!S || ui.title || Date.now() - left < LONG_AWAY) return;
  ui.rank ||= ui.sheet?.type === 'rank'; ui.sheet = null; ui.title = true;
  if (busy) skip = true; else render(); // a fight still being played out draws the screen itself when it is through
});
function start(hot) {
  const seen = parse(read(ENDS)); if (Array.isArray(seen)) env.endings = seen;
  const text = read(KEY), last = parse(read(UI)), title = hot?.S ? !!hot.title : !(Date.now() - last?.at < LONG_AWAY);
  const rank = last?.rank === true, view = { ...HOME, title, ...(['map', 'shadows', 'hunter', 'tech', 'guilds'].includes(last?.tab) ? { tab: last.tab, sel: last.sel } : {}), ...(title ? { rank } : { sheet: rank ? { type: 'rank' } : null }) };
  if (open(text === null ? hot?.S : parse(text), view)) return;
  if (text === null) return render();
  write('duskgate.damaged', text); // kept aside, so nothing is lost for good
  toast(open(parse(read(PREV)), { ...HOME, title: true }) ? `Your save was damaged. Went back to day ${S.day}.` : 'Your save was damaged and could not be opened.');
  if (!S) render();
}
setInterval(() => { if (document.hidden || still.matches || busy || !map.isConnected) return; tick++; redrawMap(); }, 120);
document.fonts?.ready.then(redrawMap);

const hotSwap = window.claude?.hot;
hotSwap?.snapshot?.(() => ({ S, title: ui.title }));
if (hotSwap?.ready) hotSwap.ready(start); else start(hotSwap?.data);

const tell = s => { env.offline = s; const o = document.getElementById('offline'); if (o) o.textContent = U.offlineText(env); };
const stock = () => navigator.serviceWorker.register('sw.js').then(r => {
  const w = r.installing; r.addEventListener('updatefound', () => { const n = r.installing; if (r.active) n?.addEventListener('statechange', () => { if (n.state === 'installed') tell('newer'); }); });
  if (!r.active) { tell('getting'); w?.addEventListener('statechange', () => { if (w.state === 'redundant' && !r.active) { tell('broken'); addEventListener('online', stock, { once: true }); } }); }
  return navigator.serviceWorker.ready;
}).then(r => tell(r.waiting ? 'newer' : 'ready')).catch(() => tell('none'));
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) stock(); else tell('none');
