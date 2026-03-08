const serverInput = document.getElementById('rdtServer');
const usernameInput = document.getElementById('rdtUsername');
const passwordInput = document.getElementById('rdtPassword');
const apiKeyInput = document.getElementById('rdApiKey');
const saveBtn = document.getElementById('saveBtn');
const status = document.getElementById('status');

// Load saved settings
browser.storage.sync.get(['rdtServer', 'rdtUsername', 'rdtPassword', 'rdApiKey'], (result) => {
  if (result.rdtServer) serverInput.value = result.rdtServer;
  if (result.rdtUsername) usernameInput.value = result.rdtUsername;
  if (result.rdtPassword) passwordInput.value = result.rdtPassword;
  if (result.rdApiKey) apiKeyInput.value = result.rdApiKey;
});

saveBtn.addEventListener('click', () => {
  const server = serverInput.value.trim().replace(/\/+$/, '');
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const apiKey = apiKeyInput.value.trim();

  if (!server) {
    status.textContent = '⚠️ Enter your RDT Client server URL.';
    status.style.color = '#ff6b6b';
    return;
  }

  if (!username || !password) {
    status.textContent = '⚠️ Enter your RDT Client username and password.';
    status.style.color = '#ff6b6b';
    return;
  }

  status.textContent = '⏳ Testing connection to RDT Client...';
  status.style.color = '#ffd93d';

  // Test RDT Client connection
  fetch(server + '/api/v2/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'username=' + encodeURIComponent(username) + '&password=' + encodeURIComponent(password)
  })
    .then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    })
    .then(text => {
      if (text !== 'Ok.') throw new Error('Login rejected');

      // Save settings
      const settings = { rdtServer: server, rdtUsername: username, rdtPassword: password };
      if (apiKey) settings.rdApiKey = apiKey;
      else settings.rdApiKey = '';

      browser.storage.sync.set(settings, () => {
        let msg = '✅ Connected to RDT Client at ' + server;

        // If RD API key provided, test it too
        if (apiKey) {
          fetch('https://api.real-debrid.com/rest/1.0/user', {
            headers: { 'Authorization': 'Bearer ' + apiKey }
          })
            .then(r => {
              if (!r.ok) throw new Error('Invalid');
              return r.json();
            })
            .then(data => {
              status.textContent = msg + ' | RD: ' + data.username + ' (' + data.type + ', expires ' + data.expiration.split('T')[0] + ')';
              status.style.color = '#7bed9f';
            })
            .catch(() => {
              status.textContent = msg + ' | ⚠️ RD API key invalid — cache check disabled';
              status.style.color = '#ffd93d';
            });
        } else {
          status.textContent = msg + ' | Cache check disabled (no RD API key)';
          status.style.color = '#7bed9f';
        }
      });
    })
    .catch((err) => {
      status.textContent = '❌ Could not connect to RDT Client — check URL and credentials (' + err.message + ')';
      status.style.color = '#ff6b6b';
    });
});
