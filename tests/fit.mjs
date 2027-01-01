// Does it fit? What no screen may do on any phone: tiny text, small targets, words cut off, anything sticking out.
// The room a page gets under the status bar, and the home indicator's strip at the bottom: SE of 2016, a small Android, SE, mini, 15 or 16 in Safari and from the home screen, 16 Pro, Pro Max.
export const PHONES = [[320, 548, 0], [360, 640, 0], [375, 647, 0], [375, 762, 34], [393, 660, 0], [393, 793, 34], [402, 812, 34], [430, 873, 34]];
// Opened from an iPhone's home screen, which is where the home indicator's strip comes from: the game can tell, and so can the checks below.
export const fromHome = page => page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true }));
// Where the eyes are in the pictures of everything big enough to have its head behind its own plate, from the left and from the top.
export const EYES = { 'hound-2-wild': [.23, .29], 'candle-2-wild': [.52, .28], 'kiln-2-wild': [.22, .57], 'briar-2-wild': [.47, .30], 'spider-2-wild': [.43, .57], 'stag-2-wild': [.37, .47], 'golem-2-wild': [.37, .35], 'bat-2-wild': [.35, .45], 'boar-2-wild': [.34, .60], 'crow-2-wild': [.32, .37], 'duelist-2-wild': [.54, .15], 'crab-2-wild': [.49, .61], 'angler-2-wild': [.43, .43], 'serpent-2-wild': [.33, .21],
  'golem-2-pale': [.44, .29], 'spider-2-pale': [.43, .57], 'candle-1-pale': [.51, .19], 'briar-1-pale': [.54, .23], 'golem-1-pale': [.47, .20], 'duelist-1-pale': [.49, .30], 'angler-1-pale': [.43, .47], 'hunter-0-shadow': [.44, .19], 'hunter-1-shadow': [.44, .13], 'hunter-2-shadow': [.44, .09] };
