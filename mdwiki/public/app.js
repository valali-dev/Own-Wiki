/* ===== Eigene Dialoge (ersetzen prompt/confirm/alert) ===== */
function uiDialog({ message, input, value, ok = "OK", cancel = "Cancel", danger = false, alertOnly = false }) {
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.className = "modal-back";
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-msg"></div>' +
      (input ? '<input class="modal-input" type="text" spellcheck="false">' : "") +
      '<div class="modal-btns">' +
      (alertOnly ? "" : '<button type="button" data-r="cancel"></button>') +
      '<button type="button" data-r="ok" class="' + (danger ? "danger-solid" : "primary") + '"></button>' +
      "</div></div>";
    wrap.querySelector(".modal-msg").textContent = message;
    const inp = wrap.querySelector(".modal-input");
    if (inp) inp.value = value || "";
    const bc = wrap.querySelector('[data-r="cancel"]');
    if (bc) bc.textContent = cancel;
    wrap.querySelector('[data-r="ok"]').textContent = ok;
    const prevFocus = document.activeElement;
    const done = (okRes) => {
      document.removeEventListener("keydown", onKey, true);
      wrap.remove();
      if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
      resolve(okRes);
    };
    const result = (okRes) => done(input ? (okRes ? inp.value : null) : okRes);
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); result(false); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); result(true); }
    };
    document.addEventListener("keydown", onKey, true);
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) result(false); });
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-r]");
      if (b) result(b.dataset.r === "ok");
    });
    document.body.appendChild(wrap);
    if (inp) { inp.focus(); inp.select(); } else wrap.querySelector('[data-r="ok"]').focus();
  });
}
const uiPrompt = (message, value) => uiDialog({ message, input: true, value });
const uiConfirm = (message, { danger = false } = {}) => uiDialog({ message, ok: danger ? t("dialog.ok", "Delete") : t("dialog.ok", "OK"), cancel: t("dialog.cancel", "Cancel"), danger });
const uiAlert = (message) => uiDialog({ message, alertOnly: true, ok: t("dialog.ok", "OK") });

"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const ICON = {
  shelf: "i-shelf",
  book: "i-book",
  chapter: "i-chapter",
  page: "i-page",
};
const LABEL = {
  shelf: "Shelf",
  shelfPlural: "Shelves",
  book: "Book",
  bookPlural: "Books",
  chapter: "Chapter",
  chapterPlural: "Chapters",
  page: "Page",
  pagePlural: "Pages",
};
// Empire theme translations
const EMPIRE_TEXT = {
  // Level names
  "level.shelf": "Sector",
  "level.book": "Archive",
  "level.chapter": "Division",
  "level.page": "Dossier",
  "level.shelf.plural": "Sectors",
  "level.book.plural": "Archives",
  "level.chapter.plural": "Divisions",
  "level.page.plural": "Dossiers",
  // Login
  "login.submit": "Identify",
  "pw.placeholder": "Imperial access code",
  // Search
  "search.placeholder": "Search the archives…",
  // Auth state
  "auth.denied": "Access denied",
  // Navigation
  "logo.title": "Grimoire",
  "nav.shelves": "Shelves",
  "nav.books": "Books",
  "nav.chapters": "Chapters",
  "nav.assets": "Assets",
  "assets.title": "Assets",
  "assets.copy": "Copy Markdown link",
  "assets.delete": "Eliminate",
  "assets.confirmDelete": "Eliminate {name}? Pages that use it will show a broken image. This cannot be undone.",
  "assets.copied": "Copy confirmed.",
  "assets.empty": "No archives yet. Drop images here.",
  // Breadcrumbs
  "crumbs.home": "Command",
  // Side titles
  "side.nav": "Navigation",
  "side.details": "Intel",
  "side.actions": "Orders",
  // Account menu
  "acct.downloadBackup": "Secure the archives",
  "acct.logout": "Stand down",
  // Editor
  "editor.noPage": "No page open",
  "editor.save": "Confirm",
  "editor.close": "Dismiss",
  // Actions
  "act.edit": "Revise",
  "act.newPage": "New dossier",
  "act.rename": "Reassign",
  "act.delete": "Eliminate",
  "act.exportMd": "Extract dossier (ZIP)",
  "act.exportPdf": "Print dossier (PDF)",
  // View
  "view.noPage": "No dossier open",
  // Dialog buttons
  "dialog.ok": "Acknowledged",
  "dialog.cancel": "Abort",
  // Details labels
  "details.type": "Type",
  "details.name": "Name",
  "details.path": "Path",
  "details.words": "Words",
  "details.contains": "Contains",
  // Confirm messages
  "confirm.delete": "Eliminate {path}{folderSuffix}? This cannot be undone.",
  "confirm.discard": "Unsaved changes will be destroyed. Proceed?",
  // Prompts
  "prompt.newPage": "Name the new dossier (in {ctx}):",
  "prompt.newPage.root": "Name the new dossier:",
  "prompt.newFolder": "Name the new {what} (in {ctx}):",
  "prompt.newFolder.root": "Name the new {what}:",
  "prompt.rename": "New designation (reassign):",
  // Status
  "status.unsaved": "Pending",
  "status.saved": "Confirmed {time}",
  "status.saving": "Processing...",
  "status.autosaveFailed": "Transmission failed",
  "status.preparingBackup": "Securing the archives...",
  "status.preparingExport": "Preparing extraction...",
  "status.uploading": "Transmitting...",
  "status.closeEditorToSearch": "Dismiss the editor to search",
  // Search results
  "search.nothingFound": "Sector not found.",
  "nav.search": "Search",
  // Empty states
  "empty.noShelves": "No sectors under Imperial control.",
  "empty.nothingHere": "No sectors established. Use “New sector” to begin.",
  "empty.folder": "Empty. Issue orders on the right to add content.",
  "empty.page": "This dossier is empty. Select “Revise” to write.",
  // Wiki link missing
  "wikilink.missing": "Dossier not found",
  // Pins, last used, quick search, back button
  "pins.title": "Priority targets",
  "pins.empty": "No priority targets marked. Use “Mark target” on the right.",
  "act.pin": "Mark target",
  "act.unpin": "Clear target",
  "recent.title": "Recent operations",
  "qs.placeholder": "Locate dossier…",
  "qs.nothing": "No records found.",
  "qs.hint": "↑↓ select · Enter open · Esc abort",
  "act.back": "Retreat",
  "status.useAltS": "Use Alt+S to confirm",
};
// Helper to get plural level name
function levelName(kind, plural = false) {
  const key = plural ? `level.${kind}.plural` : `level.${kind}`;
  const defaultLabel = plural ? LABEL[`${kind}Plural`] : LABEL[kind];
  // Never return undefined: if LABEL has no entry, capitalize the kind itself
  const fallback = kind.charAt(0).toUpperCase() + kind.slice(1);
  return t(key, defaultLabel ?? fallback);
}
const ico = (k) => `<svg><use href="#${ICON[k]}"/></svg>`;
const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  getJson: (k, def) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : def;
    } catch (e) {
      return def;
    }
  },
  setJson: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

// ---- CodeMirror 6 editor (lazy-loaded) ----
let cmModule = null;
let cmEditor = null; // { view, getValue, setValue, focus, setDisabled }
let EditorSelection = null; // CM6 EditorSelection class

// Lazy-load CM6 editor module; falls back to null if anything fails
async function loadCmEditor() {
  if (cmModule !== null) return cmModule; // already loaded or failed
  try {
    cmModule = await import("./cm-editor.js").catch(() => null);
    if (cmModule && cmModule.EditorSelection) {
      EditorSelection = cmModule.EditorSelection;
    }
  } catch (e) {
    cmModule = null;
  }
  return cmModule;
}

// Editor helper functions that work with both CM6 and textarea fallback
function editorValue() {
  return cmEditor ? cmEditor.getValue() : $("editor").value;
}

function setEditorValue(v) {
  if (cmEditor) cmEditor.setValue(v);
  else $("editor").value = v;
}

function setEditorDisabled(d) {
  if (cmEditor) cmEditor.setDisabled(d);
  else $("editor").disabled = d;
}

function editorFocus() {
  if (cmEditor) cmEditor.focus();
  else $("editor").focus();
}

// Initialize CM6 editor inside #cmHost; returns true if CM6 is active
async function initCmEditor(initialValue, onUpdate, onCommand) {
  const mod = await busy(loadCmEditor());
  if (!mod || typeof mod.createEditor !== "function") return false;

  const host = $("cmHost");
  host.hidden = false;
  $("editor").hidden = true;

  cmEditor = mod.createEditor(host, {
    value: initialValue,
    onUpdate,
    onCommand,
  });
  return true;
}

// Switch to textarea fallback (hide CM6, show textarea)
function useTextareaFallback() {
  if (cmEditor) {
    cmEditor.view.destroy();
    cmEditor = null;
  }
  $("cmHost").hidden = true;
  $("editor").hidden = false;
}

// CM6 helper: wrap selection with prefix/suffix (like wrapSelection for textarea)
function cmWrapSelection(view, prefix, suffix) {
  const { state } = view;
  const transaction = state.update(
    state.changeByRange((range) => {
      const from = range.from;
      const to = range.to;
      const selected = state.sliceDoc(from, to);
      let insert, newAnchor, newHead;
      if (selected) {
        // Selected text: wrap it and keep inner text selected
        insert = prefix + selected + suffix;
        newAnchor = from + prefix.length;
        newHead = from + prefix.length + selected.length;
      } else {
        // Empty selection: insert prefix+suffix and put cursor between them
        insert = prefix + suffix;
        newAnchor = newHead = from + prefix.length;
      }
      return { changes: [{ from, to, insert }], range: EditorSelection.range(newAnchor, newHead) };
    }),
    { scrollIntoView: true, userEvent: "input" }
  );
  view.dispatch(transaction);
  view.focus();
}

