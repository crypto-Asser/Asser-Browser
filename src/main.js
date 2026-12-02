import './styles.css';

const prompts = [
  ['Summarize this page', 'Give me the key points in five bullets.'],
  ['Explain it simply', 'Explain the current page in plain language.'],
  ['Find action items', 'Extract the tasks, deadlines, and next steps.'],
];
const desktop = window.asserDesktop || null;
const root = document.querySelector('#app');
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const makeTab = () => ({ id: newId(), title: 'New tab', url: '', chat: [], message: '' });
let tabs = [makeTab()];
let activeId = tabs[0].id;
let connected = false;
let settingsOpen = false;
let historyOpen = false;
let updateState = null;
let remoteConfig = { appName: 'Asser', eyebrow: 'ASSER · AI WORKSPACE', headline: 'Your web, with context.', description: 'A calm, private AI workspace for browsing, asking, and understanding.', searchPlaceholder: 'Search Google or enter a URL', assistantTitle: 'Ask Asser', assistantSubtitle: 'Official provider connection', accent: '#a7edc4', showAssistant: true };
let searchHistory = loadHistory();

function loadHistory() { try { return JSON.parse(localStorage.getItem('asser-search-history') || '[]'); } catch { return []; } }
function saveHistory() { localStorage.setItem('asser-search-history', JSON.stringify(searchHistory.slice(0, 100))); }
function esc(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[c])); }
function activeTab() { return tabs.find(tab => tab.id === activeId) || tabs[0]; }
function normalizeUrl(raw) {
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[\w-]+(\.[\w-]+)+([/?].*)?$/i.test(raw)) return `https://${raw}`;
  return `https://www.google.com/search?q=${encodeURIComponent(raw)}`;
}
function rememberSearch(query, target) {
  if (!query) return;
  searchHistory = [{ query, url: target, at: Date.now() }, ...searchHistory.filter(item => item.url !== target)].slice(0, 100);
  saveHistory();
}
function openUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return;
  const tab = activeTab();
  tab.url = normalizeUrl(value);
  tab.title = value.length > 28 ? `${value.slice(0, 28)}…` : value;
  rememberSearch(value, tab.url);
  render();
}
function newTab() { const tab = makeTab(); tabs.push(tab); activeId = tab.id; render(); }
function closeTab(id) {
  if (tabs.length === 1) { tabs[0] = makeTab(); activeId = tabs[0].id; }
  else { tabs = tabs.filter(tab => tab.id !== id); if (!tabs.some(tab => tab.id === activeId)) activeId = tabs[Math.max(0, tabs.length - 1)].id; }
  render();
}
function settingsModal() {
  return `<div class="modal-backdrop" id="settingsBackdrop"><section class="settings-modal"><button class="modal-close" id="closeSettings">×</button><div class="eyebrow">ASSER SETTINGS</div><h2>Connect your official AI provider</h2><p>Your key is encrypted by the desktop app and stored locally in macOS Keychain-backed storage. It is never placed in the page or uploaded to this project.</p><label>OpenAI API key<input id="apiKey" type="password" placeholder="sk-…" autocomplete="off"></label><div class="settings-note">Use your own key. Asser sends prompts directly to the official OpenAI API only after you submit them.</div><button class="primary" id="saveApiKey">Save locally <span>→</span></button></section></div>`;
}
function historyModal() {
  return `<div class="modal-backdrop" id="historyBackdrop"><section class="history-modal"><button class="modal-close" id="closeHistory">×</button><div class="eyebrow">ASSER HISTORY</div><h2>Search history</h2><p class="history-intro">Your searches stay on this Mac.</p><div class="history-list">${searchHistory.length ? searchHistory.map(item => `<button class="history-item" data-history-url="${esc(item.url)}"><span class="history-icon">⌕</span><span><b>${esc(item.query)}</b><small>${esc(item.url)}</small></span><i>›</i></button>`).join('') : '<div class="history-empty">No searches yet.</div>'}</div>${searchHistory.length ? '<button class="clear-history" id="clearHistory">Clear search history</button>' : ''}</section></div>`;
}
function render() {
  const tab = activeTab();
  const hasPage = Boolean(tab.url);
  document.documentElement.style.setProperty('--mint', remoteConfig.accent || '#a7edc4');
  root.innerHTML = `<div class="app-shell ${hasPage ? 'has-page' : 'home-mode'} ${remoteConfig.showAssistant === false ? 'assistant-hidden' : ''}">
    <aside class="sidebar">
      <div class="brand"><div class="brand-orb"><img src="./asser-logo.png" alt="Asser logo"></div><div><b>Asser</b><small>AI workspace</small></div></div>
      <button class="new-tab" id="newTab"><span>＋</span> New tab</button>
      <div class="side-label">WORKSPACES</div>
      <button class="workspace active"><span class="workspace-dot"></span> Research desk <i>⌘1</i></button>
      <button class="workspace"><span class="workspace-dot purple"></span> Writing room <i>⌘2</i></button>
      <button class="workspace"><span class="workspace-dot gold"></span> Quick notes <i>⌘3</i></button>
      <div class="sidebar-bottom">
        <button class="side-link" id="historyBtn"><span>◷</span> Search history</button>
        <button class="side-link" id="settingsBtn"><span>⚙</span> Settings</button>
        <button class="side-link"><span>?</span> Help & shortcuts</button>
        <div class="about-credit">Made By Asser Mohamed Amin</div>
        <div class="secure-card"><span class="shield">✓</span><div><b>Private workspace</b><small>History and keys stay local.</small></div></div>
      </div>
    </aside>
    <main class="main">
      <header class="topbar"><div class="traffic"><span></span><span></span><span></span></div><div class="tab-strip">${tabs.map(item => `<button class="tab ${item.id === activeId ? 'active' : ''}" data-tab-id="${item.id}"><span class="tab-icon">✦</span><span class="tab-title">${esc(item.title)}</span><b class="tab-close" data-close-id="${item.id}">×</b></button>`).join('')}<button class="add-tab" id="addTab" title="New tab">＋</button></div><div class="top-actions"><span class="intel-pill"><i></i> Intel ready</span><button class="icon-btn">⌘</button><button class="avatar">GM</button></div></header>
      ${updateState ? `<div class="update-banner"><span>${updateState.downloaded ? `Asser ${updateState.version || ''} is ready to install.` : `Asser ${updateState.version || ''} has an update available.`}</span><button id="updateAction">${updateState.downloaded ? 'Restart to update' : 'Download update'}</button></div>` : ''}
      <section class="browser-bar"><button class="browser-control" id="backBtn" title="Back">‹</button><button class="browser-control muted" id="forwardBtn" title="Forward">›</button><button class="browser-control" id="reloadBtn" title="Reload">↻</button><form id="urlForm" class="address"><span>⌕</span><input id="urlInput" value="${esc(tab.url)}" placeholder="${esc(remoteConfig.searchPlaceholder)}" /><button>Open</button></form><button class="browser-control" title="Bookmark">☆</button><button class="browser-control" title="More">···</button></section>
      <section class="welcome"><div class="welcome-copy"><div class="eyebrow">${esc(remoteConfig.eyebrow)}</div><h1>${esc(remoteConfig.headline)}</h1><p>${esc(remoteConfig.description)}</p><div class="trust-row"><span>◉ Works with official ChatGPT</span><span>⌁ Keyboard-first</span><span>✓ Consent before sharing</span></div></div><div class="constellation"><div class="star star-a">✦</div><div class="star star-b">✧</div><div class="star star-c">·</div><div class="planet"><span>◌</span></div><div class="orbit o1"></div><div class="orbit o2"></div></div><form id="homeSearch" class="home-search"><span class="search-mark">⌕</span><input placeholder="${esc(remoteConfig.searchPlaceholder)}" autocomplete="off"><button>Search</button></form></section>
      <section class="content-grid ${hasPage ? 'has-browser' : ''}"><div class="page-card"><div class="page-card-top"><span class="page-symbol">⌁</span><div><b>${hasPage ? 'Page inside Asser' : 'Start with a question'}</b><small>${esc(tab.url || 'Search Google or enter a web address above.')}</small></div><span class="verified">● Secure</span></div><div class="page-placeholder">${hasPage ? `<div id="embeddedBrowser" class="embedded-browser"></div>` : `<div class="placeholder-icon">⌘</div><h2>Your private starting point</h2><p>Use the large search box above to search Google or open any website inside Asser.</p><button class="primary" id="connectBtn">${connected ? 'Open assistant panel' : 'Connect official AI'} <span>→</span></button>`}</div></div>
      <aside class="assistant"><div class="assistant-head"><div><span class="live-dot"></span><b>${esc(remoteConfig.assistantTitle)}</b><small>${connected ? 'Official provider connected' : esc(remoteConfig.assistantSubtitle)}</small></div><button class="more">···</button></div><div class="chat-body">${tab.chat.length ? tab.chat.map(x=>`<div class="chat-item ${x.role}"><span>${x.role === 'user' ? 'GM' : '✦'}</span><p>${esc(x.text)}</p></div>`).join('') : `<div class="empty-chat"><div class="spark">✦</div><p>Ask about the page you are viewing.<br><span>Your content stays local until you choose to share it.</span></p></div>`}</div><div class="prompt-list">${prompts.map(p=>`<button class="prompt" data-prompt="${esc(p[1])}"><span>${esc(p[0])}</span><b>↗</b></button>`).join('')}</div><form class="chat-input" id="chatForm"><input id="message" value="${esc(tab.message)}" placeholder="Ask anything…"><button>↑</button></form></aside></section>
      <footer><span>Asser <b>·</b> 0.1</span><span><i></i> ${hasPage ? 'Page loaded inside Asser' : 'Ready for an official provider connection'}</span></footer>
    </main>
  </div>${settingsOpen ? settingsModal() : ''}${historyOpen ? historyModal() : ''}`;
  bind(tab);
}
function bind(tab) {
  document.querySelector('#newTab')?.addEventListener('click', newTab);
  document.querySelector('#addTab')?.addEventListener('click', newTab);
  document.querySelectorAll('[data-tab-id]').forEach(button => button.addEventListener('click', () => { activeId = button.dataset.tabId; render(); }));
  document.querySelectorAll('[data-close-id]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); closeTab(button.dataset.closeId); }));
  document.querySelector('#homeSearch')?.addEventListener('submit', event => { event.preventDefault(); openUrl(event.currentTarget.querySelector('input').value); });
  document.querySelector('#urlForm')?.addEventListener('submit', event => { event.preventDefault(); openUrl(document.querySelector('#urlInput').value); });
  document.querySelector('#backBtn')?.addEventListener('click', () => { const view = document.querySelector('webview'); if (view?.canGoBack()) view.goBack(); });
  document.querySelector('#forwardBtn')?.addEventListener('click', () => { const view = document.querySelector('webview'); if (view?.canGoForward()) view.goForward(); });
  document.querySelector('#reloadBtn')?.addEventListener('click', () => document.querySelector('webview')?.reload());
  document.querySelector('#historyBtn')?.addEventListener('click', () => { historyOpen = true; render(); });
  document.querySelector('#closeHistory')?.addEventListener('click', () => { historyOpen = false; render(); });
  document.querySelector('#historyBackdrop')?.addEventListener('click', event => { if (event.target.id === 'historyBackdrop') { historyOpen = false; render(); } });
  document.querySelectorAll('[data-history-url]').forEach(button => button.addEventListener('click', () => { historyOpen = false; tab.url = button.dataset.historyUrl; tab.title = 'History result'; render(); }));
  document.querySelector('#clearHistory')?.addEventListener('click', () => { searchHistory = []; saveHistory(); render(); });
  document.querySelector('#updateAction')?.addEventListener('click', async () => { if (updateState?.downloaded) await desktop?.installUpdate(); else await desktop?.downloadUpdate(); });
  document.querySelector('#chatForm')?.addEventListener('submit', async event => { event.preventDefault(); const input = document.querySelector('#message'); const value = input.value.trim(); if (!value) return; tab.message = ''; tab.chat = [...tab.chat, { role: 'user', text: value }, { role: 'assistant', text: 'Reading only the page you chose to share…' }]; render(); try { const view = document.querySelector('webview'); const pageText = view ? await view.executeJavaScript('document.body.innerText.slice(0,18000)', true) : ''; const answer = desktop?.ask ? await desktop.ask({ prompt: value, pageUrl: tab.url, pageText }) : 'Open Settings to connect your official provider in the desktop build.'; tab.chat[tab.chat.length - 1].text = answer; } catch (error) { tab.chat[tab.chat.length - 1].text = error.message; } render(); });
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => { tab.message = button.dataset.prompt; render(); document.querySelector('#message')?.focus(); }));
  document.querySelector('#connectBtn')?.addEventListener('click', () => { settingsOpen = true; render(); });
  document.querySelector('#settingsBtn')?.addEventListener('click', () => { settingsOpen = true; render(); });
  document.querySelector('#closeSettings')?.addEventListener('click', () => { settingsOpen = false; render(); });
  document.querySelector('#settingsBackdrop')?.addEventListener('click', event => { if (event.target.id === 'settingsBackdrop') { settingsOpen = false; render(); } });
  document.querySelector('#saveApiKey')?.addEventListener('click', async () => { const value = document.querySelector('#apiKey')?.value.trim(); if (!value) return; if (desktop?.saveApiKey) await desktop.saveApiKey(value); connected = true; settingsOpen = false; render(); });
  const embedded = document.querySelector('#embeddedBrowser');
  if (desktop && tab.url && embedded) { const view = document.createElement('webview'); view.setAttribute('allowpopups', ''); view.src = tab.url; view.addEventListener('did-navigate', event => { tab.url = event.url; tab.title = event.url.replace(/^https?:\/\//, '').slice(0, 28); const input = document.querySelector('#urlInput'); if (input) input.value = event.url; }); view.addEventListener('did-navigate-in-page', event => { tab.url = event.url; const input = document.querySelector('#urlInput'); if (input) input.value = event.url; }); embedded.appendChild(view); }
}
render();
if (desktop?.getKeyState) desktop.getKeyState().then(state => { connected = Boolean(state?.connected); render(); });
if (desktop?.getRemoteConfig) desktop.getRemoteConfig().then(config => { remoteConfig = { ...remoteConfig, ...config }; render(); }).catch(() => {});
if (desktop?.onUpdateAvailable) desktop.onUpdateAvailable(info => { updateState = { version: info?.version }; render(); });
if (desktop?.onUpdateDownloaded) desktop.onUpdateDownloaded(info => { updateState = { version: info?.version, downloaded: true }; render(); });
if (desktop?.checkForUpdate) desktop.checkForUpdate().catch(() => {});
