// Reads the game's real screens without a browser: what a player would see, and which buttons they could press.
globalThis.Image ??= class {};
export const U = await import('../js/ui.js'), R = await import('../js/raidui.js'), C = await import('../js/sceneui.js');
const plain = html => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\u00ad/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, ' ').trim();
export const words = html => plain(html);
export const buttons = html => [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(m => ({ a: JSON.parse((/data-a='([^']*)'/.exec(m[1]) || [])[1] || 'null'), off: /\bdisabled\b/.test(m[1]), glows: /class="[^"]*\bgo\b/.test(m[1]), says: plain(m[2]), html: m[2] }));
export const pictures = html => [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
