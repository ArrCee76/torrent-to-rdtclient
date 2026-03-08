// Torrent to RDT Client — AudioBookBay content script

(function () {
  'use strict';

  if (document.getElementById('rdt-banner')) return;

  function findInfoHash() {
    const match = document.body.innerText.match(/Info\s*Hash\s*:\s*([a-fA-F0-9]{40})/i);
    return match ? match[1].toLowerCase() : null;
  }

  function findTrackers() {
    const trackers = [];
    (document.body.innerText.match(/(?:udp|http|https):\/\/[^\s]+/g) || []).forEach(t => {
      const clean = t.replace(/[,;]$/, '');
      if (clean.includes('announce') || clean.includes('tracker')) trackers.push(clean);
    });
    return [...new Set(trackers)];
  }

  function findTitle() {
    const h1 = document.querySelector('h1');
    if (h1) return h1.textContent.trim();
    return document.title.replace(/ - AudioBookBay.*$/i, '').trim() || 'Unknown Audiobook';
  }

  const hash = findInfoHash();
  if (!hash) return;

  const title = findTitle();
  const trackers = findTrackers();
  let magnet = 'magnet:?xt=urn:btih:' + hash + '&dn=' + encodeURIComponent(title);
  trackers.forEach(t => { magnet += '&tr=' + encodeURIComponent(t); });

  const banner = document.createElement('div');
  banner.id = 'rdt-banner';

  const topRow = document.createElement('div');
  topRow.style.display = 'flex';
  topRow.style.alignItems = 'center';
  topRow.style.gap = '10px';

  const titleEl = document.createElement('span');
  titleEl.className = 'rdt-title';
  titleEl.textContent = '🎧 ' + title;

  const cacheTag = document.createElement('span');
  cacheTag.className = 'rdt-cache-tag rdt-cache-checking';
  cacheTag.textContent = '⏳ Checking RD cache...';

  topRow.appendChild(titleEl);
  topRow.appendChild(cacheTag);

  const statusEl = document.createElement('div');
  statusEl.className = 'rdt-status';

  const btnRow = document.createElement('div');
  btnRow.className = 'rdt-btn-row';

  const magnetBtn = document.createElement('button');
  magnetBtn.className = 'rdt-btn rdt-btn-magnet';
  magnetBtn.textContent = 'Get Magnet';
  magnetBtn.addEventListener('click', () => { window.location.href = magnet; });

  const copyBtn = document.createElement('button');
  copyBtn.className = 'rdt-btn rdt-btn-copy';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(magnet).then(() => {
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
    });
  });

  const rdtBtn = document.createElement('button');
  rdtBtn.className = 'rdt-btn rdt-btn-send';
  rdtBtn.textContent = '📚 Send to RDT Client';
  rdtBtn.addEventListener('click', () => {
    rdtBtn.disabled = true;
    statusEl.textContent = '⏳ Sending to RDT Client...';
    statusEl.style.color = '#ffd93d';
    browser.runtime.sendMessage(
      { action: 'sendToRDT', magnet: magnet, title: title, category: 'audiobooks' },
      (response) => {
        if (browser.runtime.lastError) {
          statusEl.textContent = '❌ ' + browser.runtime.lastError.message;
          statusEl.style.color = '#ff6b6b';
        } else if (response && response.ok) {
          statusEl.textContent = '✅ "' + response.title + '" sent to RDT Client!';
          statusEl.style.color = '#7bed9f';
        } else {
          statusEl.textContent = '❌ ' + (response ? response.error : 'No response — check extension settings');
          statusEl.style.color = '#ff6b6b';
        }
        rdtBtn.disabled = false;
      }
    );
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'rdt-btn rdt-btn-cancel';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => { banner.remove(); });

  btnRow.appendChild(magnetBtn);
  btnRow.appendChild(copyBtn);
  btnRow.appendChild(rdtBtn);
  btnRow.appendChild(cancelBtn);

  banner.appendChild(topRow);
  banner.appendChild(btnRow);
  banner.appendChild(statusEl);
  document.body.prepend(banner);

  // Auto-check RD cache
  browser.runtime.sendMessage(
    { action: 'checkCache', magnet: magnet },
    (response) => {
      if (browser.runtime.lastError) {
        cacheTag.textContent = '⚠️ Cache check failed';
        cacheTag.className = 'rdt-cache-tag rdt-cache-uncached';
        return;
      }
      if (response && response.ok) {
        if (response.cached === null) {
          cacheTag.textContent = 'ℹ️ No RD API key — cache unknown';
          cacheTag.className = 'rdt-cache-tag rdt-cache-checking';
        } else if (response.cached) {
          cacheTag.textContent = '✅ Cached on RD — instant download';
          cacheTag.className = 'rdt-cache-tag rdt-cache-cached';
        } else {
          cacheTag.textContent = '⚠️ Not cached on RD — may be slow or fail';
          cacheTag.className = 'rdt-cache-tag rdt-cache-uncached';
        }
      } else {
        cacheTag.textContent = '⚠️ ' + (response ? response.error : 'Cache check failed');
        cacheTag.className = 'rdt-cache-tag rdt-cache-uncached';
      }
    }
  );
})();