// CM6 helper: insert link markup [text](url) and select "url"
function cmInsertLink(view) {
  const { state } = view;
  const transaction = state.update(
    state.changeByRange((range) => {
      const from = range.from;
      const to = range.to;
      const selected = state.sliceDoc(from, to);
      let insert, newAnchor, newHead;
      if (selected) {
        // Wrap selected text: [selected](url) and select "url"
        insert = "[" + selected + "](url)";
        // "url" starts after "[selected](" which is 2 + selected.length + 1 = selected.length + 3
        newAnchor = from + 2 + selected.length + 1; // after "[selected]("
        newHead = newAnchor + 3; // "url" is 3 chars
      } else {
        // Empty selection: [](url) and select "url"
        insert = "[](url)";
        // "url" starts after "[]( " which is 3 chars
        newAnchor = from + 3;
        newHead = newAnchor + 3; // "url" is 3 chars
      }
      return { changes: [{ from, to, insert }], range: EditorSelection.range(newAnchor, newHead) };
    }),
    { scrollIntoView: true, userEvent: "input" }
  );
  view.dispatch(transaction);
  view.focus();
}

let tree = [],
  index = new Map();
let sel = "",
  pageContent = "",
  editing = false,
  dirty = false;
// Pinned paths (stored on the server in data/pins.json, same on every device)
let pins = [];
// Last used pages (this browser only), newest first
const RECENT_MAX = 8;
let recentPages = store.getJson("recentPages", []);
if (!Array.isArray(recentPages)) recentPages = [];
// In-app back history for the back button (browser history is not used: chrome() calls replaceState)
const NAV_MAX = 50;
let navStack = [];
let collapsedFolders = store.getJson("collapsedFolders", []);

// Autosave state
let autosaveEnabled = store.getJson("autosaveEnabled", false);
let autosaveTimer = null;
let autosaveSaving = false;

// ---- Loading indicator ----
// A thin bar under the top bar while anything is loading or saving. busy() counts running jobs,
// so parallel requests keep it on until the last one is done. It stays at least 300 ms so a quick save is still visible.
let busyCount = 0,
  busyShownAt = 0,
  busyHideTimer = null;
function busyStart() {
  busyCount++;
  clearTimeout(busyHideTimer);
  if (busyCount === 1) {
    busyShownAt = Date.now();
    $("loadBar").hidden = false;
    document.body.classList.add("busy");
  }
}
function busyEnd() {
  busyCount = Math.max(0, busyCount - 1);
  if (busyCount) return;
  busyHideTimer = setTimeout(() => {
    if (busyCount) return;
    $("loadBar").hidden = true;
    document.body.classList.remove("busy");
  }, Math.max(0, 300 - (Date.now() - busyShownAt)));
}
async function busy(promise) {
  busyStart();
  try {
    return await promise;
  } finally {
    busyEnd();
  }
}
// fetch() with the loading indicator (used for downloads and uploads that do not go through api())
const busyFetch = (url, opt) => busy(fetch(url, opt));

async function api(method, url, body) {
  return busy(apiRaw(method, url, body));
}
async function apiRaw(method, url, body) {
  const opt = { method, headers: {} };
  if (body !== undefined) {
    opt.headers["Content-Type"] = "application/json";
    opt.body = JSON.stringify(body);
  }
  const r = await fetch(url, opt);
  if (r.status === 401 && url !== "/api/login") {
    showLogin();
    throw new Error(t("auth.denied", "Not logged in"));
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Error " + r.status);
  return data;
}
const setStatus = (t) => {
  $("status").textContent = t;
};

// ---- Markdown ----
// Rendered with "marked" (public/vendor/marked.umd.js, served locally so it works offline).
// Safety rules (do not remove): raw HTML in the text is ESCAPED, never rendered,
// and link/image addresses must pass safeUrl() (no javascript:, data:, vbscript: ...).
// Empire theme translation helper (also used in tests where document/EMPIRE_TEXT not available)
function t(key, defaultText) {
  try {
    if (typeof document !== "undefined" && document.documentElement?.dataset?.theme === "empire" && EMPIRE_TEXT[key]) {
      return EMPIRE_TEXT[key];
    }
  } catch (e) {
    // EMPIRE_TEXT not defined (test context)
  }
  return defaultText;
}
function safeUrl(u) {
  u = String(u || "").trim();
  // allowed: http(s), mailto, tel, absolute or relative paths, #anchors, and addresses without a scheme
  return /^(https?:|mailto:|tel:|\/|#|\.{1,2}\/|[^:]*$)/i.test(u) ? u : "#";
}

// slugifyHeading: lowercase, trim, keep letters/numbers/underscore/dash/whitespace (unicode-aware),
// collapse whitespace runs to single "-". Returns empty string for empty input.
function slugifyHeading(text) {
  if (!text) return "";
  // Remove any char that is not a letter, number, whitespace, underscore, or dash
  // \p{L} = any unicode letter, \p{N} = any unicode number
  let slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_\-]/gu, "")
    .replace(/\s+/g, "-");
  return slug;
}

// Module-level Map for heading slug counters within one md() call
let headingSlugCounts = new Map();

// Decode HTML entities produced by esc() (amp, lt, gt, quot, #39)
function decodeHtmlEntities(str) {
  return str
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

// Strip HTML tags from a string
function stripTags(html) {
  return html.replace(/<[^>]*>/g, "");
}

// Wiki link resolver - injectable for testing (test/render.js sets a stub)
// name: the page name or path from [[name]] or [[name|label]]
// label: the label part (or name if no label)
// currentPagePath: the path of the page being rendered (e.g. "Technik/Homelab/Docker.md")
// Returns: { found: boolean, path: string|null, label: string }
//   - found: true if page exists
//   - path: the hash path (e.g. "#Technik/Homelab/Docker.md") if found
//   - label: the label to display (escaped by caller)
function resolveWikiLink(name, label, currentPagePath) {
  // Use globalThis.index for testability (tests populate it)
  const idx = globalThis.index || index;
  // If name contains "/", treat as path without .md
  if (name.includes("/")) {
    const path = name.endsWith(".md") ? name : name + ".md";
    const node = idx.get(path);
    if (node && node.type === "page") {
      return { found: true, path: "#" + encodeURIComponent(path), label: label };
    }
    return { found: false, path: null, label: label };
  }
  // Match by title (file name without .md), case-insensitive
  const lowerName = name.toLowerCase();
  let candidates = [];
  for (const node of idx.values()) {
    if (node.type === "page") {
      const title = node.name; // file name without .md
      if (title.toLowerCase() === lowerName) {
        candidates.push(node);
      }
    }
  }
  if (candidates.length === 0) {
    return { found: false, path: null, label: label };
  }
  // Prefer page in same book as current page
  if (currentPagePath) {
    const currentNode = idx.get(currentPagePath);
    if (currentNode) {
      // Find the book (depth 2 folder) for current page
      let currentBook = null;
      let n = currentNode;
      while (n && n.parent) {
        const parent = idx.get(n.parent);
        if (parent && parent.depth === 2 && parent.type === "folder") {
          currentBook = parent.path;
          break;
        }
        n = parent;
      }
      if (currentBook) {
        for (const cand of candidates) {
          // Check if candidate is in the same book
          let candBook = null;
          let m = cand;
          while (m && m.parent) {
            const parent = idx.get(m.parent);
            if (parent && parent.depth === 2 && parent.type === "folder") {
              candBook = parent.path;
              break;
            }
            m = parent;
          }
          if (candBook === currentBook) {
            return { found: true, path: "#" + encodeURIComponent(cand.path), label: label };
          }
        }
      }
    }
  }
  // Otherwise first by path
  candidates.sort((a, b) => a.path.localeCompare(b.path));
  return { found: true, path: "#" + encodeURIComponent(candidates[0].path), label: label };
}

// Make resolver globally accessible for the marked extension
globalThis.resolveWikiLink = resolveWikiLink;

// Make slugifyHeading globally accessible for tests
globalThis.slugifyHeading = slugifyHeading;

// scrollToAnchor: finds element with matching data-hid in root and scrolls to it
// anchor is the decoded heading text (e.g. "changes" or "änderungstabelle")
// Returns true if found and scrolled, false otherwise
function scrollToAnchor(root, anchor) {
  if (!root || !anchor) return false;
  const targetSlug = slugifyHeading(anchor);
  if (!targetSlug) return false;
  const elements = root.querySelectorAll("[data-hid]");
  for (const el of elements) {
    if (el.dataset.hid === targetSlug) {
      el.scrollIntoView({ block: "start" });
      return true;
    }
  }
  return false;
}

// Wiki link marked inline extension
const wikiLinkExt = {
  name: "wikilink",
  level: "inline",
  start: (src) => src.indexOf("[["),
  tokenizer: (src, tokens) => {
    const match = src.match(/^\[\[([^\]]+)\]\]/);
    if (match) {
      const content = match[1];
      const parts = content.split("|");
      const name = parts[0].trim();
      const label = (parts[1] || name).trim();
      // Check if name contains "#" for anchor link
      // We need to record whether a label was explicitly given
      const hasLabel = parts.length > 1;
      return { type: "wikilink", raw: match[0], name: name, label: label, hasLabel: hasLabel };
    }
  },
  renderer: (token) => {
    // currentPagePath is the page being rendered (globalThis.sel), or empty string
    const currentPagePath = globalThis.sel || "";
    let name = token.name;
    let label = token.label;
    let hasLabel = token.hasLabel;
    let heading = null;
    let pagePart = name;

    // Check if name contains "#" - split at first "#"
    // But first, try to resolve the WHOLE name as a page (a page title may contain "#")
    const resolvedWhole = globalThis.resolveWikiLink(name, label, currentPagePath);
    if (!resolvedWhole.found && name.includes("#")) {
      // Whole name not found and contains "#" - split at first "#"
      const hashIndex = name.indexOf("#");
      pagePart = name.slice(0, hashIndex);
      heading = name.slice(hashIndex + 1);
      // Empty page part = current page
      if (!pagePart) {
        pagePart = currentPagePath;
      }
      // If still no page part (no current page), treat as missing
      if (!pagePart) {
        const safeLabel = esc(label);
        return `<span class="wikilink-missing" title="${esc(t("wikilink.missing", "Page not found"))}">${safeLabel}</span>`;
      }
      // Default label for anchor link without explicit label
      if (!hasLabel) {
        if (pagePart === currentPagePath) {
          // [[#Heading]] on current page
          label = heading;
        } else {
          // [[Page#Heading]] - get page name from path
          const pageName = pagePart.split("/").pop().replace(/\.md$/, "");
          label = pageName + " > " + heading;
        }
      }
      // Resolve the page part
      const resolved = globalThis.resolveWikiLink(pagePart, label, currentPagePath);
      const safeLabel = esc(label);
      if (resolved.found) {
        // Found: render anchor link with data-p (decoded path) and data-a (escaped heading text)
        const safeHref = esc(safeUrl(resolved.path));
        const rawPath = resolved.path.startsWith("#") ? resolved.path.slice(1) : resolved.path;
        const decodedPath = decodeURIComponent(rawPath);
        const safeHeading = esc(heading);
        return `<a href="${safeHref}" data-p="${esc(decodedPath)}" data-a="${safeHeading}">${safeLabel}</a>`;
      } else {
        // Page not found
        return `<span class="wikilink-missing" title="${esc(t("wikilink.missing", "Page not found"))}">${safeLabel}</span>`;
      }
    } else {
      // No "#" in name, or whole name resolved as page - use original logic
      const resolved = resolvedWhole;
      const safeName = esc(name);
      const safeLabel = esc(label);
      if (resolved.found) {
        const safeHref = esc(safeUrl(resolved.path));
        const rawPath = resolved.path.startsWith("#") ? resolved.path.slice(1) : resolved.path;
        const decodedPath = decodeURIComponent(rawPath);
        return `<a href="${safeHref}" data-p="${esc(decodedPath)}">${safeLabel}</a>`;
      } else {
        return `<span class="wikilink-missing" title="${esc(t("wikilink.missing", "Page not found"))}">${safeLabel}</span>`;
      }
    }
  },
};

