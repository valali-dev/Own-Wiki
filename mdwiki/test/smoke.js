'use strict';
// Smoke test for server.js. Usage: node test/smoke.js   (starts its own server on a temp data dir)
// NOTE: On Windows, exactly 2 failures in "Sessions + restart" are expected:
// srv.kill() is a hard kill (no SIGTERM), so graceful shutdown doesn't run.
// Session persistence was confirmed working in the Docker test (Linux, graceful shutdown).
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = 3900 + Math.floor(Math.random() * 90);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mdwiki-test-'));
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
  // Use process.execPath to get the current Node executable (works when Node is not on PATH)
  const nodeExe = process.execPath;
  const p = spawn(nodeExe, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DATA_DIR: DATA, APP_PASSWORD: PW }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(res => p.stdout.on('data', d => String(d).includes('running') && res(p)));
}
(async () => {
  let srv = await startServer();
  try {
    console.log('Static + auth');
    ok((await api('GET', '/')).status === 200, 'index.html served without login');
    ok((await api('GET', '/style.css')).status === 200, 'style.css served');
    ok((await api('GET', '/app.js')).status === 200, 'app.js served');
    ok((await api('GET', '/server.js')).status === 404, 'server.js is NOT served');
    ok((await api('GET', '/api/tree')).status === 401, 'tree needs login');
    let r = await api('POST', '/api/login', { password: 'wrong' });
    ok(r.status === 401, 'wrong password rejected');
    r = await api('POST', '/api/login', { password: PW });
    ok(r.status === 429, 'login brake active right after a failure');
    await sleep(1200);
    r = await api('POST', '/api/login', { password: PW });
    ok(r.status === 200 && cookie.startsWith('sid='), 'right password accepted, cookie set');
    ok((r.headers.get('set-cookie') || '').includes('HttpOnly'), 'cookie is HttpOnly');
    ok((await api('GET', '/api/session')).status === 200, 'session valid');

    console.log('Pages');
    r = await api('PUT', '/api/page', { path: 'Technik/Homelab/Server/Docker.md', content: '# Docker\n\n**bold**' });
    ok(r.status === 200, 'save page (creates folders)');
    ok(fs.readFileSync(path.join(DATA, 'Technik/Homelab/Server/Docker.md'), 'utf8') === '# Docker\n\n**bold**', 'file really exists on disk');
    r = await api('GET', '/api/page?path=Technik/Homelab/Server/Docker.md');
    ok(r.data.content === '# Docker\n\n**bold**', 'read page back');
    ok((await api('GET', '/api/page?path=Nope.md')).status === 404, 'missing page -> 404');
    ok((await api('GET', '/api/page?path=Nope.txt')).status === 400, 'non-.md rejected');
    r = await api('GET', '/api/tree');
    ok(r.data[0].name === 'Technik' && r.data[0].children[0].children[0].children[0].name === 'Docker', 'tree has Shelf/Book/Chapter/Page');
    r = await api('POST', '/api/folder', { path: 'Archiv' });
    ok(r.status === 200 && fs.existsSync(path.join(DATA, 'Archiv')), 'create folder');
    r = await api('GET', '/api/search?q=bold');
    ok(r.data.length === 1 && r.data[0].path.endsWith('Docker.md'), 'full-text search finds content');
    r = await api('GET', '/api/search?q=docker');
    ok(r.data.length === 1, 'search finds by title');

    console.log('Rename / move / delete');
    r = await api('POST', '/api/rename', { from: 'Technik/Homelab/Server/Docker.md', to: 'Archiv/Docker.md' });
    ok(r.status === 200 && fs.existsSync(path.join(DATA, 'Archiv/Docker.md')), 'move page');
    await api('POST', '/api/folder', { path: 'Loop/Inner' });
    r = await api('POST', '/api/rename', { from: 'Loop', to: 'Loop/Inner/Loop' });
    ok(r.status === 400 && !fs.existsSync(path.join(DATA, 'Loop/Inner/Loop')), 'a folder cannot be moved into itself');
    r = await api('POST', '/api/rename', { from: 'Nope.md', to: 'Loop/New/Nope.md' });
    ok(r.status === 404 && !fs.existsSync(path.join(DATA, 'Loop/New')), 'moving something that is gone gives 404 and creates no folders');
    await api('DELETE', '/api/item?path=Loop');
    r = await api('POST', '/api/rename', { from: 'Archiv/Docker.md', to: 'Archiv/Docker.md' });
    ok(r.status === 409, 'rename onto existing target -> 409');
    r = await api('DELETE', '/api/item?path=Technik');
    ok(r.status === 200 && !fs.existsSync(path.join(DATA, 'Technik')), 'delete folder');
    ok((await api('DELETE', '/api/item?path=')).status === 400, 'cannot delete the data root');

    console.log('Security');
    ok((await api('GET', '/api/page?path=../server.js')).status === 400, 'path traversal blocked (..)');
    ok((await api('PUT', '/api/page', { path: '../evil.md', content: 'x' })).status === 400, 'write outside data blocked');
    ok((await api('PUT', '/api/page', { path: '.hidden/x.md', content: 'x' })).status === 400, 'dot-folders blocked');
    ok((await api('GET', '/files/Archiv/Docker.md')).status === 403, '.md not served via /files');
    ok((await api('GET', '/files/..%2Fserver.js')).status >= 400, 'traversal via /files blocked');
    ok((await api('GET', '/files/%E0%A4%A')).status === 400, 'malformed URL escape -> 400, not 500');
    ok((await api('GET', '/%2e%2e/server.js')).status >= 400, 'traversal via static blocked');

    console.log('Upload');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    r = await api('POST', '/api/upload?name=pic.png', undefined, png);
    ok(r.status === 200 && r.data.markdown === '![pic.png](/files/assets/pic.png)', 'upload png returns markdown line');
    r = await api('POST', '/api/upload?name=pic.png', undefined, png);
    ok(r.data.url === '/files/assets/pic-1.png', 'duplicate name gets a suffix');
    r = await api('GET', '/files/assets/pic.png');
    ok(r.status === 200 && Buffer.compare(r.data, png) === 0, 'uploaded image served unchanged');
    ok((await api('POST', '/api/upload?name=evil.html', undefined, Buffer.from('<script>'))).status === 400, 'html upload rejected');
    ok(!JSON.stringify((await api('GET', '/api/tree')).data).includes('assets'), 'assets folder hidden in tree');

    console.log('Export');
    r = await api('GET', '/api/export');
    ok(r.status === 200 && (r.headers.get('content-type') || '').includes('gzip'), 'export returns a gzip download');
    ok(r.data[0] === 0x1f && r.data[1] === 0x8b, 'export body is a real gzip stream');
    const tarList = require('child_process').spawnSync('tar', ['tzf', '-'], { input: r.data }).stdout.toString();
    ok(tarList.includes('Archiv/Docker.md') && tarList.includes('assets/pic.png'), 'export contains pages and images');
    ok(!tarList.includes('.sessions'), 'export does not contain the session file');

    console.log('Export page');
    // Small dependency-free ZIP reader (EOF central directory -> central directory -> local headers).
    const zlib = require('zlib');
    function crcTable() {
      const t = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
      return t;
    }
    function readZip(buf) {
      let eocd = -1;
      for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error('no end-of-central-directory record');
      const count = buf.readUInt16LE(eocd + 10);
      const cdOff = buf.readUInt32LE(eocd + 16);
      const cdLen = buf.readUInt32LE(eocd + 12);
      const entries = [];
      let p = cdOff;
      const tbl = zlib.crc32 ? null : crcTable();
      for (let i = 0; i < count; i++) {
        if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad central header at ' + p);
        const crc = buf.readUInt32LE(p + 16);
        const nlen = buf.readUInt16LE(p + 28);
        const elen = buf.readUInt16LE(p + 30);
        const cmlen = buf.readUInt16LE(p + 32);
        const lho = buf.readUInt32LE(p + 42);
        const name = buf.toString('utf8', p + 46, p + 46 + nlen);
        if (buf.readUInt32LE(lho) !== 0x04034b50) throw new Error('bad local header for ' + name);
        const lhMethod = buf.readUInt16LE(lho + 8);
        const lhCsize = buf.readUInt32LE(lho + 18);
        const lhCrc = buf.readUInt32LE(lho + 14);
        const lhNameLen = buf.readUInt16LE(lho + 26);
        const lhExtraLen = buf.readUInt16LE(lho + 28);
        const dataOff = lho + 30 + lhNameLen + lhExtraLen;
        let data = buf.subarray(dataOff, dataOff + lhCsize);
        if (lhMethod === 8) data = zlib.inflateRawSync(data);
        else if (lhMethod !== 0) throw new Error('unknown method ' + lhMethod + ' for ' + name);
        let crcOk;
        if (zlib.crc32) crcOk = (zlib.crc32(data) >>> 0) === crc;
        else { let c = 0xffffffff; for (let k = 0; k < data.length; k++) c = tbl[(c ^ data[k]) & 0xff] ^ (c >>> 8); crcOk = ((c ^ 0xffffffff) >>> 0) === crc; }
        entries.push({ name, data, crcOk });
        p += 46 + nlen + elen + cmlen;
      }
      return entries;
    }

    // A page that references the uploaded image, a missing file, a .md link, and a "../" link.
    const png2 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await api('POST', '/api/upload?name=exp-pic.png', undefined, png2);
    const pageContent = [
      '# Export target\n',
      '![img](/files/assets/exp-pic.png)\n',
      '[missing](/files/assets/does-not-exist.png)\n',
      '[sister](/files/assets/OtherPage.md)\n',
      '[trav](/files/..%2Fassets%2Fexp-pic.png)\n',
      '[[Docker]]\n',
    ].join('');
    r = await api('PUT', '/api/page', { path: 'Archiv/ExportTarget.md', content: pageContent });
    ok(r.status === 200, 'create export target page');

    // 401 without a cookie (log out first, then hit the endpoint).
    await api('POST', '/api/logout', {});
    r = await api('GET', '/api/export-page?path=Archiv/ExportTarget.md');
    ok(r.status === 401, 'export-page needs login (401 without cookie)');
    await api('POST', '/api/login', { password: PW });

    // 404 for a missing page, 400 for a path without .md.
    r = await api('GET', '/api/export-page?path=Nope.md');
    ok(r.status === 404, 'export-page returns 404 for a missing page');
    r = await api('GET', '/api/export-page?path=Archiv/ExportTarget');
    ok(r.status === 400, 'export-page returns 400 for a path without .md');

    // Happy path.
    r = await api('GET', '/api/export-page?path=Archiv/ExportTarget.md');
    ok(r.status === 200, 'export-page returns 200');
    ok((r.headers.get('content-type') || '').includes('application/zip'), 'export-page content-type is application/zip');
    ok(r.data[0] === 0x50 && r.data[1] === 0x4b && r.data[2] === 0x03 && r.data[3] === 0x04, 'export-page body starts with the ZIP magic PK..');
    const zEntries = readZip(r.data);
    ok(zEntries.length === 2, 'zip has exactly two entries (page + image), got ' + zEntries.length);
    const pageEntry = zEntries.find(e => e.name === 'ExportTarget.md');
    const imgEntry = zEntries.find(e => e.name === 'assets/exp-pic.png');
    ok(!!pageEntry, 'zip contains the page entry ExportTarget.md');
    ok(!!imgEntry, 'zip contains assets/exp-pic.png');
    ok(imgEntry && Buffer.compare(imgEntry.data, png2) === 0, 'image bytes in the zip are identical to the upload');
    ok(pageEntry && pageEntry.crcOk, 'page entry CRC-32 verified');
    ok(imgEntry && imgEntry.crcOk, 'image entry CRC-32 verified');
    const pageText = pageEntry ? pageEntry.data.toString('utf8') : '';
    ok(pageText.includes('](assets/exp-pic.png)'), 'page links the image by relative path');
    ok(!pageText.includes('/files/assets/exp-pic.png'), 'the /files/ prefix was stripped in the exported page');
    ok(pageText.includes('[missing](/files/assets/does-not-exist.png)'), 'missing file link is untouched');
    ok(pageText.includes('[sister](/files/assets/OtherPage.md)'), '.md link is untouched');
    ok(pageText.includes('[trav](/files/..%2Fassets%2Fexp-pic.png)'), '../ link is untouched');
    ok(pageText.includes('[[Docker]]'), 'wiki link stays as-is');
    ok(!zEntries.some(e => e.name === 'assets/OtherPage.md'), '.md file was not collected into the zip');
    ok(!zEntries.some(e => e.name === 'assets/does-not-exist.png'), 'missing file was not collected into the zip');
    // the stored page on the server is unchanged (still has the /files/ prefix)
    r = await api('GET', '/api/page?path=Archiv/ExportTarget.md');
    ok(r.data.content.includes('/files/assets/exp-pic.png'), 'the stored page on the server is unchanged');

    // A file name with a space: the exported link keeps %20 (a decoded space breaks Markdown links), the ZIP entry has the real name.
    fs.writeFileSync(path.join(DATA, 'assets', 'my pic.png'), png2);
    fs.writeFileSync(path.join(DATA, 'assets', 'my pic.png.bak'), png2);
    await api('PUT', '/api/page', { path: 'Archiv/Spaces.md', content: '![a](/files/assets/my%20pic.png)\n[b](/files/assets/my%20pic.png.bak)\n![c](/files/assets/my pic.png)\n' });
    r = await api('GET', '/api/export-page?path=Archiv/Spaces.md');
    const spEntries = readZip(r.data), spText = spEntries[0].data.toString('utf8');
    ok(spText.includes('![a](assets/my%20pic.png)'), 'export keeps %20 in a link to a file name with a space');
    ok(spText.includes('[b](assets/my%20pic.png.bak)'), 'a longer URL with the same start is rewritten correctly');
    ok(spEntries.some(e => e.name === 'assets/my pic.png') && spEntries.length === 3, 'zip entry uses the real file name (with the space), once');

    // Page with no files at all = a zip with exactly one entry.
    r = await api('PUT', '/api/page', { path: 'Archiv/Lonely.md', content: '# Lonely\n\nno files here\n' });
    ok(r.status === 200, 'create lonely page');
    r = await api('GET', '/api/export-page?path=Archiv/Lonely.md');
    ok(r.status === 200 && r.data[0] === 0x50, 'lonely page export returns a zip');
    const loneEntries = readZip(r.data);
    ok(loneEntries.length === 1 && loneEntries[0].name === 'Lonely.md', 'a page with no files is a zip with exactly one entry');

    console.log('Sessions + restart');
    srv.kill(); await sleep(300);
    srv = await startServer();
    ok((await api('GET', '/api/tree')).status === 200, 'session survives a restart (persistent sessions)');
    ok(!fs.readFileSync(path.join(DATA, '.sessions.json'), 'utf8').includes(cookie.slice(4)), 'session file stores hashes, not raw tokens');
    ok(fs.existsSync(path.join(DATA, 'Archiv/Docker.md')), 'pages survive restart');
    await api('POST', '/api/logout', {});
    ok((await api('GET', '/api/tree')).status === 401, 'logged out');
    await sleep(400);
    srv.kill(); await sleep(300);
    srv = await startServer();
    ok((await api('GET', '/api/tree')).status === 401, 'logged-out session stays dead after restart');
  } catch (e) { fails++; console.error('TEST CRASHED', e); }
  await new Promise(r => { srv.once('exit', r); srv.kill(); });
  fs.rmSync(DATA, { recursive: true, force: true });
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
