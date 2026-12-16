'use strict';
// Direct test for the dependency-free ZIP writer (lib/zip.js).
// Requiring lib/zip.js has no side effects (no server started), so buildZip
// can be unit-tested in isolation. The ZIP produced is round-tripped with a
// tiny reader (end-of-central-directory -> central directory -> local headers,
// inflateRawSync, CRC-32 verify).
const zlib = require('zlib');
const { buildZip } = require('../lib/zip');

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
    const lhNameLen = buf.readUInt16LE(lho + 26);
    const lhExtraLen = buf.readUInt16LE(lho + 28);
    const dataOff = lho + 30 + lhNameLen + lhExtraLen;
    let data = buf.subarray(dataOff, dataOff + lhCsize);
    if (lhMethod === 8) data = zlib.inflateRawSync(data);
    else if (lhMethod !== 0) throw new Error('unknown method ' + lhMethod + ' for ' + name);
    let crcOk;
    if (zlib.crc32) crcOk = (zlib.crc32(data) >>> 0) === crc;
    else { let c = 0xffffffff; for (let k = 0; k < data.length; k++) c = tbl[(c ^ data[k]) & 0xff] ^ (c >>> 8); crcOk = ((c ^ 0xffffffff) >>> 0) === crc; }
    entries.push({ name, data, crcOk, method: lhMethod });
    p += 46 + nlen + elen + cmlen;
  }
  return entries;
}

let fails = 0, passes = 0;
const ok = (c, name) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name); } };

// ZIP magic.
const a = Buffer.from('hello world\n'.repeat(100));
const b = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ', 'base64');
const z = buildZip([
  { name: 'Page.md', data: a },
  { name: 'assets/pic.png', data: b },
]);
ok(z[0] === 0x50 && z[1] === 0x4b && z[2] === 0x03 && z[3] === 0x04, 'buildZip output starts with the ZIP magic PK..');
const entries = readZip(z);
ok(entries.length === 2, 'round-trip yields two entries');
ok(entries[0].name === 'Page.md' && entries[1].name === 'assets/pic.png', 'entry names and order preserved');
ok(entries[0].data.equals(a), 'first entry bytes round-trip');
ok(entries[1].data.equals(b), 'second entry bytes round-trip');
ok(entries.every(e => e.crcOk), 'CRC-32 verified for every entry');
ok(entries[0].method === 8, 'deflate used for highly-compressible text (method 8)');
// An empty entry is still representable.
const zEmpty = buildZip([{ name: 'empty.txt', data: Buffer.alloc(0) }]);
const eEmpty = readZip(zEmpty);
ok(eEmpty.length === 1 && eEmpty[0].data.length === 0 && eEmpty[0].crcOk, 'an empty file round-trips as a single zero-byte entry');
// A random (incompressible) buffer falls back to stored or deflate without corrupting.
const rnd = Buffer.from(require('crypto').randomBytes(2048));
const zRnd = readZip(buildZip([{ name: 'rnd.bin', data: rnd }]));
ok(zRnd.length === 1 && zRnd[0].data.equals(rnd) && zRnd[0].crcOk, 'incompressible bytes round-trip intact');

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
