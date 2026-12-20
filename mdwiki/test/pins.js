'use strict';
// Pins API tests. Starts its own server on a temp data dir.
// Run: node test/pins.js   (from mdwiki/, with the portable node.exe)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = 3990 + Math.floor(Math.random() * 9);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-pins-'));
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
const pinsFile = () => JSON.parse(fs.readFileSync(path.join(DATA, 'pins.json'), 'utf8'));
function startServer() {
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: PW }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(res => p.stdout.on('data', d => String(d).includes('running') && res(p)));
}
(async () => {
  const srv = await startServer();
  try {
    console.log('Auth');
    ok((await api('GET', '/api/pins')).status === 401, 'GET pins needs login');
    ok((await api('PUT', '/api/pins', { pins: [] })).status === 401, 'PUT pins needs login');
    await api('POST', '/api/login', { password: PW });

    console.log('Empty and save');
    let r = await api('GET', '/api/pins');
    ok(r.status === 200 && Array.isArray(r.data.pins) && r.data.pins.length === 0, 'no pins file gives an empty list');
    await api('PUT', '/api/page', { path: 'Shelf/Book/Chap/Page.md', content: '# Page' });
    await api('PUT', '/api/page', { path: 'Shelf/Book/Other.md', content: '# Other' });
    r = await api('PUT', '/api/pins', { pins: ['Shelf/Book/Chap/Page.md', 'Shelf/Book', 'Shelf/Book'] });
    ok(r.status === 200 && r.data.pins.length === 2, 'save pins, duplicates removed');
    r = await api('GET', '/api/pins');
    ok(JSON.stringify(r.data.pins) === JSON.stringify(['Shelf/Book/Chap/Page.md', 'Shelf/Book']), 'pins are read back in order');
    ok(fs.existsSync(path.join(DATA, 'pins.json')), 'stored in data/pins.json');

    console.log('Validation');
    ok((await api('PUT', '/api/pins', { pins: 'x' })).status === 400, 'not an array gives 400');
    ok((await api('PUT', '/api/pins', { pins: ['../etc/passwd'] })).status === 400, 'path trick gives 400');
    ok((await api('PUT', '/api/pins', { pins: ['.sessions.json'] })).status === 400, 'dot file gives 400');
    ok((await api('PUT', '/api/pins', { pins: [42] })).status === 400, 'non-string gives 400');
    ok((await api('PUT', '/api/pins', { pins: [''] })).status === 400, 'empty string gives 400');
    ok((await api('PUT', '/api/pins', { pins: Array.from({ length: 201 }, (_, i) => 'p' + i) })).status === 400, 'more than 200 pins gives 400');
    ok(pinsFile().length === 2, 'rejected saves leave the stored pins unchanged');

    console.log('Not part of the wiki tree or search');
    r = await api('GET', '/api/tree');
    ok(!JSON.stringify(r.data).includes('pins.json'), 'pins.json not in the tree');
    r = await api('GET', '/api/search?q=pins');
    ok(Array.isArray(r.data) && r.data.length === 0, 'pins.json not in search');

    console.log('Rename and delete keep pins in step');
    r = await api('POST', '/api/rename', { from: 'Shelf/Book', to: 'Shelf/Book2' });
    ok(r.status === 200, 'rename folder');
    ok(JSON.stringify(pinsFile()) === JSON.stringify(['Shelf/Book2/Chap/Page.md', 'Shelf/Book2']), 'folder rename moves pins inside it');
    await api('POST', '/api/rename', { from: 'Shelf/Book2/Chap/Page.md', to: 'Shelf/Book2/Chap/Renamed.md' });
    ok(pinsFile()[0] === 'Shelf/Book2/Chap/Renamed.md', 'page rename updates its pin');
    await api('PUT', '/api/pins', { pins: ['Shelf/Book2/Chap/Renamed.md', 'Shelf/Book2/Other.md', 'Shelf/Book2x'] });
    await api('DELETE', '/api/item?path=' + encodeURIComponent('Shelf/Book2/Chap'));
    ok(JSON.stringify(pinsFile()) === JSON.stringify(['Shelf/Book2/Other.md', 'Shelf/Book2x']), 'delete folder removes pins inside it, similar names stay');
  } catch (e) {
    fails++; console.log('  FAIL exception: ' + e.stack);
  } finally {
    await new Promise(r => { srv.once('exit', r); srv.kill(); });
    fs.rmSync(DATA, { recursive: true, force: true });
    console.log(`\n${passes} passed, ${fails} failed`);
    process.exit(fails ? 1 : 0);
  }
})();
