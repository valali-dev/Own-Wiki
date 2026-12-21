'use strict';
// Themes API tests. Starts its own server on a temp data dir.
// Run: node test/themes.js   (from mdwiki/, with the portable node.exe)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = 3980 + Math.floor(Math.random() * 9);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-themes-'));
const PW = 'test-password';
const BASE = 'http://127.0.0.1:' + PORT;
let cookie = '', fails = 0, passes = 0;
const ok = (c, name) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name); } };
async function api(method, url, body) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  let b;
  if (body !== undefined) { headers['content-type'] = 'application/json'; b = JSON.stringify(body); }
  const r = await fetch(BASE + url, { method, headers, body: b, redirect: 'manual' });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
  return { status: r.status, data };
}
const state = () => JSON.parse(fs.readFileSync(path.join(DATA, 'themes-installed.json'), 'utf8')).installed;
async function upload(obj) {
  const r = await fetch(BASE + '/api/themes', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: typeof obj === 'string' ? obj : JSON.stringify(obj) });
  return { status: r.status, data: await r.json() };
}
function startServer() {
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: PW }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(res => p.stdout.on('data', d => String(d).includes('running') && res(p)));
}
(async () => {
  const srv = await startServer();
  try {
    console.log('First start');
    ok(fs.existsSync(path.join(DATA, 'themes', 'empire.json')), 'bundled Empire theme copied to data/themes/');
    ok(state().includes('empire'), 'Empire (and every other bundled theme) is installed on the first start');

    console.log('Auth');
    ok((await api('GET', '/api/themes')).status === 401, 'GET themes needs login');
    ok((await upload({ name: 'X' })).status === 401, 'upload needs login');
    await api('POST', '/api/login', { password: PW });

    console.log('List');
    let r = await api('GET', '/api/themes');
    const emp = r.status === 200 ? r.data.themes.find(x => x.id === 'empire') : null;
    ok(!!emp && emp.installed === true, 'list shows Empire, installed');
    ok(!!emp && emp.colors.accent === '#bc1e22' && emp.texts['act.edit'] === 'Revise', 'Empire has its colours and texts');

    console.log('Upload');
    r = await upload({ name: 'Blood Moon', version: '1.0', base: 'dark', colors: { accent: '#ff0000', bg: 'rgb(10, 0, 0)' }, texts: { 'act.edit': 'Write in blood' } });
    ok(r.status === 200 && r.data.theme.id === 'blood-moon' && r.data.theme.installed === false, 'valid theme saved as blood-moon, not installed yet');
    ok(fs.existsSync(path.join(DATA, 'themes', 'blood-moon.json')), 'file data/themes/blood-moon.json exists');
    r = await upload({ name: 'Blood Moon', colors: { accent: '#00ff00' } });
    ok(r.status === 200 && JSON.parse(fs.readFileSync(path.join(DATA, 'themes', 'blood-moon.json'), 'utf8')).colors.accent === '#00ff00', 'same name replaces the theme');

    console.log('Validation');
    ok((await upload('not json')).status === 400, 'not JSON gives 400');
    ok((await upload([1])).status === 400, 'array gives 400');
    ok((await upload({ colors: {} })).status === 400, 'missing name gives 400');
    ok((await upload({ name: 'Dark' })).status === 400, 'built-in name "Dark" is refused');
    ok((await upload({ name: 'X', base: 'blue' })).status === 400, 'bad base gives 400');
    r = await upload({ name: 'X', colors: { accent: 'red; background:url(x)' } });
    ok(r.status === 400 && /accent/.test(r.data.error), 'CSS injection in a colour is refused, error names the colour');
    ok((await upload({ name: 'X', colors: { nope: '#fff' } })).status === 400, 'unknown colour key gives 400');
    ok((await upload({ name: 'X', texts: { 'act.edit': '<img src=x onerror=alert(1)>' } })).status === 400, 'HTML in a text is refused');
    ok((await upload({ name: 'X', texts: { 'act.edit': 'a"b' } })).status === 400, 'double quote in a text is refused');
    ok((await upload({ name: 'X', texts: { '../x': 'a' } })).status === 400, 'bad text key gives 400');
    ok(!fs.existsSync(path.join(DATA, 'themes', 'x.json')), 'refused themes are not saved');

    console.log('Advanced themes (style block)');
    const style = { background: { pattern: 'runes', color: '#c41e3a', opacity: 0.06, size: 48 }, corners: 'sharp', border: 'double', headingFont: 'serif', effect: 'embers' };
    r = await upload({ name: 'Adv', style });
    ok(r.status === 200 && JSON.stringify(r.data.theme.style) === JSON.stringify(style), 'valid style block is saved');
    ok((await api('GET', '/api/themes')).data.themes.find(x => x.id === 'adv').style.border === 'double', 'the list contains the style block');
    r = await upload({ name: 'Adv', colors: { accent: '#ffffff' } });
    ok(r.status === 200 && !('style' in r.data.theme), 'a simple theme has no style block');
    for (const [bad, what] of [[{ nope: 1 }, 'unknown setting'], [{ background: { url: 'x' } }, 'unknown background setting'], [{ background: { pattern: 'nope' } }, 'unknown pattern'],
      [{ background: { color: 'red;}body{display:none' } }, 'CSS in a colour'], [{ background: { opacity: 0.9 } }, 'pattern too strong'], [{ background: { size: '48px;x' } }, 'text as size'],
      [{ background: { gradient: ['#fff'] } }, 'gradient with one colour'], [{ headingFont: 'Arial;}' }, 'free font name'], [{ dropCap: 'yes' }, 'text as true/false'],
      [{ effect: 'explode' }, 'unknown effect'], [{ effect: { type: 'snow', amount: 99 } }, 'too many particles'], [[], 'list instead of object'], ['x', 'text instead of object']]) {
      r = await upload({ name: 'Bad Style', style: bad });
      ok(r.status === 400 && /style/i.test(r.data.error), 'refused: ' + what);
    }
    ok(!fs.existsSync(path.join(DATA, 'themes', 'bad-style.json')), 'refused advanced themes are not saved');
    r = await fetch(BASE + '/fonts/cinzel-400.woff2');
    ok(r.status === 200 && r.headers.get('content-type') === 'font/woff2', 'theme fonts are served');

    console.log('Install, uninstall, delete');
    ok((await api('PUT', '/api/themes/state', { id: 'blood-moon', installed: true })).status === 200, 'install');
    ok(state().includes('blood-moon'), 'installed list contains blood-moon');
    ok((await api('PUT', '/api/themes/state', { id: 'blood-moon', installed: false })).status === 200 && !state().includes('blood-moon'), 'uninstall keeps the file but removes it from the list');
    ok(fs.existsSync(path.join(DATA, 'themes', 'blood-moon.json')), 'file still there after uninstall');
    ok((await api('PUT', '/api/themes/state', { id: 'nope', installed: true })).status === 404, 'install unknown theme gives 404');
    ok((await api('PUT', '/api/themes/state', { id: '../x', installed: true })).status === 400, 'bad id gives 400');
    await api('PUT', '/api/themes/state', { id: 'blood-moon', installed: true });
    ok((await api('DELETE', '/api/themes?id=blood-moon')).status === 200, 'delete');
    ok(!fs.existsSync(path.join(DATA, 'themes', 'blood-moon.json')) && !state().includes('blood-moon'), 'delete removes the file and the install entry');
    ok((await api('DELETE', '/api/themes?id=..%2Fpins')).status === 400, 'delete with path trick gives 400');

    console.log('Reserved folder');
    r = await api('GET', '/api/tree');
    ok(!JSON.stringify(r.data).includes('empire'), 'data/themes/ is not in the wiki tree');
    ok((await api('PUT', '/api/page', { path: 'themes/x.md', content: 'x' })).status === 400, 'no pages in themes/');
    ok((await api('DELETE', '/api/item?path=themes')).status === 400, 'themes/ cannot be deleted through the wiki');
    ok((await api('POST', '/api/rename', { from: 'themes', to: 'x' })).status === 400, 'themes/ cannot be renamed');
    await api('PUT', '/api/page', { path: 'Shelf/themes/ok.md', content: 'x' });
    ok(JSON.stringify((await api('GET', '/api/tree')).data).includes('ok.md'), 'a deeper folder called themes is a normal wiki folder');

    console.log('Uninstalled/deleted Empire is not re-added on restart');
    await api('DELETE', '/api/themes?id=empire');
  } catch (e) {
    fails++; console.log('  FAIL exception: ' + e.stack);
  } finally {
    await new Promise(r => { srv.once('exit', r); srv.kill(); });
  }
  const srv2 = await startServer();
  try {
    ok(!fs.existsSync(path.join(DATA, 'themes', 'empire.json')), 'a deleted bundled theme stays deleted after a restart');
  } finally {
    await new Promise(r => { srv2.once('exit', r); srv2.kill(); });
    fs.rmSync(DATA, { recursive: true, force: true });
    console.log(`\n${passes} passed, ${fails} failed`);
    process.exit(fails ? 1 : 0);
  }
})();
