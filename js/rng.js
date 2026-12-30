// The seed lives in the game state, so a saved game replays exactly.
export function rnd(s) {
  s.seed = (s.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const int = (s, a, b) => a + Math.floor(rnd(s) * (b - a + 1));
export const pick = (s, list) => list[Math.floor(rnd(s) * list.length)];
export const chance = (s, p) => rnd(s) < p;
export function shuffle(s, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function weighted(s, pairs) {
  let r = rnd(s) * pairs.reduce((n, p) => n + p[1], 0);
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs[pairs.length - 1][0];
}