const mdParser =
  typeof marked !== "undefined"
    ? new marked.Marked({
        gfm: true,
        extensions: [wikiLinkExt],
        renderer: {
          html({ text, block }) {
            return block ? `<p>${esc(text.trim())}</p>\n` : esc(text);
          },
          heading({ tokens, depth }) {
            const html = this.parser.parseInline(tokens);
            // Get plain text for slug: strip tags and decode HTML entities from esc()
            const plain = decodeHtmlEntities(stripTags(html));
            let slug = slugifyHeading(plain);
            // Handle duplicate slugs within this md() call
            if (slug) {
              const base = slug;
              const count = headingSlugCounts.get(base) || 0;
              if (count > 0) {
                slug = base + "-" + count;
              }
              headingSlugCounts.set(base, count + 1);
            }
            // Output heading with data-hid (escaped). Omit attribute if slug is empty.
            const hidAttr = slug ? ` data-hid="${esc(slug)}"` : "";
            return `<h${depth}${hidAttr}>${html}</h${depth}>`;
          },
          link({ href, title, tokens }) {
            // In-page anchor links: #anchor - no target="_blank", no rel, add data-anchor
            if (href.startsWith("#")) {
              let decoded;
              try {
                decoded = decodeURIComponent(href.slice(1));
              } catch (e) {
                decoded = href.slice(1);
              }
              const safeHref = esc(safeUrl(href));
              const safeAnchor = esc(decoded);
              return `<a href="${safeHref}" data-anchor="${safeAnchor}">${this.parser.parseInline(tokens)}</a>`;
            }
            // All other links: target="_blank" and rel="noopener"
            const t = title ? ` title="${esc(title)}"` : "";
            return `<a href="${esc(safeUrl(href))}"${t} target="_blank" rel="noopener">${this.parser.parseInline(tokens)}</a>`;
          },
          image({ href, title, text }) {
            const t = title ? ` title="${esc(title)}"` : "";
            // text is the raw, unescaped alt text (Obsidian-style size: ![Alt|WxH](url))
            const altText = text;
            const sizeMatch = altText.match(/^(.*?)\|(\d{1,4})(?:x(\d{1,4}))?\s*$/);
            if (sizeMatch) {
              const alt = sizeMatch[1].trim();
              const w = parseInt(sizeMatch[2], 10);
              const h = sizeMatch[3] ? parseInt(sizeMatch[3], 10) : null;
              // Validate: integers 1-4000
              if (w >= 1 && w <= 4000 && (!h || (h >= 1 && h <= 4000))) {
                let style = `width:${w}px;max-width:100%;height:auto`;
                if (h) {
                  style += `;aspect-ratio:${w} / ${h}`;
                }
                const widthAttr = ` width="${w}"`;
                const heightAttr = h ? ` height="${h}"` : "";
                return `<img alt="${esc(alt)}" src="${esc(safeUrl(href))}"${t}${widthAttr}${heightAttr} style="${style}">`;
              }
            }
            // No valid size pattern - render normally
            return `<img alt="${esc(altText)}" src="${esc(safeUrl(href))}"${t}>`;
          },
        },
      })
    : null;
function md(src) {
  src = String(src).replace(/\r/g, "");
  // Reset heading slug counters for each md() call
  headingSlugCounts = new Map();
  // If the library failed to load, show the text as-is instead of breaking the page.
  if (!mdParser) return `<pre>${esc(src)}</pre>`;
  return mdParser.parse(src);
}
// ---- end Markdown ----