// Runs inside the page and lists what is wrong with whatever is on screen.
export function fit(eyes = {}) {
  const out = [], root = document.querySelector('.veil') || document.getElementById('app'), seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && r.height && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const label = e => (e.innerText || e.getAttribute('aria-label') || e.className?.baseVal || e.className || e.tagName).toString().replace(/\s+/g, ' ').slice(0, 34), box = s => document.querySelector(s)?.getBoundingClientRect();
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg, .sr') || !seen(e)) continue; const r = e.getBoundingClientRect();
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { if (parseFloat(getComputedStyle(e).fontSize) < 13) out.push(`small text: ${label(e)}`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.matches('textarea')) out.push(`text cut sideways: ${label(e)}`); }
    if (e.matches('button, textarea, input') && !e.matches('.veil') && (r.width < 43.5 || r.height < 43.5)) out.push(`small target ${Math.round(r.width)}x${Math.round(r.height)}: ${label(e)}`);
    if (getComputedStyle(e).position === 'sticky' && getComputedStyle(e).backgroundImage === 'none' && /, 0\)/.test(getComputedStyle(e).backgroundColor)) out.push(`words shine through what stays in place: ${label(e)}`);
    if (e.matches('button') && e.scrollHeight > e.clientHeight + 2 && !e.closest('.bench, .doors')) out.push(`button text cut: ${label(e)}`);
    if ((r.right > innerWidth + 1 || r.left < -1) && !e.closest('.unit, .skills, .portrait, .card, .doors, #prize, .foe, .bench, .slash, .actor, .face') && !e.matches('.place')) out.push(`sticks out: ${label(e)}`);
  }
  // Words stay inside the card, plate or button they are on, and next to each other rather than on top.
  const words = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  for (const e of root.querySelectorAll('.n, b, h1, h2, h3, button, small')) { if (e.closest('svg, .sr, .skills') || !seen(e) || !e.textContent.trim()) continue; const on = e.parentElement.closest('.card, .plate, button, .sheet, .panel, .controls, .item, main'), r = words(e), b = on?.getBoundingClientRect(); if (b && r.width && (r.right > b.right + 1 || r.left < b.left - 1 || e.getBoundingClientRect().top < b.top - 1 || (on.matches('.card, .plate, button') && e.getBoundingClientRect().bottom > b.bottom + 1))) out.push(`words run out of their box: ${label(e)}`); }
  for (const row of root.querySelectorAll('.row')) { if (row.closest('.sr') || !seen(row)) continue; const s = [...row.children].filter(c => seen(c) && c.textContent.trim() && !c.closest('.sr')).map(c => [words(c), c]); s.slice(1).forEach(([r, c], k) => { const [q, d] = s[k]; if (r.left < q.right - 2 && r.top < q.bottom - 4 && r.bottom > q.top + 4) out.push(`words on top of each other: ${label(d)} and ${label(c)}`); }); }
  // No word goes on in the next line, as long as it is no longer than the names the game itself gives.
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; n = walk.nextNode();) { if (n.parentElement.closest('svg, .sr, .float, textarea') || !seen(n.parentElement)) continue; for (const m of n.textContent.matchAll(/(?<![\w'])[\w']{2,12}(?![\w'])/g)) { const r = document.createRange(); r.setStart(n, m.index + (n.textContent[m.index - 1] === '\u00ad' ? 1 : 0)); /* the hyphen of a folded name belongs to the line above */ r.setEnd(n, m.index + m[0].length); const at = [...r.getClientRects()].map(b => b.top); if (Math.max(...at) - Math.min(...at) > 4) out.push(`a word broken in two: ${m[0]}`); } }
  // Creatures are drawn square, lying ones three wide to two tall and people four wide to five tall, and that is how they have to look everywhere.
  for (const i of root.querySelectorAll('img:not(.place)')) { if (!seen(i) || getComputedStyle(i).objectFit !== 'fill') continue; const w = i.offsetWidth / i.offsetHeight / (/who-/.test(i.src) ? 0.8 : /-fell/.test(i.src) ? 1.5 : 1); if (Math.abs(w - 1) > 0.03) out.push(`picture out of shape ${i.offsetWidth}x${i.offsetHeight}: ${i.src.replace(/.*\/|-\d.*/g, '')} in ${i.parentElement.className}`); }
  // No picture stands in front of words. Pictures let taps through, so for a moment they don't.
  const solid = document.createElement('style'); solid.textContent = '* { pointer-events: auto !important; }'; document.head.append(solid); const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; n = text.nextNode();) {
    const e = n.parentElement; if (!n.textContent.trim() || e.closest('svg, .sr, .float') || !seen(e)) continue; const range = document.createRange(); range.selectNodeContents(n);
    if ([...range.getClientRects()].some(r => [0.1, 0.5, 0.9].some(k => { const top = document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2); return top?.matches('img, .unit') && !top.contains(e); }))) out.push(`a picture stands in front of: ${label(e)}`);
  }
  // From the home screen, iPhones blur the top of the page, titles and all, unless a solid bar is fixed there. They look for it in the middle, 4 px down: nearly as wide as the screen, more than 10 px high, and its own colour.
  if (navigator.standalone) {
    let e = document.elementFromPoint(innerWidth / 2, 4); while (e && !/fixed|sticky/.test(getComputedStyle(e).position)) e = e.parentElement;
    const r = e?.getBoundingClientRect(), c = e && getComputedStyle(e), full = c && +(/rgba\(.*, ([\d.]+)\)/.exec(c.backgroundColor)?.[1] ?? 1);
    if (!e || r.width < 0.9 * (innerWidth - 8) || r.height <= 10 || r.height > innerHeight / 4 || full < 0.75 || c.visibility === 'hidden' || +c.opacity < 0.75) out.push('nothing solid at the top, so an iPhone blurs it');
    else { const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; n = walk.nextNode();) { if (!n.textContent.trim() || n.parentElement.closest('svg, .sr, .float') || !seen(n.parentElement)) continue; const t = document.createRange(); t.selectNodeContents(n); const b = t.getBoundingClientRect(); if (b.bottom > 0 && b.top < r.bottom) out.push(`under the bar at the top: ${label(n.parentElement)}`); } }
  }
  solid.remove();
  const res = document.querySelector('.res'); if (res) { const s = [...res.children].map(c => c.getBoundingClientRect()); s.slice(1).forEach((r, k) => { if (r.left - s[k].right < 3) out.push(`numbers touch: ${label(res)}`); }); }
  const p = document.querySelector('.panel .body'); if (p && !document.querySelector('.veil') && p.scrollHeight > p.clientHeight + 3) out.push(`panel cut by ${p.scrollHeight - p.clientHeight}: ${label(p)}`);
  const next = box('#intent'), yours = box('#leadplate'); if (next && yours && next.bottom > yours.top + 1 && next.right > yours.left + 1 && next.width) out.push(`its next move covers your plate by ${Math.round(next.bottom - yours.top)}: ${label(document.getElementById('foeplate'))}`);
  const foe = document.querySelector('#foe img'), at = foe && eyes[foe.src.replace(/.*\/|\.webp.*/g, '')];
  if (at) { const r = foe.getBoundingClientRect(), x = r.left + r.width * at[0], y = r.top + r.height * at[1], by = r.width * .03; for (const s of innerHeight > 560 ? ['#foeplate', '#intent'] : ['#foeplate']) { // on the smallest phone its next move keeps to one row, and may cross a low head
    const p = box(s); if (p?.width && x - by < p.right && y - by < p.bottom && y + by > p.top) out.push(`you can't see its eyes behind ${s}: ${label(document.querySelector('#foeplate .n'))}`); } if (x + by > innerWidth) out.push(`its face is off the screen: ${label(document.querySelector('#foeplate .n'))}`); }
  // Whoever stands on the stage stands on the floor painted behind them, not in the air in front of a wall. How far down each picture its floor begins:
  const FLOOR = { flame: .47, thorn: .44, stone: .45, storm: .45, tide: .45, final: .45, crypt: .45, chapel: .56, stage: .47, vault: .58, hall: .49, throne: .48 }, wall = document.querySelector('.raid > .place'), stage = document.querySelector('.raid .stage');
  if (wall && stage) {
    const name = wall.src.match(/place-(\w+)/)[1], r = wall.getBoundingClientRect(), tall = Math.max(r.height, r.width * 2), ground = r.top + tall * FLOOR[name], log = (document.querySelector('.raid > .log') || stage).getBoundingClientRect().bottom;
    for (const u of stage.querySelectorAll('.unit, #prize')) if (seen(u) && u.getBoundingClientRect().bottom < ground - 2) out.push(`in the air by ${Math.round(ground - u.getBoundingClientRect().bottom)}: ${u.id} in ${name}`);
    const body = stage.querySelector('#prize.fell > img');
    if (body?.naturalWidth) { // and whoever has fallen lies on it: the middle of the body is well below the foot of the wall, not just its nearest claw
      const c = new OffscreenCanvas(72, 48).getContext('2d'); c.drawImage(body, 0, 0, 72, 48); const px = c.getImageData(0, 0, 72, 48).data, at = body.getBoundingClientRect(); let n = 0, rows = 0; for (let k = 0; k < 72 * 48; k++) if (px[k * 4 + 3] > 235) { n++; rows += Math.floor(k / 72) + 0.5; }
      const low = Math.round(at.top + at.height * rows / n / 48 - ground); if (low < 10) out.push(`lies on the wall, ${10 - low} too high: ${body.src.replace(/.*\/|-fell.*/g, '')}`);
    }
    if (r.top > 1) out.push(`the picture of ${name} starts ${Math.round(r.top)} too low`); if (Math.min(r.bottom, r.top + tall) < log - 1) out.push(`the picture of ${name} ends ${Math.round(log - Math.min(r.bottom, r.top + tall))} too high`);
  }
  const c = document.querySelector('.controls'); if (c && c.getBoundingClientRect().bottom > innerHeight + 1) out.push('controls fall off the bottom');
  const low = parseFloat(getComputedStyle(document.querySelector('nav') || document.body).paddingBottom) || 0; for (const b of document.querySelectorAll('nav button')) if (b.getBoundingClientRect().bottom > innerHeight - low + 1) out.push('tabs under the home indicator');
  const m = document.querySelector('.mapbox'); if (m && innerWidth > 350 && m.clientHeight < 240) out.push(`map only ${m.clientHeight} tall`);
  // People talking: the words leave room for a face, and what can be pressed stays clear of the edges and of the words.
  const says = box('.says .by') || box('.says .line'), line = box('.says .line'), asks = !!document.querySelector('.scene.asks'), names = !!document.querySelector('.scene.names'), strip = parseFloat(getComputedStyle(document.body).getPropertyValue('--low')) || 0;
  if (says) {
    const top = says.top / innerHeight, last = Math.max(line.bottom, ...[...document.querySelectorAll('.says button')].map(b => b.getBoundingClientRect().bottom));
    if (!names && top < (asks ? 0.2 : 0.5)) out.push(`words start at ${Math.round(top * 100)}x100 of the height: ${label(document.querySelector('.line'))}`); if (last > innerHeight - strip + 1) out.push(`falls off the bottom by ${Math.round(last - innerHeight + strip)}: ${label(document.querySelector('.line'))}`);
    const skip = box('.skip'), title = box('.chapter'), on = box('.says .on i'); if (skip && title && skip.bottom > title.top && skip.left < title.right && skip.right > title.left) out.push('the chapter runs into Skip'); if (title && title.bottom > says.top) out.push('the chapter runs into the words'); if (on && line.bottom > on.top + 2 && line.right > on.left) { const words = [...document.querySelectorAll('.line [aria-hidden] span')].map(e => e.getBoundingClientRect()); if (words.some(r => r.bottom > on.top + 2 && r.right > on.left)) out.push(`words run into the arrow: ${label(document.querySelector('.line'))}`); }
  }
  return out;
}
export const note = (found, f, where) => { const k = f.replace(/\d+x\d+/, 'WxH').replace(/(in the air by|on the wall,|starts|ends) \d+/, '$1 so much'); found.set(k, [...(found.get(k) || []), `${where}${k === f ? '' : ` ${f.match(/\d+(x\d+)?/)[0]}`}`]); };
export function report(found) { console.log(found.size ? [...found].map(([k, v]) => `${k}   [${[...new Set(v)].slice(0, 5).join(', ')}${v.length > 5 ? `, +${v.length - 5}` : ''}]`).join('\n') : 'every screen fits'); return found.size ? 1 : 0; }
