// Puts a campaign at any point of the story, and reads scenes the way a player taps through them.
import assert from 'node:assert/strict';
import { newGame as born, act } from '../js/game.js';
import { SCENES } from '../js/script.js';
import * as Y from '../js/story.js';

// What your shadow says in the middle of a fight, the first time there is a reason to.
export const LESSONS = SCENES.filter(s => s.at === 'fight').map(s => s.id);
// A new campaign once the opening scene has been read, which is where most rules begin to matter.
export function newGame(seed, level) { const S = born(seed, level); act(S, { type: 'skip' }); return S; }

export function staged(S, id, day = S.day, { you, called, named, late, ...did } = {}) {
  const at = SCENES.findIndex(s => s.id === id); assert.ok(at >= 0, id);
  Object.assign(S.story, { at: null, done: SCENES.slice(0, at).map(s => s.id), late: !!late });
  S.story.did = JSON.parse(JSON.stringify({ ...did, you, called, named })); S.day = day; S.report = null;
  Y.begin(S, id);
  return S;
}
// Reads a scene to its end. `want` says what to answer: { hask: 'kept', you: 'Wren' }. Returns what was on screen, tap by tap.
export function read(S, want = {}, most = 60) {
  const seen = [], id = S.story.at?.id, go = a => { const r = act(S, a); assert.equal(r.err, undefined, `${id}, ${JSON.stringify(a)}: ${r.err}`); };
  while (S.story.at?.id === id && id && seen.length < most) {
    const v = Y.view(S); seen.push(v);
    if (v.pick) go({ type: 'choose', k: Math.max(0, v.pick.findIndex(o => o.is === want[v.key])) });
    else if (v.ask) go({ type: 'call', s: want[v.key] ?? null });
    else go({ type: 'next' });
  }
  assert.ok(seen.length < most, `${id} never ends`);
  return seen;
}
// Puts what was just found away, so that a raid goes on.
export const onward = S => { if (S.raid?.phase === 'loot') { const r = act(S, { type: 'keep' }); assert.equal(r.err, undefined); } return S; };
// Walks through a raid by making every foe fall at a touch, up to the point where it is over. `keep` binds the boss.
export function sweep(S, keep = false) {
  const go = a => { const r = act(S, a); assert.equal(r.err, undefined, `${JSON.stringify(a)}: ${r.err}`); return r; };
  for (let n = 0; S.raid && S.raid.phase !== 'done' && n < 80; n++) {
    if (S.story.at) { read(S); continue; }
    const R = S.raid;
    if (R.phase === 'doors') go({ type: 'door', k: 0 });
    else if (R.phase === 'loot') go({ type: 'keep' });
    else if (R.phase === 'bind') { if (keep) { R.bind.sure = true; R.bind.tries = 1; go({ type: 'bind', boost: false }); } else go({ type: 'leave' }); }
    else if (R.battle.phase === 'replace') go({ type: 'swap', k: R.party.findIndex(u => u.hp > 0) });
    else { const B = R.battle, u = B.party[B.lead]; B.enemy.hp = 1; B.enemy.st.shield = 0; B.enemy.st.dodge = 0; B.enemy.spd = 0; u.st.stun = 0; go({ type: 'move', id: 'strike' }); }
  }
  assert.ok(!S.raid || S.raid.phase === 'done', 'the raid never ends');
}
export const gateOf = (S, key) => S.map.find(t => t.gate?.story === key);
