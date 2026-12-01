const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '0.0.0.0';
const adminToken = process.env.ASSER_ADMIN_TOKEN || '';
const dataDir = path.join(__dirname, 'data');
const updatesDir = path.join(__dirname, 'updates');
const uiFile = path.join(dataDir, 'ui-config.json');
const latestFile = path.join(dataDir, 'latest.json');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(updatesDir, { recursive: true });

const defaults = {
  appName: 'Asser',
  eyebrow: 'ASSER · AI WORKSPACE',
  headline: 'Your web, with context.',
  description: 'A calm, private AI workspace for browsing, asking, and understanding.',
  searchPlaceholder: 'Search Google or enter a URL',
  assistantTitle: 'Ask Asser',
  assistantSubtitle: 'Official provider connection',
  accent: '#a7edc4',
  showAssistant: true,
};
const defaultLatest = { version: '0.1.0', releaseNotes: [], mandatory: false, mac: { url: '', sha512: '' } };
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } }
function writeJson(file, value) { fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); }
if (!fs.existsSync(uiFile)) writeJson(uiFile, defaults);
if (!fs.existsSync(latestFile)) writeJson(latestFile, defaultLatest);
function send(res, status, body, headers = {}) { const data = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); res.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Content-Length': data.length, 'Access-Control-Allow-Origin': '*', ...headers }); res.end(data); }
function authorized(req) { return adminToken && req.headers.authorization === `Bearer ${adminToken}`; }
function body(req) { return new Promise((resolve, reject) => { let raw = ''; req.on('data', c => { raw += c; if (raw.length > 1000000) req.destroy(); }); req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); } }); req.on('error', reject); }); }
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, service: 'asser-updates' });
  if (req.method === 'GET' && url.pathname === '/api/ui-config') return send(res, 200, readJson(uiFile, defaults));
  if (req.method === 'GET' && url.pathname === '/api/latest') return send(res, 200, readJson(latestFile, defaultLatest));
  if (req.method === 'PUT' && url.pathname === '/api/ui-config') {
    if (!authorized(req)) return send(res, 401, { error: 'Admin authorization required.' });
    const next = { ...defaults, ...readJson(uiFile, defaults), ...(await body(req)) };
    writeJson(uiFile, next); return send(res, 200, next);
  }
  if (req.method === 'PUT' && url.pathname === '/api/latest') {
    if (!authorized(req)) return send(res, 401, { error: 'Admin authorization required.' });
    const next = { ...defaultLatest, ...(await body(req)) }; writeJson(latestFile, next); return send(res, 200, next);
  }
  if (req.method === 'GET' && url.pathname.startsWith('/updates/')) {
    const name = path.basename(url.pathname); const file = path.join(updatesDir, name);
    if (!file.startsWith(updatesDir) || !fs.existsSync(file)) return send(res, 404, { error: 'Update asset not found.' });
    res.writeHead(200, { 'Content-Type': name.endsWith('.yml') ? 'text/yaml' : 'application/octet-stream', 'Access-Control-Allow-Origin': '*' }); return fs.createReadStream(file).pipe(res);
  }
  send(res, 404, { error: 'Not found.' });
});
server.listen(port, host, () => console.log(`Asser update backend listening on http://${host}:${port}`));
