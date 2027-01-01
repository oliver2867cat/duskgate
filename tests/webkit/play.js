// Runs inside the WebKit window. The first visit plays day 1; later visits pick up wherever that left off and play on.
(async () => {
  const post = m => window.webkit.messageHandlers.test.postMessage(JSON.stringify(m)), say = text => post({ do: 'say', text }), rest = ms => new Promise(r => setTimeout(r, ms));
  const ok = (name, good, more = '') => say(`${good ? 'ok  ' : 'FAIL'} ${name}${more ? ` (${more})` : ''}`), snap = name => new Promise(r => { window.__go = r; post({ do: 'snap', name }); });
  const err = console.error; console.error = (...a) => { say(`FAIL console ${a.map(x => (x?.stack ? `${x} ${x.stack}` : x)).join(' ')}`); err(...a); };
  const $ = s => document.querySelector(s), app = () => document.getElementById('app'), raw = () => localStorage.getItem('duskgate.save'), S = () => JSON.parse(raw() || 'null');
  const by = t => [...app().querySelectorAll('button')].find(b => !b.disabled && b.innerText.trim().startsWith(t)), tab = t => press([...document.querySelectorAll('nav button')].find(b => b.innerText.includes(t)));
  const until = async (f, ms = 9000) => { for (let n = 0; n < ms / 50; n++) { if (f()) return true; await rest(50); } return false; }, calm = () => !$('.busy');
  const scene = s => [s?.raid?.phase, s?.raid?.idx, s?.raid?.battle?.phase, s?.raid?.bind?.tries, !!s?.report, s?.over, s?.story?.at?.id].join(); // a new screen gets the short rest a thumb would take
  const press = async b => { if (!b) return false; const was = scene(S()); b.click(); await rest(80); if ($('.busy, .float')) app().click(); await until(calm); await rest(scene(S()) === was ? 60 : 420); return true; };
  const pictures = async () => { const all = [...document.images]; await Promise.all(all.map(i => i.decode().catch(() => 0))); return all.length && all.every(i => i.naturalWidth); };
  // Hears people out: looks at them once, skips the words, and takes the last answer where one is wanted.
  let met = 0; const hear = async () => { for (let n = 0; n < 14 && $('.scene'); n++) { const c = [...document.querySelectorAll('.scene .choices button:not([disabled])')]; await rest(c.length ? 1100 : 420); if (!c.length && met < 2) { ok(`somebody speaks (${S().story.at.id})`, await pictures() && $('.line').textContent.length > 2); await rest(900); await snap(`scene-${++met}`); } if (c.length) c.at(-1).click(); else $('.scene .skip').click(); await rest(420); } };
  const part = localStorage.getItem('test.part') || 'day1';
  try {
    await until(() => app()?.children.length);
    const map = await import(new URL('js/map.js', location).href), W = await import(new URL('js/world.js', location).href);
    const tap = async t => { const c = $('.mapbox canvas'), b = c.getBoundingClientRect(), k = Math.min(b.width / map.MAP_W, b.height / map.MAP_H), [x, y] = map.centre(t.i); c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: b.left + (b.width - map.MAP_W * k) / 2 + x * k, clientY: b.top + (b.height - map.MAP_H * k) / 2 + y * k })); await rest(150); };
    const enter = async () => { await tap(S().map.find(t => t.gate?.first) || S().map.find(t => t.gate && W.canReach(S(), t))); await press(by('Raid')); return until(() => S().raid); };
    // Looks at what was left behind, and takes it.
    let finds = 0; const take = async name => { for (let n = 0; n < 4 && S().raid?.phase === 'loot'; n++) { if (!await until(() => $('#prize.find'), 4000)) { ok(`${name}: what it left is shown`, false); break; } if (finds++ < 2) { ok(`${name}: it leaves something (${S().raid.find.id})`, await pictures()); await rest(700); await snap(`${name}-find-${finds}`); } await press(by('Use it') || $('.hands button') || by('Go on') || by('Keep it for later')); await hear(); } };
    // Picks the hardest move each round until the raid is over, however it goes.
    const raid = async name => {
      let shot = 0, round = 0; for (let n = 0; n < 90 && S().raid && !['bind', 'done'].includes(S().raid.phase); n++) {
        await hear(); if (S().raid.phase === 'loot') { await take(name); continue; }
        // The save is a step ahead of the screen while a move is being played, so wait for the screen before the next tap.
        if (S().raid.phase === 'doors') { if (!await until(() => $('.doors button'), 3000)) { ok(`${name}: the doors appear`, false); break; } const was = raw(); await press($('.doors button')); if (!await until(() => raw() !== was, 1500)) { ok(`${name}: a door answers a tap`, false); break; } continue; }
        if ($('.moves') && !shot++) { ok(`${name}: pictures show in a fight`, await pictures()); await snap(`${name}-fight`); }
        const best = [...document.querySelectorAll('.moves button:not([disabled])')].sort((a, b) => (+b.querySelector('.top > span:last-child')?.textContent || 0) - (+a.querySelector('.top > span:last-child')?.textContent || 0))[0], was = raw();
        await press(best || $('.bench button:not([disabled])')); if (raw() !== was) round++; else await rest(420);
      }
      ok(`${name}: the raid plays to its end`, ['bind', 'done'].includes(S().raid?.phase), `${round} saved steps, ${S().raid?.phase}`);
      await hear(); await until(() => by('Tell it to get up') || by('Let it go') || by('Back to the map'));
      if (S().raid?.phase === 'bind') { by('Tell it to get up')?.click(); await rest(1450); await snap(`${name}-rising`); await until(calm); for (let n = 0; n < 4 && S().raid?.phase === 'bind'; n++) await press(by('Tell it to get up') || by('Let it go')); await hear(); await take(name); }
      await until(() => by('Back to the map')); await pictures(); await snap(`${name}-end`); await press(by('Back to the map')); await hear(); ok(`${name}: back on the map`, !!$('.mapbox canvas') && !S().raid);
    };
    const tour = async name => { for (const t of ['Shadows', 'Hunter', 'Research', 'Guilds']) { await tab(t); ok(`${name}: ${t} opens with its pictures`, !!app().children.length && (await pictures() || t === 'Guilds' || t === 'Research')); await snap(`${name}-${t.toLowerCase()}`); } await tab('Map'); };
    const night = async name => { const d = S().day; await press(by('End day')); await rest(200); ok(`${name}: the day ends`, S().day === d + 1, `day ${S().day}`); await snap(`${name}-report`); await press(by('Begin the day')); await hear(); if (S().event) await press([...app().querySelectorAll('.sheet button:not([disabled])')].find(b => !b.matches('.x, [aria-label]'))); };
    if (part === 'day1') {
      say(`     ${navigator.userAgent.match(/AppleWebKit\S+/)[0]}, ${innerWidth}x${innerHeight}`);
      await until(() => $('.title')); await document.fonts.ready; ok('title and lettering load', await pictures() && [...document.fonts].filter(f => f.status === 'loaded').length >= 2); await rest(200); await snap('day1-title');
      await press(by('New campaign')); await press(by('Standard')); await pictures(); await rest(700); const n = S().story.at?.n; $('.scene').click(); await rest(420); ok('the story begins, and goes on at a tap', S().story.at?.n > n); await hear(); await rest(300); await snap('day1-map');
      ok('the first gate opens', await enter()); await raid('day1'); await tour('day1'); await night('day1');
      ok('the whole game is stored for offline play', await until(() => navigator.serviceWorker.controller, 20000), `${(await (await caches.open('duskgate')).keys()).length} files`);
      ok('a second raid is under way', await enter()); for (let n = 0; n < 6 && !$('.moves'); n++) { await hear(); await press($('.doors button')); await rest(150); } await press($('.moves button:not([disabled])')); await until(() => $('.moves, .doors')); await snap('day1-left');
      localStorage.setItem('test.left', raw()); localStorage.setItem('test.part', 'offline');
    } else {
      ok('there is no connection', await fetch(`gone-${Date.now()}`).then(() => false, () => true));
      ok('it reopens in the same fight, nothing lost', !!S().raid && !$('.title') && raw() === localStorage.getItem('test.left'), `day ${S().day}, ${S().raid?.phase}`); await pictures(); await snap('offline-reopened');
      await raid('offline'); await tour('offline'); await night('offline'); await snap('offline-map');
    }
    post({ do: 'end', text: 'finished' });
  } catch (e) { say(`FAIL stopped: ${e} ${e.stack}`); await snap('stopped'); post({ do: 'end', text: 'stopped' }); }
})();
