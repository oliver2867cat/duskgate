// The screen on which people talk. A tap anywhere goes on, except where something has to be decided.
import { view, sceneOf, NAME_MAX } from './story.js';
import { GATES } from './script.js';
import { place, face, shImg, btn, esc } from './ui.js';
import { foeImg, setOf, watched } from './raidui.js';

const actor = (who, side, html, quiet) => html ? `<div class="actor ${side}${quiet ? ' quiet' : ''}" data-who="${who}">${html}</div>` : '';
// Words come up one after the other, quickly. With less motion they are simply there. Whoever has it read to them hears one line.
const line = s => `<span class="sr">${esc(s)}</span><span aria-hidden="true">${s.split(' ').map((w, k) => `<span style="--k:${k}">${esc(w)}</span>`).join(' ')}</span>`;
export const nameField = (label, value = '') => `<label for="name">${label}</label><input id="name" type="text" value="${esc(value)}" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done">`;

export function sceneView(S) {
  const v = view(S), R = S.raid, asks = !!(v.pick || v.ask);
  // In a gate you see what is standing there. When that is your own shadow, it is not at your side as well.
  const foe = !v.place && R?.phase === 'battle' ? R.battle.enemy : null, self = !!foe && !!GATES[R.story]?.self, watch = !!foe && sceneOf(v.id).at === 'fight';
  // A shadow that has just got up is there too, and one that is to be named comes to the front for it.
  const named = v.key === 'shadow' && S.shadows.find(s => s.id === (S.story.at.sh ?? R?.bound)), risen = named || (!v.place && R?.phase === 'done' && S.shadows.find(s => s.id === R.bound));
  const there = foe ? actor('foe', 'right beast', foeImg(foe), v.who === 'shade' && !self) : risen ? actor('risen', 'right beast', shImg(risen), v.who === 'shade' && !named) : v.by ? actor(v.by, 'right', face(S, v.by), !!v.who && v.who !== v.by) : '';
  const mine = v.shade && !self ? actor('shade', 'left', face(S, 'shade'), !!named || (!!v.who && v.who !== 'shade')) : '';
  return `<div class="scene${watch ? ' fight' : ''}${asks ? ' asks' : ''}${v.ask ? ' names' : ''}${there && mine ? ' two' : ''}" style="--n:${v.text.split(' ').length}"${asks ? '' : ` data-a='{"type":"next"}'`}>${watch ? watched(S) : `${place(v.place || (R ? setOf(R) : 'hall'), v.still ? 'still' : '')}${mine}${there}`}${v.chapter ? `<h1 class="chapter">${v.chapter}</h1>` : ''}${asks ? '' : btn({ type: 'skip' }, 'Skip', 'plain skip')}
  <div class="says">${v.who ? `<b class="by ${v.who}">${esc(v.name)}</b>` : ''}<p class="line${v.who ? '' : ' told'}">${line(v.text)}</p>${v.pick ? `<div class="stack choices">${v.pick.map((o, k) => btn({ type: 'choose', k }, esc(o.label), '', o.off, esc(o.note))).join('')}</div>`
    : v.ask ? `<div class="stack choices">${nameField(esc(v.ask.text))}<div class="row">${btn({ type: 'call', field: 'name' }, v.ask.yes, 'go')}${btn({ type: 'call', s: null }, v.ask.no)}</div></div>` : `<button class="plain on" data-a='{"type":"next"}' aria-label="Go on"><i></i></button>`}</div></div>`;
}