// ---- Login / account ----
function showLogin() {
  $("app").hidden = true;
  $("login").hidden = false;
  $("pw").focus();
}
function showApp() {
  $("login").hidden = true;
  $("app").hidden = false;
  registerEditorFileEvents();
  registerAssetClickHandlers();
  init();
}
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("POST", "/api/login", { password: $("pw").value });
    $("pw").value = "";
    $("loginErr").textContent = "";
    showApp();
  } catch (err) {
    $("loginErr").textContent = err.message;
  }
});
$("logout").onclick = async () => {
  await api("POST", "/api/logout", {}).catch(() => {});
  showLogin();
};
$("downloadBackup").onclick = async () => {
  const previousStatus = $("status").textContent;
  setStatus(t("status.preparingBackup", "Preparing backup..."));
  try {
    const res = await busyFetch("/api/export", { credentials: "include" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const message = data.error || "Export failed (status " + res.status + ")";
      await uiAlert(message);
      return;
    }
    const blob = await res.blob();
    const day = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mdwiki-${day}.tar.gz`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (e) {
    await uiAlert("Export failed: " + e.message);
  } finally {
    // Restore status only if it still says "Preparing backup..."
    const preparingText = t("status.preparingBackup", "Preparing backup...");
    if ($("status").textContent === preparingText) {
      setStatus(previousStatus);
    }
    $("acctMenu").hidden = true;
  }
};

// ---- Export current page ----
// "Extract dossier (ZIP)": download the page markdown plus the files it uses,
// built by the server (GET /api/export-page?path=<page path>).
$("exportMd").onclick = async () => {
  if (!sel) return;
  const previousStatus = $("status").textContent;
  setStatus(t("status.preparingExport", "Preparing export..."));
  try {
    const res = await busyFetch("/api/export-page?path=" + encodeURIComponent(sel), { credentials: "include" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const message = data.error || "Export failed (status " + res.status + ")";
      await uiAlert(message);
      return;
    }
    const blob = await res.blob();
    // Prefer the server's Content-Disposition filename; fall back to <page name>.zip.
    const cd = res.headers.get("content-disposition") || "";
    const star = cd.match(/filename\*=UTF-8''([^;]+)/i);
    const plain = cd.match(/filename="([^"]+)"/i);
    let name = star ? decodeURIComponent(star[1]) : plain ? plain[1] : null;
    if (!name) name = sel.replace(/\.md$/i, "") + ".zip";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (e) {
    await uiAlert("Export failed: " + e.message);
  } finally {
    const preparingText = t("status.preparingExport", "Preparing export...");
    if ($("status").textContent === preparingText) setStatus(previousStatus);
  }
};

// "Print dossier (PDF)": let the browser's print dialog save the page as a PDF.
// The @media print rules in style.css hide the chrome and force a light look.
$("exportPdf").onclick = () => {
  if (!sel) return;
  const pageName = sel.replace(/\.md$/i, "");
  $("printTitle").textContent = pageName;
  const prevTitle = document.title;
  document.title = pageName;
  const afterPrint = () => {
    document.title = prevTitle;
    $("printTitle").textContent = "";
    window.removeEventListener("afterprint", afterPrint);
  };
  window.addEventListener("afterprint", afterPrint, { once: true });
  window.print();
};
$("acctBtn").onclick = (e) => {
  e.stopPropagation();
  $("pinsMenu").hidden = true;
  $("acctMenu").hidden = !$("acctMenu").hidden;
};
document.addEventListener("click", () => {
  $("acctMenu").hidden = true;
});
// Store for original texts to restore when leaving empire
const originalTexts = new Map();
let staticTranslated = false;
function applyTheme(theme) {
  const isEmpire = theme === "empire";
  // Set the theme FIRST: t() below only returns Empire texts when data-theme is already "empire"
  // (before 2026-12-20 the static texts only switched after a reload).
  document.documentElement.dataset.theme = theme;
  // Favicon: the Grimoire book everywhere, the Imperial emblem in the Empire theme
  const fav = document.getElementById("favicon");
  if (fav) fav.href = isEmpire ? "img/favicon.svg" : "img/grimoire-favicon.svg";

  if (!isEmpire && staticTranslated) {
    // Leaving empire: restore original texts
    for (const [el, data] of originalTexts) {
      if (data.attr === "textContent") {
        el.textContent = data.value;
      } else if (data.attr === "placeholder") {
        el.placeholder = data.value;
      } else if (data.attr === "title") {
        el.title = data.value;
      }
    }
    originalTexts.clear();
    staticTranslated = false;
  } else if (isEmpire && !staticTranslated) {
    // Entering empire: store originals and apply translations
    document.querySelectorAll("[data-t]").forEach((el) => {
      const key = el.dataset.t;
      if (key) {
        if (el.tagName === "INPUT" && el.hasAttribute("placeholder")) {
          originalTexts.set(el, { attr: "placeholder", value: el.placeholder });
          el.placeholder = t(key, el.placeholder);
        } else if (el.hasAttribute("title")) {
          originalTexts.set(el, { attr: "title", value: el.title });
          el.title = t(key, el.title);
        } else {
          originalTexts.set(el, { attr: "textContent", value: el.textContent });
          el.textContent = t(key, el.textContent);
        }
      }
    });
    staticTranslated = true;
  }

  store.set("theme", theme);
  $("themeToggle").textContent =
    theme === "empire" ? "Leave the Empire" : theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  // Re-render dynamic UI parts that use t() only when app is visible
  // (avoids TDZ errors during initial load before chain/all/ctxFolder are defined)
  if (!$("app").hidden) {
    renderNav();
    renderDetails();
    renderActions();
    renderCrumbs();
  }
}
$("themeToggle").onclick = () =>
  applyTheme(
    document.documentElement.dataset.theme === "dark" ? "light" : "dark",
  );
applyTheme(document.documentElement.dataset.theme || "dark");

// ---- Tree data ----
function buildIndex(nodes, depth, parent) {
  for (const n of nodes) {
    n.depth = depth;
    n.parent = parent;
    n.kind =
      n.type === "page"
        ? "page"
        : depth === 1
          ? "shelf"
          : depth === 2
            ? "book"
            : "chapter";
    index.set(n.path, n);
    if (n.children) buildIndex(n.children, depth + 1, n.path);
  }
}
async function refresh() {
  tree = await api("GET", "/api/tree");
  index = new Map();
  buildIndex(tree, 1, "");
}
const chain = (p) => {
  const o = [];
  let n = index.get(p);
  while (n) {
    o.unshift(n);
    n = index.get(n.parent);
  }
  return o;
};
const all = () => [...index.values()];

// ---- Navigation / views ----
async function leaveEditor() {
  if (!editing) return true;
  if (dirty && !await uiConfirm(t("confirm.discard", "Discard unsaved changes?"))) return false;
  editing = false;
  dirty = false;
  cancelAutosave();
  // Clean up CM6 editor if active
  if (cmEditor) {
    cmEditor.view.destroy();
    cmEditor = null;
  }
  // Ensure textarea is visible for next edit
  $("cmHost").hidden = true;
  $("editor").hidden = false;
  $("editorWrap").hidden = true;
  $("view").hidden = false;
  return true;
}
// opts.noHistory: do not remember the current location for the back button
// (used by the back button itself and on start-up).
async function go(path, anchor, opts = {}) {
  if (!(await leaveEditor())) return;
  $("search").value = "";
  const n = index.get(path);
  if (!opts.noHistory && (path || "") !== sel && navStack[navStack.length - 1] !== sel) {
    navStack.push(sel);
    if (navStack.length > NAV_MAX) navStack.shift();
  }
  try {
    if (!n) return showHome();
    // Expand the tree to the target BEFORE rendering so the nav is correct on first paint
    ensurePathExpanded(path);
    if (n.type === "page") {
      // If anchor is set and we're already on this page, just scroll
      if (anchor && path === sel) {
        await showPage(n); // ensure page is rendered (though it should already be)
        const root = $("view").querySelector(".md-body");
        if (root) {
          scrollToAnchor(root, anchor);
        }
        return;
      }
      await showPage(n);
      if (anchor) {
        const root = $("view").querySelector(".md-body");
        if (root) {
          scrollToAnchor(root, anchor);
        }
      }
    } else {
      showFolder(n);
    }
  } catch (e) {
    uiAlert(e.message);
  }
}
const setView = (html) => {
  $("view").innerHTML = html;
  // The back button and the "Last used" box are only shown by the views that need them
  $("viewBar").hidden = true;
  $("recentBox").hidden = true;
  $("content").scrollTop = 0;
};
const sub = (n, withPath) => {
  if (n.type === "page") return esc(n.parent.replace(/\//g, " › "));
  const f = n.children.filter((c) => c.type === "folder").length,
    p = n.children.length - f;
  const bits = [];
  if (f) bits.push(f + (f === 1 ? " folder" : " folders"));
  if (p) bits.push(p + (p === 1 ? " page" : " pages"));
  return esc(
    (withPath && n.parent ? n.parent.replace(/\//g, " › ") + " · " : "") +
      (bits.join(", ") || "empty"),
  );
};
const cards = (nodes, withPath) =>
  '<div class="cards">' +
  nodes
    .map(
      (n) =>
        `<div class="card t-${n.kind}" data-p="${esc(n.path)}"><h3>${ico(n.kind)}<span>${esc(n.name)}</span></h3><div class="muted">${sub(n, withPath)}</div></div>`,
    )
    .join("") +
  "</div>";
const title = (kind, text) =>
  `<h1 class="vh">${ico(kind)}<span>${esc(text)}</span></h1>`;

function showHome() {
  sel = "";
  const top = tree;
  setView(
    title("shelf", "Grimoire") +
      (top.length
        ? cards(top)
        : `<p class="muted">${esc(t("empty.nothingHere", 'Nothing here yet. Use “New shelf” on the right to start.'))}</p>`),
  );
  renderRecentBox();
  chrome();
}
// ---- Last used (home screen only) ----
// Remember a page as last used. Stored per browser in localStorage ("recentPages").
function rememberRecent(path) {
  recentPages = [path, ...recentPages.filter((p) => p !== path)].slice(0, RECENT_MAX);
  store.setJson("recentPages", recentPages);
}
// Pages that still exist, newest first (deleted/moved pages are skipped).
function recentExisting() {
  return recentPages.filter((p) => {
    const n = index.get(p);
    return n && n.type === "page";
  });
}
// Own box (#recentBox) below the shelves box on the home screen. Stays hidden if nothing was opened yet.
function renderRecentBox() {
  const list = recentExisting();
  $("recentBox").hidden = !list.length;
  if (!list.length) return;
  $("recentBox").innerHTML =
    `<h2 class="vh">${ico("page")}<span>${esc(t("recent.title", "Last used"))}</span></h2><div class="recent-list">` +
    list
      .map((p) => {
        const n = index.get(p);
        return `<a class="recent-item t-page" href="#${esc(encodeURIComponent(p))}" data-p="${esc(p)}">${ico("page")}<span class="recent-name">${esc(n.name)}</span><span class="muted recent-path">${esc(n.parent.replace(/\//g, " › "))}</span></a>`;
      })
      .join("") +
    "</div>";
}
// Update stored paths after a rename/move (a folder rename also moves everything inside).
function remapPath(p, from, to) {
  if (p === from) return to;
  if (p.startsWith(from + "/")) return to + p.slice(from.length);
  return p;
}
function showList(kind) {
  const d = { shelves: 1, books: 2, chapters: 3 }[kind],
    k = { shelves: "shelf", books: "book", chapters: "chapter" }[kind];
  const label = levelName(k, true),
    nodes = all().filter((n) => n.type === "folder" && n.depth === d);
  sel = "";
  const emptyKey = k === "shelf" ? "empty.noShelves" : `empty.no${label}`;
  const emptyDefault = k === "shelf" ? "No shelves yet." : `No ${label} yet.`;
  setView(
    title(k, label) +
      (nodes.length
        ? cards(nodes, true)
        : `<p class="muted">${esc(t(emptyKey, emptyDefault))}</p>`),
  );
  chrome(label);
}
function showFolder(n) {
  sel = n.path;
  setView(
    title(n.kind, n.name) +
      (n.children.length
        ? cards(n.children)
        : `<p class="muted">${esc(t("empty.folder", 'Empty. Use the actions on the right to add something.'))}</p>`),
  );
  chrome();
}
async function showPage(n) {
  const d = await api("GET", "/api/page?path=" + encodeURIComponent(n.path));
  pageContent = d.content;
  sel = n.path;
  rememberRecent(n.path);
  renderPageView();
  chrome();
}
function renderPageView() {
  setView(
    pageContent.trim()
      ? `<div class="md-body">${md(pageContent)}</div>`
      : `<p class="muted">${esc(t("empty.page", 'This page is empty. Click “Edit” to write.'))}</p>`,
  );
  // Back button: in the empty area above the page box, top left (hidden while editing, see style.css)
  const backText = t("act.back", "Back");
  $("backBtn").title = backText;
  $("backBtn").setAttribute("aria-label", backText);
  $("viewBar").hidden = false;
}
// Back button (top left of a page): go to the previous wiki location if there is one,
// otherwise one level up (the chapter/book/shelf of the page, or home).
function goBack() {
  while (navStack.length) {
    const prev = navStack.pop();
    if (prev !== sel && (prev === "" || index.has(prev))) return go(prev, undefined, { noHistory: true });
  }
  const n = index.get(sel);
  return go(n ? n.parent : "", undefined, { noHistory: true });
}

// ---- Assets view (upload images without a page) ----
async function showAssets() {
  sel = "";
  try {
    const data = await api("GET", "/api/assets");
    renderAssets(data.files || []);
  } catch (e) {
    uiAlert(e.message);
  }
  chrome(t("assets.title", "Assets"));
}

function renderAssets(files) {
  const titleHtml = `<h1 class="vh">${ico("page")}<span>${esc(t("assets.title", "Assets"))}</span></h1>`;
  const emptyText = t("assets.empty", "No assets yet. Drop images here.");
  const gridHtml = files.length
    ? '<div class="assets-grid" id="assetsGrid">' +
      files
        .map((f) => {
          const isPdf = f.name.toLowerCase().endsWith(".pdf");
          const thumb = isPdf
            ? '<div class="asset-pdf" aria-label="PDF">PDF</div>'
            : `<img class="asset-thumb" src="${esc(f.url)}" alt="${esc(f.name)}" loading="lazy">`;
          return (
            `<div class="asset-card" data-url="${esc(f.url)}">` +
            thumb +
            `<div class="asset-name">${esc(f.name)}</div>` +
            `<button class="asset-copy" data-markdown="${esc(f.markdown)}">${t(
              "assets.copy",
              "Copy Markdown link"
            )}</button>` +
            `<button class="asset-delete danger" data-name="${esc(f.name)}">${t(
              "assets.delete",
              "Delete"
            )}</button>` +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    : `<p class="muted">${esc(emptyText)}</p>`;
  setView(titleHtml + `<div class="assets-drop" id="assetsDrop">${gridHtml}</div>`);
  registerAssetDropEvents($("assetsDrop"));
}

let assetDragCount = 0;
function assetHasFiles(e) {
  return e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes("Files");
}
function assetHighlight(on) {
  const area = $("assetsDrop");
  if (area) area.classList.toggle("dragover", !!on);
}

// Click delegation for the assets view: copy Markdown link / open preview
function registerAssetClickHandlers() {
  if (window.__assetClickHandlersRegistered) return;
  window.__assetClickHandlersRegistered = true;

  $("view").addEventListener("click", async (e) => {
    const del = e.target.closest(".asset-delete");
    if (del) {
      e.preventDefault();
      const name = del.dataset.name || "";
      const msg = t("assets.confirmDelete", "Delete {name}? Pages that use it will show a broken image. This cannot be undone.")
        .replace("{name}", name);
      if (!await uiConfirm(msg, { danger: true })) return;
      try {
        await api("DELETE", "/api/asset?name=" + encodeURIComponent(name));
        const data = await api("GET", "/api/assets");
        renderAssets(data.files || []);
      } catch (err) {
        await uiAlert(err.message);
      }
      return;
    }
    const copy = e.target.closest(".asset-copy");
    if (copy) {
      e.preventDefault();
      const copiedText = t("assets.copied", "Copied");
      const md = copy.dataset.markdown || "";
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(md);
        } else {
          // Plain http (e.g. http://<LAN-IP>:3100): the Clipboard API is blocked,
          // so fall back to a hidden textarea + document.execCommand("copy").
          const ta = document.createElement("textarea");
          ta.value = md;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          ta.style.left = "0";
          ta.style.top = "0";
          document.body.appendChild(ta);
          ta.select();
          try {
            ta.setSelectionRange(0, ta.value.length);
          } catch (err) {}
          if (!document.execCommand("copy")) throw new Error("Copy failed");
          ta.remove();
        }
        const prev = $("status").textContent;
        setStatus(copiedText);
        setTimeout(() => {
          if ($("status").textContent === copiedText) setStatus(prev || "");
        }, 1200);
      } catch (err) {
        await uiAlert("Copying to clipboard failed");
      }
      return;
    }
    const card = e.target.closest(".asset-card");
    if (card && !e.target.closest(".asset-copy") && !e.target.closest(".asset-delete")) {
      const thumb = card.querySelector(".asset-thumb");
      if (thumb) openAssetPreview(thumb.src, thumb.alt);
      else {
        const url = card.dataset.url;
        if (url) window.open(url, "_blank");
      }
    }
  });

  // Drag & drop on #view while the Assets view is shown: a file dropped next to
  // the drop area is uploaded and never opens in the browser tab.
  $("view").addEventListener("dragenter", (e) => {
    if (!$("assetsDrop") || !assetHasFiles(e)) return;
    e.preventDefault();
    assetDragCount++;
    assetHighlight(true);
  });
  $("view").addEventListener("dragover", (e) => {
    if (!$("assetsDrop") || !assetHasFiles(e)) return;
    e.preventDefault();
  });
  $("view").addEventListener("dragleave", (e) => {
    if (!$("assetsDrop") || !assetHasFiles(e)) return;
    assetDragCount = Math.max(0, assetDragCount - 1);
    assetHighlight(assetDragCount > 0);
  });
  $("view").addEventListener("drop", async (e) => {
    if (!$("assetsDrop") || !assetHasFiles(e)) return;
    e.preventDefault();
    assetDragCount = 0;
    assetHighlight(false);
    if (e.target.closest(".assets-drop")) return; // the drop area handles it
    const files = e.dataTransfer ? e.dataTransfer.files : null;
    if (!files || !files.length) return;
    try {
      await uploadFiles(Array.from(files));
      const data = await api("GET", "/api/assets");
      renderAssets(data.files || []);
    } catch (err) {
      await uiAlert(err.message);
    }
  });
}

let assetPreviewOverlay = null;
function openAssetPreview(src, name) {
  if (!assetPreviewOverlay) {
    assetPreviewOverlay = document.createElement("div");
    assetPreviewOverlay.id = "assetPreview";
    assetPreviewOverlay.innerHTML =
      '<div class="asset-preview-back">' +
      '<button class="asset-preview-close">&#215;</button>' +
      '<img class="asset-preview-img" src="" alt="">' +
      '<p class="asset-preview-name"></p>' +
      "</div>";
    document.body.appendChild(assetPreviewOverlay);
    assetPreviewOverlay.querySelector(".asset-preview-close").onclick = closeAssetPreview;
    assetPreviewOverlay.querySelector(".asset-preview-back").onclick = (ev) => {
      const back = assetPreviewOverlay.querySelector(".asset-preview-back");
      if (ev.target === back) closeAssetPreview();
    };
  }
  assetPreviewOverlay.querySelector(".asset-preview-img").src = src;
  assetPreviewOverlay.querySelector(".asset-preview-name").textContent = name;
  assetPreviewOverlay.hidden = false;
}
function closeAssetPreview() {
  if (assetPreviewOverlay) assetPreviewOverlay.hidden = true;
}

function registerAssetDropEvents(area) {
  if (!area) return;
  area.addEventListener("dragenter", (e) => {
    if (!assetHasFiles(e)) return;
    e.preventDefault();
    assetDragCount++;
    assetHighlight(true);
  });
  area.addEventListener("dragover", (e) => {
    if (!assetHasFiles(e)) return;
    e.preventDefault();
  });
  area.addEventListener("dragleave", (e) => {
    if (!assetHasFiles(e)) return;
    assetDragCount = Math.max(0, assetDragCount - 1);
    assetHighlight(assetDragCount > 0);
  });
  area.addEventListener("drop", async (e) => {
    e.preventDefault();
    assetDragCount = 0;
    assetHighlight(false);
    const files = e.dataTransfer ? e.dataTransfer.files : null;
    if (!files || !files.length) return;
    try {
      await uploadFiles(Array.from(files));
      const data = await api("GET", "/api/assets");
      renderAssets(data.files || []);
    } catch (err) {
      await uiAlert(err.message);
    }
  });
}

// ---- Chrome: breadcrumbs, side navigation, details, actions ----
function chrome(listLabel) {
  renderCrumbs(listLabel);
  renderNav();
  renderDetails();
  renderActions();
  try {
    history.replaceState(
      null,
      "",
      sel ? "#" + encodeURIComponent(sel) : location.pathname,
    );
  } catch (e) {}
}
function renderCrumbs(label) {
  const parts = [`<a data-p="">${esc(t("crumbs.home", "Home"))}</a>`];
  for (const n of chain(sel))
    parts.push(
      `<a class="t-${n.kind}" data-p="${esc(n.path)}">${ico(n.kind)}${esc(n.name)}</a>`,
    );
  if (label) parts.push(`<a>${esc(label)}</a>`);
  $("crumbs").innerHTML = parts.join('<span class="sep">›</span>');
}

function isCollapsed(path) {
  return collapsedFolders.includes(path);
}

function toggleCollapsed(path) {
  if (isCollapsed(path)) {
    collapsedFolders = collapsedFolders.filter((p) => p !== path);
  } else {
    collapsedFolders.push(path);
  }
  store.setJson("collapsedFolders", collapsedFolders);
  renderNav();
}

function ensurePathExpanded(path) {
  let n = index.get(path);
  if (!n) return;
  let changed = false;
  while (n && n.parent) {
    if (isCollapsed(n.parent)) {
      collapsedFolders = collapsedFolders.filter((p) => p !== n.parent);
      changed = true;
    }
    const pn = index.get(n.parent);
    if (!pn) break;
    n = pn;
  }
  if (changed) {
    store.setJson("collapsedFolders", collapsedFolders);
  }
}

const nodeHtml = (n) => {
  const active = n.path === sel ? " active" : "";
  const hasChildren = n.type === "folder" && n.children.length > 0;
  const collapsed = hasChildren && isCollapsed(n.path);
  const toggleBtn = hasChildren
    ? `<button class="toggle" data-toggle="${esc(n.path)}" aria-label="${collapsed ? "Expand" : "Collapse"}"><svg><use href="#i-chevron"/></svg></button>`
    : `<span class="toggle-placeholder"></span>`;
  const childrenHtml = hasChildren
    ? `<div class="children${collapsed ? " collapsed" : ""}">${n.children.map(nodeHtml).join("")}</div>`
    : "";
  return (
    `<div class="node t-${n.kind}${active}" data-p="${esc(n.path)}">${toggleBtn}${ico(n.kind)}<span>${esc(n.name)}</span></div>` +
    childrenHtml
  );
};

function renderNav() {
  const ch = chain(sel);
  const root =
    ch.find((x) => x.type === "folder" && x.depth === 2) ||
    ch.find((x) => x.type === "folder" && x.depth === 1) ||
    null;
  document.querySelector("#navSide .side-title").textContent = root
    ? root.name
    : t("side.nav", "Shelves");
  $("tree").innerHTML = root
    ? root.children.map(nodeHtml).join("") || '<p class="muted">Empty</p>'
    : tree
        .map(
          (n) =>
            `<div class="node t-${n.kind}" data-p="${esc(n.path)}">${ico(n.kind)}<span>${esc(n.name)}</span></div>`,
        )
        .join("");
}
function renderDetails() {
  const n = index.get(sel),
    cnt = (k) => all().filter((x) => x.kind === k).length;
  if (!n) {
    $("details").innerHTML =
      `${t("level.shelf.plural", "Shelves")}: ${cnt("shelf")}<br>${t("level.book.plural", "Books")}: ${cnt("book")}<br>${t("level.chapter.plural", "Chapters")}: ${cnt("chapter")}<br>${t("level.page.plural", "Pages")}: ${cnt("page")}`;
    return;
  }
  let h = `${t("details.type", "Type")}: ${esc(levelName(n.kind))}<br>${t("details.name", "Name")}: ${esc(n.name)}<br>${t("details.path", "Path")}: ${esc(n.path)}`;
  if (n.type === "page") {
    const w = (pageContent.trim().match(/\S+/g) || []).length;
    h += `<br>${t("details.words", "Words")}: ${w}`;
  } else h += `<br>${t("details.contains", "Contains")}: ${sub(n)}`;
  $("details").innerHTML = h;
}
const ctxFolder = () => {
  const n = index.get(sel);
  return !n ? null : n.type === "folder" ? n : index.get(n.parent) || null;
};
function renderActions() {
  const n = index.get(sel),
    ctx = ctxFolder(),
    d = ctx ? ctx.depth : 0;
  const canEdit = !!(n && n.type === "page") && !editing;
  $("edit").disabled = !canEdit;
  $("exportMd").disabled = !canEdit;
  $("exportPdf").disabled = !canEdit;
  $("rename").disabled = $("delete").disabled = !n;
  // Pin / Unpin the current page, chapter, book or shelf
  $("pin").disabled = !n;
  $("pin").querySelector("span").textContent = n && pins.includes(n.path) ? t("act.unpin", "Unpin") : t("act.pin", "Pin");
  const kinds = ["shelf", "book", "chapter"];
  const kind = kinds[Math.min(d, kinds.length - 1)];
  // Store kind in data attribute to avoid reading textContent
  $("newFolder").dataset.kind = kind;
  // Always use levelName for the label (empire theme shows New Sector / New Archive / New Division)
  $("newFolder").querySelector("span").textContent = `New ${levelName(kind)}`;
}
$("backBtn").onclick = () => goBack();
for (const id of ["view", "crumbs", "tree", "recentBox"])
  $(id).addEventListener("click", (e) => {
    // Handle anchor links: <a data-anchor> - scroll within .md-body, no navigation
    const anchorLink = e.target.closest("a[data-anchor]");
    if (anchorLink) {
      e.preventDefault();
      const root = anchorLink.closest(".md-body");
      if (root) {
        scrollToAnchor(root, anchorLink.dataset.anchor);
      }
      return;
    }
    // Handle wiki links with anchor: <a data-p data-a> - navigate to page then scroll to heading
    const wikiAnchorLink = e.target.closest("a[data-p][data-a]");
    if (wikiAnchorLink) {
      e.preventDefault();
      go(wikiAnchorLink.dataset.p, wikiAnchorLink.dataset.a);
      return;
    }
    // Handle toggle button clicks (expand/collapse folders)
    const toggleBtn = e.target.closest("[data-toggle]");
    if (toggleBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleCollapsed(toggleBtn.dataset.toggle);
      return;
    }
    // Handle navigation clicks on <a data-p> (wiki links, breadcrumbs, tree nodes, search results)
    const a = e.target.closest("a[data-p]");
    if (a) {
      e.preventDefault();
      go(a.dataset.p);
      return;
    }
    // Handle navigation clicks on other [data-p] elements (cards, etc.)
    const c = e.target.closest("[data-p]");
    if (c) go(c.dataset.p);
  });
// Preview area: prevent navigation on wiki links so unsaved edits are not lost
// Also handle anchor links: scroll inside preview, no navigation
$("preview").addEventListener("click", (e) => {
  const anchorLink = e.target.closest("a[data-anchor]");
  if (anchorLink) {
    e.preventDefault();
    const root = $("preview");
    if (root) {
      scrollToAnchor(root, anchorLink.dataset.anchor);
    }
    return;
  }
  const a = e.target.closest("a[data-p]");
  if (a) e.preventDefault();
});
$("logo").onclick = (e) => {
  e.preventDefault();
  go("");
};
for (const b of document.querySelectorAll("#topnav button"))
  b.onclick = async () => {
    if (await leaveEditor()) {
      $("search").value = "";
      if (b.dataset.view === "assets") showAssets();
      else showList(b.dataset.view);
    }
  };

// ---- Actions ----
$("newPage").onclick = async () => {
  const ctx = ctxFolder();
  const promptKey = ctx ? "prompt.newPage" : "prompt.newPage.root";
  const promptTpl = t(promptKey, "Name of the new page" + (ctx ? ` (in ${ctx.path})` : "") + ":");
  const promptMsg = promptTpl.replace("{ctx}", ctx ? ctx.path : "");
  let name = await uiPrompt(promptMsg);
  if (!name) return;
  if (!(await leaveEditor())) return;
  name = name.replace(/\.md$/i, "");
  const p = (ctx ? ctx.path + "/" : "") + name + ".md";
  try {
    await api("PUT", "/api/page", { path: p, content: "# " + name + "\n\n" });
    await refresh();
    await go(p);
    openEditor();
  } catch (e) {
    uiAlert(e.message);
  }
};
$("newFolder").onclick = async () => {
  const ctx = ctxFolder(),
    kind = $("newFolder").dataset.kind || "chapter",
    what = levelName(kind);
  const promptKey = ctx ? "prompt.newFolder" : "prompt.newFolder.root";
  const promptTpl = t(promptKey, `Name of the new ${what}` + (ctx ? ` (in ${ctx.path})` : "") + ":");
  const promptMsg = promptTpl.replace("{what}", what).replace("{ctx}", ctx ? ctx.path : "");
  const name = await uiPrompt(promptMsg);
  if (!name) return;
  if (!(await leaveEditor())) return;
  const p = (ctx ? ctx.path + "/" : "") + name;
  try {
    await api("POST", "/api/folder", { path: p });
    await refresh();
    await go(p);
  } catch (e) {
    uiAlert(e.message);
  }
};
$("rename").onclick = async () => {
  const n = index.get(sel);
  if (!n) return;
  let to = await uiPrompt(t("prompt.rename", "New path (rename or move):"), n.path);
  if (!to || to === n.path) return;
  if (!(await leaveEditor())) return;
  if (n.type === "page" && !/\.md$/i.test(to)) to += ".md";
  try {
    await api("POST", "/api/rename", { from: n.path, to });
    // Keep "Last used" and the back history in step (the server updates the pins itself)
    recentPages = [...new Set(recentPages.map((p) => remapPath(p, n.path, to)))];
    store.setJson("recentPages", recentPages);
    navStack = navStack.map((p) => remapPath(p, n.path, to));
    await loadPins();
    await refresh();
    await go(to, undefined, { noHistory: true });
  } catch (e) {
    uiAlert(e.message);
  }
};
$("delete").onclick = async () => {
  const n = index.get(sel);
  if (!n) return;
  const folderSuffix = n.type === "folder" ? " (including everything inside)" : "";
  const msg = t("confirm.delete", "Really delete: " + n.path + folderSuffix + "?")
    .replace("{path}", n.path)
    .replace("{folderSuffix}", folderSuffix);
  if (!await uiConfirm(msg, { danger: true }))
    return;
  if (!(await leaveEditor())) return;
  try {
    await api("DELETE", "/api/item?path=" + encodeURIComponent(n.path));
    await loadPins(); // the server removed pins of the deleted item
    await refresh();
    await go(n.parent);
  } catch (e) {
    uiAlert(e.message);
  }
};

// ---- Editor ----
function setMode(m) {
  store.set("editMode", m);
  for (const b of document.querySelectorAll("#modeSwitch button"))
    b.classList.toggle("on", b.dataset.mode === m);
  $("preview").hidden = m !== "split";
  if (m === "split") $("preview").innerHTML = md(editorValue());
}
for (const b of document.querySelectorAll("#modeSwitch button"))
  b.onclick = () => setMode(b.dataset.mode);

async function openEditor() {
  const n = index.get(sel);
  if (!n || n.type !== "page") return;
  editing = true;
  dirty = false;
  $("view").hidden = true;
  $("editorWrap").hidden = false;
  setEditorDisabled(false);
  setEditorValue(pageContent);
  $("save").disabled = false;
  $("current").textContent = n.path;
  setStatus("");

  // Try to initialize CM6 editor
  const cmActive = await initCmEditor(pageContent, (val) => {
    dirty = true;
    setStatus(t("status.unsaved", "Unsaved"));
    scheduleAutosave();
    // pageContent must only change in save(), otherwise "Discard unsaved changes"
    // still shows the unsaved text. Keep dirty/status/preview updates only.
    if (!$("preview").hidden) {
      $("preview").innerHTML = md(val);
    }
  }, (name, view) => {
    if (name === "save") {
      save().catch((x) => uiAlert(x.message));
      return true;
    }
    // Handle Alt+B (bold), Alt+I (italic), Alt+L (link) for CM6
    if (name === "bold") {
      cmWrapSelection(view, "**", "**");
      return true;
    }
    if (name === "italic") {
      cmWrapSelection(view, "*", "*");
      return true;
    }
    if (name === "link") {
      cmInsertLink(view);
      return true;
    }
    return false;
  });

  if (!cmActive) {
    useTextareaFallback();
  }

  setMode(store.get("editMode") === "split" ? "split" : "md");
  updateAutosaveButton();
  if (autosaveEnabled) scheduleAutosave();
  renderActions();
  editorFocus();
}
$("edit").onclick = openEditor;
$("closeEdit").onclick = async () => {
  if (await leaveEditor()) {
    renderPageView();
    renderActions();
  }
};
$("autosaveToggle").onclick = () => toggleAutosave();
async function save(opts = {}) {
  if (!editing) return;
  const isAutosave = opts.autosave === true;
  if (isAutosave) {
    if (autosaveSaving || !dirty) return;
    autosaveSaving = true;
  }
  setStatus(t("status.saving", "Saving..."));
  try {
    await api("PUT", "/api/page", { path: sel, content: editorValue() });
    pageContent = editorValue();
    dirty = false;
    const time = new Date().toLocaleTimeString();
    if (isAutosave) {
      setStatus(t("status.saved", "Saved " + time).replace("{time}", time));
    } else {
      setStatus(t("status.saved", "Saved " + time).replace("{time}", time));
    }
    renderDetails();
  } catch (e) {
    if (isAutosave) {
      setStatus(t("status.autosaveFailed", "Autosave failed"));
      // page stays dirty, no retry loop
    } else {
      throw e;
    }
  } finally {
    if (isAutosave) {
      autosaveSaving = false;
    }
  }
}

// Autosave timer management
function scheduleAutosave() {
  if (!autosaveEnabled || !editing || !dirty || autosaveSaving) return;
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    save({ autosave: true }).catch(() => {}); // errors handled in save()
  }, 3000);
}

function cancelAutosave() {
  clearTimeout(autosaveTimer);
  autosaveTimer = null;
}

function updateAutosaveButton() {
  const btn = $("autosaveToggle");
  if (!btn) return;
  btn.textContent = autosaveEnabled ? "Autosave: on" : "Autosave: off";
  btn.classList.toggle("on", autosaveEnabled);
}

async function toggleAutosave() {
  autosaveEnabled = !autosaveEnabled;
  store.setJson("autosaveEnabled", autosaveEnabled);
  updateAutosaveButton();
  if (autosaveEnabled) {
    scheduleAutosave();
  } else {
    cancelAutosave();
  }
}
// The Save button saves AND closes the editor; Alt+S saves and stays in the editor.
$("save").onclick = async () => {
  try {
    await save();
  } catch (x) {
    return uiAlert(x.message);
  }
  if (!dirty && (await leaveEditor())) {
    renderPageView();
    renderActions();
  }
};

// Textarea fallback: live preview + keyboard shortcuts (Ctrl+B/I/K)
let raf = 0;
$("editor").addEventListener("input", () => {
  dirty = true;
  setStatus(t("status.unsaved", "Unsaved"));
  scheduleAutosave();
  if (!$("preview").hidden && !raf)
    raf = requestAnimationFrame(() => {
      raf = 0;
      $("preview").innerHTML = md(editorValue());
    });
});

// Textarea fallback: Alt+B (bold), Alt+I (italic), Alt+L (link). e.code = physical key, so it works on every keyboard layout.
// Alt alone only: AltGr (= Ctrl+Alt on Windows) must keep typing characters.
const altOnly = (e) => e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
$("editor").addEventListener("keydown", (e) => {
  if (!altOnly(e)) return;
  if (e.code === "KeyB") {
    e.preventDefault();
    wrapSelection("**", "**");
  } else if (e.code === "KeyI") {
    e.preventDefault();
    wrapSelection("*", "*");
  } else if (e.code === "KeyL") {
    e.preventDefault();
    insertLink();
  }
});

// Global Alt+S: save and stay in the editor. Guarded with defaultPrevented so CM6's Alt-s doesn't save twice.
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || !editing) return;
  if (altOnly(e) && e.code === "KeyS") {
    e.preventDefault();
    save().catch((x) => uiAlert(x.message));
  } else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyS") {
    // Ctrl+S is not a wiki shortcut any more; only stop the browser's "Save page as" dialog and point to Alt+S
    e.preventDefault();
    setStatus(t("status.useAltS", "Use Alt+S to save"));
  }
});

