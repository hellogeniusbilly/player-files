// Passes the Update button's messages between the player and the extension.
if (window.top === window) {
  addEventListener('message', async e => {
    if (e.source !== window || !e.data || e.data.djc !== 'ask' || !['check', 'reload', 'update'].includes(e.data.what)) return; const tell = o => postMessage(o, location.origin);
    try { if (e.data.what == 'update') { if (await chrome.runtime.sendMessage('hi')) tell({ djc: 'opened' }); tell({ djc: 'updated', how: await chrome.runtime.sendMessage('update') }); return; }
      const r = await chrome.runtime.sendMessage(e.data.what); if (r && r.disk) tell({ djc: 'tell', now: r.now, disk: r.disk, born: r.born || '', net: r.net || '' }); } catch (x) { }
  });
  // makes sure the right player is set to run on this page
  chrome.runtime.sendMessage('hi').then(r => { if (r && r.changed && Date.now() - (+sessionStorage.djcfix || 0) > 20000) { sessionStorage.djcfix = Date.now(); location.reload(); } }).catch(() => { });
}
