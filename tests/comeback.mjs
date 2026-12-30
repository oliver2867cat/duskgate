// What you find when you come back: an ending, a damaged save, a code, a phone that will not save, and thumbs that are still tapping.
import { serve, chromium } from './shot.mjs';
import { newGame, encodeSave, skillDue } from '../js/game.js';
import * as W from '../js/world.js';
import { ENDINGS } from '../js/script.js';
import * as bot from './bot.mjs';

const STOP = Symbol('stop'), copy = x => structuredClone(x);
const until = (S, wish, skill = 'keen') => { try { while (!S.over) bot.playDay(S, skill, () => { if (wish(S)) throw STOP; }); } catch (e) { if (e !== STOP) throw e; return S; } return wish(S) ? S : null; };
const quiet = S => !S.raid && !S.report && !S.story.at, port = 4622, server = await serve(port), url = `http://localhost:${port}/`, browser = await chromium.launch(), faults = []; let passed = 0;
const ok = (what, yes, more = '') => { if (yes) passed++; else faults.push(`FAILED ${what} ${more}`); console.log(yes ? 'ok  ' : 'FAIL', what); };
async function phone(put = {}, { allow = [], blind = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), page = await ctx.newPage(); page.setDefaultTimeout(4000); page.setDefaultNavigationTimeout(20000);
  const tap = page.tap.bind(page); page.tap = async (...a) => { await page.waitForTimeout(370); return tap(...a); }; // two taps meant as two have a moment between them
  const own = []; page.on('pageerror', e => own.push(e.message)); page.on('console', m => m.type() === 'error' && !/service ?worker/i.test(m.text()) && own.push(m.text().slice(0, 160)));
  await page.goto(url); await page.evaluate(put => { localStorage.clear(); for (const k in put) localStorage.setItem(k, typeof put[k] === 'string' ? put[k] : JSON.stringify(put[k])); }, put); if (!blind) await page.reload(); await page.evaluate(() => { window.beats = []; addEventListener('click', e => window.beats.push(e.timeStamp), true); }); await page.waitForTimeout(120);
  const p = { page, ctx, own, text: () => page.evaluate(() => document.getElementById('app').innerText.replace(/\s+/g, ' ').trim()), told: () => page.evaluate(() => [...document.querySelectorAll('#toast p')].map(p => p.textContent).join(' | ')),
    get: k => page.evaluate(k => localStorage.getItem(k), k), S: () => page.evaluate(() => JSON.parse(localStorage.getItem('duskgate.save'))), rest: ms => page.waitForTimeout(ms),
    at: async sel => { const b = await (await page.waitForSelector(sel)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; },
    // Taps on and on. Says how long the longest pause between two taps came out: on a busy computer a quick thumb turns into a slow one, and a slow tap is meant.
    burst: async (at, n, gap) => { for (let k = 0; k < n; k++) { await page.touchscreen.tap(...at); await page.waitForTimeout(gap); } return page.evaluate(() => Math.max(0, ...window.beats.slice(1).map((t, k) => t - window.beats[k]))); },
    // Hears people out: skips the words, and takes the last answer where one is wanted.
    hear: async () => { for (let n = 0; n < 20 && await page.$('.scene'); n++) { const c = await page.$$('.scene .choices button:not([disabled])'); await page.waitForTimeout(c.length ? 900 : 400); if (c.length) await c.at(-1).tap(); else await page.tap('.scene .skip'); await page.waitForTimeout(400); } },
    done: async () => { const bad = own.filter(e => !allow.some(a => a.test(e))); if (bad.length) faults.push(`error: ${bad[0]}`); await ctx.close(); } };
  return p;
}
const ui = ago => ({ tab: 'map', sel: null, at: Date.now() - ago }), HOUR = 3600e3, SAVE = 'duskgate.save', PREV = 'duskgate.yesterday', UI = 'duskgate.ui';
const day20 = until(newGame(5), S => S.day >= 20 && quiet(S)), day19 = until(newGame(5), S => S.day >= 19 && quiet(S)), day9 = until(newGame(8, 'story'), S => S.day >= 9 && quiet(S)); day20.event = null;

await Promise.all([async () => { /* ---------- put away without being closed ---------- */
  const fight = until(newGame(5), S => S.raid?.battle?.phase === 'act' && S.raid.battle.round > 1 && !S.story.at), away = (p, min) => p.page.evaluate(ms => { const real = Date.now, set = hid => { for (const [k, v] of [['hidden', hid], ['visibilityState', hid ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; set(true); Date.now = () => real() + ms; set(false); Date.now = real; }, min * 60e3);
  const p = await phone({ [SAVE]: fight, [UI]: ui(0) }), before = await p.text(), was = JSON.stringify(await p.S()); ok('it opens in the fight', !!await p.page.$('.moves')); await away(p, 5); await p.rest(120); ok('back after five minutes, nothing has moved', await p.text() === before);
  await away(p, 45); await p.rest(120); ok('back after three quarters of an hour, it says where you were', !await p.page.$('.moves') && /Continue/.test(await p.text()) && /The story so far/.test(await p.text()), await p.text()); await p.page.tap('text=Continue'); await p.rest(120); ok('and goes on in the same fight', await p.text() === before && JSON.stringify(await p.S()) === was, await p.text());
  await p.done();
  const q = await phone({ [SAVE]: day20, [UI]: ui(HOUR) }); await q.page.tap('text=How to play'); await q.rest(120); const sheet = await q.page.evaluate(() => document.querySelector('.sheet').innerText); await away(q, 45); await q.rest(120); ok('what was open on the title stays open', await q.page.evaluate(() => document.querySelector('.sheet')?.innerText) === sheet); await q.done();
}, async () => { /* ---------- an ending waits for you ---------- */
  let result = null; for (let s = 1; !result; s++) result = until(newGame(s * 11, 'story'), S => S.raid?.phase === 'throne');
  const won = copy(result), lost = { ...copy(day20), day: 61, over: 'lost' }; bot.listen(won); result.hunter.skills = ['cut']; // a choice of skill is still open
  for (const [name, S, says] of [['won', won, ENDINGS[won.story.did.end].name], ['lost', lost, ENDINGS.lost.name]]) {
    const p = await phone({ [SAVE]: S, [UI]: ui(HOUR) }); ok(`${name}: an hour later the ending can still be seen`, !!await p.page.$('text=See how it ended'));
    await p.page.tap('text=New campaign'); ok(`${name}: a new campaign says what it replaces`, /finished/.test(await p.text())); await p.page.tap('[aria-label="Close"]');
    if (await p.page.$('text=See how it ended')) await p.page.tap('text=See how it ended'); ok(`${name}: and there it is`, (await p.text()).includes(says)); await p.done();
  }
  const p = await phone({ [SAVE]: result, [UI]: ui(HOUR) }); await p.page.tap('text=Continue'); await p.rest(120); ok('closed on the last blow: what comes after it is still to be told', !!await p.page.$('.scene') && !/See how it ended/.test(await p.text()), await p.text());
  await p.hear(); const end = await p.text(), S = await p.S(); ok('nothing asks for a skill over the ending', S.over === 'won' && end.includes(ENDINGS[S.story.did.end].name) && !end.includes('Choose a skill'), end); await p.done();
}, async () => { /* ---------- a new rank ---------- */
  const S = until(newGame(5), S => S.raid?.phase === 'done' && !S.story.at && skillDue(S)), up = 'text=/^You are now/'; let p = await phone({ [SAVE]: S, [UI]: ui(0) }); await p.page.tap('text=Back to the map'); await p.rest(400); await p.hear(); const card = await p.page.evaluate(() => document.querySelector('.sheet')?.innerText || '');
  ok('a new rank opens its card', /Choose a skill/.test(card), card); await p.page.reload(); await p.rest(300); ok('closing the app on it brings it back', await p.page.evaluate(() => document.querySelector('.sheet')?.innerText || '') === card); const later = await p.S(); await p.done();
  p = await phone({ [SAVE]: later, [UI]: { ...ui(HOUR), rank: true } }); ok('not over the title', !await p.page.$('.sheet')); await p.page.tap('text=Continue'); await p.rest(400); ok('and an hour later too', /Choose a skill/.test(await p.text()), await p.text()); await p.page.tap('[aria-label="Close"]'); await p.rest(400); await p.page.reload(); await p.rest(300); ok('put aside, it stays aside', !await p.page.$('.sheet')); await p.done();
}, async () => { /* ---------- a damaged save ---------- */
  const text = JSON.stringify(day20), bend = f => { const S = copy(day20); f(S); return S; }, wrecks = {
    'cut off half way': text.slice(0, text.length >> 1), 'empty': '', 'another version': bend(S => { S.v = 99; }), 'no gear': bend(S => { delete S.hunter.gear; }), 'no quests': bend(S => { delete S.quests; }), 'no guilds': bend(S => { delete S.rivals; }),
    'ten regions': bend(S => { S.map.length = 10; }), 'a kind nobody knows': bend(S => { S.shadows[0].sp = 'unicorn'; }), 'a building nobody knows': bend(S => { W.owned(S).find(t => t.b).b.type = 'casino'; }), 'a number that is none': bend(S => { S.gold = null; }),
    'half a fight': bend(S => { S.raid = { kind: 'gate', phase: 'battle' }; }), 'a gate of no kind': bend(S => { S.map.find(t => t.gate).gate.sp = 'x'; }) };
  for (const [name, wreck] of Object.entries(wrecks)) for (const back of [true, false]) {
    const p = await phone({ [SAVE]: wreck, [UI]: ui(HOUR), ...(back ? { [PREV]: day19 } : {}) }, { allow: [/./] }), said = await p.told(), offers = (await p.text()).includes('Continue');
    ok(`${name}: ${back ? 'goes back to the day before and says so' : 'says so when there is no older copy'}`, back ? said === 'Your save was damaged. Went back to day 19.' && offers : said === 'Your save was damaged and could not be opened.' && !offers, `${said} ${offers}`);
    if (back) ok(`${name}: the damaged one is kept aside`, await p.get('duskgate.damaged') === (typeof wreck === 'string' ? wreck : JSON.stringify(wreck)));
    await p.ctx.close();
  }
  // Small things are put right, not thrown away.
  const loose = bend(S => { S.party = [S.party[0], 987]; W.owned(S)[1].guard = 988; S.map.find(t => t.gate).gate.sent = [989]; }), p = await phone({ [SAVE]: loose, [UI]: ui(HOUR), [PREV]: day19 }); await p.page.tap('text=Continue'); for (const t of ['Shadows', 'Hunter', 'Research', 'Guilds', 'Map']) await p.page.tap(`nav >> text=${t}`);
  const S = await p.S(); ok('a shadow that is gone is taken off its post, and the campaign goes on', S.day === 20 && S.party.length === 1 && S.map.every(t => t.guard !== 988 && !t.gate?.sent?.length)); await p.done();
}, async () => { /* ---------- save codes ---------- */
  const load = async code => { const p = await phone({ [SAVE]: day20, [UI]: ui(HOUR) }, { allow: [/TypeError/] }); await p.page.tap('text=Load code'); await p.page.fill('#paste', code); await p.page.tap('.sheet button.go'); await p.rest(120); return p; };
  let p = await load(encodeSave(day9)); ok('a good code opens', (await p.S()).day === 9 && /Loaded day 9/.test(await p.told())); ok('the campaign it replaced stays as the older copy', JSON.parse(await p.get(PREV) || 'null')?.day === 20); await p.done();
  for (const [name, f] of [['without quests', S => { delete S.quests; }], ['without shadows', S => { delete S.shadows; }], ['with ten regions', S => { S.map.length = 10; }], ['with half a fight', S => { S.raid = { phase: 'battle', kind: 'gate' }; }]]) {
    const S = copy(day9); f(S); p = await load(encodeSave(S)); ok(`a code ${name} is refused and your campaign is untouched`, /damaged or incomplete/.test(await p.told()) && (await p.S()).day === 20, await p.told()); await p.done();
  }
}, async () => { /* ---------- a phone that will not save ---------- */
  const p = await phone({ [SAVE]: day20, [UI]: ui(0) }, { allow: [/./] }); await p.page.evaluate(() => { const set = Storage.prototype.setItem; window.full = true; Storage.prototype.setItem = function (...a) { if (window.full) throw new DOMException('full', 'QuotaExceededError'); return set.apply(this, a); }; });
  await p.page.tap('nav >> text=Hunter'); ok('it says so at once', /not saving/.test(await p.told())); await p.page.evaluate(() => document.getElementById('toast').replaceChildren());
  for (const t of ['Shadows', 'Map', 'Guilds']) await p.page.tap(`nav >> text=${t}`); ok('and goes on showing it', /Not saving/.test(await p.text()), await p.text()); ok('without repeating the message', !await p.told());
  await p.page.tap('[aria-label="Menu"]'); const menu = await p.text(); ok('the menu does not claim otherwise', !/saves after every tap/.test(menu) && /save code/i.test(menu), menu); await p.page.tap('[aria-label="Close"]');
  await p.page.evaluate(() => { window.full = false; }); await p.page.tap('nav >> text=Map'); await p.page.tap('nav >> text=Hunter'); ok('and stops once there is room', !/Not saving/.test(await p.text())); await p.page.tap('[aria-label="Menu"]'); ok('and the menu says it saves again', /saves after every tap/.test(await p.text())); await p.done();
}, async () => { /* ---------- quick thumbs ---------- */
  const room = S => { S.shadows = S.shadows.filter(s => S.party.includes(s.id)); return S; };
  const boss = until(room(copy(day20)), S => S.raid?.phase === 'battle' && S.raid.battle.phase === 'act' && S.raid.battle.enemy.kind === 'boss' && !S.raid.battle.queue.length && !S.raid.story && !S.story.at); boss.raid.battle.enemy.hp = 1; boss.raid.battle.enemy.st.shield = 0; boss.raid.battle.intent = 'none'; boss.ess = 400; boss.raid.battle.skillUsed = false; boss.raid.battle.mana = 9;
  for (const spot of ['.skills button', '.moves button >> nth=2', '.moves button >> nth=3', '.bench button >> nth=1']) for (const gap of [90, 170, 260]) for (let again = 1, sure = false; !sure; again++) {
    const p = await phone({ [SAVE]: boss, [UI]: ui(0) }), at = await p.at(spot); await p.page.tap('.moves button >> nth=0'); const slow = await p.burst(at, gap > 200 ? 6 : 9, gap) > 340, S = await p.S();
    if (slow && again < 8) { await p.done(); continue; } sure = true; if (slow) { faults.push(`too busy a computer to tap every ${gap} ms`); await p.done(); continue; }
    ok(`tapping on where "${spot}" was, every ${gap} ms, spends nothing on the next screen`, S.raid?.phase === 'bind' && S.raid.bind.tries === 3 && S.ess >= 400, JSON.stringify([S.raid?.phase, S.raid?.bind?.tries, S.ess]));
    await p.rest(450); await p.page.tap('text=/^Tell it to get up/'); await p.rest(50); ok('after a breath the next tap counts', (await p.S()).raid.bind.tries === 2); await p.done();
  }
  { const p = await phone({ [SAVE]: boss, [UI]: ui(0) }); await p.page.tap('.moves button >> nth=0'); await p.rest(500); const at = await p.at('text=/^Tell it to get up/'); await p.burst(at, 1, 60); await p.burst(at, 16, 200); ok('someone who never stops tapping is not locked out for long', (await p.S()).raid.phase !== 'bind' || (await p.S()).raid.bind.tries < 2, `${(await p.S()).raid.bind?.tries} tries left`); await p.done(); }
  const rooms = until(copy(day20), S => S.raid?.phase === 'doors' && S.raid.idx === 0 && S.raid.rooms > 2 && !S.story.at); rooms.raid.doors = [{ type: 'cache' }, { type: 'cache' }];
  let p = await phone({ [SAVE]: rooms, [UI]: ui(0) }); await p.burst(await p.at('.doors button >> nth=0'), 6, 150); ok('one door at a time', (await p.S()).raid.idx === 1); await p.done();
  p = await phone({ [SAVE]: day20, [UI]: ui(0) }); await p.burst(await p.at('text=End day'), 6, 150); ok('the night report is not tapped away unread', (await p.S()).day === 21 && !!(await p.S()).report); await p.rest(450); await p.page.tap('text=Begin the day'); ok('and closes when you mean it', !(await p.S()).report); await p.done();
  const long = copy(boss), e = long.raid.battle.enemy; e.max = e.hp = 1e6; for (const u of long.raid.party) u.max = u.hp = 1e6; p = await phone({ [SAVE]: long, [UI]: ui(0) }); const round = (await p.S()).raid.battle.round; await p.burst(await p.at('.moves button >> nth=0'), 10, 200); ok('quick play inside a fight is not held up', (await p.S()).raid.battle.round >= round + 4, `${(await p.S()).raid.battle.round - round} rounds`); await p.done();
  const prize = until(room(copy(day20)), S => S.raid?.phase === 'bind' && !S.story.at); p = await phone({ [SAVE]: prize, [UI]: ui(0) }); await p.page.tap('text=/^Let it go/'); await p.rest(80); ok('letting a shadow go asks first', (await p.S()).raid.phase === 'bind' && /gone for good/.test(await p.text()), await p.text());
  if (await p.page.$('.sheet button.gate')) await p.page.tap('.sheet button.gate'); await p.rest(80); ok('and then does it', (await p.S()).raid.phase === 'done'); await p.done();
}].map(f => f().catch(e => faults.push(`stopped: ${e.stack.split('\n').filter(l => /page\.|comeback/.test(l)).slice(0, 2).join(' ')}`))));
await browser.close(); server.close(); console.log(`${passed} passed\n${faults.length ? faults.join('\n') : 'no faults'}`); process.exit(faults.length ? 1 : 0);