// ---- Image upload (paste / drag-and-drop) ----

// Allowed file extensions (must match server.js)
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf']);

// Generate a filename for pasted screenshots (name is "image.png" or empty)
function generatePasteName(ext) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `pasted-${yyyy}${mm}${dd}-${hh}${mi}${ss}${ext}`;
}

// Upload a list of File objects; returns an array of markdown lines (one per successful upload)
async function uploadFiles(files) {
  const markdownLines = [];
  const previousStatus = $('status').textContent;

  for (const file of files) {
    // Determine the name to send to the server first (generates name for pasted files with no name/ext)
    let name = file.name;
    if (!name || name === 'image.png' || name === 'blob') {
      name = generatePasteName('.png'); // default to .png for pasted screenshots
    }
    // Now check the extension of the FINAL name (after generation)
    const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')).toLowerCase() : '';
    if (!ALLOWED_EXTS.has(ext)) {
      await uiAlert(`File type "${ext || 'unknown'}" not allowed. Allowed: png, jpg, jpeg, gif, webp, svg, pdf`);
      continue;
    }

    setStatus(t("status.uploading", "Uploading..."));
    try {
      const res = await busyFetch('/api/upload?name=' + encodeURIComponent(name), {
        method: 'POST',
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed with status ' + res.status);
      if (data.markdown) markdownLines.push(data.markdown);
    } catch (err) {
      await uiAlert(err.message);
    }
  }

  // Restore status (if no other operation has changed it in the meantime)
  const uploadingText = t("status.uploading", "Uploading...");
  if ($('status').textContent === uploadingText) {
    setStatus(previousStatus || (dirty ? t("status.unsaved", "Unsaved") : ''));
  }

  return markdownLines;
}

// Insert markdown at the current cursor position in the active editor (CM6 or textarea)
// Marks the page as dirty and updates the live preview.
function insertMarkdownAtCursor(markdown) {
  if (cmEditor) {
    const { view } = cmEditor;
    const { state } = view;
    const head = state.selection.main.head;
    view.dispatch({
      changes: { from: head, to: head, insert: markdown + '\n' },
      selection: { anchor: head + markdown.length + 1, head: head + markdown.length + 1 },
      scrollIntoView: true,
      userEvent: 'input',
    });
    view.focus();
    // onUpdate callback in initCmEditor will mark dirty and update preview
  } else {
    const ta = $('editor');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const text = ta.value;
    ta.value = text.slice(0, start) + markdown + '\n' + text.slice(end);
    const newPos = start + markdown.length + 1;
    ta.selectionStart = ta.selectionEnd = newPos;
    ta.focus();
    // Trigger input event for live preview and dirty tracking
    ta.dispatchEvent(new Event('input'));
  }
}

// Handle paste event on the editor area
async function handleEditorPaste(e) {
  const files = e.clipboardData?.files;
  if (!files || !files.length) return; // normal text paste, let it through
  e.preventDefault();
  const lines = await uploadFiles(Array.from(files));
  for (const line of lines) insertMarkdownAtCursor(line);
}

// Handle drop event on the editor area
async function handleEditorDrop(e) {
  const files = e.dataTransfer?.files;
  if (!files || !files.length) return; // normal drop, let it through
  e.preventDefault();
  const lines = await uploadFiles(Array.from(files));
  for (const line of lines) insertMarkdownAtCursor(line);
}

// Handle dragover to allow dropping files
function handleEditorDragOver(e) {
  if (e.dataTransfer?.types?.includes('Files')) {
    e.preventDefault();
  }
}

// Register paste/drop/dragover listeners ONCE on the editor containers
// These work for both CM6 (on #cmHost) and textarea fallback (on #editor)
function registerEditorFileEvents() {
  if (window.__editorFileEventsRegistered) return;
  window.__editorFileEventsRegistered = true;

  // #cmHost exists from the start (hidden), #editor exists from the start
  const cmHost = $('cmHost');
  const editor = $('editor');

  // Use capture phase to catch events before CM6 might handle them
  cmHost.addEventListener('paste', handleEditorPaste, true);
  cmHost.addEventListener('drop', handleEditorDrop, true);
  cmHost.addEventListener('dragover', handleEditorDragOver, true);

  editor.addEventListener('paste', handleEditorPaste, true);
  editor.addEventListener('drop', handleEditorDrop, true);
  editor.addEventListener('dragover', handleEditorDragOver, true);
}

// Helper: wrap selected text in textarea with prefix/suffix
function wrapSelection(prefix, suffix) {
  const ta = $("editor");
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const text = ta.value;
  const selected = text.slice(start, end);
  ta.value = text.slice(0, start) + prefix + selected + suffix + text.slice(end);
  // Restore selection: if there was a selection, keep it selected (inner text);
  // if empty, put cursor between prefix and suffix
  if (selected) {
    ta.selectionStart = start + prefix.length;
    ta.selectionEnd = start + prefix.length + selected.length;
  } else {
    ta.selectionStart = ta.selectionEnd = start + prefix.length;
  }
  ta.focus();
  // Trigger input event for live preview
  ta.dispatchEvent(new Event("input"));
}

// Helper: insert link markup [text](url) and select "url" in textarea
function insertLink() {
  const ta = $("editor");
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const text = ta.value;
  const selected = text.slice(start, end);
  let insert, newStart, newEnd;
  if (selected) {
    // Wrap selected text: [selected](url) and select "url"
    insert = "[" + selected + "](url)";
    // "url" starts after "[selected](" which is 2 + selected.length + 1 = selected.length + 3
    newStart = start + 2 + selected.length + 1;
    newEnd = newStart + 3; // "url" is 3 chars
  } else {
    // Empty selection: [](url) and select "url"
    insert = "[](url)";
    // "url" starts after "[]( " which is 3 chars
    newStart = start + 3;
    newEnd = newStart + 3; // "url" is 3 chars
  }
  ta.value = text.slice(0, start) + insert + text.slice(end);
  ta.selectionStart = newStart;
  ta.selectionEnd = newEnd;
  ta.focus();
  ta.dispatchEvent(new Event("input"));
}
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});

