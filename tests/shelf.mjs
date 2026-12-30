// Keeps the game on the phone: a download that breaks off, then an update. node tests/shelf.mjs
import fs from 'node:fs'; import path from 'node:path';
import { serve, chromium } from './shot.mjs';
const root = path.resolve(import.meta.dirname, '..'), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), all = [...sw.matchAll(/^  '(.+?)': '\w+',$/gm)].length;
let broken = true, update = false, asked = [], sent = 0; const faults = [], ok = (what, yes, more = '') => { if (!yes) faults.push(what); console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : more); };
const server = await serve(4533, (f, a) => {
  asked.push(f);
  if (broken && f.startsWith('img/') && ++sent > 40) { a.writeHead(503); a.end(); return; }
  if (update && f === 'sw.js') return sw.replace(/('js\/data\.js': ')\w+/, '$1newerdata1');
  if (update && f === 'js/data.js') return `${fs.readFileSync(path.join(root, f), 'utf8')}\nglobalThis.version = 2;`;
});
const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, isMobile: true, hasTouch: true });
let page = await ctx.newPage(); const url = 'http://localhost:4533/', line = () => page.locator('#offline').innerText(), says = t => page.waitForFunction(t => document.getElementById('offline')?.textContent.includes(t), t, { timeout: 15000 }).then(() => true, () => false);
const kept = () => page.evaluate(async () => (await (await caches.open('duskgate')).keys()).length);
await page.goto(url); ok('a download that breaks off is said plainly', await says('not on this phone yet'), await line());
const had = await kept(); broken = false; asked = []; await ctx.setOffline(true); await ctx.setOffline(false);
ok('it carries on by itself once the connection is back', await says('Saved on this phone'), await line());
ok('and fetches only what was missing', await kept() === all && asked.filter(f => f !== 'sw.js').length === all - had, `${had} kept of ${all}, then asked for ${asked.length}`);
update = true; asked = []; await page.reload(); await page.waitForSelector('#offline'); const waiting = await page.evaluate(async () => { for (let n = 0; n < 150; n++) { if ((await navigator.serviceWorker.getRegistration()).waiting) return true; await new Promise(r => setTimeout(r, 100)); } return false; });
ok('a new version is noticed when the game opens', waiting); ok('and the game says how to get it', await says('A new version is on this phone. Close Duskgate completely and open it again.'), await line());
ok('an update downloads only the file that changed', asked.filter(f => f !== 'sw.js').join() === 'js/data.js', asked.join());
await page.reload(); await page.waitForSelector('#offline'); ok('and goes on saying it', await says('A new version'), await line()); ok('and leaves the running game alone', await page.evaluate(() => globalThis.version) === undefined);
await page.close(); await new Promise(r => setTimeout(r, 500)); page = await ctx.newPage(); await page.goto(url); await page.waitForSelector('#offline');
ok('the next opening has the new version', await page.evaluate(() => globalThis.version) === 2); ok('and is simply ready again', await says('Saved on this phone'), await line());
await ctx.setOffline(true); server.close(); server.closeAllConnections(); await page.reload(); await page.waitForSelector('#offline'); ok('also with no connection', await page.evaluate(() => globalThis.version) === 2 && await kept() === all, `${await kept()} files`);
await browser.close(); console.log(faults.length ? `${faults.length} failed` : 'no faults'); process.exit(faults.length ? 1 : 0);
