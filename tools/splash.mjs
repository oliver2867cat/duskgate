// Draws the picture each iPhone shows while the game starts, in place of a white screen, and lists them in index.html. node tools/splash.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { serve, chromium } from '../tests/shot.mjs';
import { newGame } from '../js/game.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'splash');
// Screen size, pixels per point, and the strip kept free at the bottom.
const PHONES = [[375, 667, 2, 0], [414, 736, 3, 0], [375, 812, 3, 34], [414, 896, 2, 34], [414, 896, 3, 34], [390, 844, 3, 34], [428, 926, 3, 34], [393, 852, 3, 34], [430, 932, 3, 34], [402, 874, 3, 34], [420, 912, 3, 34], [440, 956, 3, 34]];
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
const server = await serve(4577), browser = await chromium.launch();
await Promise.all(PHONES.map(async ([w, h, k, bottom]) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k, isMobile: true, reducedMotion: 'reduce' });
  await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom } });
  await page.route('**/sw.js', r => r.abort()); await page.addInitScript(s => localStorage.setItem('duskgate.save', s), JSON.stringify(newGame(1, 'standard')));
  await page.goto('http://localhost:4577/'); await page.evaluate(() => document.fonts.ready);
  // Only the name stays, exactly where the title screen will put it a moment later.
  await page.addStyleTag({ content: '.title .place, .title .menu > :not(h1) { visibility: hidden !important; } .title::after { display: none; } .title .menu { background: none !important; } .title h1 { opacity: .92; } #offline { visibility: hidden; }' });
  await page.screenshot({ path: path.join(dir, `${w}x${h}@${k}.png`) });
}));
await browser.close(); server.close();
execFileSync('python3', ['-c', `
import sys, glob
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(f).convert('RGB').quantize(96, dither=Image.Dither.FLOYDSTEINBERG).save(f, optimize=True)`, dir]);
const tags = PHONES.map(([w, h, k]) => `<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${k}) and (orientation: portrait)" href="splash/${w}x${h}@${k}.png">`).join('\n');
const page = path.join(root, 'index.html'), html = fs.readFileSync(page, 'utf8').replace(/<link rel="apple-touch-startup-image".*\n/g, '').replace('<link rel="manifest"', `${tags}\n<link rel="manifest"`);
fs.writeFileSync(page, html);
console.log(fs.readdirSync(dir).map(f => `${f} ${Math.round(fs.statSync(path.join(dir, f)).size / 1024)} KB`).join(', '));
