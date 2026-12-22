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
const uiPrompt = (message, value) => uiDialog({ message, input: true, value, ok: t("dialog.ok"), cancel: t("dialog.cancel") });
const uiConfirm = (message, { danger = false } = {}) => uiDialog({ message, ok: danger ? t("dialog.delete") : t("dialog.ok"), cancel: t("dialog.cancel"), danger });
const uiAlert = (message) => uiDialog({ message, alertOnly: true, ok: t("dialog.ok") });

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
// ---- Texts ----
// EVERY visible text of the app is listed here with its English default. Themes can override any of them
// (theme file "texts"); a text a theme does not set falls back to this default. Use t("key") in the code,
// tf("key", {name: ...}) for texts with {placeholders}. test/texts.js checks that every key used exists here.
const DEFAULT_TEXT = {
  // App and login
  "logo.title": "Grimoire",
  "logo.home": "Home",
  "pw.placeholder": "Password",
  "login.submit": "Log in",
  "auth.denied": "Not logged in",
  "error.status": "Error {status}",
  // Top bar and account menu
  "search.placeholder": "Search…",
  "pins.title": "Pinned",
  "pins.empty": "Nothing pinned yet. Use “Pin” on the right.",
  "nav.shelves": "Shelves",
  "nav.books": "Books",
  "nav.chapters": "Chapters",
  "nav.tags": "Tags",
  "nav.graph": "Graph",
  "nav.assets": "Assets",
  "nav.search": "Search",
  "acct.title": "Account",
  "acct.themes": "Manage themes…",
  "acct.trash": "Trash…",
  "acct.settings": "Settings…",
  "acct.downloadBackup": "Download backup",
  "acct.logout": "Log out",
  // Levels
  "level.shelf": "Shelf",
  "level.book": "Book",
  "level.chapter": "Chapter",
  "level.page": "Page",
  "level.shelf.plural": "Shelves",
  "level.book.plural": "Books",
  "level.chapter.plural": "Chapters",
  "level.page.plural": "Pages",
  // Breadcrumbs, side panels, details
  "crumbs.home": "Home",
  "side.nav": "Shelves",
  "side.details": "Details",
  "side.actions": "Actions",
  "side.tags": "Tags",
  "side.backlinks": "Linked from",
  "side.resize": "Drag to resize, double-click to reset",
  "toc.title": "Contents",
  "details.type": "Type",
  "details.name": "Name",
  "details.path": "Path",
  "details.words": "Words",
  "details.contains": "Contains",
  "count.folder": "{n} folder",
  "count.folders": "{n} folders",
  "count.page": "{n} page",
  "count.pages": "{n} pages",
  "count.empty": "empty",
  "tree.empty": "Empty",
  "tree.expand": "Expand",
  "tree.collapse": "Collapse",
  "tree.moveTo": "Move to",
  "tree.topLevel": "Top level",
  // Actions
  "act.edit": "Edit",
  "act.newPage": "New page",
  "act.newFolder": "New {kind}",
  "act.rename": "Rename",
  "act.pin": "Pin",
  "act.unpin": "Unpin",
  "act.history": "Versions",
  "act.exportMd": "Export Markdown (ZIP)",
  "act.exportPdf": "Export PDF",
  "act.delete": "Delete",
  "act.back": "Back",
  // Views and empty states
  "view.noPage": "No page open",
  "empty.nothingHere": "Nothing here yet. Use “New shelf” on the right to start.",
  "empty.noShelves": "No shelves yet.",
  "empty.noBooks": "No books yet.",
  "empty.noChapters": "No chapters yet.",
  "empty.folder": "Empty. Use the actions on the right to add something.",
  "empty.page": "This page is empty. Click “Edit” to write.",
  "recent.title": "Last used",
  "tags.none": "No tags yet. Write “tags: homelab, docker” in the first line of a page.",
  "tags.pick": "Choose a tag to see its pages.",
  "search.title": "Search: {q}",
  "search.nothingFound": "Nothing found",
  "wikilink.missing": "Page not found",
  // Editor
  "editor.noPage": "No page open",
  "editor.modeMd": "Markdown",
  "editor.modeSplit": "Markdown + Preview",
  "editor.autosaveOn": "Autosave: on",
  "editor.autosaveOff": "Autosave: off",
  "editor.autosaveTitle": "Toggle autosave",
  "editor.save": "Save",
  "editor.saveTitle": "Save and close ({key} saves and stays in the editor)",
  "editor.saveTitleNoKey": "Save and close",
  "editor.close": "Close",
  // Status line
  "status.unsaved": "Unsaved",
  "status.saved": "Saved {time}",
  "status.saving": "Saving...",
  "status.autosaveFailed": "Autosave failed",
  "status.preparingBackup": "Preparing backup...",
  "status.preparingExport": "Preparing export...",
  "status.uploading": "Uploading...",
  "status.closeEditorToSearch": "Close the editor to search",
  "status.useAltS": "Use {key} to save",
  // Dialogs
  "dialog.ok": "OK",
  "dialog.cancel": "Cancel",
  "dialog.delete": "Delete",
  "confirm.delete": "Move to the trash: {path}{folderSuffix}?",
  "confirm.deleteFolderSuffix": " (including everything inside)",
  "confirm.discard": "Discard unsaved changes?",
  "prompt.newPage": "Name of the new page (in {ctx}):",
  "prompt.newPage.root": "Name of the new page:",
  "prompt.newFolder": "Name of the new {what} (in {ctx}):",
  "prompt.newFolder.root": "Name of the new {what}:",
  "prompt.renameTo": "New name:",
  // Quick search
  "qs.placeholder": "Jump to a page…",
  "qs.nothing": "No match",
  "qs.hint": "↑↓ select · Enter open · Esc close",
  // Assets, uploads, export
  "assets.title": "Assets",
  "assets.copy": "Copy Markdown link",
  "assets.delete": "Delete",
  "assets.confirmDelete": "Delete {name}? Pages that use it will show a broken image until you restore it from the trash.",
  "assets.copied": "Markdown link copied",
  "task.changed": "This page was changed somewhere else in the meantime. It has been reloaded, please tick the box again.",
  "fold.open": "Expand section",
  "fold.close": "Collapse section",
  "code.copy": "Copy code",
  "code.copied": "Code copied",
  "assets.copyFailed": "Copying to clipboard failed",
  "assets.confirmDeleteUnused": "Delete {name}? No page uses it. You can restore it from the trash.",
  "assets.empty": "No assets yet. Drop images here.",
  "assets.upload": "Upload",
  "assets.dropHint": "Drop images or PDFs anywhere here to upload them.",
  "assets.filterAll": "All",
  "assets.unused": "Not used",
  "assets.usedOne": "Used on {n} page",
  "assets.usedMany": "Used on {n} pages",
  "assets.usedIn": "Used on",
  "assets.unusedLong": "No page uses this file.",
  "assets.dimensions": "Dimensions",
  "assets.size": "Size",
  "assets.added": "Added",
  "assets.openFile": "Open in new tab",
  "assets.close": "Close",
  "upload.typeNotAllowed": "File type “{ext}” not allowed. Allowed: png, jpg, jpeg, gif, webp, svg, pdf",
  "upload.unknownType": "unknown",
  "upload.failed": "Upload failed (status {status})",
  "export.failed": "Export failed: {error}",
  "export.failedStatus": "Export failed (status {status})",
  // Themes
  "themes.title": "Themes",
  "themes.intro": "A theme changes the colours and the texts of the wiki, an advanced theme also its look (background, borders, fonts, icons, effects). Drop a theme file (.json) here or choose one, then install it to pick it in the account menu.",
  "themes.choose": "Choose file",
  "themes.template": "Download template",
  "themes.templateAdvanced": "Download advanced template",
  "themes.advanced": "Advanced",
  "themes.advancedHint": "This theme also changes the look: background, borders, fonts, icons or effects.",
  "themes.drop": "Drop a theme file (.json) here.",
  "themes.builtin": "Built-in",
  "themes.installed": "Installed",
  "themes.notInstalled": "Not installed",
  "themes.active": "Active",
  "themes.use": "Use",
  "themes.install": "Install",
  "themes.uninstall": "Uninstall",
  "themes.delete": "Delete",
  "themes.version": "Version {version}",
  "themes.confirmDelete": "Delete the theme {name}? The file is removed from the server.",
  "themes.added": "Theme “{name}” saved. Click “Install” to use it.",
  // Settings
  "settings.title": "Settings",
  "settings.intro": "Settings are saved in this browser, so every device can have its own.",
  "settings.editor": "Editor",
  "settings.showSpaces": "Show spaces and tabs in the editor",
  "settings.showSpacesHint": "Spaces as small dots and tabs as arrows, like in VS Code. Only in the editor, not in the page view.",
  "settings.syncScroll": "Scroll editor and preview together",
  "settings.syncScrollHint": "In “Markdown + Preview” the preview follows the editor and the editor follows the preview, section by section.",
  "toast.settingSaved": "Setting saved",
  "toast.keySaved": "{action}: {key}",
  // Keyboard shortcuts (Settings)
  "settings.look": "Appearance",
  "settings.effects": "Show theme effects",
  "settings.effectsHint": "Moving backgrounds of advanced themes, like embers, snow or fog. Always off when your system asks for less motion.",
  "settings.keys": "Keyboard shortcuts",
  "settings.keysIntro": "Click a shortcut and press the new keys (Esc cancels). Use Alt, Ctrl or a free key like F13, so normal typing keeps working. Saved in this browser only, so every device can have its own.",
  "settings.keyPress": "Press keys…",
  "settings.keyNone": "Not set",
  "settings.keyReset": "Reset",
  "settings.keyClear": "Remove",
  "settings.keyTaken": "{key} is already used for “{action}”.",
  "settings.keyInvalid": "{key} cannot be used alone: add Alt, Ctrl or Meta, or use a free key like F13, so normal typing keeps working.",
  "key.save": "Save (stay in the editor)",
  "key.bold": "Bold",
  "key.italic": "Italic",
  "key.link": "Insert link",
  "key.quickSearch": "Quick search",
  "key.edit": "Edit the open page",
  "key.closeEditor": "Close the editor",
  "key.back": "Back (arrow at the top left)",
  // Callouts in pages (> [!NOTE] ...)
  "callout.note": "Note",
  "callout.tip": "Tip",
  "callout.important": "Important",
  "callout.warning": "Warning",
  "callout.caution": "Caution",
  // Diagrams (```mermaid)
  "diagram.loading": "Drawing the diagram…",
  "diagram.error": "This diagram cannot be drawn:",
  "diagram.missing": "The diagram library could not be loaded.",
  "diagram.enlarge": "Enlarge",
  "diagram.close": "Close",
  // Versions of a page
  "history.title": "Versions of {name}",
  "history.intro": "Every time you save, the text before it is kept here. Restoring an old version keeps the current one as well.",
  "history.none": "No older versions yet. The first one appears after the next change.",
  "history.current": "Current version",
  "history.toPage": "Back to the page",
  "history.changes": "Changes",
  "history.text": "Page",
  "history.markdown": "Markdown",
  "history.legend": "Red: only in this version. Green: only in the current page.",
  "history.unchanged": "{n} unchanged lines",
  "history.same": "This version has the same text as the current page.",
  "history.restore": "Restore this version",
  "history.confirm": "Replace the page with the version from {time}? The current text is kept as a version.",
  // Trash
  "trash.title": "Trash",
  "trash.intro": "Deleted pages, folders and files stay here for {n} days, then they are removed for good.",
  "trash.empty": "The trash is empty.",
  "trash.deletedAt": "Deleted {time}",
  "trash.dayLeft": "1 day left",
  "trash.daysLeft": "{n} days left",
  "trash.file": "File",
  "trash.restore": "Restore",
  "trash.remove": "Delete forever",
  "trash.emptyAll": "Empty trash",
  "trash.confirmRemove": "Delete {path} forever? This cannot be undone.",
  "trash.confirmEmpty": "Delete everything in the trash forever? This cannot be undone.",
  // Toasts (short confirmations at the bottom right)
  "toast.close": "Close",
  "toast.saved": "Saved “{name}”",
  "toast.pageCreated": "Page “{name}” created",
  "toast.folderCreated": "{kind} “{name}” created",
  "toast.moved": "Moved to {path}",
  "graph.links": "{n} links",
  "graph.link": "{n} link",
  "graph.shelves": "Shelves",
  "graph.tags": "Tags",
  "graph.none": "No pages yet.",
  "graph.noLinks": "Write [[page name]] in a page to link it with another one.",
  "graph.zoomIn": "Zoom in",
  "graph.zoomOut": "Zoom out",
  "graph.fit": "Show everything",
  "toast.undo": "Undo",
  "toast.linksUpdated": "Links updated on 1 page",
  "toast.linksUpdatedMany": "Links updated on {n} pages",
  "toast.deleted": "Deleted {path}",
  "toast.pinned": "Pinned “{name}”",
  "toast.unpinned": "Unpinned “{name}”",
  "toast.uploaded": "Uploaded {name}",
  "toast.restored": "Restored to {path}",
  "toast.versionRestored": "Version from {time} restored",
  "toast.trashRemoved": "Deleted {path} forever",
  "toast.trashEmptied": "Trash emptied",
  "toast.assetDeleted": "Deleted {name}",
  "toast.exported": "Downloaded {file}",
  "toast.backup": "Backup downloaded",
  "toast.themeInstalled": "Theme “{name}” installed",
  "toast.themeUninstalled": "Theme “{name}” uninstalled",
  "toast.themeDeleted": "Theme “{name}” deleted",
  "toast.themeActive": "Theme “{name}” in use",
  "themes.notJson": "{file} is not a theme file (.json).",
  "themes.light": "Light",
  "themes.dark": "Dark",
};
// Colours a theme can set, with the CSS variable each one controls (defaults: :root and [data-theme="dark"] in style.css).
const THEME_COLORS = {
  bg: "--bg", panel: "--panel", fg: "--fg", muted: "--muted", line: "--line", hover: "--hover",
  accent: "--accent", accentFg: "--accent-fg", head: "--head", headText: "--head-text", danger: "--danger", code: "--code",
  shelf: "--c-shelf", book: "--c-book", chapter: "--c-chapter", page: "--c-page",
  link: "--link", headLine: "--head-line", tableHead: "--th-bg", tableHeadText: "--th-fg", codeLine: "--pre-line",
  note: "--n-note", tip: "--n-tip", important: "--n-important", warning: "--n-warning", caution: "--n-caution",
};
// Default colours of the built-in themes (must match style.css, checked by test/texts.js); used for the template and the swatches.
const BUILTIN_COLORS = {
  light: { bg: "#f3f4f6", panel: "#ffffff", fg: "#1f2937", muted: "#6b7280", line: "#e2e5ea", hover: "#eef1f6", accent: "#2563eb", accentFg: "#ffffff",
    head: "#1d4ed8", headText: "#1d4ed8", danger: "#dc2626", code: "#eef1f6", shelf: "#0d9488", book: "#2563eb", chapter: "#c026d3", page: "#16a34a",
    link: "#2563eb", headLine: "#1d4ed8", tableHead: "transparent", tableHeadText: "#1f2937", codeLine: "transparent",
    note: "#2563eb", tip: "#166534", important: "#9333ea", warning: "#92400e", caution: "#b91c1c" },
  dark: { bg: "#0f1218", panel: "#171b22", fg: "#e5e7eb", muted: "#9aa3b2", line: "#272d38", hover: "#1f2530", accent: "#4c8dff", accentFg: "#ffffff",
    head: "#142a5c", headText: "#7db0ff", danger: "#f87171", code: "#1f2530", shelf: "#2dd4bf", book: "#60a5fa", chapter: "#e879f9", page: "#4ade80",
    link: "#4c8dff", headLine: "#142a5c", tableHead: "transparent", tableHeadText: "#e5e7eb", codeLine: "transparent",
    note: "#60a5fa", tip: "#4ade80", important: "#c084fc", warning: "#fbbf24", caution: "#f87171" },
};
// The custom theme in use (null = built-in light/dark). var, not let: t() may run before this line in tests.
var activeTheme = null;
// Helper to get plural level name
function levelName(kind, plural = false) {
  return t(plural ? `level.${kind}.plural` : `level.${kind}`);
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
    suggest: editorSuggestions,
    showSpaces: settings.showSpaces,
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
// The function that draws the current view (re-run after a theme change, so its texts switch at once)
let currentRender = null,
  currentListLabel;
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
    throw new Error(t("auth.denied"));
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || tf("error.status", { status: r.status }));
  return data;
}
const setStatus = (t) => {
  $("status").textContent = t;
};

// ---- Toasts: short confirmations at the bottom right ----
// Only for confirmed actions (saved, created, copied, ...), not for navigation and not for autosave.
// Errors keep using uiAlert() (they need attention). Newest at the bottom, older ones move up; max TOAST_MAX;
// each closes after TOAST_MS or with its ×; the mouse over a toast pauses its timer.
const TOAST_MS = 4000,
  TOAST_MAX = 5;
