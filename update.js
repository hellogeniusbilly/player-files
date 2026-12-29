// Shows the steps, and starts the player again once the new files are in its folder. It downloads and saves nothing by itself.
const now = chrome.runtime.getManifest().version;
const look = setInterval(async () => {
  let v = now; try { v = (await (await fetch('manifest.json', { cache: 'no-store' })).json()).version; } catch (e) { return; }
  if (v === now) return; clearInterval(look);
  document.querySelector('#top').textContent = 'Done'; document.querySelector('#steps').remove(); document.querySelector('#tip').remove(); document.querySelector('#say').textContent = 'Version ' + v + '. SoundCloud is starting again.';
  const s = await chrome.storage.local.get('tab'); await chrome.storage.local.set({ tabBack: s.tab || 0 }); setTimeout(() => chrome.runtime.reload(), 2500); // a moment for the last file to finish copying
}, 1500);
