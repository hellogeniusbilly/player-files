// Downloads the new files, checks them, and puts them in the player's folder. The folder is picked once and remembered.
const $ = s => document.querySelector(s), NAME = chrome.runtime.getManifest().name, OK = /^[a-z]+\.(js|html|json)$/;
const db = () => new Promise((y, n) => { const r = indexedDB.open('up', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => y(r.result); r.onerror = n; });
const keep = async v => { const d = await db(); return new Promise((y, n) => { const t = d.transaction('k', 'readwrite'); if (v) t.objectStore('k').put(v, 'dir'); else t.objectStore('k').delete('dir'); t.oncomplete = y; t.onerror = n; }); };
const kept = async () => { const d = await db(); return new Promise(y => { const r = d.transaction('k').objectStore('k').get('dir'); r.onsuccess = () => y(r.result || null); r.onerror = () => y(null); }); };
const say = (t, bad) => { $('#say').textContent = t; $('#say').className = bad ? 'bad' : ''; };
const sum = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
const read = async (dir, f) => (await (await dir.getFileHandle(f)).getFile()).text();
const get = async f => { const r = await fetch(SOURCE + f, { cache: 'no-store' }); if (!r.ok) throw Error('net'); return r.arrayBuffer(); };
let dir = null; const how = () => { $('#how').textContent = dir ? 'Press Update. If Chrome asks, let it save changes to the folder.' : 'The first time, Chrome asks where the player is. Pick the DJ Claudius folder, the one you loaded into Chrome, then let it save changes.'; };
kept().catch(() => null).then(d => { dir = d; how(); });
$('#go').onclick = async () => {
  const b = $('#go'); b.disabled = true; say('');
  try {
    if (!dir) dir = await showDirectoryPicker({ id: 'djc', mode: 'readwrite' });
    if (await dir.queryPermission({ mode: 'readwrite' }) != 'granted' && await dir.requestPermission({ mode: 'readwrite' }) != 'granted') throw Error('no');
    let m = null; try { m = JSON.parse(await read(dir, 'manifest.json')); } catch (e) { } if (!m || m.name != NAME) throw Error('wrong');
    say('Downloading...'); const L = JSON.parse(new TextDecoder().decode(await get('files.json'))), names = Object.keys(L.files), got = {}; if (!names.includes('manifest.json') || !names.includes('player.js') || !names.every(f => OK.test(f))) throw Error('mix');
    for (const f of names) { got[f] = await get(f); if (await sum(got[f]) != L.files[f]) throw Error('mix'); }
    say('Saving...'); for (const f of names.filter(f => f != 'manifest.json').concat('manifest.json')) { const w = await (await dir.getFileHandle(f, { create: true })).createWritable(); await w.write(got[f]); await w.close(); } // the manifest goes last, so a half finished update never counts
    const now = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json(); if (now.version != L.version) throw Error('copy');
    await keep(dir); $('#top').textContent = 'Done'; $('#how').textContent = ''; say('Version ' + L.version + '. SoundCloud is starting again.'); const s = await chrome.storage.local.get('tab'); await chrome.storage.local.set({ tabBack: s.tab || 0 }); setTimeout(() => chrome.runtime.reload(), 900);
  } catch (e) {
    console.log('UPD', e && e.name, e && e.message); const k = e && e.message; if (['wrong', 'copy'].includes(k)) { dir = null; keep(null).catch(() => { }); }
    if (e && e.name == 'NotFoundError') { dir = null; keep(null).catch(() => { }); }
    say(k == 'no' ? 'Chrome needs your OK to save the new files. Press Update and allow it.' : k == 'wrong' ? "That isn't the player's folder. Pick the one that has manifest.json in it." : k == 'copy' ? 'That is a different copy of the player. Pick the folder you loaded into Chrome.' : k == 'net' || e instanceof TypeError ? "Couldn't download it. Check your internet and try again." : k == 'mix' ? 'The new version is still being uploaded. Try again in 5 minutes.' : e && e.name == 'AbortError' ? 'No folder picked. Press Update to try again.' : "That didn't work. Try again.", true); how(); b.textContent = 'Try again'; b.disabled = false;
  }
};
