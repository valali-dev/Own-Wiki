'use strict';
// Tags, links between pages, links after a rename (public/wiki-meta.js and server.js). Starts its own server on a temp data dir.
// Run: node test/links.js   (from mdwiki/, with the portable node.exe)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const M = require('../public/wiki-meta.js');
const PORT = 3950 + Math.floor(Math.random() * 9);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-links-'));
const BASE = 'http://127.0.0.1:' + PORT;
let cookie = '', fails = 0, passes = 0;
const ok = (c, name, extra) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name + (extra !== undefined ? '\n       ' + JSON.stringify(extra) : '')); } };
async function api(method, url, body) {
  const r = await fetch(BASE + url, { method, headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, data: await r.json() };
}
const put = (p, content) => api('PUT', '/api/page', { path: p, content });
const page = async p => (await api('GET', '/api/page?path=' + encodeURIComponent(p))).data.content;
const mv = (from, to) => api('POST', '/api/rename', { from, to });
const info = async p => (await api('GET', '/api/links')).data.pages.find(x => x.path === p);

console.log('Tags');
const tags = s => { const t = M.tagLine(s); return t && t.tags.join('|'); };
ok(tags('tags: homelab, docker\n# T') === 'homelab|docker', 'first line');
ok(tags('\n\nTags:  #Docker ,docker,, Mein  Tag \r\ntext') === 'docker|mein tag', 'blank lines before, upper case, "#", duplicates, spaces, CRLF');
ok(tags('# Title\n\ntags: a\n') === 'a', 'below the first heading');
ok(tags('text\ntags: a') === null && tags('# A\n## B\ntags: a') === null && tags('tags a') === null, 'anywhere else it is normal text');
ok(tags('tags:') === '', 'empty line counts, without tags');
ok(M.hideTags('tags: a\n# T\ntext') === '\n# T\ntext' && M.hideTags('# T\ntags: a\ntext') === '# T\n\ntext' && M.hideTags('x') === 'x', 'hidden, line numbers stay');

console.log('Finding links');
const links = s => M.findLinks(s).map(l => l.target + (l.label === null ? '' : '=' + l.label)).join('|');
ok(links('[[A]] x [[b/C|Label]] [[ D#h ]]') === 'A|b/C=Label|D#h', 'title, path, label, heading');
ok(links('`[[A]]` ``x ` [[B]]`` [[C]]\n```\n[[D]]\n```\n[[E]]\n~~~js\n[[F]]\n~~~') === 'C|E', 'not in code');
ok(links('> ```\n> [[A]]\n> ```\n- ```\n  [[B]]\n  ```\n[[C]]') === 'C', 'not in code inside quotes and lists');
ok(links('a ` b [[A]]\n\nc ` d [[B]]') === 'A|B', 'a single backtick does not reach into the next paragraph');
ok(links('```\n[[A]]') === '' && links('\\[[A]]') === '', 'open code block, escaped link');
ok(links('| [[A\\|x]] |') === 'A=x', 'label in a table');

console.log('Same rules as the browser (resolveWikiLink in app.js)');
const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8').replace(/\r/g, '');
const a0 = app.indexOf('function resolveWikiLink(');
const resolveWikiLink = Function('index', 'return ' + app.slice(a0, app.indexOf('\n}', a0) + 2))(new Map());
const pages = ['S/B1/Ch/Same.md', 'S/B1/Same.md', 'S/B1/One.md', 'S/B2/Same.md', 'S/B2/C# Notes.md', 'S/Same.md', 'Z/Q/One.md', 'Root.md', 'Same.md'];
globalThis.index = new Map();
for (const p of pages) p.split('/').forEach((_, i, parts) => {
  const q = parts.slice(0, i + 1).join('/'), last = i === parts.length - 1;
  if (!index.has(q)) index.set(q, { path: q, name: parts[i].replace(/\.md$/, ''), type: last ? 'page' : 'folder', depth: i + 1, parent: parts.slice(0, i).join('/') });
});
const order = [...index.values()].filter(n => n.type === 'page').map(n => n.path);
const res = M.makeResolver(order), diffs = [];
for (const from of pages) for (const name of ['Same', 'same', 'One', 'Root', 'C# Notes', 'Nope', 'S/B1/One', 'S/B1/One.md', 's/b1/one', 'S/Same']) {
  const x = resolveWikiLink(name, name, from), y = res(name, from);
  if ((x.found ? decodeURIComponent(x.path.slice(1)) : null) !== (y && y.path)) diffs.push([from, name, x.path, y]);
}
ok(diffs.length === 0, 'all combinations lead to the same page', diffs.slice(0, 3));

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: 'test-password' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => srv.stdout.on('data', d => String(d).includes('running') && r()));
  try {
    ok((await api('GET', '/api/links')).status === 401, 'login needed');
    await api('POST', '/api/login', { password: 'test-password' });

    console.log('GET /api/links');
    await put('Tech/Lab/Docker.md', 'tags: homelab, docker\n# Docker\nsee [[Backup]] and [[Backup#Cron]] and [[Docker]] and [[Nope]]');
    await put('Tech/Lab/Backup.md', '# Backup\n[[Tech/Lab/Docker|the docker page]]');
    await put('School/Notes/Start.md', 'tags: docker\n[[Docker]] [[docker#Ports|ports]] [[Tech/Lab/Docker]] `[[Docker]]`\n\n| a |\n|---|\n| [[Docker\\|x]] |\n\n```\n[[Docker]]\n```\n');
    let d = await info('Tech/Lab/Docker.md');
    ok(d.tags.join() === 'homelab,docker' && d.links.join() === 'Tech/Lab/Backup.md', 'tags and links; the page itself, missing pages and duplicates are left out', d);
    ok((await info('Tech/Lab/Backup.md')).links.join() === 'Tech/Lab/Docker.md', 'path link');

    console.log('Rename');
    let r = await mv('Tech/Lab/Docker.md', 'Tech/Lab/Containers.md');
    ok(r.data.linksIn === 3, 'number of changed pages (also the page itself)', r.data); // Start, Backup and the page's own [[Docker]]
    let s = await page('School/Notes/Start.md');
    ok(s === 'tags: docker\n[[Containers]] [[Containers#Ports|ports]] [[Tech/Lab/Containers]] `[[Docker]]`\n\n| a |\n|---|\n| [[Containers\\|x]] |\n\n```\n[[Docker]]\n```\n', 'title, heading, label, path and table changed; code and tags not', s);
    ok((await page('Tech/Lab/Backup.md')).includes('[[Tech/Lab/Containers|the docker page]]'), 'label stays');
    const v = (await api('GET', '/api/history?path=' + encodeURIComponent('School/Notes/Start.md'))).data.versions;
    ok(v.length === 1, 'the changed page keeps its old text as a version');
    r = await mv('Tech/Lab/Containers.md', 'School/Containers.md');
    ok(r.data.linksIn === 2 && (await page('School/Notes/Start.md')).includes('[[Containers]] [[Containers#Ports|ports]] [[School/Containers]]'), 'move: only path links change', r.data);
    r = await mv('Tech/Lab', 'Tech/Home');
    ok(r.data.linksIn === 0, 'folder rename: links by title still work, nothing is changed');
    await put('X.md', '[[Tech/Home/Backup]]');
    ok((await mv('Tech', 'Area')).data.linksIn === 1 && (await page('X.md')) === '[[Area/Home/Backup]]', 'folder rename changes path links');

    console.log('Same title twice');
    await put('A/B/Setup.md', 'one'); await put('A/B/Link.md', 'go [[Setup]]\n\n| x |\n|---|\n| [[Setup]] |'); await put('C/D/Install.md', 'two'); await put('C/D/User.md', '[[Install]]');
    r = await mv('A/B/Link.md', 'C/D/Link.md');
    ok(r.data.linksIn === 0, 'moved page: the title is still unambiguous');
    r = await mv('C/D/Install.md', 'C/D/Setup.md');
    ok((await page('C/D/User.md')) === '[[Setup]]', 'renamed to a title that exists elsewhere: the page in the same book wins');
    s = await page('C/D/Link.md');
    ok(s.startsWith('go [[A/B/Setup|Setup]]') && s.includes('| [[A/B/Setup\\|Setup]] |'), 'the other page kept its target: now with path and a short text', s);
    ok((await info('C/D/Link.md')).links.join() === 'A/B/Setup.md', 'and it leads to the same page as before');
    r = await mv('A/B/Setup.md', 'A/B/Odd ] name.md');
    ok(r.status === 200 && (await page('C/D/Link.md')) === s, 'a name that cannot be written as a link: text stays as it is');
  } catch (e) {
    fails++; console.log('  FAIL exception: ' + e.stack);
  } finally {
    await new Promise(r => { srv.once('exit', r); srv.kill(); });
    fs.rmSync(DATA, { recursive: true, force: true });
    console.log(`\n${passes} passed, ${fails} failed`);
    process.exit(fails ? 1 : 0);
  }
})();
