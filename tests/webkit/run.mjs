// Plays the game in WebKit, then takes the server away and plays on. node tests/webkit/run.mjs [outdir]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve } from '../shot.mjs';
const here = import.meta.dirname, out = path.resolve(process.argv[2] || path.join(here, '../../shots/webkit')), data = fs.mkdtempSync(path.join(os.tmpdir(), 'duskgate-webkit-')), port = 4711, url = `http://localhost:${port}/`;
fs.rmSync(out, { recursive: true, force: true }); let bad = 0, good = 0;
const visit = () => new Promise(done => {
  const p = spawn('xvfb-run', ['-a', '-s', '-screen 0 1100x1100x24', '/usr/bin/python3.12', path.join(here, 'browser.py'), url, data, out, path.join(here, 'play.js')], { env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); let rest = '';
  p.stdout.on('data', d => { const lines = (rest + d).split('\n'); rest = lines.pop(); for (const l of lines) { if (/preload/.test(l) || !l.trim()) continue; if (/FAIL|CONSOLE.*ERROR/.test(l)) bad++; if (l.startsWith('ok')) good++; console.log(l.slice(0, 400)); } }); p.on('close', done);
});
const server = await serve(port); await visit();
await new Promise(r => { server.close(r); server.closeAllConnections(); });
console.log(`     server gone: ${await fetch(url).then(() => 'NO, still answering', () => 'yes')}`); await visit();
fs.rmSync(data, { recursive: true, force: true }); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
