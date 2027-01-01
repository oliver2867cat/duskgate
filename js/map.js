// The guild map: tile pictures from img/map.webp, with owners, gates, guards and marks drawn over them.
import { COLS, ROWS, carried } from './world.js';
import { GUILDS, RANKS, SPECIES, ELEMENTS } from './data.js';
import { CELL_W, CELL_H, ACROSS, TILES } from './atlas.js';
import { PATHS } from './icons.js';

// One hex is 32 units wide and rows are 22 apart. A cell of the sheet is 40 units wide with the hex's middle at 20, 33.3.
const TW = 32, STEP = 22, HH = 44 / 3, TOP = 31, PX = 6;
export const MAP_W = COLS * TW + TW / 2, MAP_H = TOP + (ROWS - 1) * STEP + 25;
export const centre = i => { const c = i % COLS, r = (i / COLS) | 0; return [TW / 2 + c * TW + (r % 2 ? TW / 2 : 0), TOP + r * STEP]; };
const metric = (dx, dy) => Math.max(Math.abs(dx) / (TW / 2), Math.abs(dy) / HH + Math.abs(dx) / TW);
export function tileAt(x, y) {
  let best = -1, m = 1.03;
  for (let i = 0; i < COLS * ROWS; i++) { const [cx, cy] = centre(i), d = metric(x - cx, y - cy); if (d < m) { m = d; best = i; } }
  return best;
}
const CORNER = [[0, -HH], [16, -HH / 2], [16, HH / 2], [0, HH], [-16, HH / 2], [-16, -HH / 2]];
// The tile on the other side of each of a hex's six edges, or -1 at the end of the world.
const ACROSS_EDGE = Array.from({ length: COLS * ROWS }, (_, i) => CORNER.map((a, k) => { const b = CORNER[(k + 1) % 6], [cx, cy] = centre(i); return tileAt(cx + a[0] + b[0], cy + a[1] + b[1]); }));

export const YOURS = '#6fcbff';
export const ownerColor = (S, o) => o === 0 ? YOURS : o > 0 ? GUILDS[S.rivals[o - 1].key].color : null;
const gateLook = rank => rank >= 4 ? ['gate-high', '#ff3b4e'] : rank >= 2 ? ['gate-mid', '#a35bff'] : ['gate-low', '#3d9bff'];

/* ---------- pictures ---------- */

