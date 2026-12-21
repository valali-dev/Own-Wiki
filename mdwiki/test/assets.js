'use strict';
// Assets view tests. Starts its own server on a temp data dir.
// Run: node test/assets.js   (from mdwiki/, with the portable node.exe)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = 3900 + Math.floor(Math.random() * 90);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-assets-'));
const PW = 'test-password';
const BASE = 'http://127.0.0.1:' + PORT;
let cookie = '', fails = 0, passes = 0;
const ok = (c, name) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name); } };
async function api(method, url, body, raw) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  let b;
  if (raw) b = raw; else if (body !== undefined) { headers['content-type'] = 'application/json'; b = JSON.stringify(body); }
  const r = await fetch(BASE + url, { method, headers, body: b, redirect: 'manual' });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
  return { status: r.status, data, headers: r.headers };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function startServer() {
  const nodeExe = process.execPath;
  const p = spawn(nodeExe, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: PW }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(res => p.stdout.on('data', d => String(d).includes('running') && res(p)));
}
(async () => {
  let srv = await startServer();
  try {
    console.log('Auth');
    ok((await api('GET', '/api/assets')).status === 401, 'assets list needs login');
    ok((await api('DELETE', '/api/asset?name=asset.png')).status === 401, 'delete asset without login returns 401');
    let r = await api('POST', '/api/login', { password: PW });
    ok(r.status === 200 && cookie.startsWith('sid='), 'login accepted, cookie set');

    console.log('List assets');
    r = await api('GET', '/api/assets');
    ok(r.status === 200 && r.data.ok === true && Array.isArray(r.data.files) && r.data.files.length === 0, 'empty assets list returns 200');

    console.log('Upload image');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    r = await api('POST', '/api/upload?name=asset.png', undefined, png);
    ok(r.status === 200 && r.data.markdown === '![asset.png](/files/assets/asset.png)', 'upload png returns editor markdown line');
    r = await api('GET', '/api/assets');
    ok(r.status === 200 && r.data.files.some((f) => f.name === 'asset.png'), 'uploaded image appears in assets list');
    ok(r.data.files.some((f) => f.url === '/files/assets/asset.png'), 'assets list includes file url');
    ok(r.data.files.some((f) => f.markdown === '![asset.png](/files/assets/asset.png)'), 'assets list includes markdown line');

    console.log('Wrong file type');
    r = await api('POST', '/api/upload?name=evil.html', undefined, Buffer.from('<script>'));
    ok(r.status === 400, 'html upload rejected with 400');
    ok(!r.data.ok, 'wrong file type is not ok');

    console.log('Upload PDF');
    const pdf = Buffer.from('%PDF-1.4 fake pdf content for the assets test');
    r = await api('POST', '/api/upload?name=spec.pdf', undefined, pdf);
    ok(r.status === 200 && r.data.markdown.startsWith('[') && !r.data.markdown.startsWith('!['), 'upload pdf returns a link, not an image');
    ok(r.data.markdown === '[spec.pdf](/files/assets/spec.pdf)', 'pdf markdown is a normal link');
    r = await api('GET', '/api/assets');
    ok(r.status === 200 && r.data.files.some((f) => f.name === 'spec.pdf' && f.markdown === '[spec.pdf](/files/assets/spec.pdf)'), 'assets list lists the pdf with link markdown');

    console.log('Delete assets');
    r = await api('DELETE', '/api/asset?name=asset.png');
    ok(r.status === 200 && r.data.ok === true, 'uploaded png can be deleted (200, {ok:true})');
    r = await api('GET', '/api/assets');
    ok(r.status === 200 && !r.data.files.some((f) => f.name === 'asset.png'), 'deleted png missing from GET /api/assets');
    r = await api('GET', '/files/assets/asset.png');
    ok(r.status === 404, 'GET /files/assets/<name> returns 404 after delete');
    r = await api('DELETE', '/api/asset?name=asset.png');
    ok(r.status === 404, 'deleting the same name again returns 404');
    for (const bad of ['../x.png', 'a/b.png', '.sessions.json', '']) {
      r = await api('DELETE', '/api/asset?name=' + encodeURIComponent(bad));
      ok(r.status === 400, 'bad name rejected with 400: ' + JSON.stringify(bad));
    }
    r = await api('PUT', '/api/page', { path: 'Shelf/Keep.md', content: '# Keep me' });
    ok(r.status === 200, 'a page created before still exists afterwards (create 200)');
    r = await api('GET', '/api/page?path=' + encodeURIComponent('Shelf/Keep.md'));
    ok(r.status === 200 && r.data.content === '# Keep me', 'page created before still exists afterwards (read back)');
    r = await api('DELETE', '/api/asset?name=spec.pdf');
    ok(r.status === 200 && r.data.ok === true, 'a pdf can be deleted too (200, {ok:true})');
    r = await api('GET', '/api/assets');
    ok(r.status === 200 && !r.data.files.some((f) => f.name === 'spec.pdf'), 'deleted pdf missing from GET /api/assets');

    console.log('Favicon');
    r = await api('GET', '/img/empire-logo.svg');
    ok(r.status === 200, 'empire-logo.svg answers 200');
    r = await api('GET', '/img/favicon.svg');
    ok(r.status === 200, 'favicon.svg answers 200');
    ok(Buffer.isBuffer(r.data) && r.data.toString('utf8').includes('<rect'), 'favicon.svg contains a <rect background');
    r = await api('GET', '/img/grimoire-logo.svg');
    ok(r.status === 200 && r.data.toString('utf8').includes('mask'), 'grimoire-logo.svg answers 200');
    r = await api('GET', '/img/grimoire-wordmark.svg');
    ok(r.status === 200 && r.data.toString('utf8').includes('FairydustB'), 'grimoire-wordmark.svg answers 200 and names its font');
    r = await api('GET', '/img/grimoire-favicon.svg');
    ok(r.status === 200 && r.data.toString('utf8').includes('fill="#000000"'), 'grimoire-favicon.svg has a black background');

  } catch (e) { fails++; console.error('TEST CRASHED', e); }
  await new Promise(r => { srv.once('exit', r); srv.kill(); });
  fs.rmSync(DATA, { recursive: true, force: true });
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
