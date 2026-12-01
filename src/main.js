import './styles.css';

const prompts = [
  ['Summarize this page', 'Give me the key points in five bullets.'],
  ['Explain it simply', 'Explain the current page in plain language.'],
  ['Find action items', 'Extract the tasks, deadlines, and next steps.'],
];

let activeTab = 'New tab';
let url = '';
let message = '';
let chat = [];
let connected = false;
let settingsOpen = false;
let remoteConfig = { appName: 'Asser', eyebrow: 'ASSER · AI WORKSPACE', headline: 'Your web, with context.', description: 'A calm, private AI workspace for browsing, asking, and understanding.', searchPlaceholder: 'Search Google or enter a URL', assistantTitle: 'Ask Asser', assistantSubtitle: 'Official provider connection', accent: '#a7edc4', showAssistant: true };
let updateState = null;
const desktop = window.asserDesktop || null;

function normalizeUrl(raw) {
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[\w-]+(\.[\w-]+)+([/?].*)?$/i.test(raw)) return `https://${raw}`;
  return `https://www.google.com/search?q=${encodeURIComponent(raw)}`;
}

function settingsModal() {
  return `<div class="modal-backdrop" id="settingsBackdrop"><section class="settings-modal"><button class="modal-close" id="closeSettings">×</button><div class="eyebrow">ASSER BROWSER SETTINGS</div><h2>Connect your official AI provider</h2><p>Your key is encrypted by the desktop app and stored locally in macOS Keychain-backed storage. It is never placed in the page or uploaded to this project.</p><label>OpenAI API key<input id="apiKey" type="password" placeholder="sk-…" autocomplete="off"></label><div class="settings-note">Use your own key. Asser sends prompts directly to the official OpenAI API only after you submit them.</div><button class="primary" id="saveApiKey">Save locally <span>→</span></button></section></div>`;
}

