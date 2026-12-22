'use strict';
// Version history and trash. Starts its own server on a temp data dir.
// Run: node test/history.js   (from mdwiki/, with the portable node.exe)
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = 3960 + Math.floor(Math.random() * 9);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-history-'));
const BASE = 'http://127.0.0.1:' + PORT;
let cookie = '', fails = 0, passes = 0;
const ok = (c, name) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name); } };
async function api(method, url, body) {
  const r = await fetch(BASE + url, { method, headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, data: ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
}
const q = encodeURIComponent;
const put = (p, content, auto) => api('PUT', '/api/page', { path: p, content, ...(auto ? { auto: true } : {}) });
const versions = async p => (await api('GET', '/api/history?path=' + q(p))).data.versions;
const text = async (p, time) => (await api('GET', `/api/history/version?path=${q(p)}&time=${time}`)).data.content;
const page = async p => (await api('GET', '/api/page?path=' + q(p))).data.content;
const trash = async () => (await api('GET', '/api/trash')).data.items;
const del = p => api('DELETE', '/api/item?path=' + q(p));
const age = (p, minutes) => { const d = new Date(Date.now() - minutes * 60000); fs.utimesSync(path.join(DATA, p), d, d); };
function startServer() {
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: 'test-password' }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(res => p.stdout.on('data', d => String(d).includes('running') && res(p)));
}
const stop = p => new Promise(r => { p.once('exit', r); p.kill(); });

console.log('Line difference (diffLines in app.js)');
const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8').replace(/\r/g, '');
const from = app.indexOf('function diffLines(');
const diffLines = Function('return ' + app.slice(from, app.indexOf('\n}', from) + 2))();
const show = (a, b) => diffLines(a, b).map(x => x.type + x.text).join('|');
ok(show('a\nb\nc', 'a\nX\nc') === ' a|-b|+X| c', 'changed line');
ok(show('a\nb', 'a\nn\nb') === ' a|+n| b' && show('a\nn\nb', 'a\nb') === ' a|-n| b', 'added and removed line');
ok(show('a\nb', 'a\nb') === ' a| b' && show('a\r\nb', 'a\nb') === ' a| b', 'same text, line endings do not count');
for (const [a, b] of [['1\n2\n3\n4\n5', '3\n1\n5\n9'], ['', 'x\ny'], ['x\nx\nx', 'x\nx'], ['a\nb\na\nb', 'b\na\nb\na']]) {
  const d = diffLines(a, b);
  if (d.filter(x => x.type !== '+').map(x => x.text).join('\n') !== a || d.filter(x => x.type !== '-').map(x => x.text).join('\n') !== b) ok(false, 'both texts can be rebuilt: ' + show(a, b));
}
const big = n => Array.from({ length: 5000 }, (_, i) => n + i).join('\n');
ok(diffLines(big('a'), big('b')).length === 10000, 'two huge different texts do not freeze');

(async () => {
  let srv = await startServer();
  try {
    ok((await api('GET', '/api/trash')).status === 401 && (await api('GET', '/api/history?path=a.md')).status === 401, 'login needed');
    await api('POST', '/api/login', { password: 'test-password' });

    console.log('Versions');
    const P = 'Shelf/Book/Page.md';
    await put(P, 'one');
    ok((await versions(P)).length === 0, 'a new page has no versions');
    await put(P, 'two'); await put(P, 'three');
    let v = await versions(P);
    ok(v.length === 2 && v[0].time > v[1].time, 'every save keeps the text before it, newest first');
    ok((await text(P, v[0].time)) === 'two' && (await text(P, v[1].time)) === 'one', 'the texts are right');
    await put(P, 'three');
    ok((await versions(P)).length === 2, 'saving without a change adds nothing');
    await put(P, 'three a', true); await put(P, 'three ab', true); await put(P, 'three abc', true);
    ok((await versions(P)).length === 2, 'autosaves shortly after a version add nothing');
    age(P, -10); // written 10 minutes after the last version
    await put(P, 'three abcd', true);
    ok((await versions(P)).length === 3, 'autosave keeps a version after 5 minutes');
    age(P, -11);
    await put(P, '', true);
    v = await versions(P);
    ok(v.length === 4 && (await text(P, v[0].time)) === 'three abcd', 'an autosave that removes most of the text always keeps a version');
    ok((await api('GET', '/api/history/version?path=' + q(P) + '&time=..%2Fx')).status === 400, 'bad version number gives 400');
    ok((await api('GET', '/api/history/version?path=' + q(P) + '&time=5')).status === 404, 'unknown version gives 404');
    ok((await api('GET', '/api/history?path=' + q('../x.md'))).status === 400, 'path trick gives 400');
    ok((await api('GET', '/api/history?path=Nope.md')).status === 404, 'missing page gives 404');
    ok((await api('GET', '/api/page?path=' + q('.history/' + P + '/' + v[0].time + '.md'))).status === 400, 'the history folder cannot be read as pages');
    for (let i = 0; i < 105; i++) await put('Many.md', 'text ' + i);
    v = await versions('Many.md');
    ok(v.length === 100 && (await text('Many.md', v[0].time)) === 'text 103', 'at most 100 versions, the oldest are dropped');

    console.log('Versions follow rename and move');
    await api('POST', '/api/rename', { from: P, to: 'Shelf/Book/New.md' });
    ok((await versions('Shelf/Book/New.md')).length === 4, 'page renamed');
    await api('POST', '/api/rename', { from: 'Shelf', to: 'Other' });
    ok((await versions('Other/Book/New.md')).length === 4, 'folder renamed');

    console.log('Trash');
    const N = 'Other/Book/New.md';
    await put(N, 'content');
    await api('PUT', '/api/pins', { pins: [N, 'Many.md'] });
    ok((await del(N)).status === 200 && (await api('GET', '/api/page?path=' + q(N))).status === 404, 'deleted page is gone from the wiki');
    let items = await trash();
    ok(items.length === 1 && items[0].path === N && items[0].type === 'page' && items[0].daysLeft === 30, 'it is in the trash, 30 days left');
    ok((await api('GET', '/api/search?q=content')).data.length === 0 && !JSON.stringify((await api('GET', '/api/tree')).data).includes('trash'), 'trash is not in search or tree');
    await put(N, 'a new page with the same name');
    ok((await versions(N)).length === 0, 'a new page with the same name does not get the old versions');
    let r = await api('POST', '/api/trash/restore', { id: items[0].id });
    ok(r.data.path === 'Other/Book/New (restored).md' && (await page(r.data.path)) === 'content', 'the old place is taken: restored under a free name');
    ok((await page(N)) === 'a new page with the same name', 'the new page was not overwritten');
    ok((await versions(r.data.path)).length === 4, 'its versions are back'); // the empty text is not kept as a version
    ok((await api('GET', '/api/pins')).data.pins.includes(r.data.path), 'its pin is back');
    ok((await trash()).length === 0, 'the trash is empty again');
    ok((await api('POST', '/api/trash/restore', { id: items[0].id })).status === 404, 'restoring twice gives 404');
    await del('Other');
    items = await trash();
    ok(items.length === 1 && items[0].type === 'folder' && items[0].pages === 2, 'a folder is one entry with its number of pages');
    r = await api('POST', '/api/trash/restore', { id: items[0].id });
    ok(r.data.path === 'Other' && (await page(N)) === 'a new page with the same name' && (await versions('Other/Book/New (restored).md')).length === 4, 'folder restored with pages and versions');
    await del('Other/Book/New.md'); await del('Other');
    r = await api('POST', '/api/trash/restore', { id: (await trash()).find(x => x.type === 'page').id });
    ok(r.data.path === N && (await page(N)).startsWith('a new page'), 'restoring a page creates its missing folders');

    fs.mkdirSync(path.join(DATA, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(DATA, 'assets', 'pic.png'), 'png');
    await api('DELETE', '/api/asset?name=pic.png');
    const f = (await trash()).find(x => x.type === 'file');
    ok(f && f.path === 'assets/pic.png' && (await api('GET', '/files/assets/pic.png')).status === 404, 'a deleted asset goes to the trash');
    await api('POST', '/api/trash/restore', { id: f.id });
    ok((await api('GET', '/files/assets/pic.png')).status === 200, 'asset restored');

    ok((await api('DELETE', '/api/trash?id=..%2F..%2Fassets')).status === 400 && (await api('DELETE', '/api/trash')).status === 400, 'bad or missing id gives 400');
    ok((await api('POST', '/api/trash/restore', { id: '../x' })).status === 400, 'restore with a path trick gives 400');
    const before = await trash();
    await api('DELETE', '/api/trash?id=' + before[0].id);
    ok((await trash()).length === before.length - 1, 'delete one entry forever');
    await del('Many.md'); await put('Stay.md', 'x'); await del('Stay.md');
    const tar = path.join(DATA, '..', path.basename(DATA) + '.tgz');
    fs.writeFileSync(tar, (await api('GET', '/api/export')).data);
    const names = spawnSync('tar', ['tzf', tar]).stdout.toString();
    fs.rmSync(tar);
    ok(names.includes('.trash/') && names.includes('.history/') && !names.includes('.sessions'), 'the backup contains trash and versions, not the sessions');

    console.log('Old entries are removed');
    const it = (await trash())[0];
    const oldId = (Date.now() - 31 * 864e5) + '-' + it.id.split('-')[1];
    fs.renameSync(path.join(DATA, '.trash', it.id), path.join(DATA, '.trash', oldId));
    await stop(srv); srv = await startServer();
    await new Promise(res => setTimeout(res, 300));
    ok(!fs.existsSync(path.join(DATA, '.trash', oldId)) && fs.readdirSync(path.join(DATA, '.trash')).length > 0, 'entries older than 30 days are removed at the start, newer ones stay');
    cookie = ''; await api('POST', '/api/login', { password: 'test-password' });
    await api('DELETE', '/api/trash?all=1');
    ok((await trash()).length === 0, 'empty the trash');
  } catch (e) {
    fails++; console.log('  FAIL exception: ' + e.stack);
  } finally {
    await stop(srv);
    fs.rmSync(DATA, { recursive: true, force: true });
    console.log(`\n${passes} passed, ${fails} failed`);
    process.exit(fails ? 1 : 0);
  }
})();