let redraw = () => {};
export const onReady = f => { redraw = f; };
const sheet = new Image(); let dimSheet = null;
sheet.onload = () => { // a second, darker sheet for land nobody holds
  dimSheet = document.createElement('canvas'); dimSheet.width = sheet.width; dimSheet.height = sheet.height;
  const x = dimSheet.getContext('2d'); x.drawImage(sheet, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(5, 9, 20, .46)'; x.fillRect(0, 0, sheet.width, sheet.height);
  baseKey = ''; redraw();
};
sheet.src = 'img/map.webp';
const figures = new Map();
function figure(src) {
  if (!figures.has(src)) { const i = new Image(); i.onload = () => redraw(); i.src = src; figures.set(src, i); }
  const i = figures.get(src); return i.complete && i.naturalWidth ? i : null;
}
function put(x, from, name, cx, cy, k = 1) {
  const n = TILES.indexOf(name), w = CELL_W / PX * k, h = CELL_H / PX * k;
  x.drawImage(from, n % ACROSS * CELL_W, ((n / ACROSS) | 0) * CELL_H, CELL_W, CELL_H, cx - w / 2, cy - h * 0.625, w, h);
}
const glows = new Map();
function glow(color) {
  if (!glows.has(color)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(0.35, `${color}66`); g.addColorStop(1, `${color}00`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glows.set(color, c); }
  return glows.get(color);
}
const hex = (x, cx, cy, k = 1) => { x.beginPath(); CORNER.forEach(([a, b], n) => n ? x.lineTo(cx + a * k, cy + b * k) : x.moveTo(cx + a * k, cy + b * k)); x.closePath(); };

/* ---------- the still part ---------- */

const seatOf = (S, t) => S.rivals.find(r => r.seat === t.i && r.id === t.owner);
function still(S, Z) {
  const c = document.createElement('canvas'); c.width = Math.round(MAP_W * Z); c.height = Math.round(MAP_H * Z);
  const x = c.getContext('2d'); x.setTransform(Z, 0, 0, Z, 0, 0); x.imageSmoothingQuality = 'high';
  for (const t of S.map) {
    if (!t.land) continue;
    const [cx, cy] = centre(t.i), rival = seatOf(S, t), busy = t.b || t.gate || t.hall || rival || S.finale?.tile === t.i, from = t.owner >= 0 || t.gate ? sheet : dimSheet, pick = (t.i * 7 + 3) % 3 + 1;
    put(x, from, t.ruin ? (busy ? 'wreck-clear' : `wreck-${pick % 2 + 1}`) : `${t.terrain}-${busy ? 'clear' : pick}`, cx, cy);
    if (t.owner >= 0) { hex(x, cx, cy, 0.97); x.globalAlpha = t.owner ? 0.15 : 0.09; x.fillStyle = ownerColor(S, t.owner); x.fill(); x.globalAlpha = 1; }
    if ([2, 3].some(k => { const j = ACROSS_EDGE[t.i][k]; return j < 0 || !S.map[j].land; })) x.drawImage(glow('#060a14'), cx - 24, cy + 11, 48, 22); // cliffs sink into the dark
  }
  // borders between owners, as lines of light
  for (const [w, a] of [[3.4, 0.22], [1.7, 0.5], [0.75, 1]]) for (const t of S.map) {
    if (!t.land || t.owner < 0) continue;
    const [cx, cy] = centre(t.i); x.strokeStyle = ownerColor(S, t.owner); x.globalAlpha = a; x.lineWidth = w; x.lineCap = 'round'; x.beginPath();
    CORNER.forEach((p, k) => { const j = ACROSS_EDGE[t.i][k], q = CORNER[(k + 1) % 6]; if (j >= 0 && S.map[j].land && S.map[j].owner === t.owner) return; x.moveTo(cx + p[0] * 0.95, cy + p[1] * 0.95); x.lineTo(cx + q[0] * 0.95, cy + q[1] * 0.95); });
    x.stroke();
  }
  x.globalAlpha = 1;
  for (const t of S.map) {
    if (!t.land) continue;
    const [cx, cy] = centre(t.i), rival = seatOf(S, t);
    if (t.hall) put(x, sheet, 'hall', cx, cy + 1, 1.08);
    else if (rival) {
      put(x, sheet, 'fort', cx, cy + 1);
      x.fillStyle = GUILDS[rival.key].color; x.beginPath(); x.moveTo(cx + 0.3, cy - 15.6); x.lineTo(cx + 7, cy - 13.6); x.lineTo(cx + 0.3, cy - 11.2); x.fill();
    } else if (t.b && !t.gate) {
      put(x, sheet, `${t.b.type}-${t.b.lv}`, cx, cy + 1, 1.06);
      for (let k = 0; k < t.b.lv; k++) { const px = cx + (k - (t.b.lv - 1) / 2) * 5, py = cy + 11.4; x.beginPath(); x.moveTo(px, py - 2.1); x.lineTo(px + 2.1, py); x.lineTo(px, py + 2.1); x.lineTo(px - 2.1, py); x.closePath(); x.fillStyle = '#ffcf7d'; x.strokeStyle = '#05080f'; x.lineWidth = 0.9; x.stroke(); x.fill(); }
    }
  }
  return c;
}

/* ---------- the moving part ---------- */

let baseKey = '', base = null;
const shape = name => typeof Path2D === 'undefined' ? null : new Path2D(PATHS[name]), swords = shape('raid'), crown = shape('crown');
export function drawMap(cv, S, sel, tick) {
  if (!dimSheet) return;
  const key = S.map.map(t => `${t.owner}${t.ruin ? 'r' : ''}${t.b ? t.b.type + t.b.lv : ''}${t.gate ? 'g' : ''}${t.land ? t.terrain[0] : '.'}`).join() + S.rivals.map(r => r.seat + r.key).join() + (S.finale?.tile ?? '');
  const Z = cv.width / MAP_W, x = cv.getContext('2d'), beat = Math.sin(tick * 0.42) * 0.5 + 0.5;
  if (key !== baseKey) { base = still(S, Z); baseKey = key; }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(base, 0, 0); x.setTransform(Z, 0, 0, Z, 0, 0); x.imageSmoothingQuality = 'high'; x.globalAlpha = 1;
  const light = (color, cx, cy, w, h, a) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(glow(color), cx - w, cy - h, w * 2, h * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
  const text = (s, px, py, size, color, face = '700', font = '"Chakra Petch"') => { x.font = `${face} ${size}px ${font}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = color; x.fillText(s, px, py); };
  const f = Math.max(1, 13 / 7.2 / (Math.min(cv.clientWidth / MAP_W, cv.clientHeight / MAP_H) || 9)), marks = []; // labels never drop below 13 px on screen
  for (const t of S.map) {
    if (!t.land) continue;
    const [cx, cy] = centre(t.i), last = S.finale?.tile === t.i, guard = t.guard && S.shadows.find(s => s.id === t.guard);
    if (last || t.gate) {
      const tale = !last && !!t.gate.story, worn = !last && t.gate.twist === 'crown', [name, color] = last ? ['gate-last', '#b04bff'] : tale ? ['gate-low', '#ffc05e'] : worn ? [gateLook(t.gate.rank)[0], '#b04bff'] : gateLook(t.gate.rank);
      light(color, cx, cy + 3, last ? 26 : 19, last ? 17 : 12, 0.34 + beat * 0.28); put(x, sheet, name, cx, cy + 4, last ? 1.25 : 0.84); light(color, cx, cy - (last ? 14 : 8), last || tale || worn ? 20 : 12, last || tale || worn ? 22 : 14, (tale || worn ? 0.2 : 0.10) + beat * 0.16);
      marks.push(() => {
        if (last) { text('Last Gate', cx, cy + 14, 10, '#05080f', '700', '"Grenze Gotisch"'); text('Last Gate', cx, cy + 13.6, 10, '#efdcff', '700', '"Grenze Gotisch"'); return; }
        if (tale) { // the story waits here: a lozenge of gold with a mark in it, and no days, since it never bursts
          const r = 7.4 * f + beat * 0.8, py = cy - 12; x.beginPath(); x.moveTo(cx, py - r); x.lineTo(cx + r * 0.8, py); x.lineTo(cx, py + r); x.lineTo(cx - r * 0.8, py); x.closePath(); x.fillStyle = '#ffd07a'; x.strokeStyle = '#1a0f02'; x.lineWidth = 1.2; x.stroke(); x.fill(); text('!', cx, py + 3.6 * f, 10 * f, '#1a0f02'); return;
        }
        if (worn && crown) { const k = (0.62 + beat * 0.05) * f; x.save(); x.translate(cx - 12 * k, cy - 11 - 12 * k); x.scale(k, k); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#1c0730'; x.lineWidth = 5; x.stroke(crown); x.fillStyle = x.strokeStyle = '#efdcff'; x.lineWidth = 1.6; x.fill(crown); x.stroke(crown); x.restore(); } // something in there wears a piece of one
        const soon = t.gate.days <= 2, w = 21 * f, h = 9 * f, px = cx - w / 2, py = cy + 5.4; // rank on the element's colour, then days left
        x.fillStyle = 'rgba(4, 7, 14, .92)'; x.fillRect(px, py, w, h); x.fillStyle = ELEMENTS[SPECIES[t.gate.sp].el].color; x.fillRect(px, py, 9.4 * f, h);
        x.strokeStyle = soon ? `rgba(255, 70, 90, ${0.55 + beat * 0.45})` : 'rgba(150, 190, 240, .5)'; x.lineWidth = soon ? 1 : 0.5; x.strokeRect(px, py, w, h);
        if (t.gate.twist) { x.strokeStyle = '#bda6ff'; x.lineWidth = 0.9; x.strokeRect(px - 1.1, py - 1.1, w + 2.2, h + 2.2); }
        if (carried(S, t.gate)) { const r = (5.2 + beat * 1.1) * f, sx = px + w + 1.6 * f, sy = py - 1.6 * f; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, d = k % 2 ? r * 0.3 : r; x.lineTo(sx + Math.sin(a) * d, sy - Math.cos(a) * d); } x.closePath(); x.strokeStyle = '#1a0f02'; x.lineWidth = 1.8; x.stroke(); x.fillStyle = '#ffdf96'; x.fill(); } // its boss has something for you
        text(RANKS[t.gate.rank], px + 4.7 * f, py + 7.1 * f, 7.6 * f, '#0a0d14'); text(`${t.gate.days}d`, px + 15.1 * f, py + 7 * f, 7.2 * f, soon ? '#ff98a2' : '#e8effb');
      });
    }
    if (guard) { const pic = figure(`img/${guard.sp}-${guard.form}-shadow.webp`); light('#3d8bff', cx + 9, cy + 4, 9, 6, 0.4); if (pic) x.drawImage(pic, cx - 1, cy - 12.6, 20, 20); }
    (t.gate?.sent || []).forEach((id, k, all) => { const sh = S.shadows.find(s => s.id === id), pic = sh && figure(`img/${sh.sp}-${sh.form}-shadow.webp`), px = cx + (k - (all.length - 1) / 2) * 10.5; light('#3d8bff', px, cy + 5, 8, 5, 0.4); if (pic) x.drawImage(pic, px - 8.5, cy - 9.5, 17, 17); });
    if (S.rivals.some(r => r.plan?.i === t.i)) marks.push(() => {
      hex(x, cx, cy, 0.9); x.strokeStyle = `rgba(255, 59, 78, ${0.45 + beat * 0.55})`; x.lineWidth = 1.4; x.stroke();
      const py = cy - 13 - beat * 1.4; x.beginPath(); x.arc(cx, py, 6.4, 0, 7); x.fillStyle = 'rgba(28, 4, 9, .92)'; x.fill(); x.strokeStyle = '#ff4658'; x.lineWidth = 0.7; x.stroke();
      x.save(); x.translate(cx - 4.3, py - 4.3); x.scale(0.36, 0.36); x.lineWidth = 2.4; x.lineCap = 'round'; x.strokeStyle = '#ffd5d9'; if (swords) x.stroke(swords); x.restore();
    });
  }
  if (sel != null && S.map[sel]?.land) {
    const [cx, cy] = centre(sel);
    for (const [w, a] of [[4, 0.25], [2.2, 0.5], [0.9, 1]]) { hex(x, cx, cy, 1); x.lineWidth = w; x.lineJoin = 'round'; x.strokeStyle = `rgba(236, 246, 255, ${a})`; x.stroke(); }
  }
  marks.forEach(f => f());
}
