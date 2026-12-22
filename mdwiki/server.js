'use strict';
// mdwiki - single-user Markdown wiki, no dependencies, data stored as files.
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = parseInt(process.env.PORT || '3000', 10);
const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
const PASSWORD = process.env.APP_PASSWORD || '';
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true'; // only true if HTTPS is in front
const SESSION_MS = 24 * 3600 * 1000; // log-in lasts 1 day (counted from the log-in)
const MAX_UPLOAD = 20 * 1024 * 1024;
const PUBLIC_DIR = path.join(__dirname, 'public');

if (!PASSWORD) { console.error('APP_PASSWORD is not set. Aborting.'); process.exit(1); }
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------- Auth ----------
// Sessions survive restarts: stored as SHA-256 hashes of the token in DATA_DIR/.sessions.json (dotfile, hidden from the wiki).
const SESSION_FILE = path.join(DATA_DIR, '.sessions.json');
const sessions = new Map(); // sha256(token) hex -> expiry time
const sha = s => crypto.createHash('sha256').update(s).digest();
const tokenKey = t => sha(String(t)).toString('hex');
try {
  const saved = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  // Math.min: sessions saved under an older, longer SESSION_MS are cut down to the current length
  for (const [k, exp] of Object.entries(saved)) if (typeof exp === 'number' && exp > Date.now()) sessions.set(k, Math.min(exp, Date.now() + SESSION_MS));
} catch { /* no file yet or unreadable: start with no sessions */ }
let saveTimer = null;
function saveSessions() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    for (const [k, exp] of sessions) if (exp < Date.now()) sessions.delete(k);
    const tmp = SESSION_FILE + '.tmp-' + process.pid;
    fsp.writeFile(tmp, JSON.stringify(Object.fromEntries(sessions)), { mode: 0o600 })
      .then(() => fsp.rename(tmp, SESSION_FILE))
      .catch(e => console.error('Could not save sessions:', e.message));
  }, 200);
}
const passwordOk = p => crypto.timingSafeEqual(sha(String(p)), sha(PASSWORD));

let failures = 0, lockedUntil = 0; // simple global brake against guessing
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(c => {
    const i = c.indexOf('=');
    if (i > 0) { const v = c.slice(i + 1).trim(); try { out[c.slice(0, i).trim()] = decodeURIComponent(v); } catch { out[c.slice(0, i).trim()] = v; } }
  });
  return out;
}
function isAuthed(req) {
  const t = parseCookies(req).sid;
  const k = t && tokenKey(t);
  const exp = k && sessions.get(k);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(k); saveSessions(); return false; }
  return true;
}

// ---------- Paths ----------
// Safely converts a wiki path ("Folder/Page.md") into a file path.
function safePath(rel) {
  if (typeof rel !== 'string' || rel.includes('\0')) throw httpErr(400, 'Invalid path');
  const parts = rel.split('/').filter(Boolean);
  if (parts.some(p => p === '.' || p === '..' || p.startsWith('.'))) throw httpErr(400, 'Invalid path');
  const abs = path.resolve(DATA_DIR, ...parts);
  if (abs !== DATA_DIR && !abs.startsWith(DATA_DIR + path.sep)) throw httpErr(400, 'Invalid path');
  return abs;
}
const dec = s => { try { return decodeURIComponent(s); } catch { throw httpErr(400, 'Bad URL'); } };
function httpErr(status, msg) { const e = new Error(msg); e.status = status; return e; }
const requireMd = rel => { if (!/\.md$/i.test(rel)) throw httpErr(400, 'Pages must end in .md'); };

// ---------- Version history and trash ----------
const history = require('./lib/history.js')(DATA_DIR);
const purgeTrash = () => history.purge().catch(e => console.error('Could not clean the trash:', e.message));
purgeTrash();
setInterval(purgeTrash, 12 * 3600 * 1000).unref();

// ---------- Files ----------
async function buildTree(dir, rel = '') {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const nodes = [];
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) {
      if (e.name === 'assets') continue; // do not show images in the tree
      if (!rel && e.name === 'themes') continue; // data/themes/ holds the installed themes, not wiki pages
      nodes.push({ type: 'folder', name: e.name, path: r, children: await buildTree(path.join(dir, e.name), r) });
    } else if (e.isFile() && /\.md$/i.test(e.name)) {
      nodes.push({ type: 'page', name: e.name.replace(/\.md$/i, ''), path: r });
    }
  }
  nodes.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'en') : a.type === 'folder' ? -1 : 1));
  return nodes;
}
async function* walkMd(dir, rel = '') {
  for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) yield* walkMd(path.join(dir, e.name), r);
    else if (e.isFile() && /\.md$/i.test(e.name)) yield r;
  }
}
async function search(q) {
  const needle = q.toLowerCase();
  const results = [];
  for await (const rel of walkMd(DATA_DIR)) {
    const text = await fsp.readFile(path.join(DATA_DIR, rel), 'utf8');
    const inTitle = rel.toLowerCase().includes(needle);
    const idx = text.toLowerCase().indexOf(needle);
    if (inTitle || idx >= 0) {
      const s = idx >= 0 ? Math.max(0, idx - 40) : 0;
      results.push({ path: rel, snippet: text.slice(s, s + 120).replace(/\s+/g, ' ') });
    }
    if (results.length >= 50) break;
  }
  return results;
}

