'use strict';
// Version history and trash, see GUIDE.md section 21. Everything is plain files in two dot folders of the data folder
// (dot folders are never shown in the tree or the search, and safePath() refuses them):
//   .history/<page path>/<time>.md        older texts of a page; <time> = when that text was written (ms)
//   .trash/<id>/meta.json, item, history  one deleted page, folder or asset, with the versions of its pages
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const MAX_VERSIONS = 100; // per page, the oldest are dropped
const AUTO_GAP_MS = 5 * 60 * 1000; // autosave and ticked checkboxes: at most one version per 5 minutes
const TRASH_DAYS = 30;
const ID_RE = /^\d{10,16}-[0-9a-f]{8}$/;
const fail = (status, msg) => Object.assign(new Error(msg), { status });

// Paths given to these functions are relative wiki paths that the caller has already checked with safePath().
module.exports = function createHistory(DATA_DIR) {
  const HISTORY = path.join(DATA_DIR, '.history');
  const TRASH = path.join(DATA_DIR, '.trash');
  const norm = rel => String(rel).split('/').filter(Boolean).join('/');
  const histOf = rel => path.join(HISTORY, norm(rel));
  const exists = p => fsp.access(p).then(() => true, () => false);

  // ---------- Versions ----------
  async function times(rel) { // newest first
    const files = await fsp.readdir(histOf(rel)).catch(() => []);
    return files.map(f => /^(\d{1,16})\.md$/.exec(f)).filter(Boolean).map(m => Number(m[1])).sort((a, b) => b - a);
  }
  // Call before a page is overwritten: keeps the text that is on the disk now.
  // auto = autosave or a ticked checkbox: only one version per AUTO_GAP_MS, except when much of the text disappears.
  async function keepVersion(rel, abs, nextText, auto) {
    const st = await fsp.stat(abs).catch(() => null);
    if (!st || !st.isFile()) return; // a new page has nothing to keep
    const old = await fsp.readFile(abs, 'utf8');
    if (old === nextText || !old.trim()) return;
    const written = Math.round(st.mtimeMs);
    const list = await times(rel);
    if (auto && list.length && written - list[0] < AUTO_GAP_MS && nextText.length > old.length / 2) return;
    let t = written;
    while (list.includes(t)) t++;
    await fsp.mkdir(histOf(rel), { recursive: true });
    await fsp.writeFile(path.join(histOf(rel), t + '.md'), old, 'utf8');
    for (const x of list.slice(MAX_VERSIONS - 1)) await fsp.rm(path.join(histOf(rel), x + '.md'), { force: true });
  }
  async function listVersions(rel) {
    const out = [];
    for (const time of await times(rel)) {
      const st = await fsp.stat(path.join(histOf(rel), time + '.md')).catch(() => null);
      if (st) out.push({ time, size: st.size });
    }
    return out;
  }
  async function readVersion(rel, time) {
    if (!/^\d{1,16}$/.test(String(time))) throw fail(400, 'Invalid version');
    return fsp.readFile(path.join(histOf(rel), time + '.md'), 'utf8').catch(() => { throw fail(404, 'Version not found'); });
  }
  // The versions follow a renamed or moved page or folder
  async function moveInto(src, dest) {
    if (!(await exists(src))) return;
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    if (!(await exists(dest))) return fsp.rename(src, dest);
    await fsp.cp(src, dest, { recursive: true });
    await fsp.rm(src, { recursive: true, force: true });
  }
  const renameHistory = (from, to) => moveInto(histOf(from), histOf(to));

  // ---------- Trash ----------
  async function countPages(dir) {
    let n = 0;
    for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      if (e.isDirectory()) n += await countPages(path.join(dir, e.name));
      else if (/\.md$/i.test(e.name)) n++;
    }
    return n;
  }
  // Moves a page, folder or asset into the trash; pins = its pinned paths, set again by restore()
  async function toTrash(rel, abs, pins = []) {
    const st = await fsp.stat(abs).catch(() => null);
    if (!st) return null;
    const type = st.isDirectory() ? 'folder' : /\.md$/i.test(rel) ? 'page' : 'file';
    const id = Date.now() + '-' + crypto.randomBytes(4).toString('hex');
    const dir = path.join(TRASH, id);
    const meta = { path: norm(rel), type, deletedAt: Date.now(), pages: type === 'folder' ? await countPages(abs) : type === 'page' ? 1 : 0, pins };
    await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
    try {
      await fsp.rename(abs, path.join(dir, 'item'));
    } catch (e) {
      await fsp.rm(dir, { recursive: true, force: true }); // nothing was moved: leave no empty entry behind
      throw e;
    }
    if (type !== 'file') await moveInto(histOf(rel), path.join(dir, 'history')).catch(e => console.error('Could not move versions to the trash:', e.message));
    return id;
  }
  async function readMeta(id) {
    if (!ID_RE.test(String(id))) throw fail(400, 'Invalid trash entry');
    try {
      const m = JSON.parse(await fsp.readFile(path.join(TRASH, id, 'meta.json'), 'utf8'));
      if (typeof m.path === 'string' && m.path) return m;
    } catch { /* reported below */ }
    throw fail(404, 'Not in the trash any more');
  }
  const ids = async () => (await fsp.readdir(TRASH).catch(() => [])).filter(n => ID_RE.test(n));
  async function listTrash() {
    await purge();
    const out = [];
    for (const id of await ids()) {
      const m = await readMeta(id).catch(() => null);
      if (m) out.push({ id, path: m.path, type: m.type, pages: m.pages, deletedAt: m.deletedAt, daysLeft: Math.max(1, Math.ceil(TRASH_DAYS - (Date.now() - parseInt(id, 10)) / 864e5)) });
    }
    return out.sort((a, b) => b.deletedAt - a.deletedAt);
  }
  // Puts an entry back. If the old place is taken it gets a free name, nothing is ever overwritten.
  // resolve = safePath() of the server. Returns { path, pins }.
  async function restore(id, resolve) {
    const m = await readMeta(id);
    const dir = path.join(TRASH, id);
    const ext = m.type === 'folder' ? '' : path.posix.extname(m.path);
    const stem = ext ? m.path.slice(0, -ext.length) : m.path;
    let to = m.path;
    for (let n = 1; await exists(resolve(to)); n++) to = `${stem} (restored${n > 1 ? ' ' + n : ''})${ext}`;
    await fsp.mkdir(path.dirname(resolve(to)), { recursive: true });
    await fsp.rename(path.join(dir, 'item'), resolve(to)).catch(e => { throw e.code === 'ENOENT' ? fail(404, 'Not in the trash any more') : e; });
    await moveInto(path.join(dir, 'history'), histOf(to)).catch(e => console.error('Could not restore versions:', e.message));
    await fsp.rm(dir, { recursive: true, force: true });
    const pins = (Array.isArray(m.pins) ? m.pins : []).filter(x => typeof x === 'string' && (x === m.path || x.startsWith(m.path + '/'))).map(x => to + x.slice(m.path.length));
    return { path: to, pins };
  }
  async function remove(id) {
    await readMeta(id);
    await fsp.rm(path.join(TRASH, id), { recursive: true, force: true });
  }
  async function empty() {
    for (const id of await ids()) await fsp.rm(path.join(TRASH, id), { recursive: true, force: true });
  }
  async function purge() { // entries older than TRASH_DAYS (the id starts with the time)
    for (const id of await ids()) {
      if (Date.now() - parseInt(id, 10) > TRASH_DAYS * 864e5) await fsp.rm(path.join(TRASH, id), { recursive: true, force: true });
    }
  }
  return { keepVersion, listVersions, readVersion, renameHistory, toTrash, listTrash, restore, remove, empty, purge, TRASH_DAYS };
};
