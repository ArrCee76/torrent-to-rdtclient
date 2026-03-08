// background.js — sends magnets to self-hosted RDT Client with RD cache check

browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'checkCache') {
    handleCacheCheck(msg.magnet).then(sendResponse).catch(err => {
      sendResponse({ ok: false, error: err.message });
    });
    return true;
  }

  if (msg.action === 'sendToRDT') {
    handleSend(msg.magnet, msg.title, msg.category).then(sendResponse).catch(err => {
      sendResponse({ ok: false, error: err.message });
    });
    return true;
  }
});

async function getSettings() {
  const result = await browser.storage.sync.get(['rdtServer', 'rdtUsername', 'rdtPassword', 'rdApiKey']);
  if (!result.rdtServer) throw new Error('No server configured — right-click extension → Options');
  if (!result.rdtUsername) throw new Error('No username configured — right-click extension → Options');
  if (!result.rdtPassword) throw new Error('No password configured — right-click extension → Options');
  return result;
}

// --- RD cache check (add magnet, check status, delete if not cached) ---

async function handleCacheCheck(magnet) {
  const settings = await getSettings();
  if (!settings.rdApiKey) return { ok: true, cached: null, reason: 'No RD API key — cache check skipped' };

  const headers = { 'Authorization': 'Bearer ' + settings.rdApiKey };

  // Step 1: Add magnet to RD
  const addRes = await fetch('https://api.real-debrid.com/rest/1.0/torrents/addMagnet', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'magnet=' + encodeURIComponent(magnet)
  });

  if (addRes.status === 401) return { ok: false, error: 'Invalid RD API key' };
  if (!addRes.ok) return { ok: false, error: 'Cache check failed (HTTP ' + addRes.status + ')' };

  const addData = await addRes.json();
  const torrentId = addData.id;
  if (!torrentId) return { ok: false, error: 'No torrent ID returned' };

  // Step 2: Select all files
  const selectRes = await fetch('https://api.real-debrid.com/rest/1.0/torrents/selectFiles/' + torrentId, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'files=all'
  });

  if (!selectRes.ok) {
    await fetch('https://api.real-debrid.com/rest/1.0/torrents/delete/' + torrentId, {
      method: 'DELETE', headers
    });
    return { ok: false, error: 'Failed to select files' };
  }

  // Step 3: Wait then check status
  await new Promise(r => setTimeout(r, 1500));

  const infoRes = await fetch('https://api.real-debrid.com/rest/1.0/torrents/info/' + torrentId, { headers });

  if (!infoRes.ok) {
    await fetch('https://api.real-debrid.com/rest/1.0/torrents/delete/' + torrentId, {
      method: 'DELETE', headers
    });
    return { ok: false, error: 'Could not check torrent status' };
  }

  const info = await infoRes.json();

  // Always delete — we were only checking
  await fetch('https://api.real-debrid.com/rest/1.0/torrents/delete/' + torrentId, {
    method: 'DELETE', headers
  });

  if (info.status === 'downloaded') {
    return { ok: true, cached: true };
  }

  return { ok: true, cached: false };
}

// --- Send to RDT Client via qBittorrent-compatible API ---

async function handleSend(magnet, title, category) {
  const settings = await getSettings();
  const baseUrl = settings.rdtServer.replace(/\/+$/, '');

  // Step 1: Authenticate with RDT Client
  const loginRes = await fetch(baseUrl + '/api/v2/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'username=' + encodeURIComponent(settings.rdtUsername) + '&password=' + encodeURIComponent(settings.rdtPassword)
  });

  if (!loginRes.ok) return { ok: false, error: 'Login failed (HTTP ' + loginRes.status + ')' };

  const loginText = await loginRes.text();
  if (loginText !== 'Ok.') return { ok: false, error: 'Login rejected — check username/password' };

  // Extract session cookie
  const cookie = loginRes.headers.get('set-cookie');

  // Step 2: Add torrent
  const addHeaders = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (cookie) addHeaders['Cookie'] = cookie;

  let body = 'urls=' + encodeURIComponent(magnet);
  if (category) body += '&category=' + encodeURIComponent(category);

  const addRes = await fetch(baseUrl + '/api/v2/torrents/add', {
    method: 'POST',
    headers: addHeaders,
    body: body,
    credentials: 'include'
  });

  if (!addRes.ok) return { ok: false, error: 'Failed to add torrent (HTTP ' + addRes.status + ')' };

  return { ok: true, title: title };
}