// ---------- Tags and links ----------
const WikiMeta = require('./public/wiki-meta.js'); // shared with the browser
// All pages in the order of the tree, with their text
async function allPages(withText = true) {
  const out = [];
  const walk = nodes => { for (const n of nodes) { if (n.type === 'page') out.push({ path: n.path, text: '' }); else walk(n.children); } };
  walk(await buildTree(DATA_DIR));
  if (withText) for (const pg of out) pg.text = await fsp.readFile(path.join(DATA_DIR, pg.path), 'utf8').catch(() => '');
  return out;
}
// Tags and link targets of every page (nothing is stored, so it is always up to date)
async function linkMap() {
  const pages = await allPages();
  const resolve = WikiMeta.makeResolver(pages.map(x => x.path));
  return pages.map(({ path: from, text }) => {
    const t = WikiMeta.tagLine(text);
    const links = new Set();
    for (const l of WikiMeta.findLinks(text)) { const hit = resolve(l.target, from); if (hit && hit.path !== from) links.add(hit.path); }
    return { path: from, tags: t ? t.tags : [], links: [...links] };
  });
}
// After a rename: rewrite [[links]] that would now point to nothing or to another page. before = allPages() from before the
// rename. Every changed page keeps its old text as a version. Returns the number of changed pages.
async function fixLinks(before, from, to) {
  from = normRel(from); to = normRel(to);
  const moved = x => (x === from ? to : x.startsWith(from + '/') ? to + x.slice(from.length) : x);
  const oldResolve = WikiMeta.makeResolver(before.map(x => x.path));
  const newResolve = WikiMeta.makeResolver((await allPages(false)).map(x => x.path));
  let changed = 0;
  for (const pg of before) {
    const next = WikiMeta.updateLinks(pg.text, pg.path, oldResolve, newResolve, moved);
    if (next === pg.text) continue;
    const rel = moved(pg.path), abs = safePath(rel);
    if ((await fsp.readFile(abs, 'utf8').catch(() => null)) !== pg.text) continue; // saved in the meantime
    await history.keepVersion(rel, abs, next, false).catch(e => console.error('Could not keep the old version:', e.message));
    const tmp = abs + '.tmp-' + process.pid;
    await fsp.writeFile(tmp, next, 'utf8');
    await fsp.rename(tmp, abs);
    changed++;
  }
  return changed;
}

