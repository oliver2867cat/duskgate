// Plays the real app on an emulated phone: a first campaign by touch, closing it mid-fight, then all of it again with no connection.
import { serve, chromium } from './shot.mjs';
const port = 4491, server = await serve(port), browser = await chromium.launch(), faults = [], passed = [];
const ok = (what, yes, more = '') => { if (yes) passed.push(what); else faults.push(`FAILED ${what} ${more}`); console.log(yes ? 'ok  ' : 'FAIL', what); };
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), page = await ctx.newPage();
page.on('pageerror', e => faults.push(`error: ${e.message}`)); page.on('console', m => m.type() === 'error' && faults.push(`console: ${m.text()} ${m.location().url}`));
page.setDefaultTimeout(6000);
// Counts the sounds that start, since nobody can listen here.
await page.addInitScript(() => { const A = window.AudioContext, start = OscillatorNode.prototype.start; window.heard = { rigs: [], notes: 0 }; window.AudioContext = class extends A { constructor(...a) { super(...a); heard.rigs.push(this); } }; OscillatorNode.prototype.start = function (...a) { heard.notes++; return start.apply(this, a); }; });
const heard = () => page.evaluate(() => ({ state: heard.rigs[0]?.state ?? 'none', rigs: heard.rigs.length, notes: heard.notes }));
const S = () => page.evaluate(() => JSON.parse(localStorage.getItem('duskgate.save')));
// Two taps that are meant as two have a moment between them, and the game goes by that.
const tap = page.tap.bind(page); page.tap = async (...a) => { await page.waitForTimeout(370); return tap(...a); };
const text = () => page.evaluate(() => document.getElementById('app').innerText);
const tile = async want => {
  const at = await page.evaluate(async want => { const S = JSON.parse(localStorage.getItem('duskgate.save')), m = await import('./js/map.js'), W = await import('./js/world.js'), t = S.map.find(t => new Function('t', 'S', 'W', `return ${want}`)(t, S, W)); if (!t) return null; const c = document.querySelector('.mapbox canvas').getBoundingClientRect(), k = Math.min(c.width / m.MAP_W, c.height / m.MAP_H), [x, y] = m.centre(t.i); return [c.left + (c.width - m.MAP_W * k) / 2 + x * k, c.top + (c.height - m.MAP_H * k) / 2 + y * k]; }, want);
  await page.waitForTimeout(370); if (at) await page.touchscreen.tap(...at); return at;
};
const idle = () => page.waitForFunction(() => !document.querySelector('.busy') && !document.getAnimations().length, null, { timeout: 9000 }).catch(() => {});
// Presses the first of these that is there, then taps again to finish any animation. A new screen gets the short rest a thumb would take.
const scene = s => [s?.raid?.phase, s?.raid?.idx, s?.raid?.battle?.phase, s?.raid?.bind?.tries, !!s?.report, s?.over, s?.story?.at?.id].join();
// Hears people out: skips the words, and takes the last answer where one is wanted.
const hear = async () => { for (let n = 0; n < 12 && await page.$('.scene'); n++) { const c = await page.$$('.scene .choices button:not([disabled])'); await page.waitForTimeout(c.length ? 1100 : 420); if (c.length) await c.at(-1).tap(); else await page.tap('.scene .skip'); await page.waitForTimeout(420); } };
const press = async (...sel) => { for (const s of sel) { const b = await page.$(`${s}:not([disabled])`); if (b) { const was = scene(await S()); await b.tap(); await page.waitForTimeout(40); await page.touchscreen.tap(196, 300); await page.waitForTimeout(scene(await S()) === was ? 110 : 420); return s; } } return null; };
const fightOn = async stop => { for (let n = 0; n < 90; n++) { await hear(); const s = await S(); if (stop(s)) return s; await press('.sheet button.go', '.moves button.go', '.moves button:not(:last-child)', '.doors button', '.hands button', '.bench button', 'button.cold', 'button.go', '.controls button'); } return S(); };