// ---- Empire boot sequence ----
let empireBootRunning = false;
async function runEmpireBoot() {
  if (empireBootRunning) return;
  if (document.documentElement.dataset.theme === "empire") return;
  // Check prefers-reduced-motion
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  empireBootRunning = true;
  let skipped = false;
  const overlay = document.createElement("div");
  overlay.id = "empireBoot";
  overlay.innerHTML = '<div id="empireBootText"></div>';
  document.body.appendChild(overlay);
  const textEl = $("empireBootText");

  const lines = [
    { text: "Imperial protocols loading…", html: false },
    { text: "Verifying loyalty… ", html: false },
    { text: "<span class=\"ok\">OK</span>", html: true },
    { text: "Order will be maintained.", html: false },
  ];

  // Skip handlers - register at START so they work during typing
  const skip = () => {
    if (!empireBootRunning) return;
    skipped = true;
    empireBootRunning = false;
    finishBoot();
  };
  overlay.addEventListener("click", skip, { once: true });
  const keyHandler = (e) => {
    if (!empireBootRunning) return;
    skipped = true;
    empireBootRunning = false;
    finishBoot();
  };
  document.addEventListener("keydown", keyHandler, { once: true });

  function finishBoot() {
    overlay.removeEventListener("click", skip);
    document.removeEventListener("keydown", keyHandler);
    try {
      applyTheme("empire");
    } finally {
      overlay.classList.add("fade-out");
      setTimeout(() => overlay.remove(), 200);
      empireBootRunning = false;
    }
  }

  if (prefersReduced) {
    // Show all lines immediately
    textEl.innerHTML = lines.map(l => l.text).join("<br>");
    await new Promise((r) => setTimeout(r, 50));
    // Auto-finish after a brief pause
    await new Promise((r) => setTimeout(r, 300));
    finishBoot();
    return;
  }

  // Type character by character, ~1.5s total
  const totalChars = lines.reduce((sum, l) => sum + l.text.length, 0);
  const totalTime = 1500;
  const charDelay = totalTime / totalChars;
  for (const line of lines) {
    if (skipped) break;
    if (line.html) {
      textEl.innerHTML += line.text;
    } else {
      for (const ch of line.text) {
        if (skipped) break;
        textEl.innerHTML += esc(ch);
        await new Promise((r) => setTimeout(r, charDelay));
      }
    }
    if (skipped) break;
    textEl.innerHTML += "<br>";
  }

  // Auto-finish after typing completes
  if (!skipped) {
    await new Promise((r) => setTimeout(r, 300));
    finishBoot();
  }
}