// ---------- Asset usage ----------
// Which pages use which file in assets/? Finds every "/files/assets/<name>" in a page: Markdown images and links
// (also <...> URLs), HTML src/href. Returns Map name -> [{ path, count }] for the given names.
function assetNamesIn(text, names) {
  const found = new Map(); // name -> count
  const lookup = s => {
    const plain = s.replace(/[?#].*$/, '');
    for (const v of [s, plain]) {
      if (names.has(v)) return v;
      try { const d = decodeURIComponent(v); if (names.has(d)) return d; } catch { /* not a valid %XX spelling */ }
    }
    return null;
  };
  const rx = /(<?)\/?files\/assets\//g;
  let hit;
  while ((hit = rx.exec(text)) !== null) {
    const rest = text.slice(rx.lastIndex, rx.lastIndex + 800);
    // "<url with spaces>" ends at ">", everything else at white space, a quote or an angle bracket
    let url = hit[1] ? rest.split(/[>\r\n]/, 1)[0] : rest.split(/[\s"'<>]/, 1)[0];
    let name = lookup(url);
    // The ")" of the Markdown link follows the URL, but a file name may contain ")" too: try the longest name first
    while (!name && url.includes(')')) { url = url.slice(0, url.lastIndexOf(')')); name = lookup(url); }
    if (name) found.set(name, (found.get(name) || 0) + 1);
  }
  return found;
}
async function assetUsage(names) {
  const usage = new Map();
  for await (const rel of walkMd(DATA_DIR)) {
    const text = await fsp.readFile(path.join(DATA_DIR, rel), 'utf8').catch(() => '');
    for (const [name, count] of assetNamesIn(text, names)) {
      if (!usage.has(name)) usage.set(name, []);
      usage.get(name).push({ path: rel, count });
    }
  }
  for (const list of usage.values()) list.sort((a, b) => a.path.localeCompare(b.path, 'en'));
  return usage;
}

// ---------- Pins ----------
// Pinned pages/folders live in DATA_DIR/pins.json (NOT a dot file, so the backup includes it;
// buildTree() and search only list folders and .md files, so it never shows up in the wiki).
const PINS_FILE = path.join(DATA_DIR, 'pins.json');
const MAX_PINS = 200;
async function readPins() {
  try {
    const v = JSON.parse(await fsp.readFile(PINS_FILE, 'utf8'));
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch { return []; }
}
async function writePins(list) {
  const tmp = PINS_FILE + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, JSON.stringify(list, null, 2), 'utf8');
  await fsp.rename(tmp, PINS_FILE);
}
// Validate a list sent by the browser: strings only, each a valid wiki path, no duplicates.
function cleanPins(list) {
  if (!Array.isArray(list)) throw httpErr(400, 'pins must be an array');
  const out = [];
  for (const x of list) {
    if (typeof x !== 'string' || !x || x.length > 1000) throw httpErr(400, 'Invalid pin');
    const rel = x.split('/').filter(Boolean).join('/');
    if (safePath(rel) === DATA_DIR) throw httpErr(400, 'Invalid pin');
    if (!out.includes(rel)) out.push(rel);
  }
  if (out.length > MAX_PINS) throw httpErr(400, 'Too many pins');
  return out;
}
const normRel = r => String(r).split('/').filter(Boolean).join('/');
// Keep pins in step with rename/move and delete (a folder change also covers everything inside).
async function renamePins(from, to) {
  from = normRel(from); to = normRel(to);
  const pins = await readPins();
  let changed = false;
  const next = pins.map(x => {
    if (x === from) { changed = true; return to; }
    if (x.startsWith(from + '/')) { changed = true; return to + x.slice(from.length); }
    return x;
  });
  if (changed) await writePins([...new Set(next)]);
}
async function deletePins(rel) {
  rel = normRel(rel);
  const pins = await readPins();
  const next = pins.filter(x => x !== rel && !x.startsWith(rel + '/'));
  if (next.length !== pins.length) await writePins(next);
}

// ---------- Themes ----------
// A theme is one JSON file: { name, version, base: "dark"|"light", colors: {...}, texts: {...}, style: {...} }.
// Colours, texts and (advanced themes) the settings of public/theme-style.js, no CSS or JavaScript. Stored in DATA_DIR/themes/<id>.json (backed up with data/),
// the list of installed themes in DATA_DIR/themes-installed.json. "light" and "dark" are built into the app.
const ThemeStyle = require('./public/theme-style.js'); // rules for the "style" block, shared with the browser
const THEMES_DIR = path.join(DATA_DIR, 'themes');
const THEMES_STATE = path.join(DATA_DIR, 'themes-installed.json');
const BUNDLED_THEMES = path.join(__dirname, 'themes'); // themes shipped with the app (copied once on first start)
const THEME_COLOR_KEYS = ['bg', 'panel', 'fg', 'muted', 'line', 'hover', 'accent', 'accentFg', 'head', 'headText', 'danger', 'code',
  'shelf', 'book', 'chapter', 'page', 'link', 'headLine', 'tableHead', 'tableHeadText', 'codeLine',
  'note', 'tip', 'important', 'warning', 'caution'];
const MAX_THEME_BYTES = 256 * 1024;
const COLOR_RE = /^(#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|transparent|(rgb|hsl)a?\([0-9.,%\s/]+\))$/i;
const themeId = name => String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
// Check a theme object; returns { theme } or { errors: [...] } (messages are shown to the user as they are).
function validateTheme(t) {
  const errors = [];
  if (!t || typeof t !== 'object' || Array.isArray(t)) return { errors: ['The file must contain one JSON object.'] };
  const name = typeof t.name === 'string' ? t.name.trim() : '';
  if (!name || name.length > 60) errors.push('"name" is missing or longer than 60 characters.');
  const id = themeId(name);
  if (name && !id) errors.push('"name" must contain letters or digits.');
  if (id === 'light' || id === 'dark') errors.push('"' + name + '" is the name of a built-in theme, choose another name.');
  if (t.version !== undefined && (typeof t.version !== 'string' || t.version.length > 20)) errors.push('"version" must be a short text like "1.0".');
  if (t.base !== undefined && t.base !== 'dark' && t.base !== 'light') errors.push('"base" must be "dark" or "light".');
  const colors = {};
  if (t.colors !== undefined) {
    if (!t.colors || typeof t.colors !== 'object' || Array.isArray(t.colors)) errors.push('"colors" must be an object.');
    else for (const [k, v] of Object.entries(t.colors)) {
      if (!THEME_COLOR_KEYS.includes(k)) errors.push('Unknown colour "' + k + '". Allowed: ' + THEME_COLOR_KEYS.join(', ') + '.');
      else if (typeof v !== 'string' || !COLOR_RE.test(v.trim())) errors.push('Colour "' + k + '" must look like #1a2b3c, rgb(...) or hsl(...).');
      else colors[k] = v.trim();
    }
  }
  const texts = {};
  if (t.texts !== undefined) {
    if (!t.texts || typeof t.texts !== 'object' || Array.isArray(t.texts)) errors.push('"texts" must be an object.');
    else {
      const entries = Object.entries(t.texts);
      if (entries.length > 1000) errors.push('Too many texts (max 1000).');
      for (const [k, v] of entries) {
        if (!/^[a-zA-Z0-9.]{1,60}$/.test(k)) errors.push('Text key "' + String(k).slice(0, 60) + '" is not valid.');
        else if (typeof v !== 'string' || v.length > 300) errors.push('Text "' + k + '" must be a text of at most 300 characters.');
        else if (/[<>"`]/.test(v)) errors.push('Text "' + k + '" must not contain < > " or `.');
        else texts[k] = v;
      }
    }
  }
  const style = t.style === undefined ? {} : ThemeStyle.validate(t.style, errors);
  if (errors.length) return { errors: errors.slice(0, 20) };
  return { theme: { id, name, version: t.version || '', base: t.base || 'dark', colors, texts, ...(Object.keys(style).length ? { style } : {}) } };
}
async function readThemeState() {
  try { const v = JSON.parse(await fsp.readFile(THEMES_STATE, 'utf8')); return Array.isArray(v.installed) ? v.installed.filter(x => typeof x === 'string') : []; }
  catch { return []; }
}
async function writeThemeState(installed) {
  const tmp = THEMES_STATE + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, JSON.stringify({ installed: [...new Set(installed)] }, null, 2), 'utf8');
  await fsp.rename(tmp, THEMES_STATE);
}
async function writeTheme(theme) {
  await fsp.mkdir(THEMES_DIR, { recursive: true });
  const { id, ...data } = theme;
  const file = path.join(THEMES_DIR, id + '.json');
  const tmp = file + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(tmp, file);
}
async function listThemes() {
  const installed = await readThemeState();
  let files = [];
  try { files = await fsp.readdir(THEMES_DIR); } catch { return []; }
  const out = [];
  for (const f of files) {
    if (!/^[a-z0-9-]+\.json$/.test(f)) continue;
    try {
      const r = validateTheme(JSON.parse(await fsp.readFile(path.join(THEMES_DIR, f), 'utf8')));
      if (r.theme && r.theme.id + '.json' === f) out.push({ ...r.theme, installed: installed.includes(r.theme.id) });
    } catch { /* broken file: not listed */ }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
// First start (no themes folder yet): copy the bundled themes (e.g. Empire) and install them.
function seedThemes() {
  if (fs.existsSync(THEMES_DIR)) return;
  fs.mkdirSync(THEMES_DIR, { recursive: true });
  const installed = [];
  let files = [];
  try { files = fs.readdirSync(BUNDLED_THEMES).filter(f => f.endsWith('.json')); } catch { /* none bundled */ }
  for (const f of files) {
    try {
      const r = validateTheme(JSON.parse(fs.readFileSync(path.join(BUNDLED_THEMES, f), 'utf8')));
      if (!r.theme) { console.error('Bundled theme ' + f + ' is invalid:', r.errors.join(' ')); continue; }
      const { id, ...data } = r.theme;
      fs.writeFileSync(path.join(THEMES_DIR, id + '.json'), JSON.stringify(data, null, 2));
      installed.push(id);
    } catch (e) { console.error('Could not copy bundled theme ' + f + ':', e.message); }
  }
  fs.writeFileSync(THEMES_STATE, JSON.stringify({ installed }, null, 2));
}
seedThemes();
// "themes" at the top level belongs to the app, not to the wiki
const isReservedTop = rel => String(rel).split('/').filter(Boolean)[0] === 'themes';

// ---------- HTTP helpers ----------
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(httpErr(413, 'Too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const readJson = async req => {
  const b = await readBody(req, 5 * 1024 * 1024);
  try { return JSON.parse(b.toString('utf8') || '{}'); } catch { throw httpErr(400, 'Invalid JSON'); }
};
const { buildZip } = require('./lib/zip');
function send(res, status, body, headers = {}) {
  const isObj = body !== null && typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', ...(isObj ? { 'Content-Type': 'application/json; charset=utf-8' } : {}), ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };

async function serveFile(res, abs, req) {
  const st = await fsp.stat(abs).catch(() => null);
  if (!st || !st.isFile()) return send(res, 404, 'Not found');
  const ext = path.extname(abs).toLowerCase();
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
  if (ext === '.svg') headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'"; // no script in SVG
  // The browser keeps a copy and asks each time if it is still current: big files (mermaid, fonts) are loaded only once
  const etag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
  headers.ETag = etag;
  headers['Cache-Control'] = 'no-cache';
  if (req && req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
  res.writeHead(200, { 'X-Content-Type-Options': 'nosniff', ...headers });
  fs.createReadStream(abs).pipe(res);
}

// ---------- Router ----------
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const m = req.method;

  // Login / Logout
  if (p === '/api/login' && m === 'POST') {
    if (Date.now() < lockedUntil) return send(res, 429, { error: 'Too many attempts, please wait a moment' });
    const { password } = await readJson(req);
    if (typeof password === 'string' && passwordOk(password)) {
      failures = 0;
      const t = crypto.randomBytes(32).toString('hex');
      sessions.set(tokenKey(t), Date.now() + SESSION_MS);
      saveSessions();
      const cookie = `sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}` + (COOKIE_SECURE ? '; Secure' : '');
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie });
    }
    failures++;
    lockedUntil = Date.now() + Math.min(30000, 500 * 2 ** Math.min(failures, 6)); // 1s, 2s, 4s ... max 30s
    return send(res, 401, { error: 'Wrong password' });
  }
  if (p === '/api/logout' && m === 'POST') {
    const t = parseCookies(req).sid; if (t) { sessions.delete(tokenKey(t)); saveSessions(); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }

  // Static frontend files (the login page must load without logging in)
  if (m === 'GET' && !p.startsWith('/api/') && !p.startsWith('/files/')) {
    const name = p === '/' ? 'index.html' : dec(p.slice(1));
    const abs = path.resolve(PUBLIC_DIR, name);
    if (!abs.startsWith(PUBLIC_DIR + path.sep)) return send(res, 400, 'Invalid');
    return serveFile(res, abs, req);
  }

  // From here on, logged-in users only
  if (!isAuthed(req)) return send(res, 401, { error: 'Not logged in' });

  if (p === '/api/session' && m === 'GET') return send(res, 200, { ok: true });
  if (p === '/api/tree' && m === 'GET') return send(res, 200, await buildTree(DATA_DIR));
  if (p === '/api/search' && m === 'GET') return send(res, 200, await search((url.searchParams.get('q') || '').trim() || '\u0000'));
  // Tags and links of every page: [{ path, tags, links: [paths] }]
  if (p === '/api/links' && m === 'GET') return send(res, 200, { pages: await linkMap() });
  // Assets view: list all uploaded images in data/assets/ (auth required, no second storage place)
  if (p === '/api/assets' && m === 'GET') {
    const dir = path.join(DATA_DIR, 'assets');
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch (e) {
      if (e.code === 'ENOENT') return send(res, 200, { ok: true, files: [] });
      throw e;
    }
    const files = [];
    for (const e of entries) {
      if (!e.isFile()) continue;
      const name = e.name;
      const url = '/files/assets/' + encodeURIComponent(name);
      // PDFs are linked, not embedded: a normal markdown link instead of an image
      const markdown = name.toLowerCase().endsWith('.pdf') ? `[${name}](${url})` : `![${name}](${url})`;
      const st = await fsp.stat(path.join(dir, name)).catch(() => null);
      if (!st) continue; // deleted in the meantime
      files.push({ name, url, markdown, size: st.size, mtime: Math.round(st.mtimeMs) });
    }
    const usage = await assetUsage(new Set(files.map(f => f.name)));
    for (const f of files) f.usedIn = usage.get(f.name) || []; // [{ path, count }]
    files.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    return send(res, 200, { ok: true, files });
  }

  // Delete one asset from data/assets/. The name must be a plain file name
  // (no folders, no path tricks) — never delete folders.
  if (p === '/api/asset' && m === 'DELETE') {
    const name = url.searchParams.get('name') || '';
    if (!name || name.includes('/') || name.includes('\\') || name.includes('\0') || name.startsWith('.') || path.basename(name) !== name) {
      return send(res, 400, { error: 'Invalid asset name' });
    }
    const assetsDir = path.join(DATA_DIR, 'assets');
    const abs = path.join(assetsDir, name);
    if (abs !== assetsDir && !abs.startsWith(assetsDir + path.sep)) return send(res, 400, { error: 'Invalid asset name' });
    const st = await fsp.stat(abs).catch(() => null);
    if (!st || !st.isFile()) return send(res, 404, { error: 'Asset not found' });
    await history.toTrash('assets/' + name, abs);
    return send(res, 200, { ok: true });
  }

  // Themes: list, upload (raw JSON body), install/uninstall, delete
  if (p === '/api/themes' && m === 'GET') return send(res, 200, { themes: await listThemes() });
  if (p === '/api/themes' && m === 'POST') {
    const body = await readBody(req, MAX_THEME_BYTES);
    let data;
    try { data = JSON.parse(body.toString('utf8')); } catch { return send(res, 400, { error: 'This is not a valid JSON file.' }); }
    const r = validateTheme(data);
    if (r.errors) return send(res, 400, { error: 'The theme has problems:\n- ' + r.errors.join('\n- ') });
    await writeTheme(r.theme);
    const installed = await readThemeState();
    return send(res, 200, { ok: true, theme: { ...r.theme, installed: installed.includes(r.theme.id) } });
  }
  if (p === '/api/themes/state' && m === 'PUT') {
    const { id, installed } = await readJson(req);
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(id) || typeof installed !== 'boolean') throw httpErr(400, 'Invalid request');
    if (!fs.existsSync(path.join(THEMES_DIR, id + '.json'))) throw httpErr(404, 'Theme not found');
    const list = (await readThemeState()).filter(x => x !== id);
    if (installed) list.push(id);
    await writeThemeState(list);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/themes' && m === 'DELETE') {
    const id = url.searchParams.get('id') || '';
    if (!/^[a-z0-9-]{1,40}$/.test(id)) throw httpErr(400, 'Invalid theme id');
    const file = path.join(THEMES_DIR, id + '.json');
    if (!fs.existsSync(file)) throw httpErr(404, 'Theme not found');
    await fsp.unlink(file);
    await writeThemeState((await readThemeState()).filter(x => x !== id));
    return send(res, 200, { ok: true });
  }

  // Pins (shared by every device): GET returns the list, PUT replaces it.
  if (p === '/api/pins' && m === 'GET') return send(res, 200, { pins: await readPins() });
  if (p === '/api/pins' && m === 'PUT') {
    const { pins } = await readJson(req);
    const list = cleanPins(pins);
    await writePins(list);
    return send(res, 200, { ok: true, pins: list });
  }

  if (p === '/api/page' && m === 'GET') {
    const rel = url.searchParams.get('path') || ''; requireMd(rel);
    const text = await fsp.readFile(safePath(rel), 'utf8').catch(() => { throw httpErr(404, 'Page not found'); });
    return send(res, 200, { path: rel, content: text });
  }
  if (p === '/api/page' && m === 'PUT') {
    // auto: true = autosave or a ticked checkbox (keeps fewer versions, see lib/history.js)
    const { path: rel, content, auto } = await readJson(req); requireMd(rel);
    if (isReservedTop(rel)) throw httpErr(400, '"themes" is reserved for the app');
    if (typeof content !== 'string') throw httpErr(400, 'content is missing');
    const abs = safePath(rel);
    await fsp.mkdir(path.dirname(abs), { recursive: true });
    // A problem with the history must never stop a save
    await history.keepVersion(rel, abs, content, auto === true).catch(e => console.error('Could not keep the old version:', e.message));
    const tmp = abs + '.tmp-' + process.pid;           // write atomically so nothing is left half-written
    await fsp.writeFile(tmp, content, 'utf8');
    await fsp.rename(tmp, abs);
    return send(res, 200, { ok: true });
  }
  // Older versions of a page: the list (newest first) or the text of one (time = its number)
  if (p === '/api/history' && m === 'GET') {
    const rel = url.searchParams.get('path') || ''; requireMd(rel);
    const st = await fsp.stat(safePath(rel)).catch(() => { throw httpErr(404, 'Page not found'); });
    return send(res, 200, { current: { time: Math.round(st.mtimeMs), size: st.size }, versions: await history.listVersions(rel) });
  }
  if (p === '/api/history/version' && m === 'GET') {
    const rel = url.searchParams.get('path') || ''; requireMd(rel); safePath(rel);
    return send(res, 200, { content: await history.readVersion(rel, url.searchParams.get('time') || '') });
  }
  // Trash: list, restore one entry, delete one (?id=) or all (?all=1) for good
  if (p === '/api/trash' && m === 'GET') return send(res, 200, { days: history.TRASH_DAYS, items: await history.listTrash() });
  if (p === '/api/trash/restore' && m === 'POST') {
    const { id } = await readJson(req);
    const back = await history.restore(id, safePath);
    if (back.pins.length) await writePins([...new Set([...(await readPins()), ...back.pins])].slice(0, MAX_PINS)).catch(e => console.error('Could not update pins:', e.message));
    return send(res, 200, { ok: true, path: back.path });
  }
  if (p === '/api/trash' && m === 'DELETE') {
    if (url.searchParams.get('all') === '1') await history.empty();
    else await history.remove(url.searchParams.get('id') || '');
    return send(res, 200, { ok: true });
  }
  if (p === '/api/folder' && m === 'POST') {
    const { path: rel } = await readJson(req);
    if (isReservedTop(rel)) throw httpErr(400, '"themes" is reserved for the app');
    await fsp.mkdir(safePath(rel), { recursive: true });
    return send(res, 200, { ok: true });
  }
  if (p === '/api/rename' && m === 'POST') {
    const { from, to } = await readJson(req);
    if (isReservedTop(from) || isReservedTop(to)) throw httpErr(400, '"themes" is reserved for the app');
    const a = safePath(from), b = safePath(to);
    if (a === DATA_DIR || b === DATA_DIR) throw httpErr(400, 'Invalid');
    if (!fs.existsSync(a)) throw httpErr(404, 'Not found any more: ' + from);
    if (b.startsWith(a + path.sep)) throw httpErr(400, 'A folder cannot be moved into itself');
    if (fs.existsSync(b)) throw httpErr(409, 'Target already exists');
    const before = await allPages().catch(() => []);
    await fsp.mkdir(path.dirname(b), { recursive: true });
    await fsp.rename(a, b);
    await history.renameHistory(from, to).catch(e => console.error('Could not move the versions:', e.message));
    await renamePins(from, to).catch(e => console.error('Could not update pins:', e.message));
    const linksIn = await fixLinks(before, from, to).catch(e => { console.error('Could not update links:', e.message); return 0; });
    return send(res, 200, { ok: true, linksIn });
  }
  if (p === '/api/item' && m === 'DELETE') {
    const rel = url.searchParams.get('path') || '';
    if (isReservedTop(rel)) throw httpErr(400, '"themes" is reserved for the app');
    const abs = safePath(rel);
    if (abs === DATA_DIR) throw httpErr(400, 'Invalid');
    const inside = normRel(rel);
    await history.toTrash(rel, abs, (await readPins()).filter(x => x === inside || x.startsWith(inside + '/')));
    await deletePins(rel).catch(e => console.error('Could not update pins:', e.message));
    return send(res, 200, { ok: true });
  }
  // Image upload: raw data in the body, file name in the query (?name=image.png). Ends up in assets/.
  if (p === '/api/upload' && m === 'POST') {
    const raw = path.basename(url.searchParams.get('name') || 'file');
    const clean = raw.replace(/[^\w.\-]+/g, '_').replace(/^\.+/, '') || 'file';
    const ext = path.extname(clean).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf'].includes(ext)) throw httpErr(400, 'File type not allowed');
    const buf = await readBody(req, MAX_UPLOAD);
    let name = clean, n = 1;
    const dir = path.join(DATA_DIR, 'assets');
    await fsp.mkdir(dir, { recursive: true });
    while (fs.existsSync(path.join(dir, name))) name = `${path.basename(clean, ext)}-${n++}${ext}`;
    await fsp.writeFile(path.join(dir, name), buf);
    const fileUrl = '/files/assets/' + encodeURIComponent(name);
    // PDFs are linked, not embedded: a normal markdown link instead of an image
    const markdown = ext === '.pdf' ? `[${name}](${fileUrl})` : `![${name}](${fileUrl})`;
    return send(res, 200, { ok: true, url: fileUrl, markdown });
  }
  // Embedded files (images etc.), non-Markdown only
  if (p.startsWith('/files/') && m === 'GET') {
    const rel = dec(p.slice('/files/'.length));
    if (/\.md$/i.test(rel)) throw httpErr(403, 'Forbidden');
    return serveFile(res, safePath(rel), req);
  }
  // Backup: the whole data folder (pages, images, versions and trash, no session file) as a .tar.gz download
  if (p === '/api/export' && m === 'GET') {
    const entries = (await fsp.readdir(DATA_DIR)).filter(n => !n.startsWith('.') || n === '.history' || n === '.trash');
    if (!entries.length) throw httpErr(404, 'Nothing to export yet');
    const day = new Date().toISOString().slice(0, 10);
    const tar = spawn('tar', ['czf', '-', '-C', DATA_DIR, ...entries], { stdio: ['ignore', 'pipe', 'inherit'] });
    res.writeHead(200, { 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="mdwiki-${day}.tar.gz"`, 'X-Content-Type-Options': 'nosniff' });
    tar.stdout.pipe(res);
    tar.on('error', e => { console.error('export failed:', e.message); res.destroy(); });
    res.on('close', () => tar.kill());
    return;
  }
  // Export ONE page as a .zip: the page text plus the files it references under /files/.
  if (p === '/api/export-page' && m === 'GET') {
    const rel = url.searchParams.get('path') || ''; requireMd(rel);
    const abs = safePath(rel);
    let text;
    try { text = await fsp.readFile(abs, 'utf8'); } catch { throw httpErr(404, 'Page not found'); }

    // Collect the /files/ URLs the page references: ](/files/...), ](</files/...>),
    // src="/files/..." and href="/files/...". The scanner below stops at whitespace,
    // quotes, angle brackets, ) and control chars; backslash escapes and %XX are kept.
    const urls = [];
    const rx = /\/files\/((?:[^\s"'<>\\)|\u0000-\u001f]|\\.|%[0-9A-Fa-f]{2})+)/g;
    let hit; // (not "m": that name is the request method in handle())
    while ((hit = rx.exec(text)) !== null) urls.push('/files/' + hit[1]);

    // Each URL: percent-decode (dec), strip the /files/ prefix, validate with safePath,
    // check that it is an existing regular file. Missing files are skipped silently.
    const MAX_TOTAL = 100 * 1024 * 1024;
    let total = 0;
    const files = new Map(); // decoded rel -> { abs, size }
    const linked = new Set(); // every URL spelling that points to a collected file
    for (const u of urls) {
      let rawRel;
      try { rawRel = dec(u.slice('/files/'.length)); } catch { continue; }
      if (/\.md$/i.test(rawRel)) continue;
      let fileAbs;
      try { fileAbs = safePath(rawRel); } catch { continue; }
      if (fileAbs === DATA_DIR || !fileAbs.startsWith(DATA_DIR + path.sep)) continue;
      const st = await fsp.stat(fileAbs).catch(() => null);
      if (!st || !st.isFile()) continue;
      linked.add(u);
      if (!files.has(rawRel)) { total += st.size; files.set(rawRel, { abs: fileAbs, size: st.size }); }
      if (total > MAX_TOTAL) throw httpErr(413, 'Export too large');
    }

    // Build the ZIP: first entry = the page (rewritten copy), then one entry per collected file.
    // Only the EXPORTED page text is rewritten; the stored page is never touched.
    // Each collected "/files/<rel>" becomes the relative "<rel>" in its ORIGINAL spelling, so a "%20" stays "%20"
    // (a decoded space would break the link in other Markdown viewers). Longest URLs first, so a URL that is the
    // start of another one (a.png / a.png.bak) cannot cut the longer one apart.
    const entries = [];
    let exportText = text;
    for (const u of [...linked].sort((a, b) => b.length - a.length)) exportText = exportText.split(u).join(u.slice('/files/'.length));
    for (const [rawRel, info] of files) entries.push({ name: rawRel, data: await fsp.readFile(info.abs) });
    entries.unshift({ name: path.basename(abs), data: Buffer.from(exportText, 'utf8') });

    const zip = buildZip(entries);
    const zipName = path.basename(rel, '.md') + '.zip';
    const asciiName = zipName.replace(/[^ -~]/g, '_');
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(zipName)}`,
    });
    res.end(zip);
    return;
  }
  return send(res, 404, { error: 'Not found' });
}

http.createServer((req, res) => {
  handle(req, res).catch(err => {
    const status = err.status || (err.code === 'ENOENT' ? 404 : 500);
    if (status === 500) console.error(err);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Server error' : err.message });
    else res.end();
  });
}).listen(PORT, () => console.log(`mdwiki running on port ${PORT}, data: ${DATA_DIR}`));

// Graceful shutdown: write pending sessions right away and exit at once.
// (Node as PID 1 in Docker ignores SIGTERM without a handler, so "docker compose restart" would wait 10 s and then kill it.)
function shutdown() {
  clearTimeout(saveTimer);
  try {
    for (const [k, exp] of sessions) if (exp < Date.now()) sessions.delete(k);
    const tmp = SESSION_FILE + '.tmp-' + process.pid;
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(sessions)), { mode: 0o600 });
    fs.renameSync(tmp, SESSION_FILE);
  } catch (e) { console.error('Could not save sessions:', e.message); }
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
