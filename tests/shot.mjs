import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), T = { mjs: 'text/javascript', js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', webp: 'image/webp' };
// step(name, response) may answer a request itself, or return other text to send for that file.
export const serve = (port, step = () => {}) => new Promise(r => { const s = http.createServer((q, a) => { const own = step(new URL(q.url, 'http://x').pathname.slice(1), a); if (a.writableEnded) return; const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); a.end(own ?? d); }); }).listen(port, () => r(s)); });
export { chromium };