// ---- Search ----
let st;
$("search").addEventListener("input", () => {
  clearTimeout(st);
  st = setTimeout(async () => {
    const q = $("search").value.trim();
    if (q.toLowerCase() === "for the empire") {
      $("search").value = "";
      await runEmpireBoot();
      return;
    }
    if (editing) {
      setStatus(t("status.closeEditorToSearch", "Close the editor to search"));
      return;
    }
    if (!q) return go(sel);
    const res = await api(
      "GET",
      "/api/search?q=" + encodeURIComponent(q),
    ).catch(() => []);
    setView(
      title("page", "Search: " + q) +
        (res.length
          ? '<div class="cards">' +
            res
              .map((r) => {
                const n = index.get(r.path);
                return `<div class="card t-page" data-p="${esc(r.path)}"><h3>${ico("page")}<span>${esc(n ? n.name : r.path)}</span></h3><div class="muted">${esc(r.path.replace(/\//g, " › "))}</div><div class="hit">${esc(r.snippet || "")}</div></div>`;
              })
              .join("") +
            "</div>"
          : `<p class="muted">${esc(t("search.nothingFound", "Nothing found"))}</p>`),
    );
    sel = "";
    renderCrumbs(t("nav.search", "Search"));
    renderNav();
    renderDetails();
    renderActions();
  }, 250);
});
$("search").addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("search").value = "";
    go(sel);
  }
});