// action: { label, run } adds a button (used for "Undo"); such a toast stays longer.
function toast(message, action) {
  const box = $("toasts");
  if (!box) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  const text = document.createElement("span");
  text.className = "toast-text";
  text.textContent = message; // plain text, never HTML
  const x = document.createElement("button");
  x.type = "button";
  x.className = "toast-x";
  x.textContent = "×";
  x.title = t("toast.close");
  x.setAttribute("aria-label", t("toast.close"));
  el.append(text, x);
  if (action) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toast-act";
    b.textContent = action.label;
    b.onclick = () => {
      close();
      action.run();
    };
    x.before(b);
  }
  let timer = null;
  const close = () => {
    clearTimeout(timer);
    el.remove();
  };
  const start = () => {
    clearTimeout(timer);
    timer = setTimeout(close, action ? TOAST_MS * 2 : TOAST_MS);
  };
  x.onclick = close;
  el.addEventListener("mouseenter", () => clearTimeout(timer));
  el.addEventListener("mouseleave", start);
  box.appendChild(el);
  while (box.children.length > TOAST_MAX) box.firstElementChild.remove();
  start();
}

// ---- Markdown ----
// Rendered with "marked" (public/vendor/marked.umd.js, served locally so it works offline).
// Safety rules (do not remove): raw HTML in the text is ESCAPED, never rendered,
// and link/image addresses must pass safeUrl() (no javascript:, data:, vbscript: ...).
// Text lookup: the active theme's text, else the default from DEFAULT_TEXT, else defaultText (test/render.js runs
// this block without DEFAULT_TEXT). Theme texts never contain < > " ` (checked by the server).
function t(key, defaultText) {
  try {
    if (activeTheme && activeTheme.texts && typeof activeTheme.texts[key] === "string") return activeTheme.texts[key];
    if (DEFAULT_TEXT[key] !== undefined) return DEFAULT_TEXT[key];
  } catch (e) {
    // activeTheme / DEFAULT_TEXT not defined (test context)
  }
  return defaultText !== undefined ? defaultText : key;
}
// t() with {placeholders}: tf("status.saved", { time: "10:00" })
function tf(key, vars = {}) {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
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
      if (typeof revealFold === "function") revealFold(el);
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
    // currentPagePath is the page being rendered, or an empty string. In the browser that is the app's "sel"
    // (a let variable, so NOT on globalThis: reading only globalThis.sel broke [[#Heading]] until 2026-12-21);
    // test/render.js runs this block without "sel" and sets globalThis.sel instead.
    const currentPagePath = (typeof sel === "string" ? sel : globalThis.sel) || "";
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
          heading({ tokens, depth, text }) {
            let html = this.parser.parseInline(tokens);
            // Foldable heading: "## Title [-]" starts closed, "## Title [+]" starts open. The marker is not shown and
            // not part of the anchor. "\\[-]" or `[-]` stay normal text. The arrow is added by setupFolds().
            const foldMark = /\s\[([-+])\]$/.exec(text.trim());
            let foldAttr = "";
            if (foldMark && /\s\[[-+]\]\s*$/.test(html)) {
              html = html.replace(/\s+\[[-+]\]\s*$/, "");
              foldAttr = ` data-fold="${foldMark[1] === "-" ? "closed" : "open"}"`;
            }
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
            return `<h${depth}${hidAttr}${foldAttr}>${html}</h${depth}>`;
          },
          // Callouts like on GitHub: a quote that starts with [!NOTE], [!TIP], [!IMPORTANT], [!WARNING] or [!CAUTION].
          // Text behind the marker is an own title (like in Obsidian).
          blockquote({ tokens }) {
            const first = tokens[0];
            const m = first && first.type === "paragraph" ? /^\[!(note|tip|important|warning|caution)\](?=\s|$)[^\n]*(?:\n|$)/i.exec(first.raw) : null;
            if (!m) return `<blockquote>\n${this.parser.parse(tokens)}</blockquote>\n`;
            // Split the first paragraph: its first line is the marker with the title, the rest is normal text
            const head = [],
              rest = [];
            let left = m[0].length;
            for (const tok of first.tokens) {
              if (left <= 0) rest.push(tok);
              else if (tok.type === "text" && tok.raw.length > left) {
                head.push({ ...tok, raw: tok.raw.slice(0, left), text: tok.raw.slice(0, left) });
                rest.push({ ...tok, raw: tok.raw.slice(left), text: tok.raw.slice(left) });
              } else head.push(tok);
              left -= tok.raw.length;
            }
            const kind = m[1].toLowerCase();
            const own = this.parser.parseInline(head).replace(/^\[![a-z]+\]/i, "").trim();
            const name = kind[0].toUpperCase() + kind.slice(1);
            const body = this.parser.parse(rest.length ? [{ ...first, tokens: rest }, ...tokens.slice(1)] : tokens.slice(1));
            return `<div class="callout callout-${kind}"><div class="callout-title"><svg aria-hidden="true"><use href="#i-${kind}"/></svg><span>${own || esc(t("callout." + kind, name))}</span></div>${body}</div>\n`;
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
// The line "tags: a, b" at the top of a page is never shown (wiki-meta.js; missing in some tests)
const noTags = (src) => (typeof WikiMeta !== "undefined" ? WikiMeta.hideTags(src) : src);
function md(src) {
  src = noTags(String(src).replace(/\r/g, ""));
  // Reset heading slug counters for each md() call
  headingSlugCounts = new Map();
  // If the library failed to load, show the text as-is instead of breaking the page.
  if (!mdParser) return `<pre>${esc(src)}</pre>`;
  return mdParser.parse(src);
}
// Same output as md(), but every top-level block (paragraph, heading, list, table, code, quote ...) gets
// data-line="N": the 0-based line in the Markdown where it starts. Used by the editor preview for scroll sync.
// Each block is parsed on its own (with the shared reference links), the attribute is added to its first tag.
function mdWithLines(src) {
  src = noTags(String(src).replace(/\r/g, ""));
  headingSlugCounts = new Map();
  if (!mdParser) return `<pre>${esc(src)}</pre>`;
  const tokens = mdParser.lexer(src);
  let line = 0,
    out = "";
  for (const tok of tokens) {
    if (tok.type !== "space") {
      const one = [tok];
      one.links = tokens.links;
      const html = mdParser.parser(one);
      out += html.replace(/^(\s*<[a-zA-Z][a-zA-Z0-9]*)/, `$1 data-line="${line}"`);
    }
    line += (tok.raw.match(/\n/g) || []).length;
  }
  return out;
}
// Checkboxes of task lists ("- [ ] text"), in the order they are rendered: [true, false, ...]
// (raw HTML is escaped by the renderer, so every <input> in the output is a task)
function taskStates(src) {
  return [...md(src).matchAll(/<input [^>]*>/g)].map((m) => /\schecked\b/.test(m[0]));
}
// Where is checkbox number "nr" in the Markdown? Returns { at, mark }: the position of the one character between
// [ and ] and its new value, or null. A "[ ]" in a code block looks the same in the text, so a candidate only
// counts if changing it changes exactly this one checkbox in the rendered page.
function findTask(src, nr) {
  src = String(src);
  const before = taskStates(src);
  if (!(nr >= 0 && nr < before.length)) return null;
  const mark = before[nr] ? " " : "x";
  const rx = /^(?:[ \t>]|[-*+][ \t]|\d{1,9}[.)][ \t])*\[([ xX])\](?=\s)/gm;
  const spots = [...src.matchAll(rx)]
    .filter((m) => (m[1] !== " ") === before[nr])
    .map((m) => m.index + m[0].length - 2);
  // Without code blocks the right candidate is number k; extra ones can only push it further back
  const k = before.slice(0, nr).filter((v) => v === before[nr]).length;
  for (const at of spots.slice(k)) {
    const after = taskStates(src.slice(0, at) + mark + src.slice(at + 1));
    if (after.length === before.length && after.every((v, i) => (v !== before[i]) === (i === nr))) return { at, mark };
  }
  return null;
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
  setStatus(t("status.preparingBackup"));
  try {
    const res = await busyFetch("/api/export", { credentials: "include" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const message = data.error || tf("export.failedStatus", { status: res.status });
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
    toast(t("toast.backup"));
  } catch (e) {
    await uiAlert(tf("export.failed", { error: e.message }));
  } finally {
    // Restore status only if it still says "Preparing backup..."
    const preparingText = t("status.preparingBackup");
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
  setStatus(t("status.preparingExport"));
  try {
    const res = await busyFetch("/api/export-page?path=" + encodeURIComponent(sel), { credentials: "include" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const message = data.error || tf("export.failedStatus", { status: res.status });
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
    toast(tf("toast.exported", { file: name }));
  } catch (e) {
    await uiAlert(tf("export.failed", { error: e.message }));
  } finally {
    const preparingText = t("status.preparingExport");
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
// ---- Themes: colours and texts ----
// Built-in: "dark" and "light" (style.css). Custom themes come from the server (GET /api/themes); only installed ones
// can be picked. The choice is stored per browser ("theme"); "themeCache" lets the inline script in index.html
// apply a custom theme before the page is drawn (no flash of the wrong colours).
let serverThemes = []; // all uploaded themes, with .installed
const BUILTIN_THEMES = ["dark", "light"];
const builtinName = (id) => t(id === "light" ? "themes.light" : "themes.dark");
// CSS for a custom theme: only screen (print keeps its light look), the colours the theme sets and, for an advanced
// theme, the rules theme-style.js builds from its "style" block.
function themeCss(theme) {
  const lines = [];
  for (const [k, cssVar] of Object.entries(THEME_COLORS)) {
    const v = theme.colors && theme.colors[k];
    if (typeof v === "string" && v) lines.push(`${cssVar}:${v}`);
  }
  const look = theme.style ? ThemeStyle.css(theme.style, { ...BUILTIN_COLORS[theme.base === "light" ? "light" : "dark"], ...theme.colors }) : "";
  return `@media screen{html.custom-theme{${lines.join(";")}}${look}}`;
}
// The parts of an advanced theme that are not CSS: icons and the moving effect (setting "effects", per browser)
function applyThemeExtras() {
  const style = activeTheme && activeTheme.style;
  ThemeStyle.setIcons(style ? style.icons : "default");
  ThemeStyle.runEffect(style && settings.effects ? ThemeStyle.effectOf(style) : null, activeTheme && activeTheme.colors.accent);
}
// Put every static text of index.html in place: data-t (text), data-t-title (tooltip), data-t-ph (placeholder).
function applyStaticTexts() {
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll("[data-t-title]")) {
    el.title = t(el.dataset.tTitle);
    if (el.hasAttribute("aria-label")) el.setAttribute("aria-label", el.title);
  }
  for (const el of document.querySelectorAll("[data-t-ph]")) el.placeholder = t(el.dataset.tPh);
  document.title = t("logo.title");
  // The drawn wordmark only spells "Grimoire"; a theme with another title gets the plain text instead
  document.documentElement.classList.toggle("has-wordmark", t("logo.title") === "Grimoire");
  try {
    updateKeyTexts(); // not yet possible during the very first call at load time (settings not defined yet)
  } catch (e) {}
}
// opts.announce: show a toast with the theme's name (when the user picks a theme, not on start-up)
function applyTheme(id, opts = {}) {
  const root = document.documentElement;
  let styleEl = document.getElementById("themeStyle");
  const custom = BUILTIN_THEMES.includes(id) ? null : serverThemes.find((x) => x.id === id && x.installed) || null;
  if (!BUILTIN_THEMES.includes(id) && !custom) id = "dark"; // unknown or uninstalled theme
  activeTheme = custom;
  if (custom) {
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "themeStyle";
      document.head.appendChild(styleEl);
    }
    const css = themeCss(custom);
    styleEl.textContent = css;
    root.dataset.theme = custom.base === "light" ? "light" : "dark";
    root.classList.add("custom-theme");
    store.setJson("themeCache", { id, base: root.dataset.theme, css });
  } else {
    if (styleEl) styleEl.textContent = "";
    root.classList.remove("custom-theme");
    root.dataset.theme = id;
  }
  store.set("theme", id);
  applyThemeExtras();
  applyStaticTexts();
  if (opts.announce) toast(tf("toast.themeActive", { name: custom ? custom.name : builtinName(id) }));
  updateAutosaveButton();
  renderThemeMenu();
  // Re-render the dynamic parts (texts from t()) when the app is visible
  if (!$("app").hidden) {
    chrome(currentListLabel);
    if (!editing && currentRender) currentRender();
    if (editing && !$("preview").hidden) renderPreview(); // the colours of diagrams are fixed when they are drawn
  }
}
const currentThemeId = () => store.get("theme") || "dark";
async function loadThemes() {
  try {
    const d = await api("GET", "/api/themes");
    serverThemes = Array.isArray(d.themes) ? d.themes : [];
  } catch (e) {
    serverThemes = [];
  }
}
// Theme list in the account menu: built-in themes plus the installed ones; the active one is marked.
function renderThemeMenu() {
  const cur = document.documentElement.classList.contains("custom-theme") && activeTheme ? activeTheme.id : document.documentElement.dataset.theme;
  const items = [
    ...BUILTIN_THEMES.map((id) => ({ id, name: builtinName(id) })),
    ...serverThemes.filter((x) => x.installed).map((x) => ({ id: x.id, name: x.name })),
  ];
  $("themeList").innerHTML = items
    .map((x) => `<button data-theme-id="${esc(x.id)}" class="theme-item${x.id === cur ? " on" : ""}">${esc(x.name)}</button>`)
    .join("");
}
$("themeList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-theme-id]");
  if (!b) return;
  e.stopPropagation();
  applyTheme(b.dataset.themeId, { announce: true });
});
$("openThemes").onclick = async () => {
  $("acctMenu").hidden = true;
  if (await leaveEditor()) showThemes();
};
applyStaticTexts();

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
  loadLinks(); // in the background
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
  if (dirty && !await uiConfirm(t("confirm.discard"))) return false;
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
  const here = currentRender === showTags ? NAV_TAGS : currentRender === showGraph ? NAV_GRAPH : sel;
  if (!opts.noHistory && (path || "") !== sel && navStack[navStack.length - 1] !== here) {
    navStack.push(here);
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
  $("tocBox").hidden = true; // only pages have a table of contents
  $("layout").classList.remove("wide", "graph"); // only the Themes view uses the full width
  $("content").scrollTop = 0;
};
const sub = (n, withPath) => {
  if (n.type === "page") return esc(n.parent.replace(/\//g, " › "));
  const f = n.children.filter((c) => c.type === "folder").length,
    p = n.children.length - f;
  const bits = [];
  if (f) bits.push(tf(f === 1 ? "count.folder" : "count.folders", { n: f }));
  if (p) bits.push(tf(p === 1 ? "count.page" : "count.pages", { n: p }));
  return esc(
    (withPath && n.parent ? n.parent.replace(/\//g, " › ") + " · " : "") +
      (bits.join(", ") || t("count.empty")),
  );
};
const cards = (nodes, withPath) =>
  '<div class="cards">' +
  nodes
    .map(
      (n) =>
        `<div class="card t-${n.kind}" draggable="true" data-p="${esc(n.path)}"><h3>${ico(n.kind)}<span>${esc(n.name)}</span></h3><div class="muted">${sub(n, withPath)}</div></div>`,
    )
    .join("") +
  "</div>";
const title = (kind, text) =>
  `<h1 class="vh">${ico(kind)}<span>${esc(text)}</span></h1>`;

function showHome() {
  currentRender = showHome;
  sel = "";
  const top = tree;
  setView(
    title("shelf", t("logo.title")) +
      (top.length
        ? cards(top)
        : `<p class="muted">${esc(t("empty.nothingHere"))}</p>`),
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
    `<h2 class="vh"><svg><use href="#i-recent"/></svg><span>${esc(t("recent.title"))}</span></h2><div class="recent-list">` +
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
  currentRender = () => showList(kind);
  const d = { shelves: 1, books: 2, chapters: 3 }[kind],
    k = { shelves: "shelf", books: "book", chapters: "chapter" }[kind];
  const label = levelName(k, true),
    nodes = all().filter((n) => n.type === "folder" && n.depth === d);
  sel = "";
  const emptyKey = { shelf: "empty.noShelves", book: "empty.noBooks", chapter: "empty.noChapters" }[k];
  setView(
    title(k, label) +
      (nodes.length
        ? cards(nodes, true)
        : `<p class="muted">${esc(t(emptyKey))}</p>`),
  );
  chrome(label);
}
function showFolder(n) {
  currentRender = () => showFolder(n);
  sel = n.path;
  setView(
    title(n.kind, n.name) +
      (n.children.length
        ? cards(n.children)
        : `<p class="muted">${esc(t("empty.folder"))}</p>`),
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
  currentRender = renderPageView;
  setView(
    noTags(pageContent).trim()
      ? `<div class="md-body">${md(pageContent)}</div>`
      : `<p class="muted">${esc(t("empty.page"))}</p>`,
  );
  // Back button: in the empty area above the page box, top left (hidden while editing, see style.css)
  const backText = t("act.back");
  $("backBtn").title = backText;
  $("backBtn").setAttribute("aria-label", backText);
  $("viewBar").hidden = false;
  drawDiagrams($("view"));
  addCodeCopyButtons($("view"));
  highlightCode($("view"));
  enableTasks($("view"));
  setupFolds($("view"));
  renderToc();
}
// ---- Syntax highlighting of code blocks with a language (```bash) ----
// highlight.js is only loaded when a page has such a block. The colours come from the theme (.hljs-* in style.css).
// Blocks without a language or with an unknown one stay plain (no guessing).
let hljsLoading = null;
function highlightCode(root) {
  const blocks = [...root.querySelectorAll('pre code[class*="language-"]')].filter((c) => !c.dataset.hl);
  if (!blocks.length) return;
  if (typeof hljs === "undefined") {
    hljsLoading =
      hljsLoading ||
      new Promise((done) => {
        const s = document.createElement("script");
        s.src = "vendor/highlight.min.js";
        s.onload = () => {
          hljs.registerAliases(["conf", "env"], { languageName: "ini" });
          done();
        };
        s.onerror = () => {}; // the code stays plain
        document.head.appendChild(s);
      });
    hljsLoading.then(() => highlightCode(root));
    return;
  }
  for (const c of blocks) {
    c.dataset.hl = "1";
    const lang = /language-(\S+)/.exec(c.className)[1].toLowerCase();
    const text = c.textContent;
    if (!hljs.getLanguage(lang) || text.length > 100000) continue;
    c.innerHTML = hljs.highlight(text, { language: lang, ignoreIllegals: true }).value; // hljs escapes the text
  }
}
// ---- Diagrams: ```mermaid ----
// Mermaid (public/vendor/mermaid.min.js, 5.8 MB) is only loaded when a page has a diagram. It draws an SVG with fixed colours, so
// every diagram is drawn twice: in the colours of the theme for the screen and in black on white for print (.diagram-print).
// securityLevel "strict": HTML in labels is cleaned and links with javascript: are removed by Mermaid.
const DIAGRAM_ID = "wikidiagramid"; // placeholder in the cached SVG; every copy on the page gets its own id
const diagramCache = new Map(); // colours + text → SVG
let mermaidLoading = null,
  diagramQueue = Promise.resolve(), // Mermaid has one global configuration: draw one after the other
  diagramNr = 0;
function loadMermaid() {
  mermaidLoading =
    mermaidLoading ||
    new Promise((done, failed) => {
      const s = document.createElement("script");
      s.src = "vendor/mermaid.min.js";
      s.onload = () => done(window.mermaid);
      s.onerror = () => {
        mermaidLoading = null; // try again next time
        failed(new Error(t("diagram.missing")));
      };
      document.head.appendChild(s);
    });
  return mermaidLoading;
}
// CSS colour (any spelling, also with alpha) → [r, g, b] as seen on the background "under"
const colorCanvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function rgbOf(color, under) {
  colorCanvas.fillStyle = under;
  colorCanvas.fillRect(0, 0, 1, 1);
  colorCanvas.fillStyle = color;
  colorCanvas.fillRect(0, 0, 1, 1);
  return [...colorCanvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
const hexOf = (c) => "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
function diagramConfig(print) {
  const css = getComputedStyle(document.documentElement);
  const light = { fg: "#000000", panel: "#ffffff", bg: "#ffffff", accent: "#1d4ed8", muted: "#555555", line: "#999999", danger: "#cc0000" };
  const names = { fg: "--fg", panel: "--panel", bg: "--bg", accent: "--accent", muted: "--muted", line: "--line", danger: "--danger" };
  const raw = (k) => (print ? light[k] : css.getPropertyValue(names[k]).trim());
  const panel = rgbOf(raw("panel"), "#ffffff");
  const c = {};
  for (const k of Object.keys(names)) c[k] = rgbOf(raw(k), hexOf(panel));
  const mix = (a, b, share) => hexOf(a.map((x, i) => x * share + b[i] * (1 - share)));
  const [fg, bg, accent, muted, line] = ["fg", "bg", "accent", "muted", "line"].map((k) => hexOf(c[k]));
  const base = hexOf(panel);
  const node = mix(c.accent, panel, 0.16);
  // Several colours (pie, mind map, timeline ...): the level and callout colours, softened so the text stays readable on them
  const many = ["--c-book", "--c-page", "--c-chapter", "--c-shelf", "--n-warning", "--n-caution", "--n-note", "--n-important"].map((v, i) => {
    const own = print ? ["#2563eb", "#16a34a", "#c026d3", "#0d9488", "#b45309", "#dc2626", "#0369a1", "#7e22ce"][i] : css.getPropertyValue(v).trim();
    return mix(rgbOf(own, base), panel, 0.38);
  });
  const vars = {
    darkMode: panel[0] * 0.3 + panel[1] * 0.59 + panel[2] * 0.11 < 128,
    background: base, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: "15px",
    primaryColor: node, primaryTextColor: fg, primaryBorderColor: accent, mainBkg: node, nodeBorder: accent, nodeTextColor: fg,
    secondaryColor: mix(c.muted, panel, 0.22), secondaryTextColor: fg, secondaryBorderColor: muted,
    tertiaryColor: mix(c.fg, panel, 0.06), tertiaryTextColor: fg, tertiaryBorderColor: line,
    textColor: fg, titleColor: fg, lineColor: muted, defaultLinkColor: muted, edgeLabelBackground: base,
    clusterBkg: mix(c.fg, panel, 0.05), clusterBorder: muted,
    noteBkgColor: many[4], noteTextColor: fg, noteBorderColor: muted,
    actorBkg: node, actorBorder: accent, actorTextColor: fg, actorLineColor: muted, signalColor: fg, signalTextColor: fg,
    labelBoxBkgColor: node, labelBoxBorderColor: accent, labelTextColor: fg, loopTextColor: fg, activationBkgColor: mix(c.accent, panel, 0.35), activationBorderColor: accent,
    sectionBkgColor: mix(c.fg, panel, 0.07), altSectionBkgColor: base, sectionBkgColor2: mix(c.fg, panel, 0.07), gridColor: line, todayLineColor: hexOf(c.danger),
    taskBkgColor: mix(c.accent, panel, 0.35), taskBorderColor: accent, taskTextColor: fg, taskTextLightColor: fg, taskTextDarkColor: fg, taskTextOutsideColor: fg,
    activeTaskBkgColor: mix(c.accent, panel, 0.5), activeTaskBorderColor: accent, doneTaskBkgColor: mix(c.muted, panel, 0.35), doneTaskBorderColor: muted,
    critBkgColor: mix(c.danger, panel, 0.38), critBorderColor: hexOf(c.danger),
    pieTitleTextColor: fg, pieSectionTextColor: fg, pieLegendTextColor: fg, pieStrokeColor: base, pieOuterStrokeColor: line, pieOpacity: "1",
    errorBkgColor: base, errorTextColor: fg, attributeBackgroundColorOdd: base, attributeBackgroundColorEven: mix(c.fg, panel, 0.05),
  };
  many.forEach((x, i) => {
    vars["pie" + (i + 1)] = x;
    vars["cScale" + i] = x;
    vars["cScaleLabel" + i] = fg;
    vars["git" + i] = x;
    vars["gitBranchLabel" + i] = fg;
    vars["fillType" + i] = x;
  });
  return { startOnLoad: false, securityLevel: "strict", suppressErrorRendering: true, theme: "base", look: "classic", layout: "dagre", fontFamily: vars.fontFamily, themeVariables: vars };
}
// One drawing (from the cache if possible); throws with Mermaid's message when the text has a mistake
async function diagramSvg(text, print) {
  const config = diagramConfig(print);
  const key = JSON.stringify(config) + text;
  if (!diagramCache.has(key)) {
    const m = await loadMermaid();
    // The boxes are measured with the font, so it must be there first
    await document.fonts.load("15px " + config.fontFamily).catch(() => {});
    m.initialize(config);
    const { svg } = await m.render(DIAGRAM_ID, text);
    diagramCache.set(key, svg);
    if (diagramCache.size > 60) diagramCache.delete(diagramCache.keys().next().value);
  }
  return diagramCache.get(key);
}
const ownDiagram = (svg) => svg.split(DIAGRAM_ID).join("diagram" + ++diagramNr);
// live = editor preview: wait for a pause in typing and keep the last drawing until the new one is ready
function drawDiagrams(root, live) {
  const run = (root.diagramRun = (root.diagramRun || 0) + 1);
  const last = root.diagramLast || [];
  root.diagramLast = [];
  const jobs = [...root.querySelectorAll("pre > code.language-mermaid")].map((code, i) => {
    const box = document.createElement("div");
    box.className = "diagram";
    if (code.parentElement.dataset.line) box.dataset.line = code.parentElement.dataset.line; // scroll sync
    code.parentElement.replaceWith(box);
    if (live && last[i]) box.append(last[i]);
    else box.innerHTML = `<p class="muted">${esc(t("diagram.loading"))}</p>`;
    if (live) root.diagramLast[i] = last[i];
    return { box, i, text: code.textContent };
  });
  if (!jobs.length) return;
  clearTimeout(root.diagramTimer);
  const start = () => {
    for (const { box, i, text } of jobs)
      diagramQueue = diagramQueue.then(async () => {
        if (root.diagramRun !== run) return; // drawn again in the meantime
        try {
          const screen = await diagramSvg(text, false);
          if (root.diagramRun !== run) return;
          const pic = document.createElement("div");
          pic.className = "diagram-pic";
          pic.innerHTML = ownDiagram(screen);
          const label = esc(t("diagram.enlarge"));
          box.innerHTML = `<button type="button" class="diagram-zoom" title="${label}" aria-label="${label}">${svgIcon("i-enlarge")}</button>`;
          box.prepend(pic);
          if (live) root.diagramLast[i] = pic;
          else {
            const paper = document.createElement("div");
            paper.className = "diagram-print";
            paper.innerHTML = ownDiagram(await diagramSvg(text, true));
            box.append(paper);
          }
        } catch (e) {
          if (root.diagramRun !== run) return;
          const old = live && last[i] ? last[i] : null; // while typing the last good drawing stays, faded
          box.innerHTML = `<div class="diagram-error"><strong>${esc(t("diagram.error"))}</strong><pre>${esc((e && e.message) || e)}</pre>${old ? "" : `<pre><code>${esc(text)}</code></pre>`}</div>`;
          if (old) {
            old.classList.add("old");
            box.append(old);
          }
        }
      });
  };
  if (live) root.diagramTimer = setTimeout(start, 250);
  else start();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".diagram-zoom");
  if (b) enlargeDiagram(b.parentElement.querySelector(".diagram-pic svg"));
});
// The drawing as large as the window allows. Closes with ×, Esc or a click outside.
function enlargeDiagram(svg) {
  const back = document.createElement("div");
  back.className = "modal-back diagram-back";
  const label = esc(t("diagram.close"));
  back.innerHTML = `<div class="modal diagram-dlg" role="dialog" aria-modal="true"><button type="button" class="diagram-x" title="${label}" aria-label="${label}">${svgIcon("i-close")}</button><div class="diagram-large"></div></div>`;
  const big = document.createElement("div");
  big.innerHTML = svg.outerHTML.split(svg.id).join("diagram" + ++diagramNr);
  const el = big.firstElementChild;
  const box = svg.viewBox.baseVal;
  const scale = Math.min((innerWidth - 90) / box.width, (innerHeight - 110) / box.height, 4);
  el.removeAttribute("style");
  el.style.width = Math.round(box.width * scale) + "px";
  el.style.height = Math.round(box.height * scale) + "px";
  back.querySelector(".diagram-large").append(el);
  const focused = document.activeElement;
  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    back.remove();
    if (focused && focused.focus) focused.focus();
  };
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  back.onclick = (e) => {
    if (e.target === back || e.target.closest(".diagram-x")) close();
  };
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(back);
  back.querySelector(".diagram-x").focus();
}
// ---- Copy button on code blocks (page view and editor preview) ----
// The button sits in a wrapper around the <pre>, so it stays in place when long lines are scrolled sideways.
function addCodeCopyButtons(root) {
  for (const pre of root.querySelectorAll("pre")) {
    const wrap = document.createElement("div");
    wrap.className = "code-wrap";
    pre.replaceWith(wrap);
    const label = esc(t("code.copy"));
    wrap.innerHTML = `<button type="button" class="code-copy" title="${label}" aria-label="${label}">${svgIcon("i-copy")}</button>`;
    wrap.prepend(pre);
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".code-copy");
  if (!b) return;
  // Without the last line break: pasted into a terminal, the command does not start by itself
  copyText(b.closest(".code-wrap").querySelector("pre").textContent.replace(/\n$/, ""), t("code.copied"));
});
// ---- Foldable headings ("## Title [-]" closed, "## Title [+]" open) ----
// A closed heading hides everything up to the next heading of the same or a higher level. The state is only on the
// screen: opening the page again starts as written in the Markdown.
// Editor preview: everything starts open (you want to see what you write); previewFolds keeps the state while typing.
let previewFolds = {}; // data-hid -> "open" | "closed"
const headLevel = (el) => (/^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0);
function setupFolds(root, states) {
  const heads = [...root.querySelectorAll("[data-fold]")];
  for (const h of heads) {
    if (states) h.dataset.fold = states[h.dataset.hid] || "open";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fold-btn";
    b.innerHTML = svgIcon("i-chevron");
    h.append(b);
  }
  for (const box of new Set(heads.map((h) => h.parentElement))) applyFolds(box);
}
// Show or hide the blocks in one container (page, quote, list item) according to its headings
function applyFolds(box) {
  let closed = 0; // level of the closed heading we are under, 0 = none
  for (const el of box.children) {
    const level = headLevel(el);
    if (level && level <= closed) closed = 0;
    el.classList.toggle("folded", closed > 0);
    const b = el.dataset.fold && el.querySelector(".fold-btn");
    if (!b) continue;
    const isClosed = el.dataset.fold === "closed";
    const label = t(isClosed ? "fold.open" : "fold.close");
    b.setAttribute("aria-expanded", String(!isClosed));
    b.setAttribute("aria-label", label);
    b.title = label;
    if (isClosed && !closed) closed = level;
  }
}
function setFold(h, state) {
  h.dataset.fold = state;
  if (h.closest("#preview")) previewFolds[h.dataset.hid] = state;
  applyFolds(h.parentElement);
}
// Open every closed section around an element (jump targets), and the heading itself if it is closed
function revealFold(el) {
  if (el.dataset.fold === "closed") setFold(el, "open");
  let hidden;
  while ((hidden = el.closest(".folded"))) {
    let h = hidden.previousElementSibling;
    while (h && !(h.dataset.fold === "closed" && !h.classList.contains("folded"))) h = h.previousElementSibling;
    if (!h) return;
    setFold(h, "open");
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".fold-btn");
  if (!b) return;
  const h = b.parentElement;
  setFold(h, h.dataset.fold === "closed" ? "open" : "closed");
  if (!editing) tocSpy();
});
// ---- Checkboxes that can be ticked (page view and editor preview) ----
// The only thing that can be changed outside the editor. A click changes exactly one character in the Markdown.
// Page view: saved at once. Preview: a normal change in the editor (undo works, saved with the page).
let taskInPreview = false; // the preview is redrawn because of a tick: do not scroll it
let taskQueue = Promise.resolve(); // ticks are saved one after the other
let taskRun = 0; // goes up when saving failed: ticks still waiting in the queue are dropped
function enableTasks(root) {
  root.querySelectorAll('.md-body input[type="checkbox"], #preview input[type="checkbox"]').forEach((box, i) => {
    box.disabled = false;
    box.dataset.task = i;
    box.setAttribute("aria-label", box.parentElement.textContent.trim().split("\n")[0]);
  });
}
document.addEventListener("change", (e) => {
  const box = e.target.closest("input[data-task]");
  if (!box) return;
  const nr = Number(box.dataset.task);
  if (editing) tickInEditor(nr);
  else tickInPage(nr, box);
});
function tickInEditor(nr) {
  const pv = $("preview");
  const top = pv.scrollTop;
  const text = editorValue();
  const hit = findTask(text, nr);
  taskInPreview = true;
  try {
    if (hit && cmEditor) {
      cmEditor.view.dispatch({ changes: { from: hit.at, to: hit.at + 1, insert: hit.mark }, userEvent: "input" });
    } else if (hit) {
      const ta = $("editor");
      ta.setRangeText(hit.mark, hit.at, hit.at + 1, "preserve");
      ta.dispatchEvent(new Event("input"));
    }
    renderPreview();
    syncIgnorePreviewUntil = Date.now() + 150;
    pv.scrollTop = top;
    const again = pv.querySelector(`input[data-task="${nr}"]`);
    if (again) again.focus({ preventScroll: true });
  } finally {
    taskInPreview = false;
  }
}
function tickInPage(nr, box) {
  const path = sel;
  const before = pageContent;
  const hit = findTask(before, nr);
  if (!hit) {
    box.checked = !box.checked;
    return;
  }
  const after = before.slice(0, hit.at) + hit.mark + before.slice(hit.at + 1);
  pageContent = after;
  const run = taskRun;
  taskQueue = taskQueue.then(async () => {
    if (run !== taskRun) return;
    let message = "";
    try {
      // Changed on another device since this page was opened? Then never write over it.
      const now = await api("GET", "/api/page?path=" + encodeURIComponent(path));
      if (now.content === before) await api("PUT", "/api/page", { path, content: after, auto: true });
      else message = t("task.changed");
    } catch (err) {
      message = err.message;
    }
    if (!message) return;
    taskRun++;
    if (sel === path && !editing) {
      // Show what is really stored; without a connection at least undo the ticks that were not saved
      pageContent = before;
      try {
        pageContent = (await api("GET", "/api/page?path=" + encodeURIComponent(path))).content;
      } catch (err) {}
      if (sel === path && !editing) {
        const top = $("content").scrollTop;
        renderPageView();
        $("content").scrollTop = top;
      }
    }
    uiAlert(message);
  });
}
// ---- Table of contents (left side panel, below the folder tree) ----
// Built from the headings of the rendered page (h1-h6 with data-hid): h1 = level 1, h2 = level 2 ... The indent is
// relative to the highest level on the page. A click scrolls to that exact heading (also with duplicate titles);
// while scrolling, the section at the top is marked (tocSpy). Hidden while editing and on pages without headings.
function renderToc() {
  const heads = [...$("view").querySelectorAll(".md-body [data-hid]")].filter((h) => /^H[1-6]$/.test(h.tagName));
  if (!heads.length || editing) {
    $("tocBox").hidden = true;
    $("toc").innerHTML = "";
    return;
  }
  const levels = heads.map((h) => Number(h.tagName[1]));
  const min = Math.min(...levels);
  $("toc").innerHTML = heads
    .map(
      (h, i) =>
        `<a class="toc-item toc-l${levels[i] - min + 1}" href="#" data-toc="${esc(h.dataset.hid)}" title="${esc(h.textContent)}">${esc(h.textContent)}</a>`,
    )
    .join("");
  $("tocBox").hidden = false;
  tocSpy();
}
// ---- Resizable side panels ----
// Stored per browser ("panels"): nav / act = panel widths, tree = height of the folder tree above the contents,
// navClosed / actClosed. A missing value means the default size from style.css.
const PANEL_MIN = 180;
const PANEL_MAX = 600;
const PANEL_CLOSE = 110; // dragged narrower than this: the panel closes
const PANEL_STRIP = 12; // width of a closed panel (style.css)
let panels = store.getJson("panels", null);
if (!panels || typeof panels !== "object") panels = {};

function applyPanels() {
  const lay = $("layout");
  const setVar = (el, name, v) => (v > 0 ? el.style.setProperty(name, v + "px") : el.style.removeProperty(name));
  for (const side of ["nav", "act"]) {
    setVar(lay, `--${side}-w`, panels[side]);
    lay.classList.toggle(side + "-closed", !!panels[side + "Closed"]);
  }
  setVar($("navSide"), "--tree-h", panels.tree);
  $("navSide").classList.toggle("split", panels.tree > 0);
}

function setPanelWidth(side, w) {
  panels[side + "Closed"] = w < PANEL_CLOSE; // closed: the last width is kept for reopening
  if (w >= PANEL_CLOSE) panels[side] = Math.round(Math.max(PANEL_MIN, Math.min(w, PANEL_MAX, window.innerWidth * 0.35)));
  applyPanels();
}

function setTreeHeight(h) {
  const nav = $("navSide");
  const top = $("tree").getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
  panels.tree = Math.round(Math.max(60, Math.min(h, nav.clientHeight - top - 104))); // 104 = smallest contents box + padding
  applyPanels();
}

// size(): current size, resize(px): set it, dir: which mouse direction makes it bigger, reset(): double-click
function initGrip(grip, vertical, dir, size, resize, reset, stepBy = (d) => resize(size() + d)) {
  const pos = (e) => (vertical ? e.clientX : e.clientY);
  const axis = vertical ? "resizing-v" : "resizing-h";
  let drag = null;
  grip.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    grip.setPointerCapture(e.pointerId);
    drag = { from: pos(e), size: size(), moved: false, before: { ...panels } };
  });
  // Without this the browser starts to drag a link (tree, contents) that moves under the mouse, and cancels the resize
  grip.addEventListener("mousedown", (e) => e.preventDefault());
  grip.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const d = pos(e) - drag.from;
    if (!drag.moved && Math.abs(d) < 3) return; // a plain click changes nothing
    if (!drag.moved) {
      drag.moved = true;
      grip.classList.add("drag");
      document.body.classList.add("resizing", axis);
    }
    resize(drag.size + d * dir);
  });
  const end = () => {
    if (!drag) return;
    if (drag.moved) {
      // Dragged closed: reopen later with the width from before this drag, not with the last one on the way
      for (const side of ["nav", "act"]) {
        if (!panels[side + "Closed"]) continue;
        if (drag.before[side]) panels[side] = drag.before[side];
        else delete panels[side];
      }
      applyPanels();
      store.setJson("panels", panels);
    }
    drag = null;
    grip.classList.remove("drag");
    document.body.classList.remove("resizing", axis);
  };
  grip.addEventListener("lostpointercapture", end); // also fires after pointerup and pointercancel
  const resetNow = () => {
    reset();
    applyPanels();
    store.setJson("panels", panels);
  };
  grip.addEventListener("dblclick", resetNow);
  grip.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = { [vertical ? "ArrowRight" : "ArrowDown"]: 20, [vertical ? "ArrowLeft" : "ArrowUp"]: -20 }[e.key];
    if (e.key === "Enter") resetNow();
    else if (step) {
      stepBy(step * dir);
      store.setJson("panels", panels);
    } else return;
    e.preventDefault();
  });
}

for (const [side, dir] of [["nav", 1], ["act", -1]]) {
  const closed = () => panels[side + "Closed"];
  initGrip(
    $(side + "Grip"),
    true,
    dir,
    () => (closed() ? PANEL_STRIP : $(side + "Side").getBoundingClientRect().width),
    (w) => setPanelWidth(side, w),
    () => {
      if (closed()) panels[side + "Closed"] = false; // open again with the last width
      else delete panels[side];
    },
    (d) => {
      // Arrow keys: opening starts at the smallest width, one step below the smallest width closes
      const w = $(side + "Side").getBoundingClientRect().width;
      if (closed()) setPanelWidth(side, d > 0 ? PANEL_MIN : 0);
      else setPanelWidth(side, d < 0 && w <= PANEL_MIN ? 0 : w + d);
    },
  );
}
initGrip($("tocGrip"), false, 1, () => $("tree").getBoundingClientRect().height, setTreeHeight, () => delete panels.tree);
applyPanels();

$("toc").addEventListener("click", (e) => {
  const a = e.target.closest("[data-toc]");
  if (!a) return;
  e.preventDefault();
  const target = [...$("view").querySelectorAll(".md-body [data-hid]")].find((h) => h.dataset.hid === a.dataset.toc);
  if (!target) return;
  revealFold(target);
  target.scrollIntoView({ block: "start" });
});
// Mark the heading whose section is at the top of the content area
function tocSpy() {
  if ($("tocBox").hidden) return;
  const top = $("content").getBoundingClientRect().top + 90; // below the sticky back arrow
  let current = null,
    last = null;
  for (const h of $("view").querySelectorAll(".md-body [data-hid]")) {
    if (h.getClientRects().length) last = h.dataset.hid; // the last one that is not in a folded section
  }
  for (const h of $("view").querySelectorAll(".md-body [data-hid]")) {
    if (!/^H[1-6]$/.test(h.tagName) || !h.getClientRects().length) continue;
    if (h.getBoundingClientRect().top <= top) current = h.dataset.hid;
    else break;
  }
  // Scrolled to the very end: the last heading counts as current, even if it cannot reach the top
  const c = $("content");
  if (c.scrollTop > 0 && c.scrollTop + c.clientHeight >= c.scrollHeight - 2) {
    if (last) current = last;
  }
  let on = null;
  for (const a of $("toc").querySelectorAll("[data-toc]")) {
    a.classList.toggle("on", a.dataset.toc === current);
    if (a.dataset.toc === current) on = a;
  }
  // Keep the marked entry visible inside the (own scrolling) contents list, without moving the page
  const toc = $("toc");
  if (on) {
    if (on.offsetTop < toc.scrollTop) toc.scrollTop = on.offsetTop;
    else if (on.offsetTop + on.offsetHeight > toc.scrollTop + toc.clientHeight) toc.scrollTop = on.offsetTop + on.offsetHeight - toc.clientHeight;
  }
}
$("content").addEventListener("scroll", () => requestAnimationFrame(tocSpy), { passive: true });
// Back button (top left of a page): go to the previous wiki location if there is one,
// otherwise one level up (the chapter/book/shelf of the page, or home).
async function goBack() {
  while (navStack.length) {
    const prev = navStack.pop();
    if (prev === NAV_ASSETS) return (await leaveEditor()) && showAssets();
    if (prev === NAV_TAGS) return (await leaveEditor()) && showTags();
    if (prev === NAV_GRAPH) return (await leaveEditor()) && showGraph();
    if (prev !== sel && (prev === "" || index.has(prev))) return go(prev, undefined, { noHistory: true });
  }
  const n = index.get(sel);
  return go(n ? n.parent : "", undefined, { noHistory: true });
}

// ---- Tags and links between pages ----
// linkInfo: tags and link targets of every page (GET /api/links), reloaded in the background after every change.
let linkInfo = []; // [{ path, tags, links }]
let linksRun = 0;
async function loadLinks() {
  const run = ++linksRun;
  try {
    const d = await apiRaw("GET", "/api/links");
    if (run !== linksRun) return; // a newer request is on its way
    linkInfo = d.pages || [];
  } catch (e) {
    return; // tags and links are only an extra: keep the old ones
  }
  renderMeta();
  if (currentRender === showTags) showTags();
  if (currentRender === showGraph) showGraph();
}
const tagChip = (tag, n, on) => `<button class="tag${on ? " on" : ""}" data-tag="${esc(tag)}">${esc(tag)}${n ? ` <span class="tag-n">${n}</span>` : ""}</button>`;
// Right side panel, below the actions: tags of the open page and the pages that link to it
function renderMeta() {
  const n = index.get(sel);
  let h = "";
  if (n && n.type === "page") {
    const line = WikiMeta.tagLine(pageContent);
    if (line && line.tags.length) h += `<div class="side-title">${esc(t("side.tags"))}</div><div class="tag-row">${line.tags.map((x) => tagChip(x)).join("")}</div>`;
    const from = linkInfo.filter((x) => x.links.includes(sel) && index.has(x.path));
    if (from.length)
      h +=
        `<div class="side-title">${esc(t("side.backlinks"))}</div><div class="backlinks">` +
        from
          .map((x) => {
            const p = index.get(x.path);
            return `<a class="node t-page" href="#${esc(encodeURIComponent(x.path))}" data-p="${esc(x.path)}" title="${esc(x.path)}">${ico("page")}<span>${esc(p.name)}</span></a>`;
          })
          .join("") +
        "</div>";
  }
  $("metaBox").innerHTML = h;
}
$("metaBox").addEventListener("click", async (e) => {
  const tag = e.target.closest("[data-tag]");
  const a = e.target.closest("a[data-p]");
  if (a) {
    e.preventDefault();
    return go(a.dataset.p);
  }
  if (!tag || !(await leaveEditor())) return;
  if (sel) navStack.push(sel);
  tagPicked = tag.dataset.tag;
  showTags();
});
// Tags view (top navigation, a click on a tag, or "#tag" in the search): all tags, below the pages with the picked one
const NAV_TAGS = "\0tags"; // entry in navStack, like NAV_ASSETS
let tagPicked = "";
function showTags() {
  const keep = currentRender === showTags; // only another tag: do not jump to the top
  currentRender = showTags;
  sel = "";
  const count = new Map();
  for (const x of linkInfo) for (const tag of x.tags) count.set(tag, (count.get(tag) || 0) + 1);
  const tags = [...count.keys()].sort((a, b) => a.localeCompare(b));
  const pages = linkInfo.filter((x) => x.tags.includes(tagPicked) && index.has(x.path)).map((x) => index.get(x.path));
  const top = $("content").scrollTop;
  setView(
    `<h1 class="vh">${svgIcon("i-tag")}<span>${esc(t("nav.tags"))}</span></h1>` +
      (tags.length
        ? `<div class="tag-row tag-all">${tags.map((x) => tagChip(x, count.get(x), x === tagPicked)).join("")}</div>` +
          (pages.length ? cards(pages) : `<p class="muted">${esc(t(tagPicked ? "search.nothingFound" : "tags.pick"))}</p>`)
        : `<p class="muted">${esc(t("tags.none"))}</p>`),
  );
  if (keep) $("content").scrollTop = top;
  chrome(t("nav.tags"));
}
$("view").addEventListener("click", (e) => {
  const b = currentRender === showTags && e.target.closest("[data-tag]");
  if (!b) return;
  tagPicked = b.dataset.tag === tagPicked ? "" : b.dataset.tag;
  showTags();
});
// ---- Graph view (top navigation "Graph"): pages as points, links as lines, one colour per shelf; drawn by graph.js ----
const NAV_GRAPH = "\0graph"; // entry in navStack, like NAV_ASSETS
let graph = null,
  graphFrom = "", // page that was open before: gets a ring
  graphShelf = null, // picked shelf / tag (null = all)
  graphTag = null;
const graphMemory = {}; // positions and zoom, until the page is reloaded
// One colour per shelf: colours of the theme first, then evenly spread ones
function shelfColors(shelves) {
  const css = getComputedStyle(document.documentElement);
  const own = ["--c-book", "--c-page", "--c-chapter", "--c-shelf", "--n-warning", "--n-caution"].map((v) => css.getPropertyValue(v).trim());
  const dark = document.documentElement.dataset.theme !== "light";
  const out = { "": css.getPropertyValue("--muted").trim() };
  shelves.forEach((s, i) => (out[s] = own[i] || `hsl(${Math.round(20 + (i - own.length) * 137.5) % 360} 55% ${dark ? 68 : 40}%)`));
  return out;
}
function showGraph() {
  if (graph) graph.destroy();
  graph = null;
  currentRender = showGraph;
  sel = "";
  const pages = linkInfo.filter((x) => index.has(x.path));
  const shelfOf = (path) => (path.includes("/") ? path.split("/")[0] : "");
  const shelves = tree.filter((n) => n.type === "folder" && pages.some((x) => shelfOf(x.path) === n.path)).map((n) => n.path);
  const colors = shelfColors(shelves);
  const count = new Map();
  for (const x of pages) for (const tag of x.tags) count.set(tag, (count.get(tag) || 0) + 1);
  const tags = [...count.keys()].sort((a, b) => a.localeCompare(b));
  if (!shelves.includes(graphShelf)) graphShelf = null;
  if (!count.has(graphTag)) graphTag = null;
  if (!pages.length) {
    setView(`<h1 class="vh">${svgIcon("i-graph")}<span>${esc(t("nav.graph"))}</span></h1><p class="muted">${esc(t("graph.none"))}</p>`);
    return chrome(t("nav.graph"));
  }
  const tool = (id, icon, key) => `<button data-graph="${id}" title="${esc(t(key))}" aria-label="${esc(t(key))}">${svgIcon(icon)}</button>`;
  setView(
    `<canvas id="graphCanvas"></canvas>` +
      `<div class="graph-panel"><h1 class="vh">${svgIcon("i-graph")}<span>${esc(t("nav.graph"))}</span></h1><p class="muted" id="graphInfo"></p>` +
      (shelves.length
        ? `<div class="side-title">${esc(t("graph.shelves"))}</div><div class="graph-shelves">` +
          shelves.map((s) => `<button data-graph-shelf="${esc(s)}"><i style="background:${esc(colors[s])}"></i><span>${esc(s)}</span></button>`).join("") +
          `</div>`
        : "") +
      (tags.length ? `<div class="side-title">${esc(t("graph.tags"))}</div><div class="tag-row">${tags.map((x) => `<button class="tag" data-graph-tag="${esc(x)}">${esc(x)} <span class="tag-n">${count.get(x)}</span></button>`).join("")}</div>` : "") +
      `</div><div class="graph-tools">${tool("in", "i-plus", "graph.zoomIn")}${tool("out", "i-minus", "graph.zoomOut")}${tool("fit", "i-fit", "graph.fit")}</div>`,
  );
  $("layout").classList.add("wide", "graph");
  chrome(t("nav.graph"));
  const css = getComputedStyle(document.documentElement);
  const color = (v) => css.getPropertyValue(v).trim();
  graph = WikiGraph.create($("graphCanvas"), {
    nodes: pages.map((x) => ({ id: x.path, name: index.get(x.path).name, info: index.get(x.path).parent.replace(/\//g, " › "), group: shelfOf(x.path), tags: x.tags })),
    links: pages.flatMap((x) => x.links.map((to) => [x.path, to])),
    memory: graphMemory,
    colors,
    look: { fg: color("--fg"), bg: color("--bg"), muted: color("--muted"), accent: color("--accent"), font: getComputedStyle(document.body).fontFamily },
    inset: 250,
    marked: graphFrom,
    label: t("nav.graph"),
    onOpen: (path) => {
      graphFrom = path; // marked when you come back
      go(path);
    },
  });
  const n = graph.links;
  $("graphInfo").textContent = tf(pages.length === 1 ? "count.page" : "count.pages", { n: pages.length }) + " · " + tf(n === 1 ? "graph.link" : "graph.links", { n }) + (n ? "" : ". " + t("graph.noLinks"));
  applyGraphFilter();
}
function applyGraphFilter() {
  for (const b of $("view").querySelectorAll("[data-graph-shelf]")) b.classList.toggle("on", b.dataset.graphShelf === graphShelf);
  for (const b of $("view").querySelectorAll("[data-graph-tag]")) b.classList.toggle("on", b.dataset.graphTag === graphTag);
  graph.filter((n) => (graphShelf === null || n.group === graphShelf) && (graphTag === null || n.tags.includes(graphTag)));
}
$("view").addEventListener("click", (e) => {
  if (currentRender !== showGraph || !graph) return;
  const shelf = e.target.closest("[data-graph-shelf]"),
    tag = e.target.closest("[data-graph-tag]"),
    tool = e.target.closest("[data-graph]");
  if (tool) return tool.dataset.graph === "fit" ? graph.fit() : graph.zoom(tool.dataset.graph === "in" ? 1.35 : 1 / 1.35);
  if (shelf) graphShelf = graphShelf === shelf.dataset.graphShelf ? null : shelf.dataset.graphShelf;
  if (tag) graphTag = graphTag === tag.dataset.graphTag ? null : tag.dataset.graphTag;
  if (shelf || tag) applyGraphFilter();
});
// ---- Suggestions in the editor: pages after "[[", tags in the tags line ----
function editorSuggestions({ before, after, lineNumber, text }) {
  const open = /\[\[([^[\]|#]*)$/.exec(before);
  if (open) {
    // Not inside of code
    const all = text();
    const at = all.split("\n").slice(0, lineNumber).join("\n").length + (lineNumber ? 1 : 0) + open.index;
    if (WikiMeta.maskCode(all)[at] !== "[") return null;
    const here = sel;
    const options = [];
    // Nothing typed yet: the last used pages first, then the others
    const found = open[1].trim() ? quickSearchResults(open[1]) : [...new Set([...quickSearchResults(""), ...index.values()])].filter((n) => n.type === "page").slice(0, 21);
    for (const n of found) {
      if (n.type !== "page" || n.path === here) continue;
      const plain = n.path.replace(/\.md$/i, "");
      const hit = resolveWikiLink(n.name, n.name, here);
      // The title is enough when it leads to this page, otherwise the path with the title as its text
      const insert = hit.path === "#" + encodeURIComponent(n.path) ? n.name : `${plain}|${n.name}`;
      if (/[\]\n]/.test(insert) || n.name.includes("|")) continue; // cannot be written as a link
      options.push({ label: n.name, detail: n.parent.replace(/\//g, " › "), insert, closeWith: "]]" });
    }
    return { from: open.index + 2, options };
  }
  const typed = /^( {0,3}tags:(?:.*,)?\s*)([^,]*)$/i.exec(before);
  if (!typed) return null;
  const line = WikiMeta.tagLine(text());
  if (!line || line.line !== lineNumber) return null;
  const q = typed[2].replace(/^#/, "").toLowerCase();
  const used = WikiMeta.cleanTags(before.slice(before.indexOf(":") + 1, typed[1].length) + "," + after.replace(/^[^,]*/, ""));
  const count = new Map();
  for (const x of linkInfo) for (const tag of x.tags) count.set(tag, (count.get(tag) || 0) + 1);
  const options = [...count]
    .filter(([tag]) => tag.includes(q) && tag !== q && !used.includes(tag))
    .sort((a, b) => b[0].startsWith(q) - a[0].startsWith(q) || b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([tag, n]) => ({ label: tag, detail: tf(n === 1 ? "count.page" : "count.pages", { n }), insert: tag }));
  return { from: typed[1].length, options };
}

// ---- Assets view (all uploaded files, where they are used, upload without a page) ----
const NAV_ASSETS = "\0assets"; // entry in navStack: the back button of a page returns to the Assets view
let assetFiles = []; // last answer of GET /api/assets
let assetFilter = "all"; // "all" | "unused"

async function showAssets() {
  currentRender = showAssets;
  sel = "";
  try {
    await loadAssets();
  } catch (e) {
    uiAlert(e.message);
  }
  chrome(t("assets.title"));
}
async function loadAssets() {
  const data = await api("GET", "/api/assets");
  assetFiles = data.files || [];
  if (currentRender === showAssets) renderAssets(); // not when the user has moved on in the meantime
}

const isPdfName = (name) => name.toLowerCase().endsWith(".pdf");
const svgIcon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
function assetUsageText(f) {
  const n = f.usedIn.length;
  return n ? tf(n === 1 ? "assets.usedOne" : "assets.usedMany", { n }) : t("assets.unused");
}
function fileSizeText(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function renderAssets() {
  const unused = assetFiles.filter((f) => !f.usedIn.length);
  if (!unused.length) assetFilter = "all";
  const files = assetFilter === "unused" ? unused : assetFiles;
  const filterBtn = (id, text, n) =>
    `<button data-asset-filter="${id}" class="${assetFilter === id ? "on" : ""}" aria-pressed="${assetFilter === id}"${n ? "" : " disabled"}>${esc(text)} <span class="assets-n">${n}</span></button>`;
  const tile = (f) =>
    `<div class="asset-card" data-name="${esc(f.name)}">` +
    `<button class="asset-open" title="${esc(f.name)}">` +
    `<span class="asset-thumb">${isPdfName(f.name) ? '<span class="asset-pdf">PDF</span>' : `<img src="${esc(f.url)}" alt="" loading="lazy">`}</span>` +
    `<span class="asset-name">${esc(f.name)}</span>` +
    `<span class="asset-use${f.usedIn.length ? "" : " none"}">${esc(assetUsageText(f))}</span>` +
    "</button>" +
    `<button class="asset-copy" title="${esc(t("assets.copy"))}" aria-label="${esc(t("assets.copy"))}">${svgIcon("i-copy")}</button>` +
    "</div>";
  setView(
    '<div class="assets-head">' +
      `<h1 class="vh">${svgIcon("i-assets")}<span>${esc(t("assets.title"))}</span></h1>` +
      (assetFiles.length
        ? `<div class="seg assets-filter">${filterBtn("all", t("assets.filterAll"), assetFiles.length)}${filterBtn("unused", t("assets.unused"), unused.length)}</div>`
        : "") +
      `<button class="primary" id="assetUpload">${svgIcon("i-upload")}<span>${esc(t("assets.upload"))}</span></button>` +
      '<input type="file" id="assetFile" multiple hidden accept=".png,.jpg,.jpeg,.gif,.webp,.svg,.pdf">' +
      "</div>" +
      '<div class="assets-drop" id="assetsDrop">' +
      (files.length
        ? `<p class="muted assets-hint">${esc(t("assets.dropHint"))}</p><div class="assets-grid">${files.map(tile).join("")}</div>`
        : `<p class="muted assets-empty">${esc(t("assets.empty"))}</p>`) +
      "</div>",
  );
}

let assetDragCount = 0;
function assetHasFiles(e) {
  return e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes("Files");
}
function assetHighlight(on) {
  const area = $("assetsDrop");
  if (area) area.classList.toggle("dragover", !!on);
}
async function uploadAssets(list) {
  const files = Array.from(list || []);
  if (!files.length) return;
  try {
    await uploadFiles(files);
    assetFilter = "all"; // so the new files are visible
    await loadAssets();
  } catch (err) {
    await uiAlert(err.message);
  }
}
const copyAssetLink = (f) => copyText(f.markdown, t("assets.copied"));
// Copy to the clipboard, then show the toast; a failure shows a dialog
async function copyText(text, message) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      // Plain http (e.g. http://<LAN-IP>:3100): the Clipboard API is blocked,
      // so fall back to a hidden textarea + document.execCommand("copy").
      const focused = document.activeElement;
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;left:0;top:0";
      document.body.appendChild(ta);
      ta.select();
      const done = document.execCommand("copy");
      ta.remove();
      if (focused && focused.focus) focused.focus();
      if (!done) throw new Error("Copy failed");
    }
    toast(message);
  } catch (err) {
    await uiAlert(t("assets.copyFailed"));
  }
}
// Returns true when the file was deleted
async function deleteAsset(f) {
  const key = f.usedIn.length ? "assets.confirmDelete" : "assets.confirmDeleteUnused";
  if (!(await uiConfirm(tf(key, { name: f.name }), { danger: true }))) return false;
  try {
    await api("DELETE", "/api/asset?name=" + encodeURIComponent(f.name));
    toast(tf("toast.assetDeleted", { name: f.name }));
    await loadAssets();
    return true;
  } catch (err) {
    await uiAlert(err.message);
    return false;
  }
}
// Open a page from the usage list and scroll to the file on it
async function openAssetPage(path, f) {
  navStack.push(NAV_ASSETS);
  await go(path, undefined, { noHistory: true });
  if (sel !== path) return;
  const same = (u) => {
    try {
      return decodeURIComponent(new URL(u, location.href).pathname) === "/files/assets/" + f.name;
    } catch (e) {
      return false;
    }
  };
  const el = [...$("view").querySelectorAll(".md-body img, .md-body a")].find((x) => same(x.src || x.href));
  if (!el) return;
  // Images above it change the height while they load: wait for them (at most 2 s), then scroll
  const imgs = [...$("view").querySelectorAll(".md-body img")].filter((x) => !x.complete);
  await Promise.race([
    Promise.all(imgs.map((x) => new Promise((r) => { x.onload = x.onerror = r; }))),
    new Promise((r) => setTimeout(r, 2000)),
  ]);
  if (!el.isConnected) return;
  revealFold(el);
  el.scrollIntoView({ block: "center" });
  el.classList.add("asset-found");
  setTimeout(() => el.classList.remove("asset-found"), 1800);
}

// Click delegation for the assets view, and drag & drop on the whole #view while it is shown
// (so a dropped file never opens in the browser tab)
function registerAssetClickHandlers() {
  if (window.__assetClickHandlersRegistered) return;
  window.__assetClickHandlersRegistered = true;

  $("view").addEventListener("click", (e) => {
    if (e.target.closest("#assetUpload")) return $("assetFile").click();
    const filter = e.target.closest("[data-asset-filter]");
    if (filter) {
      assetFilter = filter.dataset.assetFilter;
      return renderAssets();
    }
    const card = e.target.closest(".asset-card");
    const f = card && assetFiles.find((x) => x.name === card.dataset.name);
    if (!f) return;
    if (e.target.closest(".asset-copy")) copyAssetLink(f);
    else openAssetDialog(f);
  });
  $("view").addEventListener("change", (e) => {
    if (e.target.id === "assetFile") uploadAssets(e.target.files);
  });

  const on = (type, fn) =>
    $("view").addEventListener(type, (e) => {
      if (!$("assetsDrop") || !assetHasFiles(e)) return;
      e.preventDefault();
      fn(e);
    });
  on("dragenter", () => assetHighlight(++assetDragCount > 0));
  on("dragover", () => {});
  on("dragleave", () => {
    assetDragCount = Math.max(0, assetDragCount - 1);
    assetHighlight(assetDragCount > 0);
  });
  on("drop", (e) => {
    assetDragCount = 0;
    assetHighlight(false);
    uploadAssets(e.dataTransfer.files);
  });
}

// Detail dialog: the image, file details, the pages that use it, and the actions
function openAssetDialog(f) {
  const pdf = isPdfName(f.name);
  const back = document.createElement("div");
  back.className = "modal-back asset-back";
  const row = (label, value, cls = "") => `<dt>${esc(label)}</dt><dd class="${cls}">${esc(value)}</dd>`;
  const pages = f.usedIn
    .map((u) => {
      const parts = u.path.replace(/\.md$/i, "").split("/");
      const name = parts.pop();
      return (
        `<button class="asset-page t-page" data-page="${esc(u.path)}">${ico("page")}<span class="asset-page-name">${esc(name)}</span>` +
        (u.count > 1 ? `<span class="asset-page-count">${u.count}×</span>` : "") +
        (parts.length ? `<span class="muted asset-page-path">${esc(parts.join(" › "))}</span>` : "") +
        "</button>"
      );
    })
    .join("");
  back.innerHTML =
    '<div class="modal asset-dlg" role="dialog" aria-modal="true" aria-labelledby="assetDlgName">' +
    `<div class="asset-dlg-head"><h2 id="assetDlgName">${esc(f.name)}</h2>` +
    `<button data-a="close" title="${esc(t("assets.close"))}" aria-label="${esc(t("assets.close"))}">${svgIcon("i-close")}</button></div>` +
    `<div class="asset-stage">${pdf ? '<span class="asset-pdf">PDF</span>' : `<img src="${esc(f.url)}" alt="${esc(f.name)}">`}</div>` +
    '<div class="asset-info">' +
    `<div class="side-title">${esc(t("assets.usedIn"))}</div>` +
    (pages ? `<div class="asset-pages">${pages}</div>` : `<p class="muted asset-nopage">${esc(t("assets.unusedLong"))}</p>`) +
    `<div class="side-title">${esc(t("side.details"))}</div>` +
    `<dl class="asset-facts">${pdf ? "" : row(t("assets.dimensions"), "–", "asset-dim")}${row(t("assets.size"), fileSizeText(f.size))}` +
    `${row(t("assets.added"), new Date(f.mtime).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }))}</dl>` +
    '<div class="asset-acts">' +
    `<button class="primary" data-a="copy">${svgIcon("i-copy")}<span>${esc(t("assets.copy"))}</span></button>` +
    `<a class="asset-btn" href="${esc(f.url)}" target="_blank" rel="noopener">${svgIcon("i-open")}<span>${esc(t("assets.openFile"))}</span></a>` +
    `<button class="danger" data-a="delete">${svgIcon("i-trash")}<span>${esc(t("assets.delete"))}</span></button>` +
    "</div></div></div>";

  const img = back.querySelector(".asset-stage img");
  if (img)
    img.onload = () => {
      // An SVG has no pixel size of its own
      if (!f.name.toLowerCase().endsWith(".svg")) back.querySelector(".asset-dim").textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
    };
  const prevFocus = document.activeElement;
  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    back.remove();
    if (prevFocus && prevFocus.isConnected) prevFocus.focus();
  };
  const onKey = (e) => {
    if ([...document.querySelectorAll(".modal-back")].pop() !== back) return; // the confirm dialog is on top
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") {
      // Keep the focus inside the dialog
      const els = [...back.querySelectorAll("button, a[href]")];
      const edge = e.shiftKey ? els[0] : els[els.length - 1];
      if (document.activeElement === edge || !back.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? els[els.length - 1] : els[0]).focus();
      }
    }
  };
  document.addEventListener("keydown", onKey, true);
  back.addEventListener("mousedown", (e) => {
    if (e.target === back) close();
  });
  back.addEventListener("click", async (e) => {
    const page = e.target.closest("[data-page]");
    if (page) {
      close();
      return openAssetPage(page.dataset.page, f);
    }
    const act = e.target.closest("[data-a]");
    if (!act) return;
    if (act.dataset.a === "close") close();
    else if (act.dataset.a === "copy") copyAssetLink(f);
    else if (await deleteAsset(f)) close();
  });
  document.body.appendChild(back);
  back.querySelector('[data-a="close"]').focus();
}

// ---- Editor preview with scroll sync (setting "syncScroll", on by default) ----
// The preview is rendered by mdWithLines(), so each block knows its source line (data-line). Scrolling one side
// maps the line at its top to the other side, interpolating between neighbouring blocks, so images and tables
// (much taller in the preview than in the Markdown) do not break the sync. The side the user scrolls leads;
// the programmatic scroll of the other side is ignored for a moment so the two never push each other around.
// The textarea fallback (no CM6) only gets a proportional sync.
let syncIgnoreEditorUntil = 0,
  syncIgnorePreviewUntil = 0;
const syncActive = () => settings.syncScroll && editing && !$("preview").hidden;
function renderPreview(text) {
  $("preview").innerHTML = mdWithLines(text === undefined ? editorValue() : text);
  drawDiagrams($("preview"), true);
  addCodeCopyButtons($("preview"));
  highlightCode($("preview"));
  enableTasks($("preview"));
  setupFolds($("preview"), previewFolds);
  if (syncActive() && !taskInPreview) syncFromEditor(); // while typing, the preview stays where you write
}
// Anchors in the preview: [{ line, y }] sorted, plus the end of the document
function previewAnchors() {
  const pv = $("preview");
  const base = pv.getBoundingClientRect().top - pv.scrollTop;
  const list = [{ line: 0, y: 0 }];
  for (const el of pv.querySelectorAll("[data-line]")) {
    if (!el.getClientRects().length) continue; // in a folded section
    const line = Number(el.dataset.line);
    const y = el.getBoundingClientRect().top - base;
    if (line > list[list.length - 1].line) list.push({ line, y });
  }
  const totalLines = cmEditor ? cmEditor.view.state.doc.lines : editorValue().split("\n").length;
  list.push({ line: Math.max(totalLines, list[list.length - 1].line + 1), y: Math.max(pv.scrollHeight, list[list.length - 1].y + 1) });
  return list;
}
// The editor's top line as a fractional, 0-based line number, and the other way round
function editorTopLine() {
  const v = cmEditor.view;
  // Line block heights start below the editor's top padding; scrollTop includes it
  const pad = (v.documentPadding && v.documentPadding.top) || 0;
  const top = v.scrollDOM.scrollTop - pad;
  const blk = v.lineBlockAtHeight(Math.max(0, top));
  const frac = blk.height ? Math.min(1, Math.max(0, (top - blk.top) / blk.height)) : 0;
  return v.state.doc.lineAt(blk.from).number - 1 + frac;
}
function editorScrollToLine(line) {
  const v = cmEditor.view;
  const apply = () => {
    const doc = v.state.doc;
    const n = Math.min(doc.lines, Math.max(1, Math.floor(line) + 1));
    const blk = v.lineBlockAt(doc.line(n).from);
    const pad = (v.documentPadding && v.documentPadding.top) || 0;
    syncIgnoreEditorUntil = Date.now() + 150;
    v.scrollDOM.scrollTop = Math.ceil(pad + blk.top + blk.height * (line - Math.floor(line))); // ceil: never stop a fraction of a pixel above the line
  };
  apply();
  // CM6 only estimates the height of lines it has not drawn yet and corrects them after the scroll:
  // apply the same target again once those lines are measured (two frames later)
  requestAnimationFrame(() => requestAnimationFrame(apply));
}
function syncFromEditor() {
  if (!syncActive()) return;
  const pv = $("preview");
  if (!cmEditor) {
    const ta = $("editor");
    const r = ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight);
    syncIgnorePreviewUntil = Date.now() + 120;
    pv.scrollTop = r * (pv.scrollHeight - pv.clientHeight);
    return;
  }
  const line = editorTopLine();
  const a = previewAnchors();
  let i = 0;
  while (i < a.length - 2 && a[i + 1].line <= line) i++;
  const f = Math.min(1, Math.max(0, (line - a[i].line) / (a[i + 1].line - a[i].line)));
  syncIgnorePreviewUntil = Date.now() + 120;
  pv.scrollTop = a[i].y + f * (a[i + 1].y - a[i].y);
}
function syncFromPreview() {
  if (!syncActive()) return;
  const pv = $("preview");
  if (!cmEditor) {
    const ta = $("editor");
    const r = pv.scrollTop / Math.max(1, pv.scrollHeight - pv.clientHeight);
    syncIgnoreEditorUntil = Date.now() + 120;
    ta.scrollTop = r * (ta.scrollHeight - ta.clientHeight);
    return;
  }
  const y = pv.scrollTop;
  const a = previewAnchors();
  let i = 0;
  while (i < a.length - 2 && a[i + 1].y <= y) i++;
  const f = Math.min(1, Math.max(0, (y - a[i].y) / Math.max(1, a[i + 1].y - a[i].y)));
  editorScrollToLine(a[i].line + f * (a[i + 1].line - a[i].line));
}
$("preview").addEventListener("scroll", () => {
  if (Date.now() < syncIgnorePreviewUntil) return;
  syncFromPreview();
});
$("editor").addEventListener("scroll", () => {
  if (Date.now() < syncIgnoreEditorUntil) return;
  syncFromEditor();
});
// CM6 scrolls inside its own .cm-scroller; the listener is added when the editor is created (see openEditor)
function registerEditorScrollSync() {
  if (!cmEditor) return;
  cmEditor.view.scrollDOM.addEventListener("scroll", () => {
    if (Date.now() < syncIgnoreEditorUntil) return;
    syncFromEditor();
  });
}

// ---- Settings (account menu → "Settings…"), stored per browser ----
const SETTINGS_DEFAULT = { showSpaces: false, syncScroll: true, effects: true };
let settings = { ...SETTINGS_DEFAULT, ...(store.getJson("settings", {}) || {}) };
function setSetting(key, value, opts = {}) {
  settings = { ...settings, [key]: value };
  store.setJson("settings", settings);
  if (key === "showSpaces" && cmEditor && cmEditor.setShowSpaces) cmEditor.setShowSpaces(value); // open editor follows at once
  if (key === "syncScroll" && value) syncFromEditor();
  if (key === "effects") applyThemeExtras();
  if (!opts.silent) toast(t("toast.settingSaved"));
}
// Full width like the Themes view. One setting for now; new ones go into SETTINGS_DEFAULT and get a row here.
function showSettings() {
  currentRender = showSettings;
  sel = "";
  const row = (key, label, hint) =>
    `<label class="setting-row"><input type="checkbox" data-setting="${esc(key)}"${settings[key] ? " checked" : ""}>` +
    `<span><span class="setting-label">${esc(label)}</span><span class="muted setting-hint">${esc(hint)}</span></span></label>`;
  setView(
    title("page", t("settings.title")) +
      `<p class="muted">${esc(t("settings.intro"))}</p>` +
      `<h2 class="settings-group">${esc(t("settings.editor"))}</h2>` +
      row("showSpaces", t("settings.showSpaces"), t("settings.showSpacesHint")) +
      row("syncScroll", t("settings.syncScroll"), t("settings.syncScrollHint")) +
      `<h2 class="settings-group">${esc(t("settings.look"))}</h2>` +
      row("effects", t("settings.effects"), t("settings.effectsHint")) +
      `<h2 class="settings-group">${esc(t("settings.keys"))}</h2>` +
      `<p class="muted setting-hint">${esc(t("settings.keysIntro"))}</p>` +
      `<div class="key-list">` +
      KEY_ACTIONS.map((a) => {
        const k = keyOf(a.id);
        const capturing = keyCapture === a.id;
        return (
          `<div class="key-row"><span class="key-name">${esc(t("key." + a.id))}</span>` +
          `<button class="key-btn${capturing ? " capturing" : ""}${k ? "" : " unset"}" data-key-capture="${esc(a.id)}">${esc(capturing ? t("settings.keyPress") : keyLabel(k))}</button>` +
          (k !== a.def ? `<button class="key-small" data-key-reset="${esc(a.id)}">${esc(t("settings.keyReset"))}</button>` : "") +
          (k ? `<button class="key-small" data-key-clear="${esc(a.id)}">${esc(t("settings.keyClear"))}</button>` : "") +
          `</div>`
        );
      }).join("") +
      `</div>`,
  );
  $("layout").classList.add("wide");
  chrome(t("settings.title"));
}
$("view").addEventListener("change", (e) => {
  const box = e.target.closest("input[data-setting]");
  if (box && currentRender === showSettings) setSetting(box.dataset.setting, box.checked);
});
function setKey(id, combo) {
  setSetting("keys", { ...(settings.keys || {}), [id]: combo }, { silent: true });
  updateKeyTexts();
  toast(tf("toast.keySaved", { action: t("key." + id), key: keyLabel(combo) }));
}
$("view").addEventListener("click", (e) => {
  if (currentRender !== showSettings) return;
  const cap = e.target.closest("[data-key-capture]");
  const reset = e.target.closest("[data-key-reset]");
  const clear = e.target.closest("[data-key-clear]");
  if (cap) {
    keyCapture = keyCapture === cap.dataset.keyCapture ? null : cap.dataset.keyCapture;
    return showSettings();
  }
  if (reset) return setKey(reset.dataset.keyReset, KEY_ACTIONS.find((a) => a.id === reset.dataset.keyReset).def), showSettings();
  if (clear) return setKey(clear.dataset.keyClear, ""), showSettings();
  if (keyCapture) {
    keyCapture = null;
    showSettings();
  }
});
// While a shortcut button waits: the next combo becomes the new shortcut (Esc cancels)
document.addEventListener(
  "keydown",
  async (e) => {
    if (!keyCapture) return;
    if (e.code === "Escape") {
      e.preventDefault();
      keyCapture = null;
      return showSettings();
    }
    const combo = comboFromEvent(e);
    if (!combo) return; // only a modifier so far
    e.preventDefault();
    e.stopPropagation();
    const id = keyCapture;
    keyCapture = null;
    if (!comboAllowed(combo)) {
      await uiAlert(tf("settings.keyInvalid", { key: keyLabel(combo) }));
      return showSettings();
    }
    const other = KEY_ACTIONS.find((a) => a.id !== id && keyOf(a.id) === combo);
    if (other) {
      await uiAlert(tf("settings.keyTaken", { key: keyLabel(combo), action: t("key." + other.id) }));
      return showSettings();
    }
    setKey(id, combo);
    showSettings();
  },
  true,
);
$("openSettings").onclick = async () => {
  $("acctMenu").hidden = true;
  if (await leaveEditor()) showSettings();
};

// ---- Versions of a page (Actions → "Versions") ----
// Left the saved versions, right what is different from the current page, the old page or its whole Markdown. Restoring is a normal
// save of the old text, so the server keeps the current one as a version too.
const timeText = (ms) => new Date(ms).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
let versionTime = 0, // selected version
  versionMode = "changes", // "changes" | "text" (the page) | "markdown"
  versionText = "";
async function showHistory(path) {
  const n = index.get(path);
  if (!n || n.type !== "page") return;
  await taskQueue; // ticked checkboxes first
  let d;
  try {
    d = await api("GET", "/api/history?path=" + encodeURIComponent(path));
    pageContent = (await api("GET", "/api/page?path=" + encodeURIComponent(path))).content;
  } catch (e) {
    return uiAlert(e.message);
  }
  currentRender = () => showHistory(path);
  sel = path;
  if (!d.versions.some((v) => v.time === versionTime)) versionTime = d.versions.length ? d.versions[0].time : 0;
  const row = (v, current) =>
    `<button class="ver-item${!current && v.time === versionTime ? " on" : ""}"${current ? " disabled" : ` data-version="${v.time}"`}>` +
    `<span>${esc(timeText(v.time))}</span><span class="muted">${esc(current ? t("history.current") : fileSizeText(v.size))}</span></button>`;
  setView(
    title("page", tf("history.title", { name: n.name })) +
      `<p class="muted">${esc(t(d.versions.length ? "history.intro" : "history.none"))}</p>` +
      `<div class="ver-tools"><button data-ver="page">${svgIcon("i-back")}<span>${esc(t("history.toPage"))}</span></button>` +
      (d.versions.length
        ? `<div class="seg"><button data-ver="changes">${esc(t("history.changes"))}</button><button data-ver="text">${esc(t("history.text"))}</button><button data-ver="markdown">${esc(t("history.markdown"))}</button></div>` +
          `<button data-ver="restore" class="primary">${esc(t("history.restore"))}</button>`
        : "") +
      `</div>` +
      (d.versions.length ? `<div class="ver"><div class="ver-list">${row(d.current, true)}${d.versions.map((v) => row(v)).join("")}</div><div id="verBody"></div></div>` : ""),
  );
  $("layout").classList.add("wide");
  chrome(t("act.history"));
  if (versionTime) await showVersion(path, versionTime);
}
async function showVersion(path, time) {
  versionTime = time;
  let text;
  try {
    text = (await api("GET", `/api/history/version?path=${encodeURIComponent(path)}&time=${time}`)).content;
  } catch (e) {
    return uiAlert(e.message);
  }
  if (versionTime !== time || !$("verBody")) return; // another one was clicked in the meantime
  versionText = text;
  for (const b of $("view").querySelectorAll("[data-version]")) b.classList.toggle("on", Number(b.dataset.version) === time);
  renderVersion();
}
function renderVersion() {
  for (const b of $("view").querySelectorAll(".ver-tools .seg button")) b.classList.toggle("on", b.dataset.ver === versionMode);
  if (versionMode === "text") {
    $("verBody").innerHTML = `<div class="md-body ver-text">${md(versionText)}</div>`;
    drawDiagrams($("verBody"));
    addCodeCopyButtons($("verBody"));
    highlightCode($("verBody"));
    return;
  }
  if (versionMode === "markdown") {
    $("verBody").innerHTML = `<div class="md-body"><pre class="ver-md">${esc(versionText)}</pre></div>`;
    addCodeCopyButtons($("verBody"));
    return;
  }
  const parts = diffLines(versionText, pageContent);
  if (!parts.some((x) => x.type !== " ")) {
    $("verBody").innerHTML = `<p class="muted">${esc(t("history.same"))}</p>`;
    return;
  }
  // Unchanged lines: only 3 around each change, the rest as "n unchanged lines"
  const near = new Set();
  parts.forEach((x, i) => {
    if (x.type !== " ") for (let k = i - 3; k <= i + 3; k++) near.add(k);
  });
  let html = "",
    hidden = 0;
  const flush = () => {
    if (hidden) html += `<div class="diff-gap">${esc(tf("history.unchanged", { n: hidden }))}</div>`;
    hidden = 0;
  };
  parts.forEach((x, i) => {
    if (!near.has(i)) return hidden++;
    flush();
    const cls = x.type === "-" ? "del" : x.type === "+" ? "add" : "same";
    html += `<div class="diff-line ${cls}"><span class="diff-mark">${x.type === "-" ? "−" : x.type}</span><span>${esc(x.text) || " "}</span></div>`;
  });
  flush();
  $("verBody").innerHTML = `<p class="muted ver-legend">${esc(t("history.legend"))}</p><div class="diff">${html}</div>`;
}
// Line by line difference: [{ type: " " | "-" | "+", text }], "-" = only in a, "+" = only in b
function diffLines(a, b) {
  const A = a.split(/\r?\n/),
    B = b.split(/\r?\n/);
  let s = 0,
    e = 0;
  while (s < A.length && s < B.length && A[s] === B[s]) s++;
  while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const x = A.slice(s, A.length - e),
    y = B.slice(s, B.length - e);
  const out = A.slice(0, s).map((text) => ({ type: " ", text }));
  let i = 0,
    j = 0;
  // Longest common subsequence; two huge different texts are shown as "all old, all new" instead of freezing the browser
  if (x.length * y.length <= 4e6) {
    const w = y.length + 1;
    const len = new Uint32Array((x.length + 1) * w);
    for (let p = x.length - 1; p >= 0; p--)
      for (let q = y.length - 1; q >= 0; q--) len[p * w + q] = x[p] === y[q] ? len[(p + 1) * w + q + 1] + 1 : Math.max(len[(p + 1) * w + q], len[p * w + q + 1]);
    while (i < x.length && j < y.length) {
      if (x[i] === y[j]) out.push({ type: " ", text: x[i++] }), j++;
      else if (len[(i + 1) * w + j] >= len[i * w + j + 1]) out.push({ type: "-", text: x[i++] });
      else out.push({ type: "+", text: y[j++] });
    }
  }
  while (i < x.length) out.push({ type: "-", text: x[i++] });
  while (j < y.length) out.push({ type: "+", text: y[j++] });
  return out.concat(A.slice(A.length - e).map((text) => ({ type: " ", text })));
}
$("history").onclick = () => {
  versionTime = 0; // always start with the newest version and its changes
  versionMode = "changes";
  showHistory(sel);
};
$("view").addEventListener("click", async (e) => {
  const item = e.target.closest("[data-version]");
  if (item) return showVersion(sel, Number(item.dataset.version));
  const b = e.target.closest("[data-ver]");
  if (!b) return;
  if (b.dataset.ver === "page") return go(sel);
  if (b.dataset.ver !== "restore") {
    versionMode = b.dataset.ver;
    return renderVersion();
  }
  const path = sel,
    content = versionText,
    time = timeText(versionTime);
  if (!(await uiConfirm(tf("history.confirm", { time })))) return;
  try {
    await api("PUT", "/api/page", { path, content });
    toast(tf("toast.versionRestored", { time }));
    await go(path);
  } catch (err) {
    uiAlert(err.message);
  }
});

// ---- Trash (account menu → "Trash…") ----
async function showTrash() {
  let d;
  try {
    d = await api("GET", "/api/trash");
  } catch (e) {
    return uiAlert(e.message);
  }
  currentRender = showTrash;
  sel = "";
  const kindOf = (x) => (x.type === "folder" ? ["shelf", "book", "chapter"][Math.min(x.path.split("/").length, 3) - 1] : x.type === "page" ? "page" : "file");
  const row = (x) => {
    const kind = kindOf(x);
    const parts = x.path.split("/");
    const name = parts.pop().replace(x.type === "page" ? /\.md$/i : /$^/, "");
    const bits = [
      ...(x.type === "folder" ? [tf(x.pages === 1 ? "count.page" : "count.pages", { n: x.pages })] : []),
      tf("trash.deletedAt", { time: timeText(x.deletedAt) }),
      x.daysLeft === 1 ? t("trash.dayLeft") : tf("trash.daysLeft", { n: x.daysLeft }),
    ];
    return (
      `<div class="trash-item t-${kind}">${kind === "file" ? svgIcon("i-assets") : ico(kind)}` +
      `<div class="trash-info"><div class="trash-name">${esc(name)} <span class="muted">${esc(kind === "file" ? t("trash.file") : levelName(kind))}${parts.length ? " · " + esc(parts.join(" › ")) : ""}</span></div>` +
      `<div class="muted trash-meta">${esc(bits.join(" · "))}</div></div>` +
      `<div class="trash-btns"><button data-trash-restore="${esc(x.id)}">${esc(t("trash.restore"))}</button>` +
      `<button class="danger" data-trash-remove="${esc(x.id)}" data-name="${esc(x.path)}">${esc(t("trash.remove"))}</button></div></div>`
    );
  };
  setView(
    `<h1 class="vh">${svgIcon("i-trash")}<span>${esc(t("trash.title"))}</span></h1>` +
      `<p class="muted">${esc(tf("trash.intro", { n: d.days }))}</p>` +
      (d.items.length
        ? `<div class="trash-list">${d.items.map(row).join("")}</div><button id="trashEmpty" class="danger">${esc(t("trash.emptyAll"))}</button>`
        : `<p class="muted">${esc(t("trash.empty"))}</p>`),
  );
  $("layout").classList.add("wide");
  chrome(t("trash.title"));
}
$("openTrash").onclick = async () => {
  $("acctMenu").hidden = true;
  if (await leaveEditor()) showTrash();
};
$("view").addEventListener("click", async (e) => {
  if (currentRender !== showTrash) return;
  const back = e.target.closest("[data-trash-restore]");
  const gone = e.target.closest("[data-trash-remove]");
  const all = e.target.closest("#trashEmpty");
  if (!back && !gone && !all) return;
  if (gone && !(await uiConfirm(tf("trash.confirmRemove", { path: gone.dataset.name }), { danger: true }))) return;
  if (all && !(await uiConfirm(t("trash.confirmEmpty"), { danger: true }))) return;
  try {
    if (back) {
      const r = await api("POST", "/api/trash/restore", { id: back.dataset.trashRestore });
      toast(tf("toast.restored", { path: r.path }));
      await loadPins();
      await refresh();
    } else if (gone) {
      await api("DELETE", "/api/trash?id=" + encodeURIComponent(gone.dataset.trashRemove));
      toast(tf("toast.trashRemoved", { path: gone.dataset.name }));
    } else {
      await api("DELETE", "/api/trash?all=1");
      toast(t("toast.trashEmptied"));
    }
  } catch (err) {
    await uiAlert(err.message);
  }
  if (currentRender === showTrash) showTrash();
});

// ---- Themes view (account menu → "Manage themes…") ----
// Full width (no side panels). Upload a theme file by drop or file picker, install/uninstall, use, delete,
// and download a template with every colour and text.
async function showThemes() {
  currentRender = showThemes;
  sel = "";
  await loadThemes();
  renderThemeMenu();
  const cur = activeTheme ? activeTheme.id : document.documentElement.dataset.theme;
  const swatches = (colors) =>
    '<div class="theme-swatches">' +
    ["bg", "panel", "fg", "accent", "head", "shelf", "book", "chapter", "page"]
      .map((k) => `<span style="background:${esc(colors[k] || "transparent")}"></span>`)
      .join("") +
    "</div>";
  const card = (x, builtin) => {
    const colors = builtin ? BUILTIN_COLORS[x.id] : { ...BUILTIN_COLORS[x.base === "light" ? "light" : "dark"], ...x.colors };
    const status = builtin ? t("themes.builtin") : x.installed ? t("themes.installed") : t("themes.notInstalled");
    const active = x.id === cur;
    const btns = [];
    if (!active && (builtin || x.installed)) btns.push(`<button data-theme-use="${esc(x.id)}">${esc(t("themes.use"))}</button>`);
    if (!builtin) {
      btns.push(
        x.installed
          ? `<button data-theme-install="${esc(x.id)}" data-on="0">${esc(t("themes.uninstall"))}</button>`
          : `<button data-theme-install="${esc(x.id)}" data-on="1" class="primary">${esc(t("themes.install"))}</button>`,
      );
      btns.push(`<button data-theme-delete="${esc(x.id)}" data-name="${esc(x.name)}" class="danger">${esc(t("themes.delete"))}</button>`);
    }
    return (
      `<div class="theme-card${active ? " active" : ""}">` +
      swatches(colors) +
      `<div class="theme-info"><div class="theme-name">${esc(x.name)}${x.style ? ` <span class="theme-badge adv" title="${esc(t("themes.advancedHint"))}">${esc(t("themes.advanced"))}</span>` : ""}${active ? ` <span class="theme-badge">${esc(t("themes.active"))}</span>` : ""}</div>` +
      `<div class="muted">${esc(status)}${x.version ? " · " + esc(tf("themes.version", { version: x.version })) : ""}</div></div>` +
      `<div class="theme-btns">${btns.join("")}</div></div>`
    );
  };
  setView(
    title("page", t("themes.title")) +
      `<p class="muted">${esc(t("themes.intro"))}</p>` +
      `<div class="theme-tools"><button id="themeChoose" class="primary">${esc(t("themes.choose"))}</button>` +
      `<button id="themeTemplate">${esc(t("themes.template"))}</button>` +
      `<button id="themeTemplateAdv">${esc(t("themes.templateAdvanced"))}</button>` +
      `<input type="file" id="themeFile" accept=".json,application/json" multiple hidden></div>` +
      `<div class="themes-drop" id="themesDrop"><div class="theme-list">` +
      BUILTIN_THEMES.map((id) => card({ id, name: builtinName(id) }, true)).join("") +
      serverThemes.map((x) => card(x, false)).join("") +
      `</div><p class="muted themes-drop-hint">${esc(t("themes.drop"))}</p></div>`,
  );
  $("layout").classList.add("wide");
  chrome(t("themes.title"));
}
// Upload theme files (from the drop zone or the file picker); the server checks them and reports problems.
async function uploadThemes(files) {
  for (const file of files) {
    if (!/\.json$/i.test(file.name)) {
      await uiAlert(tf("themes.notJson", { file: file.name }));
      continue;
    }
    try {
      const res = await busyFetch("/api/themes", { method: "POST", headers: { "Content-Type": "application/json" }, body: await file.text() });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) return showLogin();
      if (!res.ok) throw new Error(data.error || tf("error.status", { status: res.status }));
      toast(tf("themes.added", { name: data.theme.name }));
      // An already active theme that was replaced: apply the new colours/texts at once
      if (activeTheme && activeTheme.id === data.theme.id) {
        await loadThemes();
        applyTheme(data.theme.id);
      }
    } catch (e) {
      await uiAlert(file.name + ":\n" + e.message);
    }
  }
  showThemes();
}
// advanced: the same file with a "style" block that uses every setting once
function downloadThemeTemplate(advanced) {
  const tpl = {
    name: advanced ? "My advanced theme" : "My theme",
    version: "1.0",
    base: "dark",
    colors: { ...BUILTIN_COLORS.dark },
    ...(advanced ? { style: ThemeStyle.EXAMPLE } : {}),
    texts: Object.fromEntries(Object.keys(DEFAULT_TEXT).sort().map((k) => [k, DEFAULT_TEXT[k]])),
  };
  const blob = new Blob([JSON.stringify(tpl, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = advanced ? "grimoire-advanced-theme-template.json" : "grimoire-theme-template.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
let themeDragCount = 0;
const themeDragHasFiles = (e) => e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes("Files");
$("view").addEventListener("click", async (e) => {
  if (currentRender !== showThemes) return;
  if (e.target.closest("#themeChoose")) return $("themeFile").click();
  if (e.target.closest("#themeTemplate")) return downloadThemeTemplate(false);
  if (e.target.closest("#themeTemplateAdv")) return downloadThemeTemplate(true);
  const use = e.target.closest("[data-theme-use]");
  if (use) return applyTheme(use.dataset.themeUse, { announce: true });
  const inst = e.target.closest("[data-theme-install]");
  if (inst) {
    const id = inst.dataset.themeInstall,
      on = inst.dataset.on === "1";
    try {
      await api("PUT", "/api/themes/state", { id, installed: on });
      await loadThemes();
      const th = serverThemes.find((x) => x.id === id);
      toast(tf(on ? "toast.themeInstalled" : "toast.themeUninstalled", { name: th ? th.name : id }));
      if (!on && activeTheme && activeTheme.id === id) applyTheme("dark"); // the active theme was uninstalled
    } catch (err) {
      await uiAlert(err.message);
    }
    return showThemes();
  }
  const del = e.target.closest("[data-theme-delete]");
  if (del) {
    if (!(await uiConfirm(tf("themes.confirmDelete", { name: del.dataset.name }), { danger: true }))) return;
    try {
      await api("DELETE", "/api/themes?id=" + encodeURIComponent(del.dataset.themeDelete));
      await loadThemes();
      toast(tf("toast.themeDeleted", { name: del.dataset.name }));
      if (activeTheme && activeTheme.id === del.dataset.themeDelete) applyTheme("dark");
    } catch (err) {
      await uiAlert(err.message);
    }
    return showThemes();
  }
});
$("view").addEventListener("change", (e) => {
  if (e.target.id === "themeFile" && e.target.files.length) uploadThemes([...e.target.files]);
});
// Drag and drop anywhere in the Themes view
for (const type of ["dragenter", "dragover", "dragleave", "drop"])
  $("content").addEventListener(type, (e) => {
    if (currentRender !== showThemes || !themeDragHasFiles(e)) return;
    e.preventDefault();
    const zone = $("themesDrop");
    if (type === "dragenter" && ++themeDragCount === 1 && zone) zone.classList.add("drag");
    if (type === "dragleave" && --themeDragCount <= 0) {
      themeDragCount = 0;
      if (zone) zone.classList.remove("drag");
    }
    if (type === "drop") {
      themeDragCount = 0;
      if (zone) zone.classList.remove("drag");
      uploadThemes([...e.dataTransfer.files]);
    }
  });

// ---- Chrome: breadcrumbs, side navigation, details, actions ----
function chrome(listLabel) {
  currentListLabel = listLabel;
  renderCrumbs(listLabel);
  renderNav();
  renderDetails();
  renderActions();
  renderMeta();
  try {
    history.replaceState(
      null,
      "",
      sel ? "#" + encodeURIComponent(sel) : location.pathname,
    );
  } catch (e) {}
}
function renderCrumbs(label) {
  const parts = [`<a data-p="">${esc(t("crumbs.home"))}</a>`];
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
    ? `<button class="toggle" data-toggle="${esc(n.path)}" aria-label="${esc(collapsed ? t("tree.expand") : t("tree.collapse"))}"><svg><use href="#i-chevron"/></svg></button>`
    : `<span class="toggle-placeholder"></span>`;
  const childrenHtml = hasChildren
    ? `<div class="children${collapsed ? " collapsed" : ""}">${n.children.map(nodeHtml).join("")}</div>`
    : "";
  return (
    `<div class="node t-${n.kind}${active}" draggable="true" data-p="${esc(n.path)}">${toggleBtn}${ico(n.kind)}<span>${esc(n.name)}</span></div>` +
    childrenHtml
  );
};

let navRoot = ""; // folder whose content the tree shows ("" = the shelves)
function renderNav() {
  const ch = chain(sel);
  const root =
    ch.find((x) => x.type === "folder" && x.depth === 2) ||
    ch.find((x) => x.type === "folder" && x.depth === 1) ||
    null;
  navRoot = root ? root.path : "";
  document.querySelector("#navSide .side-title").textContent = root
    ? root.name
    : t("side.nav");
  $("tree").innerHTML = root
    ? root.children.map(nodeHtml).join("") || `<p class="muted">${esc(t("tree.empty"))}</p>`
    : tree
        .map(
          (n) =>
            `<div class="node t-${n.kind}" draggable="true" data-p="${esc(n.path)}">${ico(n.kind)}<span>${esc(n.name)}</span></div>`,
        )
        .join("");
}
// ---- Move by drag and drop ----
// Drag a page or folder (tree or card) onto a folder: in the tree, its title, a card, the breadcrumbs, or the list "Move to"
// that is shown below the tree while dragging, because the tree itself only shows the open book.
// The DOM of the dragged element must stay as it is until the drop, so nothing here redraws the tree.
let dragPath = null,
  dropMark = null, // highlighted element
  dropOpen = null; // { el, timer }: closed folder that opens when the mouse stays on it
const canDropInto = (folder) => {
  const n = index.get(dragPath);
  return !!n && folder !== n.parent && folder !== n.path && !folder.startsWith(n.path + "/") && (folder === "" || (index.get(folder) || {}).type === "folder");
};
// Where would a drop on this element go? { folder, el } or null
function dropTarget(el) {
  const hit = el && el.closest && el.closest("#tree .node, #crumbs a[data-p], #view .card[data-p], #navSide > .side-title");
  if (!hit) return null;
  if (hit.classList.contains("side-title")) return hit.dataset.t === "toc.title" ? null : { folder: navRoot, el: hit };
  const n = index.get(hit.dataset.p);
  if (!n) return hit.dataset.p === "" ? { folder: "", el: hit } : null;
  if (n.type === "folder") return { folder: n.path, el: hit };
  if (!hit.classList.contains("node")) return null;
  // A page in the tree stands for the folder it is in
  const box = hit.parentElement.closest(".children");
  return { folder: n.parent, el: box ? box.previousElementSibling : document.querySelector("#navSide > .side-title") };
}
function markDrop(el) {
  if (dropMark === el) return;
  if (dropMark) dropMark.classList.remove("drop-ok");
  dropMark = el;
  if (el) el.classList.add("drop-ok");
}
function openWhileDragging(node) {
  const box = node && node.nextElementSibling;
  const closed = box && box.matches(".children.collapsed") ? node : null;
  if (dropOpen && dropOpen.el === closed) return;
  if (dropOpen) clearTimeout(dropOpen.timer);
  dropOpen = closed && {
    el: closed,
    timer: setTimeout(() => {
      box.classList.remove("collapsed");
      const btn = node.querySelector(".toggle");
      if (btn) btn.setAttribute("aria-label", t("tree.collapse"));
      if (btn && btn.dataset.toggle) {
        collapsedFolders = collapsedFolders.filter((p) => p !== node.dataset.p);
        store.setJson("collapsedFolders", collapsedFolders);
      }
    }, 600),
  };
}
function endDrag() {
  dragPath = null;
  markDrop(null);
  openWhileDragging(null);
  document.body.classList.remove("moving");
  for (const el of document.querySelectorAll(".dragging")) el.classList.remove("dragging");
  if ($("moveTo")) $("moveTo").remove();
}
// All folders; books and chapters open while the mouse stays on their parent
const moveNode = (n) => {
  const inner = n.children.filter((c) => c.type === "folder");
  const mark = inner.length ? `<span class="toggle" aria-label="${esc(t("tree.expand"))}"><svg><use href="#i-chevron"/></svg></span>` : `<span class="toggle-placeholder"></span>`;
  return `<div class="node t-${n.kind}" data-p="${esc(n.path)}">${mark}${ico(n.kind)}<span>${esc(n.name)}</span></div>` + (inner.length ? `<div class="children collapsed">${inner.map(moveNode).join("")}</div>` : "");
};
document.addEventListener("dragstart", (e) => {
  const el = e.target.closest && e.target.closest("#tree .node[draggable], #view .card[draggable]");
  if (!el || !index.has(el.dataset.p)) return;
  dragPath = el.dataset.p;
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("application/x-wiki-path", dragPath); // no plain text: nothing is pasted into the editor by accident
  el.classList.add("dragging");
  // Chrome cancels a drag when the page changes during dragstart
  setTimeout(() => {
    if (!dragPath) return;
    document.body.classList.add("moving");
    const box = document.createElement("div");
    box.id = "moveTo";
    box.innerHTML =
      `<div class="side-title">${esc(t("tree.moveTo"))}</div>` +
      `<div class="node" data-p=""><span class="toggle-placeholder"></span>${svgIcon("i-shelf")}<span>${esc(t("tree.topLevel"))}</span></div>` +
      tree.filter((n) => n.type === "folder").map(moveNode).join("");
    $("tree").appendChild(box);
  }, 0);
});
document.addEventListener("dragover", (e) => {
  if (dragPath === null) return;
  const hit = dropTarget(e.target);
  openWhileDragging(hit && hit.el.classList.contains("node") && hit.folder !== dragPath ? hit.el : null);
  if (!hit || !canDropInto(hit.folder)) return markDrop(null);
  e.preventDefault(); // = dropping is allowed here
  e.dataTransfer.dropEffect = "move";
  markDrop(hit.el);
});
document.addEventListener("drop", (e) => {
  if (dragPath === null) return;
  const hit = dropTarget(e.target),
    from = dragPath,
    ok = hit && canDropInto(hit.folder);
  endDrag();
  if (!ok) return;
  e.preventDefault();
  moveItem(from, (hit.folder ? hit.folder + "/" : "") + from.split("/").pop());
});
document.addEventListener("dragend", endDrag);

function renderDetails() {
  const n = index.get(sel),
    cnt = (k) => all().filter((x) => x.kind === k).length;
  if (!n) {
    $("details").innerHTML =
      `${esc(levelName("shelf", true))}: ${cnt("shelf")}<br>${esc(levelName("book", true))}: ${cnt("book")}<br>${esc(levelName("chapter", true))}: ${cnt("chapter")}<br>${esc(levelName("page", true))}: ${cnt("page")}`;
    return;
  }
  let h = `${esc(t("details.type"))}: ${esc(levelName(n.kind))}<br>${esc(t("details.name"))}: ${esc(n.name)}<br>${esc(t("details.path"))}: ${esc(n.path)}`;
  if (n.type === "page") {
    const w = (noTags(pageContent).trim().match(/\S+/g) || []).length;
    h += `<br>${esc(t("details.words"))}: ${w}`;
  } else h += `<br>${esc(t("details.contains"))}: ${sub(n)}`;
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
  $("history").disabled = !canEdit;
  $("exportMd").disabled = !canEdit;
  $("exportPdf").disabled = !canEdit;
  $("rename").disabled = $("delete").disabled = !n;
  // Pin / Unpin the current page, chapter, book or shelf
  $("pin").disabled = !n;
  $("pin").querySelector("span").textContent = n && pins.includes(n.path) ? t("act.unpin") : t("act.pin");
  const kinds = ["shelf", "book", "chapter"];
  const kind = kinds[Math.min(d, kinds.length - 1)];
  // Store kind in data attribute to avoid reading textContent
  $("newFolder").dataset.kind = kind;
  // Always use levelName for the label (empire theme shows New Sector / New Archive / New Division)
  $("newFolder").querySelector("span").textContent = tf("act.newFolder", { kind: levelName(kind) });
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
      else if (b.dataset.view === "graph") {
        graphFrom = sel;
        showGraph();
      } else if (b.dataset.view === "tags") {
        tagPicked = "";
        showTags();
      }
      else showList(b.dataset.view);
    }
  };

// ---- Actions ----
$("newPage").onclick = async () => {
  const ctx = ctxFolder();
  const promptKey = ctx ? "prompt.newPage" : "prompt.newPage.root";
  const promptMsg = tf(promptKey, { ctx: ctx ? ctx.path : "" });
  let name = await uiPrompt(promptMsg);
  if (!name) return;
  if (!(await leaveEditor())) return;
  name = name.replace(/\.md$/i, "");
  const p = (ctx ? ctx.path + "/" : "") + name + ".md";
  try {
    await api("PUT", "/api/page", { path: p, content: "# " + name + "\n\n" });
    toast(tf("toast.pageCreated", { name }));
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
  const promptMsg = tf(promptKey, { what, ctx: ctx ? ctx.path : "" });
  const name = await uiPrompt(promptMsg);
  if (!name) return;
  if (!(await leaveEditor())) return;
  const p = (ctx ? ctx.path + "/" : "") + name;
  try {
    await api("POST", "/api/folder", { path: p });
    toast(tf("toast.folderCreated", { kind: what, name }));
    await refresh();
    await go(p);
  } catch (e) {
    uiAlert(e.message);
  }
};
$("rename").onclick = async () => {
  const n = index.get(sel);
  if (!n) return;
  let to = await uiPrompt(t("prompt.renameTo"), n.name);
  to = (to || "").trim();
  if (!to) return;
  if (n.type === "page" && !/\.md$/i.test(to)) to += ".md";
  // Only the name; moving is done by drag and drop. A "/" cannot be in a name, so such an input is a whole path (from the top level).
  if (!to.includes("/")) to = (n.parent ? n.parent + "/" : "") + to;
  if (to === n.path) return;
  await moveItem(n.path, to);
};
// Rename or move (dialog, drag and drop, undo). The server takes pins, versions and [[links]] along.
async function moveItem(from, to) {
  if (!(await leaveEditor())) return;
  try {
    const done = await api("POST", "/api/rename", { from, to });
    toast(tf("toast.moved", { path: to }), { label: t("toast.undo"), run: () => moveItem(to, from) });
    if (done.linksIn) toast(done.linksIn === 1 ? t("toast.linksUpdated") : tf("toast.linksUpdatedMany", { n: done.linksIn }));
    // Keep everything that remembers paths in this browser in step
    recentPages = [...new Set(recentPages.map((p) => remapPath(p, from, to)))];
    store.setJson("recentPages", recentPages);
    collapsedFolders = [...new Set(collapsedFolders.map((p) => remapPath(p, from, to)))];
    store.setJson("collapsedFolders", collapsedFolders);
    navStack = navStack.map((p) => remapPath(p, from, to));
    const here = remapPath(sel, from, to);
    const top = $("content").scrollTop;
    await loadPins();
    await refresh();
    // Draw the same view again: its page can have changed links, its cards new paths
    if (here) await go(here, undefined, { noHistory: true });
    else if (currentRender) await currentRender();
    else $("search").dispatchEvent(new Event("input")); // search results
    $("content").scrollTop = top;
  } catch (e) {
    uiAlert(e.message);
  }
}
$("delete").onclick = async () => {
  const n = index.get(sel);
  if (!n) return;
  const folderSuffix = n.type === "folder" ? t("confirm.deleteFolderSuffix") : "";
  const msg = tf("confirm.delete", { path: n.path, folderSuffix });
  if (!await uiConfirm(msg, { danger: true }))
    return;
  if (!(await leaveEditor())) return;
  try {
    await api("DELETE", "/api/item?path=" + encodeURIComponent(n.path));
    toast(tf("toast.deleted", { path: n.path }));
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
  if (m === "split") renderPreview();
}
for (const b of document.querySelectorAll("#modeSwitch button"))
  b.onclick = () => setMode(b.dataset.mode);

async function openEditor() {
  const n = index.get(sel);
  if (!n || n.type !== "page") return;
  await taskQueue; // ticked checkboxes must be saved first, the editor starts with that text
  if (editing || sel !== n.path) return;
  $("layout").classList.remove("wide", "graph"); // the edit shortcut also works in the Versions view
  previewFolds = {};
  editing = true;
  dirty = false;
  $("view").hidden = true;
  $("tocBox").hidden = true; // the table of contents belongs to the page view
  $("editorWrap").hidden = false;
  setEditorDisabled(false);
  setEditorValue(pageContent);
  $("save").disabled = false;
  $("current").textContent = n.path;
  setStatus("");

  // Try to initialize CM6 editor
  const cmActive = await initCmEditor(pageContent, (val) => {
    dirty = true;
    setStatus(t("status.unsaved"));
    scheduleAutosave();
    // pageContent must only change in save(), otherwise "Discard unsaved changes"
    // still shows the unsaved text. Keep dirty/status/preview updates only.
    if (!$("preview").hidden) {
      renderPreview(val);
    }
  });
  // Shortcuts (save, bold, italic, link ...) are handled for CM6 and the textarea alike by the keydown listener
  // of "Keyboard shortcuts" below (configurable in the settings).

  if (!cmActive) {
    useTextareaFallback();
  } else {
    registerEditorScrollSync();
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
  setStatus(t("status.saving"));
  try {
    await api("PUT", "/api/page", { path: sel, content: editorValue(), auto: isAutosave });
    pageContent = editorValue();
    dirty = false;
    loadLinks();
    const time = new Date().toLocaleTimeString();
    setStatus(tf("status.saved", { time }));
    if (!isAutosave) toast(tf("toast.saved", { name: sel.replace(/^.*\//, "").replace(/\.md$/i, "") }));
    renderDetails();
  } catch (e) {
    if (isAutosave) {
      setStatus(t("status.autosaveFailed"));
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
  btn.textContent = autosaveEnabled ? t("editor.autosaveOn") : t("editor.autosaveOff");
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
  setStatus(t("status.unsaved"));
  scheduleAutosave();
  if (!$("preview").hidden && !raf)
    raf = requestAnimationFrame(() => {
      raf = 0;
      renderPreview();
    });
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
      await uiAlert(tf("upload.typeNotAllowed", { ext: ext || t("upload.unknownType") }));
      continue;
    }

    setStatus(t("status.uploading"));
    try {
      const res = await busyFetch('/api/upload?name=' + encodeURIComponent(name), {
        method: 'POST',
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || tf("upload.failed", { status: res.status }));
      if (data.markdown) markdownLines.push(data.markdown);
      let upName = name;
      try {
        if (data.url) upName = decodeURIComponent(data.url.split("/").pop()); // the server may add a -1 suffix
      } catch (e) {}
      toast(tf("toast.uploaded", { name: upName }));
    } catch (err) {
      await uiAlert(err.message);
    }
  }

  // Restore status (if no other operation has changed it in the meantime)
  const uploadingText = t("status.uploading");
  if ($('status').textContent === uploadingText) {
    setStatus(previousStatus || (dirty ? t("status.unsaved") : ''));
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

// ---- Search ----
let st;
$("search").addEventListener("input", () => {
  clearTimeout(st);
  st = setTimeout(async () => {
    const q = $("search").value.trim();
    if (editing) {
      setStatus(t("status.closeEditorToSearch"));
      return;
    }
    if (!q) return go(sel);
    if (q[0] === "#") {
      tagPicked = WikiMeta.cleanTags(q)[0] || "";
      return showTags();
    }
    const res = await api(
      "GET",
      "/api/search?q=" + encodeURIComponent(q),
    ).catch(() => []);
    setView(
      title("page", tf("search.title", { q })) +
        (res.length
          ? '<div class="cards">' +
            res
              .map((r) => {
                const n = index.get(r.path);
                return `<div class="card t-page" data-p="${esc(r.path)}"><h3>${ico("page")}<span>${esc(n ? n.name : r.path)}</span></h3><div class="muted">${esc(r.path.replace(/\//g, " › "))}</div><div class="hit">${esc(r.snippet || "")}</div></div>`;
              })
              .join("") +
            "</div>"
          : `<p class="muted">${esc(t("search.nothingFound"))}</p>`),
    );
    sel = "";
    currentRender = null;
    renderCrumbs(t("nav.search"));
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
    : `<p class="muted pins-empty">${esc(t("pins.empty"))}</p>`;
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
  const wasPinned = pins.includes(n.path);
  const next = wasPinned ? pins.filter((p) => p !== n.path) : [...pins, n.path];
  try {
    await savePins(next);
    toast(tf(wasPinned ? "toast.unpinned" : "toast.pinned", { name: n.name }));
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
    `<input class="modal-input qs-input" autocomplete="off" spellcheck="false" placeholder="${esc(t("qs.placeholder"))}">` +
    `<div class="qs-list"></div>` +
    `<div class="muted qs-hint">${esc(t("qs.hint"))}</div>` +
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
        ? `<p class="muted qs-empty">${esc(t("qs.nothing"))}</p>`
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
// ---- Keyboard shortcuts (Settings → Keyboard shortcuts), stored per browser in settings.keys ----
// A combo is "Ctrl+Alt+Shift+Meta+<KeyboardEvent.code>" (only the modifiers that are pressed), e.g. "Alt+KeyS" or "F13".
// e.code is the physical key, so it works on every keyboard layout; AltGr (= Ctrl+Alt on Windows) only matches a combo
// that really contains Ctrl+Alt. One capture-phase listener handles every action for CM6 and the textarea alike.
const KEY_ACTIONS = [
  { id: "save", def: "Alt+KeyS", where: "editor" },
  { id: "bold", def: "Alt+KeyB", where: "editor" },
  { id: "italic", def: "Alt+KeyI", where: "editor" },
  { id: "link", def: "Alt+KeyL", where: "editor" },
  { id: "quickSearch", def: "Alt+KeyK", where: "app" },
  { id: "edit", def: "", where: "page" },
  { id: "closeEditor", def: "", where: "editor" },
  { id: "back", def: "", where: "page" },
];
const MODIFIER_CODES = /^(Shift|Control|Alt|Meta|OS|AltGraph|CapsLock|NumLock|Fn)/;
function comboFromEvent(e) {
  if (!e.code || MODIFIER_CODES.test(e.code)) return "";
  return [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", e.code].filter(Boolean).join("+");
}
// Readable name: "Alt+KeyS" -> "Alt+S", "Digit1" -> "1", "F13" stays
function keyLabel(combo) {
  if (!combo) return t("settings.keyNone");
  return combo
    .split("+")
    .map((p) => p.replace(/^Key([A-Z])$/, "$1").replace(/^Digit(\d)$/, "$1").replace(/^Numpad/, "Num ").replace(/^Arrow/, ""))
    .join("+");
}
// A combo needs Ctrl/Alt/Meta, or a key that never types text (F1-F24 and a few others), so typing keeps working
function comboAllowed(combo) {
  const parts = combo.split("+");
  const code = parts[parts.length - 1];
  if (parts.some((p) => p === "Ctrl" || p === "Alt" || p === "Meta")) return true;
  return /^F([1-9]|1\d|2[0-4])$/.test(code) || /^(Insert|Pause|ScrollLock|PrintScreen|ContextMenu|Help)$/.test(code);
}
const keyOf = (id) => {
  const custom = settings.keys && settings.keys[id];
  return typeof custom === "string" ? custom : KEY_ACTIONS.find((a) => a.id === id).def; // "" = not set
};
function runKeyAction(id) {
  const textarea = !cmEditor;
  if (id === "save") return save().catch((x) => uiAlert(x.message));
  if (id === "bold") return textarea ? wrapSelection("**", "**") : cmWrapSelection(cmEditor.view, "**", "**");
  if (id === "italic") return textarea ? wrapSelection("*", "*") : cmWrapSelection(cmEditor.view, "*", "*");
  if (id === "link") return textarea ? insertLink() : cmInsertLink(cmEditor.view);
  if (id === "quickSearch") return openQuickSearch();
  if (id === "edit") return openEditor();
  if (id === "closeEditor") return $("closeEdit").click();
  if (id === "back") return goBack();
}
let keyCapture = null; // action id while the settings wait for a new combo
document.addEventListener(
  "keydown",
  (e) => {
    if (keyCapture || $("app").hidden || e.isComposing) return;
    if (document.querySelector(".modal-back")) return; // dialogs and the quick search have their own keys
    const combo = comboFromEvent(e);
    if (!combo) return;
    const act = KEY_ACTIONS.find((a) => keyOf(a.id) === combo);
    if (!act) {
      // Ctrl+S in the editor (when it is not a wiki shortcut): only stop the browser's "Save page as" dialog
      if (editing && combo === "Ctrl+KeyS") {
        e.preventDefault();
        if (keyOf("save")) setStatus(tf("status.useAltS", { key: keyLabel(keyOf("save")) }));
      }
      return;
    }
    const n = index.get(sel);
    if (act.where === "editor" && !editing) return;
    if (act.where === "page" && (editing || !n || n.type !== "page" || currentRender !== renderPageView)) return;
    e.preventDefault();
    e.stopPropagation(); // CM6 must not handle it as well
    runKeyAction(act.id);
  },
  true,
);
// Tooltips and hints that show a shortcut follow the settings
function updateKeyTexts() {
  const k = keyOf("save");
  $("save").title = k ? tf("editor.saveTitle", { key: keyLabel(k) }) : t("editor.saveTitleNoKey");
}

// ---- Start ----
async function init() {
  try {
    // Read the start page BEFORE applyTheme(): its chrome() call rewrites the URL hash
    const startPath = decodeURIComponent(location.hash.slice(1));
    await refresh();
    await loadPins();
    await loadThemes();
    applyTheme(currentThemeId());
    await go(startPath, undefined, { noHistory: true });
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

