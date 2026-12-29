// Two small pages: turning on one Chrome switch (only once), or replacing the files by hand when the extension itself changed.
const $ = s => document.querySelector(s), files = location.hash == '#files', now = chrome.runtime.getManifest().version, done = t => { $('#top').textContent = 'Done'; $('#switch').hidden = $('#files').hidden = true; $('#say').textContent = t; };
$(files ? '#files' : '#switch').hidden = false; $('#top').textContent = files ? 'A new version is out' : 'Turn on one switch, just this once'; $('#say').textContent = files ? 'Waiting for the new files. The rest happens by itself.' : 'After that, updates are one click.';
$('#go').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
const look = setInterval(async () => {
  if (!files) { const r = await chrome.runtime.sendMessage('finish').catch(() => ''); if (r == 'done') { clearInterval(look); done('Updated. You can close this page.'); setTimeout(() => close(), 1500); } else if (r == 'net' || r == 'mix') $('#say').textContent = "Couldn't download it yet. Trying again..."; return; }
  let v = now; try { v = (await (await fetch('manifest.json', { cache: 'no-store' })).json()).version; } catch (e) { return; } if (v === now) return; clearInterval(look); done('Version ' + v + '. SoundCloud is starting again.');
  const s = await chrome.storage.local.get('tab'); await chrome.storage.local.set({ tabBack: s.tab || 0 }); setTimeout(() => chrome.runtime.reload(), 2500); // a moment for the last file to finish copying
}, 1500);