// ---- Pins (button next to the search bar) ----
async function loadPins() {
  try {
    const d = await api("GET", "/api/pins");
    pins = Array.isArray(d.pins) ? d.pins : [];
  } catch (e) {
    pins = [];
  }
}
async function savePins(list) {
  const d = await api("PUT", "/api/pins", { pins: list });
  pins = d.pins;
}
function renderPinsMenu() {
  const list = pins.filter((p) => index.has(p));
  $("pinsMenu").innerHTML = list.length
    ? list
        .map((p) => {
          const n = index.get(p);
          const where = n.parent ? n.parent.replace(/\//g, " › ") : "";
          return `<a class="pin-item t-${n.kind}" href="#${esc(encodeURIComponent(p))}" data-p="${esc(p)}">${ico(n.kind)}<span class="pin-name">${esc(n.name)}</span><span class="muted pin-path">${esc(where)}</span></a>`;
        })
        .join("")
    : `<p class="muted pins-empty">${esc(t("pins.empty", "Nothing pinned yet. Use “Pin” on the right."))}</p>`;
}
$("pinsBtn").onclick = (e) => {
  e.stopPropagation();
  $("acctMenu").hidden = true;
  if ($("pinsMenu").hidden) renderPinsMenu();
  $("pinsMenu").hidden = !$("pinsMenu").hidden;
};
$("pinsMenu").addEventListener("click", (e) => {
  e.stopPropagation();
  const a = e.target.closest("a[data-p]");
  if (!a) return;
  e.preventDefault();
  $("pinsMenu").hidden = true;
  go(a.dataset.p);
});
document.addEventListener("click", () => {
  $("pinsMenu").hidden = true;
});
$("pin").onclick = async () => {
  const n = index.get(sel);
  if (!n) return;
  const next = pins.includes(n.path) ? pins.filter((p) => p !== n.path) : [...pins, n.path];
  try {
    await savePins(next);
  } catch (e) {
    uiAlert(e.message);
  }
  renderActions();
};

// ---- Quick search (Alt+K): jump to a page, chapter, book or shelf by name ----
// Ctrl+K is NOT used: the editor uses it for links.
let qsOpen = false;
function quickSearchResults(q) {
  q = q.trim().toLowerCase();
  if (!q) {
    // Empty input: show the last used pages
    return recentExisting().map((p) => index.get(p));
  }
  const words = q.split(/\s+/);
  const scored = [];
  for (const n of index.values()) {
    const name = n.name.toLowerCase();
    const path = n.path.toLowerCase();
    if (!words.every((w) => path.includes(w))) continue;
    // Name matches rank above path-only matches, a name that starts with the input ranks highest
    let score = 3;
    if (name.startsWith(q)) score = 0;
    else if (name.includes(q)) score = 1;
    else if (words.every((w) => name.includes(w))) score = 2;
    scored.push({ n, score });
  }
  scored.sort(
    (a, b) =>
      a.score - b.score ||
      (a.n.type === b.n.type ? 0 : a.n.type === "page" ? -1 : 1) ||
      a.n.name.localeCompare(b.n.name, "en"),
  );
  return scored.slice(0, 20).map((x) => x.n);
}
function openQuickSearch() {
  if (qsOpen) return;
  qsOpen = true;
  $("pinsMenu").hidden = true;
  $("acctMenu").hidden = true;
  const back = document.createElement("div");
  back.className = "modal-back qs-back";
  back.innerHTML =
    `<div class="modal qs" role="dialog" aria-modal="true">` +
    `<input class="modal-input qs-input" autocomplete="off" spellcheck="false" placeholder="${esc(t("qs.placeholder", "Jump to a page…"))}">` +
    `<div class="qs-list"></div>` +
    `<div class="muted qs-hint">${esc(t("qs.hint", "↑↓ select · Enter open · Esc close"))}</div>` +
    `</div>`;
  document.body.appendChild(back);
  const input = back.querySelector(".qs-input");
  const listEl = back.querySelector(".qs-list");
  let results = [];
  let active = 0;
  const draw = () => {
    results = quickSearchResults(input.value);
    if (active >= results.length) active = Math.max(0, results.length - 1);
    listEl.innerHTML = results.length
      ? results
          .map((n, i) => {
            const where = n.parent ? n.parent.replace(/\//g, " › ") : "";
            return `<div class="qs-item t-${n.kind}${i === active ? " active" : ""}" data-i="${i}">${ico(n.kind)}<span class="qs-name">${esc(n.name)}</span><span class="muted qs-path">${esc(where)}</span></div>`;
          })
          .join("")
      : input.value.trim()
        ? `<p class="muted qs-empty">${esc(t("qs.nothing", "No match"))}</p>`
        : "";
    const el = listEl.querySelector(".qs-item.active");
    if (el) el.scrollIntoView({ block: "nearest" });
  };
  const close = () => {
    if (!qsOpen) return;
    qsOpen = false;
    back.remove();
  };
  const open = (i) => {
    const n = results[i];
    close();
    if (n) go(n.path);
  };
  input.addEventListener("input", () => {
    active = 0;
    draw();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length) active = (active + 1) % results.length;
      draw();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) active = (active - 1 + results.length) % results.length;
      draw();
    } else if (e.key === "Enter") {
      e.preventDefault();
      open(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  listEl.addEventListener("mousedown", (e) => {
    const item = e.target.closest(".qs-item");
    if (!item) return;
    e.preventDefault(); // keep focus in the input
    open(Number(item.dataset.i));
  });
  back.addEventListener("mousedown", (e) => {
    if (e.target === back) close();
  });
  draw();
  input.focus();
}
document.addEventListener("keydown", (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.code !== "KeyK" && e.key.toLowerCase() !== "k") return;
  if ($("app").hidden || document.querySelector(".modal-back:not(.qs-back)")) return;
  e.preventDefault();
  openQuickSearch();
});

// ---- Start ----
async function init() {
  try {
    await refresh();
    await loadPins();
    await go(decodeURIComponent(location.hash.slice(1)), undefined, { noHistory: true });
  } catch (e) {
    /* login shown by api() on 401 */
  }
}
// Handle browser back/forward navigation
window.addEventListener("hashchange", () => {
  const path = decodeURIComponent(location.hash.slice(1));
  // Skip when the browser set the hash to the page we are already showing,
  // or when the hash matches what go()/chrome() just wrote via replaceState
  if (path === sel) return;
  if (location.hash === "#" + encodeURIComponent(sel)) return;
  go(path);
});
api("GET", "/api/session").then(showApp).catch(showLogin);

