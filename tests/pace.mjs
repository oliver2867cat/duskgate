// Looks for dull stretches in whole campaigns.
//   node tests/pace.mjs [campaigns] [level] [casual|keen]      one kind of player, in detail
//   node tests/pace.mjs all [campaigns]                        every kind, one line each, run side by side
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { newGame, act } from '../js/game.js';
import * as D from '../js/data.js';
import * as W from '../js/world.js';
import { SCENES } from '../js/script.js';
import * as bot from './bot.mjs';

if (process.argv[2] === 'all') {
  const n = process.argv[3] || '14';
  console.log('level    player   won  day  taps  +talk  treat  worst  rounds fight/elite/boss/king  left  close  lost E..S               gold 30/50   ess 30/50    lv 50  gates-lv  sent');
  await Promise.all(['story', 'standard', 'hard'].flatMap(l => ['keen', 'casual'].map(k => new Promise(done => spawn(process.execPath, [fileURLToPath(import.meta.url), n, l, k, 'line'], { stdio: 'inherit' }).on('close', done)))));
  process.exit();
}
// TUNE='{"FOES":{"hp":{"fight":[1,2]}}}' tries other numbers without touching the game.
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else if (Array.isArray(a[k])) a[k].splice(0, a[k].length, ...b[k]); else a[k] = b[k]; };
if (process.env.TUNE) merge(D, JSON.parse(process.env.TUNE));

