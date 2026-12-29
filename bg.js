// Looks for a newer version, on this computer and online. A fresh install opens SoundCloud, where the tutorial starts by itself.
importScripts('source.js');
const bigger = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const online = async () => { // asks once every 10 minutes at most
  const s = await chrome.storage.local.get(['netAt', 'net']); if (Date.now() - (s.netAt || 0) < 6e5) return s.net || ''; await chrome.storage.local.set({ netAt: Date.now() });
  try { const r = await fetch(SOURCE + 'files.json', { cache: 'no-store' }); if (!r.ok) return s.net || ''; const v = (await r.json()).version; if (!/^\d+(\.\d+){1,2}$/.test(v)) return ''; await chrome.storage.local.set({ net: v }); return v; } catch (e) { return s.net || ''; }
};
chrome.runtime.onInstalled.addListener(async d => { if (d.reason !== 'install') return; await chrome.storage.local.set({ born: String(Date.now()) }); chrome.tabs.create({ url: 'https://soundcloud.com/discover' }); });
chrome.storage.local.get('tabBack').then(async s => { if (!s.tabBack) return; await chrome.storage.local.remove('tabBack'); chrome.tabs.reload(s.tabBack).catch(() => { }); }); // after an update the SoundCloud tab starts again with the new files
chrome.runtime.onMessage.addListener((m, from, send) => {
  const now = chrome.runtime.getManifest().version;
  if (m === 'check') { Promise.all([fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' }).then(r => r.json()), chrome.storage.local.get('born'), online()]).then(([j, s, v]) => send({ now, disk: j.version, born: s.born || '', net: v && bigger(v, now) && bigger(v, j.version) ? v : '' }), () => send(null)); return true; }
  if (m === 'reload') { send(1); setTimeout(() => chrome.runtime.reload(), 200); }
  if (m === 'update' && from.tab) { chrome.storage.local.set({ tab: from.tab.id }); chrome.tabs.create({ url: 'update.html', index: from.tab.index + 1, windowId: from.tab.windowId, active: true }).catch(() => chrome.windows.create({ url: 'update.html' })).then(() => send('open'), () => send(null)); return true; } // a normal tab, a small window could end up hidden behind Chrome
});
