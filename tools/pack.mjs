// Writes sw.js, the worker that keeps the whole game on the phone. Run it after changing any file: node tools/pack.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..');
const all = dir => fs.readdirSync(path.join(root, dir)).filter(f => /\.(js|css|woff2|webp|png)$/.test(f)).map(f => `${dir}/${f}`);
const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'fonts', 'icons', 'img'].flatMap(all)].sort();
const list = files.map(f => `  '${f}': '${createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 10)}',`).join('\n');
fs.writeFileSync(path.join(root, 'sw.js'), `// Written by tools/pack.mjs: every file of the game with a mark of its contents.
const FILES = {
${list}
};
const HOME = self.registration.scope, SHELF = 'duskgate', key = f => \`\${HOME}\${f}?\${FILES[f]}\`;

// Files already on the shelf are kept, so an update fetches only what changed and a broken download carries on where it stopped.
async function stock() {
  const shelf = await caches.open(SHELF), left = Object.keys(FILES);
  const worker = async () => {
    for (let f; (f = left.pop());) {
      if (await shelf.match(key(f))) continue;
      const r = await fetch(HOME + (f === 'index.html' ? '' : f), { cache: 'no-cache' });
      if (!r.ok) throw Error(\`\${f}: \${r.status}\`);
      await shelf.put(key(f), r.redirected ? new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') } }) : r);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
self.addEventListener('install', e => e.waitUntil(stock()));
// A new version waits until the game is closed, then takes over in one step, so old and new files never mix.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const shelf = await caches.open(SHELF), wanted = new Set(Object.keys(FILES).map(key));
  for (const r of await shelf.keys()) if (!wanted.has(r.url)) await shelf.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !url.startsWith(HOME)) return;
  const f = decodeURIComponent(url.slice(HOME.length)) || 'index.html';
  if (FILES[f]) e.respondWith(caches.open(SHELF).then(s => s.match(key(f))).then(hit => hit || fetch(e.request)));
});
`);
console.log(`${files.length} files, ${(files.reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0) / 1e6).toFixed(1)} MB`);
