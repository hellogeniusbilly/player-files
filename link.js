// Passes the Update button's messages between the player and the extension.
if (window.top === window) addEventListener('message', async e => {
  if (e.source !== window || !e.data || e.data.djc !== 'ask' || !['check', 'reload', 'update'].includes(e.data.what)) return;
  try { const r = await chrome.runtime.sendMessage(e.data.what); if (r === 'open') postMessage({ djc: 'opened' }, location.origin); if (r && r.disk) postMessage({ djc: 'tell', now: r.now, disk: r.disk, born: r.born || '', net: r.net || '' }, location.origin); } catch (x) { }
});