await page.goto(`http://localhost:${port}/`);
ok('title appears', (await text()).includes('Duskgate') && await page.$('text=New campaign'));
ok('silent before the first tap', (await heard()).rigs === 0);
await page.tap('text=New campaign'); await page.tap('text=Standard'); await page.waitForTimeout(500); ok('story opens a new campaign', (await text()).includes('Left inside')); await page.touchscreen.tap(196, 300); await page.waitForTimeout(500); ok('and goes on at a tap', (await S()).story.at.n > 0); await hear();
await tile('t.gate?.first'); ok('a gate can be tapped on the map', /E-rank, bursts in/.test(await text())); await page.tap('text=/^Raid$/'); await page.waitForSelector('.doors'); await page.waitForTimeout(420);
await fightOn(s => s.raid?.phase === 'battle' && s.raid.battle.round > 1);
const before = await S(), h = await heard(); ok('a fight is under way', before.raid?.phase === 'battle'); ok('blows make a sound', h.state === 'running' && h.rigs === 1 && h.notes > 1, JSON.stringify(h));
await page.reload(); await page.waitForSelector('#foe');
ok('closing the app mid-fight reopens the same fight, no title in the way', JSON.stringify((await S()).raid) === JSON.stringify(before.raid) && await page.$('#foe') && !(await page.$('.title')));
await page.evaluate(() => { const u = JSON.parse(localStorage.getItem('duskgate.ui')); u.at -= 3600e3; localStorage.setItem('duskgate.ui', JSON.stringify(u)); }); await page.reload();
ok('after an hour away the title offers to continue', (await text()).includes('Continue') && (await text()).includes('gate')); await page.tap('text=Continue'); ok('continue goes back into the fight', !!await page.$('#foe'));
const left = await fightOn(s => ['loot', 'bind', 'done'].includes(s.raid?.phase)); ok('the first beast leaves something behind', left.raid?.phase === 'loot'); await idle(); const find = left.raid.find.id, shown = () => page.evaluate(() => { const i = document.querySelector('#prize.find img'); return i?.naturalWidth && i.getAttribute('src'); });
ok('you see what it is', await shown() === `img/gear-${find}.webp` && /% of|% harder|round/.test(await text()), await text()); await page.reload(); await page.waitForSelector('#prize.find'); await page.waitForTimeout(420); ok('closing the app on it reopens it', (await S()).raid.find.id === find && /Use it/.test(await text()), await text());
await page.tap('text=/^Use it$/'); await page.waitForTimeout(420); ok('and it is yours to use', Object.values((await S()).hunter.worn).includes(find) && (await S()).raid.phase !== 'loot');
let s = await fightOn(s => s.raid?.phase === 'bind' || (s.raid?.phase === 'done'));
if (s.raid?.phase === 'bind') { await page.reload(); await page.waitForSelector('#prize'); ok('closing the app while binding reopens there', (await S()).raid.phase === 'bind'); s = await fightOn(s => s.raid?.phase === 'done'); }
ok('the first boss becomes a shadow', s.shadows.length === 1, `won ${s.raid?.won}`); ok('it says so', (await text()).includes('is yours'));
await idle(); await page.tap('text=Back to the map'); await page.waitForTimeout(420); await hear(); await page.waitForSelector('.mapbox canvas'); await page.waitForTimeout(420);
await tile('t.owner === -1 && t.land && !t.gate && W.touches(S, t) && W.claimCost(S, t) <= S.gold'); await page.tap('text=/^Claim/'); ok('land can be claimed', (await S()).map.filter(t => t.owner === 0).length === 2);
await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('duskgate.save')); S.gold = 500; localStorage.setItem('duskgate.save', JSON.stringify(S)); }); await page.reload(); await page.waitForSelector('.mapbox canvas');
await tile('t.owner === 0 && !t.hall'); if (!await page.$('text=/^Build$/')) await tile('t.owner === 0 && !t.hall'); await page.tap('text=/^Build$/'); await page.tap('.sheet .item button'); ok('a building goes up', (await S()).map.some(t => t.b));
await page.tap('nav >> text=Hunter'); ok('the Hunter page begins with what you carry', await page.evaluate(id => [...document.querySelectorAll('.places img')].some(i => i.src.includes(`gear-${id}`)), find)); await page.tap('.places .card >> nth=0'); await page.waitForSelector('.sheet'); ok('and a place opens with who carries the rest', /Still out there/.test(await text()), await text()); await page.tap('[aria-label="Close"]');
for (const [t, w] of [['Shadows', 'Your party'], ['Hunter', 'Stats'], ['Research', 'Raiding'], ['Guilds', 'Trust']]) { await page.tap(`nav >> text=${t}`); ok(`${t} opens`, (await text()).includes(w)); }
const menu = async () => { await page.tap('[aria-label="Menu"]'); await page.waitForSelector('.sheet'); }, rest = ms => page.waitForTimeout(ms);
await menu(); await page.tap('text=Turn sound off'); await rest(150); const off = await heard(); await page.tap('.sheet .x, .sheet [aria-label="Close"]').catch(() => {}); await page.tap('nav >> text=Hunter'); if (await page.$('main .item button:not([disabled])')) await page.tap('main .item button:not([disabled])'); await rest(150);
ok('sound can be turned off', off.state !== 'running' && (await heard()).notes === off.notes, JSON.stringify([off, await heard()]));
await page.reload(); await page.waitForSelector('nav'); await page.tap('nav >> text=Shadows'); await rest(100); ok('and stays off after closing the app', (await heard()).rigs === 0); await menu(); await page.tap('text=Turn sound on'); await rest(300); const on = await heard(); ok('and back on, with a note to prove it', on.state === 'running' && on.notes > 0, JSON.stringify(on)); await page.tap('.sheet .x, .sheet [aria-label="Close"]').catch(() => {});
await page.tap('nav >> text=Research'); await page.tap('main .item button'); ok('research starts', !!(await S()).tech.cur);
await page.tap('nav >> text=Map'); await page.tap('text=End day'); await page.waitForSelector('.sheet'); ok('the night report opens', (await S()).day === 2 && (await text()).includes('Overnight'));
await page.reload(); await page.waitForSelector('.sheet'); ok('closing the app on the report reopens the report', (await text()).includes('Overnight')); await page.waitForTimeout(420); await page.tap('text=Begin the day'); await page.waitForTimeout(420); await hear();