const N = +process.argv[2] || 20, level = process.argv[3] || 'standard', skill = process.argv[4] || 'keen', line = process.argv[5] === 'line';
const med = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN, avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), pct = (a, f) => Math.round(100 * a.filter(f).length / Math.max(1, a.length));
const rounds = { fight: [], elite: [], boss: [], sovereign: [] }, taps = [], firsts = { find: [], shadow: [], second: [], evolve: [], skill: [], tech: [] }, found = [], purse = {}, gap = [], ends = [], left = [], moves = {}, kinds = [], lost = [[], [], [], [], [], []], idle = [], easy = [], sent = [], tries = [], talks = [], tale = {}, late = [], ended = {};
for (let seed = 1; seed <= N; seed++) {
  const S = newGame(seed * 101, level), got = {};
  let n = 0, finds = 0, held = null, seen = null, dayTaps = 0, talk = 0, prev = null, joy = 0;
  const first = k => { if (!got[k]) { got[k] = 1; firsts[k].push(S.day); } };
  const treat = () => { gap.push(n - joy); joy = n; };
  const log = (a, r) => {
    if (r.err) return;
    if (['next', 'skip', 'choose', 'call'].includes(a.type)) { talk++; if (a.type === 'choose' && S.story.did.end) ended[S.story.did.end] = (ended[S.story.did.end] || 0) + 1; return; } // reading is not play, and is counted by itself
    n++; dayTaps++;
    if (S.story.at && S.story.at.n === 0) { joy = n; const s = SCENES.find(s => s.id === S.story.at.id); if (s.day) late.push(S.day - s.day); }
    if (['move', 'swap', 'cast'].includes(a.type)) { const k = a.type === 'move' ? a.id : a.type; moves[k] = (moves[k] || 0) + 1; }
    for (const e of r.ev || []) {
      if (e.t === 'down' && e.side === 'e' && prev) rounds[prev.kind].push(prev.round);
      if (e.t === 'bind' && e.ok) { first(S.shadows.length > 1 ? 'second' : 'shadow'); treat(); }
      if (e.t === 'toast' && /Research/.test(e.s)) { first('tech'); treat(); }
    }
    if (S.raid?.phase === 'loot' && held !== S.raid.find) { held = S.raid.find; first('find'); treat(); finds++; }
    if (['evolve', 'skill'].includes(a.type)) first(a.type);
    if (['evolve', 'skill', 'claim', 'build', 'gear', 'temper', 'answer'].includes(a.type)) treat();
    if (a.type === 'gate') easy.push(S.raid.lv - S.hunter.lv);
    if (a.type === 'send') sent.push(1);
    const B = S.raid?.battle; prev = B ? { kind: B.enemy.kind, round: B.round } : S.raid ? prev : null;
    if (S.raid && ['done', 'bind', 'throne'].includes(S.raid.phase) && seen !== S.raid) {
      const R = seen = S.raid;
      if (R.kind === 'final') { if (R.won) tries.push(S.finale.tries + 1); } else (R.story ? tale[R.story] ||= [] : lost[R.rank]).push(R.won ? 0 : 1);
      if (R.won) left.push(R.party.reduce((s, u) => s + u.hp, 0) / R.party.reduce((s, u) => s + u.max, 0));
    }
  };
  while (!S.over && S.day <= 60) {
    dayTaps = talk = 0; bot.playDay(S, skill, log); taps.push(dayTaps); talks.push(talk);
    if (S.day % 10 === 0) { const p = purse[S.day] ||= { gold: [], ess: [], lv: [], land: [], dread: [], shadows: [] }; p.gold.push(S.gold); p.ess.push(S.ess); p.lv.push(S.hunter.lv); p.land.push(W.owned(S).length); p.dread.push(S.dread); p.shadows.push(S.shadows.length); }
    idle.push(S.shadows.filter(s => !S.party.includes(s.id) && !W.awayAt(S, s) && !S.map.some(t => t.guard === s.id)).length);
  }
  kinds.push(S.seen.length); ends.push([S.over, S.day]); found.push([finds / S.day, Object.keys(S.hunter.found).length]);
}
const won = pct(ends, e => e[0] === 'won'), day = med(ends.filter(e => e[0] === 'won').map(e => e[1])), worst = [...gap].sort((a, b) => b - a)[Math.floor(gap.length / 20)], R = Object.values(rounds).map(a => avg(a).toFixed(1)), all = Object.values(moves).reduce((a, b) => a + b, 0), at = (d, k) => purse[d] ? med(purse[d][k]) : '-';
const gates = Object.entries(tale).map(([k, a]) => `${k} ${Math.round(100 * avg(a))}%`).join(' '), after = Object.entries(ended).map(([k, v]) => `${k} ${v}`).join(' ');
const share = Object.entries(moves).map(([k, v]) => `${k} ${Math.round(100 * v / all)}%`).join(', ');
if (line) console.log(`${level.padEnd(8)} ${skill.padEnd(7)} ${String(won).padStart(4)}% ${String(day).padStart(4)} ${String(med(taps)).padStart(5)} ${avg(talks).toFixed(1).padStart(6)} ${String(med(gap)).padStart(6)} ${String(worst).padStart(6)}  ${R.join('/').padEnd(29)} ${String(Math.round(100 * avg(left))).padStart(4)}% ${String(pct(left, x => x < 0.33)).padStart(5)}%  ${lost.map(a => `${Math.round(100 * avg(a))}`).join(' ').padEnd(22)}  ${`${at(30, 'gold')}/${at(50, 'gold')}`.padEnd(11)}  ${`${at(30, 'ess')}/${at(50, 'ess')}`.padEnd(11)}  ${String(at(50, 'lv')).padEnd(5)}  ${avg(easy).toFixed(1).padStart(6)}  ${(sent.length / ends.reduce((s, e) => s + e[1], 0)).toFixed(1)}  tries ${avg(tries).toFixed(1)}  evolve day ${med(firsts.evolve)}  ${share}\n         story gates lost: ${gates}. Scenes ${avg(late).toFixed(1)} days late. Ends: ${after}`);
else {
  console.log(`${level}, ${skill}: ${won}% won, usually on day ${day} after ${avg(tries).toFixed(1)} tries. ${med(taps)} taps a day, and ${avg(talks).toFixed(1)} more to hear people out.`);
  console.log(`story gates lost: ${gates}. Scenes come ${avg(late).toFixed(1)} days late. Ends: ${after}`);
  console.log(`first day of ${Object.entries(firsts).map(([k, a]) => `${k} ${med(a)}`).join(', ')}`);
  console.log(`taps between good things: usually ${med(gap)}, one in twenty over ${worst}`);
  console.log(`rounds: fight ${R[0]}, elite ${R[1]}, boss ${R[2]}, sovereign ${R[3]}. Choices: ${share}`);
  console.log(`health left after a won raid ${Math.round(100 * avg(left))}%, close calls ${pct(left, x => x < 0.33)}%. Raids lost by rank E to S: ${lost.map(a => `${Math.round(100 * avg(a))}% of ${a.length}`).join(', ')}`);
  for (const [d, p] of Object.entries(purse)) console.log(`day ${d}: ${Object.entries(p).map(([k, a]) => `${k} ${med(a)}`).join(', ')}`);
  console.log(`finds a day ${avg(found.map(f => f[0])).toFixed(1)}, and ${avg(found.map(f => f[1])).toFixed(1)} of ${Object.keys(D.PIECES).length} different things by the end`);
  console.log(`kinds bound ${avg(kinds).toFixed(1)} of 15, shadows with nothing to do ${avg(idle).toFixed(1)}, gate level minus yours ${avg(easy).toFixed(1)}`);
}