const root = document.querySelector('#app');
function render() {
  document.documentElement.style.setProperty('--mint', remoteConfig.accent || '#a7edc4');
  root.innerHTML = `<div class="app-shell ${url ? 'has-page' : 'home-mode'} ${remoteConfig.showAssistant === false ? 'assistant-hidden' : ''}">
    <aside class="sidebar">
      <div class="brand"><div class="brand-orb"><img src="./asser-logo.png" alt="Asser logo"></div><div><b>Asser</b><small>AI workspace</small></div></div>
      <button class="new-tab" id="newTab"><span>＋</span> New workspace</button>
      <div class="side-label">WORKSPACES</div>
      <button class="workspace active"><span class="workspace-dot"></span> Research desk <i>⌘1</i></button>
      <button class="workspace"><span class="workspace-dot purple"></span> Writing room <i>⌘2</i></button>
      <button class="workspace"><span class="workspace-dot gold"></span> Quick notes <i>⌘3</i></button>
      <div class="sidebar-bottom">
      <button class="side-link" id="settingsBtn"><span>⚙</span> Settings</button>
        <button class="side-link"><span>?</span> Help & shortcuts</button>
        <div class="about-credit">Made By Asser Mohamed Amin</div>
        <div class="secure-card"><span class="shield">✓</span><div><b>Private workspace</b><small>Nothing is shared without your action.</small></div></div>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div class="traffic"><span></span><span></span><span></span></div>
        <div class="tab"><span class="tab-icon">✦</span>${activeTab}<button>×</button></div>
        <button class="add-tab" title="New tab">＋</button>
        <div class="top-actions"><span class="intel-pill"><i></i> Intel ready</span><button class="icon-btn">⌘</button><button class="avatar">GM</button></div>
      </header>
      ${updateState ? `<div class="update-banner"><span>${updateState.downloaded ? `Asser ${updateState.version || ''} is ready to install.` : `Asser ${updateState.version || ''} has an update available.`}</span><button id="updateAction">${updateState.downloaded ? 'Restart to update' : 'Download update'}</button></div>` : ''}
      <section class="browser-bar">
        <button class="browser-control">‹</button><button class="browser-control muted">›</button><button class="browser-control">↻</button>
        <form id="urlForm" class="address"><span>⌕</span><input id="urlInput" value="${url}" placeholder="Ask anything or enter a web address" /><button>Open</button></form>
        <button class="browser-control">☆</button><button class="browser-control">···</button>
      </section>
      <section class="welcome">
        <div class="welcome-copy"><div class="eyebrow">${remoteConfig.eyebrow}</div><h1>${remoteConfig.headline}</h1><p>${remoteConfig.description}</p><div class="trust-row"><span>◉ Works with official ChatGPT</span><span>⌁ Keyboard-first</span><span>✓ Consent before sharing</span></div></div>
        <div class="constellation"><div class="star star-a">✦</div><div class="star star-b">✧</div><div class="star star-c">·</div><div class="planet"><span>◌</span></div><div class="orbit o1"></div><div class="orbit o2"></div></div>
        <form id="homeSearch" class="home-search"><span class="search-mark">⌕</span><input placeholder="${remoteConfig.searchPlaceholder}" autocomplete="off"><button>Search</button></form>
      </section>
      <section class="content-grid ${url ? 'has-browser' : ''}">
        <div class="page-card"><div class="page-card-top"><span class="page-symbol">⌁</span><div><b>${url ? (desktop ? 'Page inside Asser' : 'Page opened in a new tab') : 'Start with a question'}</b><small>${url || 'Search Google or enter a web address above.'}</small></div><span class="verified">● Secure</span></div><div class="page-placeholder">${url ? `${desktop ? '<div id="embeddedBrowser" class="embedded-browser"></div>' : ''}<div class="page-url">${url}</div><h2>${desktop ? 'Browsing inside Asser' : 'Page opened successfully'}</h2><p>${desktop ? 'This page is contained in the desktop app. Ask Asser when you want help with it.' : 'The page is open in your browser. Return here when you want to ask Asser about it.'}</p>` : `<div class="placeholder-icon">⌘</div><h2>Your private starting point</h2><p>Use the large search box above to search Google or open any website inside Asser.</p>`}<button class="primary" id="connectBtn">${url ? 'Open page again ↗' : connected ? 'Open assistant panel' : 'Connect official AI'} <span>→</span></button></div></div>
        <aside class="assistant"><div class="assistant-head"><div><span class="live-dot"></span><b>${remoteConfig.assistantTitle}</b><small>${connected ? 'Official provider connected' : remoteConfig.assistantSubtitle}</small></div><button class="more">···</button></div><div class="chat-body">${chat.length ? chat.map(x=>`<div class="chat-item ${x.role}"><span>${x.role==='user'?'GM':'✦'}</span><p>${x.text}</p></div>`).join('') : `<div class="empty-chat"><div class="spark">✦</div><p>Ask about the page you are viewing.<br><span>Your content stays local until you choose to share it.</span></p></div>`}</div><div class="prompt-list">${prompts.map(p=>`<button class="prompt" data-prompt="${p[1]}"><span>${p[0]}</span><b>↗</b></button>`).join('')}</div><form class="chat-input" id="chatForm"><input id="message" value="${message}" placeholder="Ask anything…"><button>↑</button></form></aside>
      </section>
      <footer><span>Asser <b>·</b> MVP 0.1</span><span><i></i> Ready for an official provider connection</span></footer>
    </main>
  </div>${settingsOpen ? settingsModal() : ''}`;
  bind();
}
function bind(){
  document.querySelector('#homeSearch')?.addEventListener('submit', e=>{e.preventDefault(); const raw=e.currentTarget.querySelector('input').value.trim(); if(!raw)return; url=normalizeUrl(raw); activeTab='Web page'; render();});
  document.querySelector('#updateAction')?.addEventListener('click', async ()=>{if(updateState?.downloaded){await desktop?.installUpdate();}else{await desktop?.downloadUpdate();}});
  document.querySelector('#urlForm')?.addEventListener('submit', e=>{e.preventDefault(); const raw=document.querySelector('#urlInput').value.trim(); if(!raw)return; url=normalizeUrl(raw); activeTab='Web page'; if(!desktop) window.open(url,'_blank','noopener,noreferrer'); render();});
  document.querySelector('#chatForm')?.addEventListener('submit', async e=>{e.preventDefault(); const input=document.querySelector('#message'); const value=input.value.trim(); if(!value)return; message=''; chat=[...chat,{role:'user',text:value}]; if(desktop?.ask){chat.push({role:'assistant',text:'Reading only the page you chose to share…'});render();try{const view=document.querySelector('webview');const pageText=view?await view.executeJavaScript('document.body.innerText.slice(0,18000)',true):'';chat[chat.length-1].text=await desktop.ask({prompt:value,pageUrl:url,pageText});}catch(error){chat[chat.length-1].text=error.message;}render();}else{chat.push({role:'assistant',text:'This is the local preview. Open Settings to connect your official provider in the desktop build.'});render();}});
  document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{message=b.dataset.prompt;document.querySelector('#message')?.focus();render();}));
  document.querySelector('#connectBtn')?.addEventListener('click',()=>{if(url){if(!desktop) window.open(url,'_blank','noopener,noreferrer');return;} settingsOpen=true;render();});
  document.querySelector('#settingsBtn')?.addEventListener('click',()=>{settingsOpen=true;render();});
  document.querySelector('#closeSettings')?.addEventListener('click',()=>{settingsOpen=false;render();});
  document.querySelector('#settingsBackdrop')?.addEventListener('click',e=>{if(e.target.id==='settingsBackdrop'){settingsOpen=false;render();}});
  document.querySelector('#saveApiKey')?.addEventListener('click',async()=>{const value=document.querySelector('#apiKey')?.value.trim();if(!value)return;if(desktop?.saveApiKey) await desktop.saveApiKey(value);connected=true;settingsOpen=false;render();});
  const embedded=document.querySelector('#embeddedBrowser');
  if(desktop && url && embedded){const view=document.createElement('webview');view.setAttribute('allowpopups','');view.src=url;embedded.appendChild(view);}
  document.querySelector('#newTab')?.addEventListener('click',()=>{url='';chat=[];activeTab='New tab';render();});
  document.querySelector('.add-tab')?.addEventListener('click',()=>{url='';chat=[];activeTab='New tab';render();});
}
render();
if (desktop?.getKeyState) desktop.getKeyState().then(state => { connected = Boolean(state?.connected); render(); });
if (desktop?.getRemoteConfig) desktop.getRemoteConfig().then(config => { remoteConfig = { ...remoteConfig, ...config }; render(); }).catch(() => {});
if (desktop?.onUpdateAvailable) desktop.onUpdateAvailable(info => { updateState = { version: info?.version }; render(); });
if (desktop?.onUpdateDownloaded) desktop.onUpdateDownloaded(info => { updateState = { version: info?.version, downloaded: true }; render(); });
if (desktop?.checkForUpdate) desktop.checkForUpdate().catch(() => {});