await page.evaluate(() => navigator.serviceWorker.ready); ok('the whole game is on the phone', await page.evaluate(async () => (await (await caches.open('duskgate')).keys()).length) > 100);
await ctx.setOffline(true); await new Promise(r => server.close(r) || (server.closeAllConnections(), r()));
await page.reload(); await page.waitForSelector('.mapbox canvas'); ok('opens with no connection', (await S()).day === 2);
await tile('t.gate && W.canReach(S, t)'); await page.tap('text=/^Raid$/'); await page.waitForSelector('.doors'); await page.waitForTimeout(420); await fightOn(s => s.raid?.phase === 'battle'); await idle();
const art = await page.evaluate(() => [...document.images].map(i => [i.getAttribute('src'), i.naturalWidth])); ok('every picture shows offline', art.length > 4 && art.every(a => a[1] > 0), JSON.stringify(art.filter(a => !a[1])));
ok('fonts load offline', await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length >= 3));
const had = await S(); await press('.moves button'); const now = await S(); ok('fights offline', JSON.stringify(had.raid) !== JSON.stringify(now.raid)); await page.reload(); await page.waitForSelector('.raid'); ok('saves offline', JSON.stringify((await S()).raid) === JSON.stringify(now.raid));
await browser.close();
console.log(`${passed.length} passed\n${faults.length ? faults.join('\n') : 'no faults'}`); process.exit(faults.length ? 1 : 0);
