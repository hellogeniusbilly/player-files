// Keeps the player up to date. New versions run through Chrome's own user scripts feature, so nothing is ever saved into folders on this computer.
importScripts('source.js');
const SHELL = 2, SITE = ['https://soundcloud.com/*'], OWN = chrome.runtime.getManifest().version;
const bigger = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const get = k => chrome.storage.local.get(k), set = o => chrome.storage.local.set(o);
let bornNow = false;
const allowed = async () => { try { await chrome.userScripts.getScripts(); return true; } catch (e) { return false; } }; // the "Allow User Scripts" switch
// runs either the player that came with the extension or a newer one that was downloaded, never both
let swapAt = 0, line = Promise.resolve(); const setup = () => line = line.then(async () => {
  const s = await get(['code', 'codeV']), can = await allowed(), fresh = !!(can && s.code && bigger(s.codeV, OWN)), mine = (await chrome.scripting.getRegisteredContentScripts({ ids: ['player'] })).length > 0, theirs = can && (await chrome.userScripts.getScripts({ ids: ['player'] })).length > 0;
  const was = (await get('active')).active || '', now = fresh ? s.codeV : OWN; if (was == now && mine == !fresh && !!theirs == fresh) return { now, changed: false };
  if (theirs) await chrome.userScripts.unregister({ ids: ['player'] }); if (mine) await chrome.scripting.unregisterContentScripts({ ids: ['player'] });
  if (fresh) await chrome.userScripts.register([{ id: 'player', matches: SITE, js: [{ code: s.code }], world: 'MAIN', runAt: 'document_idle' }]);
  else await chrome.scripting.registerContentScripts([{ id: 'player', matches: SITE, js: ['player.js'], world: 'MAIN', runAt: 'document_idle' }]);
  swapAt = Date.now(); await set({ active: now }); return { now, changed: true };
}).catch(e => { console.warn('setup', e); return { now: OWN, changed: false }; });
const online = async () => { // asks once every 10 minutes at most
  const s = await get(['netAt', 'net']); if (Date.now() - (s.netAt || 0) < 6e5) return s.net || ''; await set({ netAt: Date.now() });
  try { const r = await fetch(SOURCE + 'files.json', { cache: 'no-store' }); if (!r.ok) return s.net || ''; const v = (await r.json()).version; if (!/^\d+(\.\d+){1,2}$/.test(v)) return ''; await set({ net: v }); return v; } catch (e) { return s.net || ''; }
};
// one press: download the new player, check that it arrived whole, run it from now on
const update = async tab => {
  try {
    const r = await fetch(SOURCE + 'files.json', { cache: 'no-store' }); if (!r.ok) return 'net'; const L = await r.json(); if (!/^\d+(\.\d+){1,2}$/.test(L.version)) return 'mix'; if (tab && !bigger(L.version, (await get('active')).active || OWN)) return 'mix';
    if ((L.shell || 1) > SHELL || !chrome.userScripts && !/Chrome\/(1[4-9]\d|13[89])/.test(navigator.userAgent)) { await set({ want: 0 }); return page(tab, 'files'); }
    if (!await allowed()) { await set({ want: Date.now() }); return page(tab, 'switch'); }
    const p = await fetch(SOURCE + 'player.js', { cache: 'no-store' }); if (!p.ok) return 'net'; const b = await p.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); if (h != L.files['player.js']) return 'mix';
    await set({ code: new TextDecoder().decode(b), codeV: L.version, want: 0 }); await setup(); return 'done';
  } catch (e) { console.warn('update', e); return 'net'; }
};
const page = async (tab, m) => { await set({ tab: tab ? tab.id : 0 }); await chrome.tabs.create({ url: 'update.html#' + m, active: true, ...(tab ? { index: tab.index + 1, windowId: tab.windowId } : {}) }); return 'open'; };
// the switch was just turned on: finish the update that was waiting for it
let going = null; const finish = () => going = going || (async () => { const s = await get(['want', 'tab']); if (!s.want || Date.now() - s.want > 36e5 || !await allowed()) return 'wait'; const r = await update(null); if (r == 'done' && s.tab) await chrome.tabs.reload(s.tab).then(() => chrome.tabs.update(s.tab, { active: true })).catch(() => { }); return r; })().finally(() => { going = null; });
chrome.runtime.onInstalled.addListener(async d => { bornNow = d.reason === 'install'; await setup(); if (d.reason !== 'install') return; await set({ born: String(Date.now()) }); chrome.tabs.create({ url: 'https://soundcloud.com/discover' }); });
get('tabBack').then(async s => { if (!s.tabBack) return; await chrome.storage.local.remove('tabBack'); await setup(); chrome.tabs.reload(s.tabBack).catch(() => { }); });
setup().then(finish);
chrome.runtime.onMessage.addListener((m, from, send) => {
  if (m === 'hi') { setup().then(s => { const c = s.changed || Date.now() - swapAt < 8000 && !bornNow; send({ now: s.now, changed: c }); }); return true; }
  if (m === 'check') { Promise.all([setup(), fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' }).then(r => r.json()), get('born'), online()]).then(([s, j, b, v]) => { const disk = j.version != OWN && bigger(j.version, s.now) ? j.version : s.now; send({ now: s.now, disk, born: b.born || '', net: v && bigger(v, disk) ? v : '' }); }, () => send(null)); return true; }
  if (m === 'reload') { send(1); setTimeout(() => chrome.runtime.reload(), 200); }
  if (m === 'update' && from.tab) { update(from.tab).then(send); return true; }
  if (m === 'finish') { get('want').then(s => { if (s.want) return set({ want: Date.now() }); }).catch(() => { }); finish().then(send); return true; }
});
