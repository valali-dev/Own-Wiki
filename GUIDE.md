# GUIDE: Status, architecture and next steps

This document is for anyone who continues building the project (including a new Claude session or Cline).
The core wiki is finished and runs on the home server. Section 1 is the up-to-date picture; the rest is reference.

## 1. Current state (updated 2026-12-22)

### What exists
- Core wiki: login, shelves/books/chapters/pages, CodeMirror 6 editor with live preview, search, `[[page links]]`,
  image/PDF upload by paste and drag-and-drop, Assets view, collapsible tree, optional autosave, theme system (built-in dark/light, uploadable theme files, see section 16).
- Markdown extras (2026-12-16): in-page anchor links, `[[Page#Heading]]` links, Obsidian-style image sizes (see section 7).
- Page export (2026-12-16): ZIP with the page and its files, and PDF through the browser print dialog (see section 8).
- Quick access (2026-12-20): pins (button next to the search bar), own "Last used" box below the shelves box on the home screen,
  quick search on **Alt+K**, back button in the empty area above the page box, far left next to the side panel (see section 14).
- **Table of contents** (2026-12-21): "Contents" in the left side panel below the folder tree, built from the page headings (h1 = level 1, h2 = level 2 ...), see section 19.
- **Foldable headings** `## Title [-]` / `[+]` (2026-12-21), see section 7.
- **Checkboxes** in task lists can be ticked in the page view and the editor preview (2026-12-21), see section 7.
- **Copy button on code blocks** (2026-12-21), see section 7.
- **Assets view rebuilt** (2026-12-21): new tiles and detail dialog, shows which pages use a file, filter for unused files, see section 12.
- **Resizable side panels** (2026-12-21): drag the edges to change the width or close a panel, drag the line between folder tree and contents, see section 20.
- **Settings** (2026-12-21): account menu → "Settings…", stored per browser: visible spaces and tabs in the editor, scroll sync of editor and preview (section 18).
- **Toasts** (2026-12-21): short confirmations at the bottom right for confirmed actions (saved, created, moved, deleted, pinned,
  copied, uploaded, exported, theme changes), see section 17.
- **Graph view**: all pages as a star map of their links (2026-12-22), see section 25.
- **Diagrams** with Mermaid (```` ```mermaid ````) (2026-12-22), see section 24.
- **Move by drag and drop** with undo (2026-12-22): tree, cards and breadcrumbs, see section 23.
- **Tags, backlinks, link suggestions** (2026-12-22): `tags: a, b` in the first line, "Linked from" in the side panel, `[[links]]` follow a rename, see section 22.
- **Syntax highlighting and callouts** (`> [!WARNING]`) (2026-12-22), see section 7.
- **Trash and versions** (2026-12-22): deleted pages, folders and assets go to a trash for 30 days, older texts of every page can be compared and restored, see section 21.
- **Advanced themes** (2026-12-22): a theme file may have a `style` block (patterns, borders, ornaments, fonts, icons, effects), see section 16 "Advanced themes".
- **Theme system** (2026-12-21): themes are JSON files, simple ones with colours and texts only; upload, install, uninstall and delete them in
  the Themes view (account menu → "Manage themes…"); every visible text is in `DEFAULT_TEXT` and can be changed by a theme.
  The Empire is no longer an easter egg but a normal theme file (`mdwiki/themes/empire.json`), see section 16.
- New name **Grimoire** with its own logo (2026-12-21, see section 12 "Name, logo and favicon"); the logo is the same in every theme.
- Package 2 (2026-12-20): **all shortcuts use Alt, not Ctrl** (Alt+S, Alt+B, Alt+I, Alt+L, Alt+K), the Save button saves and closes the editor
  (Alt+S saves and stays), loading indicator for every request, icons in the Actions panel, log-in lasts 1 day (see section 15).
- Backup download (`tar.gz` of `data/`, includes `pins.json`) and a weekly cron backup on the server (the script is NOT part of the repo).

### Known issues and open points
1. Fixed 2026-12-21: `[[#Heading]]` rendered as "Page not found" because the renderer read the current page from `globalThis.sel`,
   but `sel` is a `let` variable (never on `globalThis`). It now uses `sel` and only falls back to `globalThis.sel` (test/render.js).
   `[[Page#Heading]]` worked in the Playwright test; if it still fails in a real browser, note which page and heading.
2. Fixed 2026-12-21: the page export kept every link in its original spelling (`%20` stays `%20`), longest URLs first; test in `smoke.js`.
3. The Docker image broke once because a new top-level folder (`lib/`) was not copied by the `Dockerfile` (fixed 2026-12-16).
   Lesson: every folder `server.js` needs at runtime must be listed in the `Dockerfile` (Node tests run from the source tree and do not notice).

### Planned (not built yet)
- Optional: footnotes, math (KaTeX),
  HTTPS via `tailscale serve` (then `COOKIE_SECURE=true`).
- Agreed packages (2026-12-22), built and tested one after the other: A trash and versions (done, section 21); B syntax highlighting and callouts
  (done, section 7); C backlinks, links updated on rename, `[[` suggestions, tags (done, section 22); D drag-and-drop in the tree (done, section 23); E Mermaid diagrams (done,
  section 24); F graph view of the `[[links]]` (done, section 25). All packages are finished.

### Test status (run on the theme system, Linux, 2026-12-21)
| Test | Result |
|---|---|
| `node test/render.js` (renderer, XSS, wiki links, anchors, image sizes, mdWithLines) | all passed |
| `node test/assets.js` (assets API, usage search, logo, wordmark and favicon files) | 37 passed, 0 failed |
| `node test/zip.js` (ZIP writer) | 9 passed, 0 failed |
| `node test/cm6-vendor.js` | not run this time (vendor files unchanged) |
| `node test/app-lint.js` | OK |
| `node test/smoke.js` (server API, security, export, page export incl. names with spaces, sessions) | 74 passed, 0 failed |
| `node test/pins.js` (pins API, validation, rename/delete keep pins in step) | 19 passed, 0 failed |
| `node test/links.js` (tags, links, same rules as the browser, rename) | 28 passed, 0 failed |
| `node test/history.js` (versions, trash, restore, backup content, diffLines) | 41 passed, 0 failed |
| `node test/themes.js` (themes API, validation incl. advanced themes, bundled Empire, reserved folder) | 53 passed, 0 failed |
| `node test/texts.js` (text keys, theme colours, bundled themes, advanced theme CSS and fonts, highlight.js languages, Mermaid offline, Dockerfile) | 23 passed, 0 failed |

Browser test with Playwright/Chromium against a local server (2026-12-20): back button (with and without history), pin/unpin, pins menu
and click, quick search (empty list = last used, typing, Enter, "No match", Esc), "Last used" box and click, rename keeps pin and last used,
texts of the new elements. No JavaScript errors. The theme system has its own browser test (section 16). NOT yet tested on the home server (Docker).

On Windows `smoke.js` has exactly 2 expected failures in the section "Sessions + restart": the test stops the server with
`srv.kill()`, a hard kill on Windows (no SIGTERM), so the graceful shutdown that writes `.sessions.json` never runs.
Session persistence was confirmed in the Docker test (`docker compose restart` keeps you logged in).

### What is NOT tested in a browser
- Alt+B / Alt+I / Alt+L / Alt+S were tested with Playwright (Chromium) in CM6 and in the textarea fallback, NOT yet by hand on the server and NOT in Firefox
  (Firefox uses Alt+letter for its menu bar; the wiki calls `preventDefault()`, which should stop it).
- Uploading PDF and SVG files.
- **Page export**: the two buttons, the ZIP download (blob + temporary link click) and the printed/PDF output (`@media print`,
  `#printTitle`, theme override). Only the route and the ZIP writer are covered by Node tests. The Docker image with `lib/` has not been
  rebuilt on the server yet.
- Browser test of the Markdown extras on the server, 2026-12-16: reported working were the image sizes and in-page anchor links
  (including a duplicate heading); reported NOT working were `[[Page#Heading]]` and `[[#Heading]]` (known issue 1). Not reported:
  anchor links inside the editor preview, scrolling after opening another page through `[[Page#Heading]]`, and old pages with images.
- Login brake and real sessions are covered by `test/smoke.js` and the Docker test, not by an automatic browser test.
- Browser tests that were done on the home server (Docker), 2026-11-21 and 2026-11-22: login, create shelf/book/page, editor with
  live preview, Ctrl+S, dialogs, search, rename/move/delete, theme switch, image paste and drag-and-drop, Download backup,
  collapsible tree, autosave, `[[links]]` (click, back/forward), unsaved-changes prompt. Mobile layout is read-only on purpose.

## 2. Goal and design decisions (please keep)

Similar to BookStack, but: just one user, Markdown only (GitHub Flavored Markdown), no database, files on disk.
Access only on the home network and via Tailscale, so no HTTPS of its own is needed.

- **No database.** Files on disk are the only source of truth. The search index may at most live in memory.
- **Markdown only**, no WYSIWYG. This avoids lossy conversion as with BookStack.
- **One password, one user.** Do not add user management.
- **Images live in `data/assets/`** and are embedded with paths like `/files/assets/name.png`.
- **All file access goes through `safePath()`** in `server.js`. New endpoints must use it as well.
- **Never display Markdown as unfiltered HTML.** Raw HTML is escaped in the `html` renderer of `md()` and URLs go through `safeUrl()`, even if only I write.
- **Shelf/Book/Chapter come from folder depth**, not from extra files or a database.
- **Square design and own dialogs** (see section 5): no `border-radius`, no `prompt`/`confirm`/`alert`.
- **Mobile layout is read-only on purpose (checked by the user).** Editing is only meant for the desktop layout. Do not 'fix' this.
- **Autosave stays off by default** (decided before there were versions; since section 21 an accidental deletion can be undone).
- **The server has no npm dependencies** (no `package.json`). New server code uses only the Node standard library.

## 3. Where things live

```
GUIDE.md, README.md    only in the repo root, there is no copy in mdwiki/ (do not create one)
mdwiki/server.js       backend (Node standard library only)
mdwiki/lib/zip.js      ZIP writer used by GET /api/export-page
mdwiki/lib/history.js  versions of pages and trash (section 21)
mdwiki/public/         index.html, app.js, theme-style.js, wiki-meta.js, graph.js, cm-editor.js, style.css, img/, fonts/, vendor/ (marked, highlight.js, mermaid, cm6)
mdwiki/test/           render.js, assets.js, zip.js, cm6-vendor.js, app-lint.js, smoke.js, pins.js, history.js, links.js, themes.js, texts.js
mdwiki/themes/         themes bundled with the app (empire.json, elderwood.json), copied into data/themes/ on the first start
mdwiki/tools/          fetch-cm6.mjs
mdwiki/Dockerfile, docker-compose.yml, .env.example, .dockerignore
temp-files/            scratch only, ignored by git: portable Node.js v22.14.0 and test logs
```

- Node is NOT installed on the Windows development machine and not on PATH. Run tests with the portable binary, e.g.
  `& '...\temp-files\node\node-v22.14.0-win-x64\node.exe' mdwiki\test\render.js`
- There is no offline demo (`demo/`) in this repository and none is planned. Test the frontend against the real server
  (see sections 9 and 10).
- `.dockerignore` excludes `data`, `node_modules`, `.git`, `.env`, `temp-files`, `test`, `tools`, `demo`. Everything else in `mdwiki/` goes into the image only if the `Dockerfile` copies it (`server.js`, `lib/`, `public/`).

## 4. Backend and frontend overview

### Backend (`server.js`, no dependencies)
- Password login (`POST /api/login`), session cookie (HttpOnly, SameSite=Strict, valid **1 day** from the log-in: `SESSION_MS`), brake on failed attempts (1 s, 2 s, 4 s ... max. 30 s, global).
  Sessions are stored as SHA-256 hashes in `data/.sessions.json` and survive restarts (graceful SIGTERM shutdown writes them).
  On start-up, saved sessions are cut down to `SESSION_MS` (old 30-day sessions end at most 1 day after the restart).
- Read/write pages (`GET/PUT /api/page`), atomic writes (temp file + rename). Create, rename/move and delete folders.
- Tree (`GET /api/tree`), full-text search (`GET /api/search?q=`, simple file scan, enough for private amounts of data).
- Image/PDF upload (`POST /api/upload?name=x.png`, raw data in the body) to `data/assets/`, served at `/files/assets/...`.
  Allowed types: png, jpg, jpeg, gif, webp, svg, pdf. SVG files are served with a restrictive Content-Security-Policy.
- Assets list and delete (`GET /api/assets`, `DELETE /api/asset?name=`).
- Backup export (`GET /api/export`: the data folder as `.tar.gz` through `tar` in Alpine, without `.sessions.json`) and page export
  (`GET /api/export-page`, see section 8).
- Protection against path tricks (`..`, dotfiles), `.md` pages only, `.md` files are never served from `/files/`.

### Frontend (`public/`)
- Login, top bar with search and the views Shelves / Books / Chapters / Assets, account menu (theme switch, Download backup, log out).
- Shelves → Books → Chapters → Pages, breadcrumbs, side navigation with collapsible folders, "Details" and "Actions" panels, cards.
- Editor with two modes, "Markdown" and "Markdown + Preview" (the choice is remembered), Save button = save and close, Alt+S = save and stay, optional autosave,
  unsaved-changes warning.
- **Markdown renderer = `marked`** (GFM), served locally from `public/vendor/marked.umd.js` (works offline). `md()` in `app.js` is a thin
  wrapper: raw HTML in the text is **escaped, not rendered**, and link/image addresses must pass `safeUrl()` (only http, https, mailto, tel,
  relative paths, `#anchors`). If the library fails to load, the page shows the plain text. Not supported: footnotes (marked has none).
  If you change `md()`: run `node test/render.js` and keep the "escape first" rule.
- The current page is kept in the URL hash (`#Technik/Homelab/Docker.md`), so reloading returns to it. A `hashchange` listener calls `go()`
  (unless the page is already shown), so browser back/forward work.
- Themes: built-in dark (default) and light plus uploaded theme files, chosen in the account menu (a line separates them from the entries below) and remembered per browser (section 16).
  **Every new UI text goes into `DEFAULT_TEXT` (English) and is used with `t("key")` / `tf("key", {vars})`, never as a plain string.**
  `node test/texts.js` fails if a key is used but missing in `DEFAULT_TEXT`.
- Collapsible tree (`collapsedFolders` in `localStorage`, `toggleCollapsed()`, `ensurePathExpanded(path)`). `ensurePathExpanded()` is called in
  `go()` BEFORE `showPage()`/`showFolder()`, not in `renderNav()`: otherwise the tree would be drawn before it is expanded, and the user could
  not collapse the folder that contains the current page.
- Autosave: toggle `#autosaveToggle` in the editor bar, off by default, remembered in `localStorage`, 3 s debounce, goes through `save({ autosave: true })`.
- Lesson from the first browser test: a `const` that is reassigned is a runtime error that no Node test catches. Test every frontend change in a real browser.

## 5. UI conventions (read this before touching the frontend)

### Structure: Shelves, Books, Chapters, Pages

There is **no extra metadata**. The type of a folder comes only from its depth on disk:

| Depth | Name | Example in `data/` |
|---|---|---|
| 1 | Shelf | `Technik/` |
| 2 | Book | `Technik/Homelab/` |
| 3 and deeper | Chapter | `Technik/Homelab/Server/` |
| `.md` file anywhere | Page | `Technik/Homelab/Server/Docker.md` |

This is computed in `buildIndex()` in `app.js`. Each type has its own color (`--c-shelf`, `--c-book`, `--c-chapter`, `--c-page`). The "New <kind>" button and the new-folder prompt use the depth of the current folder; depth 3 and deeper is always "chapter".

### Colors and theme

All colors are CSS variables at the top of `style.css`: one block for light (`:root`), one for dark (`[data-theme="dark"]`). Custom themes override them on `html.custom-theme` (section 16).
New colour variables must also be added to `THEME_COLORS` and `BUILTIN_COLORS` in `app.js` (checked by `test/texts.js`).
Use the variables, never hard-coded colors, so all themes keep working. The accent color is `--accent`, danger is `--danger`.
`--head` is the background of the top bar (a dark navy in the dark theme), it is NOT a text color; use `--head-text` for text.

### Square design

Rounded corners are switched off by **one global rule** at the end of `style.css`:

```css
*, *::before, *::after { border-radius: 0 !important; }
```

The only exception are advanced themes with `corners: rounded/round` (section 16).
Do not add `border-radius` to new components, it would have no effect. Shadows are hard and offset (`4px 4px 0 ...`), not soft.
To bring back round corners, remove that one rule.

### Own dialogs (never use `prompt`, `confirm` or `alert`)

The browser's built-in pop-ups look different on every system and cannot be styled, so `app.js` has its own versions.
They live at the top of `app.js`, their styles (`.modal`, `.modal-back`, ...) at the end of `style.css`.

| Instead of | Use | Returns |
|---|---|---|
| `prompt(text, value)` | `await uiPrompt(text, value)` | the entered text, or `null` if cancelled |
| `confirm(text)` | `await uiConfirm(text)` | `true` / `false` |
| `alert(text)` | `await uiAlert(text)` | nothing (closes with OK) |

Rules:
- They are **asynchronous**. The calling function must be `async`, and the call needs `await`.
- Enter confirms, Esc or a click next to the dialog cancels.
- A message containing the word "delete" gets a red "Delete" button.
- The text is inserted as plain text, never as HTML.
- The only native pop-up that remains is the browser's "leave this page?" warning (`beforeunload`). Browsers do not allow replacing it.

## 6. Editor and uploads

### CodeMirror 6 editor
- Visible whitespace: `highlightWhitespace()` in a `Compartment`, switched by `createEditor({ showSpaces })` and `setShowSpaces(on)`;
  the faint middle dot is styled in the editor theme (`.cm-highlightSpace`, colour from `--muted`). The textarea fallback cannot show it.
- `tools/fetch-cm6.mjs` downloads CodeMirror 6 and all dependencies as ES modules from jsDelivr (`+esm` bundles), rewrites every CDN import to a
  flat local file name, saves the licences and verifies the result. Re-run `node tools/fetch-cm6.mjs` from `mdwiki/` to refresh the editor libs.
- `public/vendor/cm6/` holds 21 vendored packages (~460 KB, fully offline). Flat naming (`@codemirror__view.js`, slash replaced by `__`) so `./name.js`
  imports resolve from every file. `VERSIONS.txt` lists the versions, `LICENSES/` the licences.
- `public/cm-editor.js` is the glue module. It exports `createEditor(host, { value, onUpdate, onCommand })` and returns
  `{ view, getValue, setValue, focus, setDisabled }`. It uses the Markdown language, a `HighlightStyle` built only from the CSS variables of
  `style.css` (headings use `--head-text`, NOT `--head`), bracket matching, history, line wrapping, an editable `Compartment`, and a keymap that
  has only `indentWithTab` plus the default keymaps: the wiki shortcuts are handled in `app.js` (section 18, configurable).
- `app.js` loads it lazily with `import("./cm-editor.js").catch(() => null)` and keeps the `<textarea id="editor">` as fallback. Helpers:
  `editorValue()`, `setEditorValue()`, `setEditorDisabled()`, `editorFocus()`. `#cmHost` is shown when CM6 is active, `#editor` otherwise.
  `pageContent` changes only in `save()`, never in the `onUpdate` callback. The global Alt+S handler is guarded with `if (e.defaultPrevented) return;`.
- Shortcuts are configurable per browser (section 18). Defaults use Alt (Alt+S/B/I/L/K); Ctrl+S while editing only blocks the browser's
  "Save page as" and shows "Use <save key> to save".
- Bold/italic/link shortcuts: with a selection they wrap it and keep the inner text selected; with an empty selection they insert prefix+suffix and
  put the cursor between them; link inserts `[selected](url)` and selects `url`. CM6 uses `state.changeByRange`.
- `test/app-lint.js` fails if `app.js` contains `$("#...")`: in `app.js` `$` is `getElementById`, so a `#` never finds the element.

### Images and PDFs by paste and drag-and-drop
- `uploadFiles(files)` validates the type (png, jpg, jpeg, gif, webp, svg, pdf), names pasted screenshots `pasted-YYYYMMDD-HHMMSS.png`, POSTs to
  `/api/upload`, shows an "Uploading..." status, reports errors with `uiAlert` and returns the markdown lines. PDFs get a normal link `[name](url)`,
  everything else `![name](url)`.
- `insertMarkdownAtCursor(markdown)` inserts at the cursor in CM6 (`view.dispatch`) and in the textarea (`selectionStart` + `input` event), marks the page dirty and updates the preview.
- `paste` / `drop` / `dragover` handlers sit on `#cmHost` and `#editor` and only act when files are present (normal text paste/drop passes through).
  They are registered ONCE by `registerEditorFileEvents()` in `showApp()` and survive CM6 destroy/create cycles.
- Browser tested 2026-11-21 with PNG: paste a screenshot, drag a PNG, insert at cursor, preview, save and reload, a `.txt` drop shows the "not allowed" popup.
  NOT tested: PDF, SVG, the textarea fallback.

## 7. Wiki links and Markdown extras

### Wiki links `[[...]]`

Syntax:
- `[[Page name]]` link with the page title as label
- `[[Page name|Custom label]]` link with custom label
- `[[path/to/page]]` link using the path (without `.md`)
- `[[Page name#Heading]]`, `[[Page name#Heading|Label]]`, `[[#Heading]]` (current page), `[[path/to/page#Heading]]` link to a heading (**known issue 1: not working in the browser yet**)
- Spaces around the name and the label are trimmed.

Resolving rules:
1. **Path form** (`[[path/to/page]]`): treated as a path without `.md`, looked up directly in the index.
2. **Title form** (`[[Page name]]`): matched against page titles (file name without `.md`), case-insensitive.
3. **Multiple matches**: prefer the page in the same book (depth-2 folder) as the current page; otherwise the first by path order.
4. **Not found**: renders as `<span class="wikilink-missing" title="Page not found">` (muted, dashed underline, not clickable).
5. **With `#`**: first the whole string is tried as a page title (a title may contain `#`). Only if that fails, it is split at the first `#` into page part
   and heading part. An empty page part means the current page (`globalThis.sel`; missing = not found). Default label without explicit label: `Page name > Heading` (just `Heading` for `[[#Heading]]`).

Clicking:
- A found link is rendered as `<a href="#ENCODED/PATH" data-p="RAW/PATH.md">` (heading links add `data-a="HEADING"`). The click handler on `#view`, `#crumbs` and
  `#tree` calls `preventDefault()` and `go(data-p, data-a)`; `go()` also handles the unsaved-changes prompt. `href` stays encoded so that "open in new tab" works.
  **`data-p` must hold the DECODED path** (the index is keyed by the raw path).
- `go(path, anchor)`: if `anchor` is set and `path === sel` (already on that page), it only scrolls; otherwise it loads the page and then scrolls. An unknown heading opens the page at the top, no error.
  The URL hash keeps only the page path, never the heading.
- In the editor preview (`#preview`) wiki links do nothing, so unsaved edits cannot be lost.

Security: name and label are HTML-escaped, the `href` passes `safeUrl()`, XSS attempts like `[[<img src=x onerror=alert(1)>]]` render as plain text,
code spans and code blocks are NOT processed for wiki links.

### In-page anchor links `[text](#heading)`
- Headings get a `data-hid` attribute with a slug (`slugifyHeading()`: lowercase, unicode letters and numbers kept, punctuation removed, spaces to `-`).
  Example: `## Änderungstabelle` gives `data-hid="änderungstabelle"`. Duplicate headings within one `md()` call get `-1`, `-2`, ... (counter reset at the start of `md()`).
- Anchor links render as `<a href="#slug" data-anchor="decoded-heading">` with **no `target="_blank"`** and no `rel`.
  (Before 2026-12-16 every link opened a new tab, which loaded the start page.)
- Clicking scrolls the `.md-body` (in `#view`) or `#preview` to the matching heading via `scrollToAnchor(root, anchor)`; `location.hash` does NOT change.
- Why `data-hid` and not `id=`: the same content can be in `#view` and `#preview` at once, and ids like `status`, `search`, `view` would collide with app elements.
- `[data-hid]` has `scroll-margin-top` in `style.css`.

### Image size, Obsidian style `![Alt|WxH](url)`
- `![Alt|300x200](image.png)` width 300, height 200; `![Alt|300](image.png)` width 300, height automatic; `![|300](image.png)` empty alt, width 300.
- Only integers from 1 to 4000 count as a size; otherwise the `|...` stays part of the alt text. marked 18 passes the raw alt text in `text`, which is escaped exactly once with `esc()`.
- Output: `<img alt src width height style="width:Wpx;max-width:100%;height:auto[;aspect-ratio:W / H]">`, built only from the validated integers.
- The Markdown stays valid in other viewers (the `|WxH` is part of the alt text), which is why this syntax was chosen over `=300x200`.
- In GFM tables the author must write `\|`; this case is covered by a test.

### Copy button on code blocks (added 2026-12-21)
- `addCodeCopyButtons(root)` in `app.js` wraps every `<pre>` of the page view and the editor preview in `.code-wrap` and adds `.code-copy` at the top right.
  It runs on the finished HTML, so `md()` and its tests are unchanged. The button is outside the `<pre>`, so it does not move when long lines are scrolled.
- Copies the plain code without the last line break (a command pasted into a terminal does not start by itself). Toast `code.copied`; hidden in print.
- `copyText(text, message)` is the one place that writes to the clipboard (also used by the Assets view), with the fallback for plain http.
- Tested with Playwright (2026-12-21): clipboard content with the Clipboard API and with the plain http fallback, long lines, preview, print.

### Syntax highlighting (added 2026-12-22)
- `highlightCode(root)` colours code blocks **with a language** (```` ```bash ````) in the page view, the editor preview and the Versions view. No language or an
  unknown one = plain text, nothing is guessed. Blocks over 100,000 characters stay plain.
- `public/vendor/highlight.min.js` = highlight.js 11.13.0 (BSD-3, `highlight.LICENSE`) from the npm package `@highlightjs/cdn-assets`: the common build plus
  `dockerfile, powershell, nginx, dos, apache, properties, http` appended. It is loaded once, only when a page has such a block. `conf` and `env` count as `ini`.
- To add a language: append `languages/<name>.min.js` of the same version to the file.
- Colours (`.hljs-*` in `style.css`) come from the four level colours of the theme mixed with `--fg`, so every theme fits without extra keys. Print is black.
- The copy button still copies the plain text.

### Callouts `> [!WARNING]` (added 2026-12-22)
- Same syntax as GitHub: a quote whose first line is `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`. Text behind the marker is an own title
  (`> [!TIP] Faster restart`, like in Obsidian). Unknown names stay a normal quote.
- `blockquote` renderer in `mdParser` → `<div class="callout callout-warning">`; the title comes from `callout.*` in `DEFAULT_TEXT`, icons are `#i-note` ... `#i-caution`.
- Theme colours `note, tip, important, warning, caution` (optional; without them the defaults of the theme's `base` are used), advanced themes: `callout`.
- Tests: `test/render.js`; Playwright (2026-12-22): five themes with measured contrast (all at least 4.5 : 1), checkbox in a callout, preview, print, copy.

### Foldable headings `## Title [-]` (added 2026-12-21)
- Own extension (GFM has nothing for this; GitHub only knows the HTML tag `<details>`, and the wiki escapes HTML). `[-]` at the end of a heading = foldable, starts closed;
  `[+]` = foldable, starts open. There must be a space before the bracket. `\[-]` stays normal text. The marker is not shown and not part of the anchor (`#title`).
- The `heading` renderer sets `data-fold="closed|open"`; `setupFolds()` adds the arrow right of the text, `applyFolds()` hides (`.folded`) every sibling up to the next
  heading of the **same or a higher level** (so a closed `##` also hides its `###`).
- The state is only on the screen; opening the page again starts as written. In the editor **preview** everything starts open, and the state is kept while typing (`previewFolds`).
- Jumps open closed sections (`revealFold()`): in-page links, `[[Page#Heading]]`, the contents in the side panel, "Used on" in the Assets view.
- Print / PDF always shows everything (`.folded` only applies to `@media screen`). Typical use: a hand-written table of contents at the top of a page.
- Tests: markers in `test/render.js`; Playwright (2026-12-21): folding, levels, nested, keyboard, jumps, preview while typing, side panel, print.

### Checkboxes that can be ticked (added 2026-12-21)
- Task lists (`- [ ] text`) can be ticked in the page view and in the editor preview. This is the **only** edit possible outside the editor (user's decision).
- `findTask(src, nr)` (Markdown block of `app.js`, tested in `test/render.js`) finds the one character to change. A `[ ]` in a code block looks the
  same in the text, so a candidate only counts if changing it changes exactly checkbox `nr` in the rendered output. If nothing fits, nothing is changed.
- **Page view** (`tickInPage()`): saved at once, without a toast (like autosave). Ticks are saved one after the other (`taskQueue`). Before each save the page is
  read again: if it was changed on another device, nothing is written, the page is reloaded and a dialog says so (`task.changed`). `openEditor()` waits for the queue.
- **Preview** (`tickInEditor()`): a normal change in the editor, so undo works, and it is saved with Save or autosave. The preview keeps its scroll position.
- Works on the phone too, although the mobile layout is otherwise for reading only.
- Tested with Playwright (2026-12-21): both views, quick clicks, reload, code block with the same text, change on another device, no connection, undo, textarea fallback.

## 8. Page export (ZIP and PDF), added 2026-12-16

### Route `GET /api/export-page?path=<page path>` (login required)
- `safePath()`, `400` if the path does not end in `.md`, `404` if the page is missing.
- Scans the page text for `/files/` URLs (`](/files/...)`, `](</files/...>)`, `src="/files/..."`, `href="/files/..."`). Each URL is percent-decoded with `dec()`,
  the `/files/` prefix is stripped, and the result is checked with `safePath()` and `stat`. Files that do not exist, end in `.md` or are rejected by `safePath()`
  are **skipped silently** and their link stays untouched. Duplicates are collected once. More than **100 MB** in total gives `413 {"error": "Export too large"}`.
- The ZIP is built in memory by `buildZip(entries)` in `lib/zip.js` (dependency-free: local file headers, central directory, end record; method 8 through
  `zlib.deflateRawSync` when smaller, else method 0; CRC-32 through `zlib.crc32` if present, otherwise a local table; UTF-8 flag bit 11; DOS date/time; no zip64, no encryption).
- ZIP content: the first entry is the page file (e.g. `Docker.md`) with every collected `/files/<rel>` rewritten to the relative `<rel>`
  (see known issue 2 about the decoding), then one entry per collected file under its relative path (e.g. `assets/x.png`). The image size syntax is untouched and
  `[[wiki links]]` are NOT converted. The stored page is never changed.
- Response: `200`, `application/zip`, `X-Content-Type-Options: nosniff`, `Content-Disposition: attachment` with an ASCII fallback `filename=` and `filename*=UTF-8''...`.

### Frontend
- `index.html` has two buttons in the Actions panel below "Rename / Move": **Export Markdown (ZIP)** (`#exportMd`) and **Export PDF** (`#exportPdf`), both enabled only when
  a page is selected and the editor is closed (same rule as Edit). Texts: `act.exportMd`, `act.exportPdf`, `status.preparingExport`.
  `#printTitle` sits directly above `#view` and is hidden on screen.
- ZIP button: `fetch` with credentials, status text through `setStatus`, blob + temporary link click, file name from `Content-Disposition` (fallback `<page name>.zip`),
  errors through `uiAlert`.
- PDF button: sets `#printTitle` and `document.title` to the page name (so the browser proposes it as file name), calls `window.print()`, and a one-time `afterprint`
  listener restores both.
- `style.css` has one `@media print` block plus `@page { margin: 15mm; }`: it hides the app chrome, dialogs and overlays, lets the document flow across pages
  (`height: auto; overflow: visible; display: block`), forces a light look for ALL themes by overriding every CSS variable with `html[data-theme]` (custom themes only apply
  on screen), and keeps content readable across page breaks (underlined dark links, wrapping `pre`,
  `break-inside: avoid` for images, code, table rows and quotes, `break-after: avoid` for headings).

### Tests
- `test/zip.js`: ZIP magic, round trip, names and order, CRC-32, deflate vs stored, empty file, incompressible data.
- `test/smoke.js`, section "Export page": 401 without login, 404 missing page, 400 without `.md`, ZIP magic and content type, exactly two entries, identical image bytes, CRC check,
  relative link rewrite, untouched links (missing file, `.md` link, `../` link, wiki link), stored page unchanged, a page without files gives a one-entry ZIP.

## 9. Running locally (without Docker)

Run from `mdwiki/`. Node is not on PATH on the Windows machine, use the portable one (see section 3). In PowerShell:

```powershell
$env:APP_PASSWORD = "test"
$env:DATA_DIR = ".\data"
& '...\temp-files\node\node-v22.14.0-win-x64\node.exe' server.js
```

The console prints `mdwiki running on port ...`; open that address in the browser (`http://localhost:<port>`). `data/` is ignored by git.

## 10. Docker, first test and operating the server

- Docker: `Dockerfile` (node:22-alpine, copies `server.js`, `lib/`, `public/`, runs as user `node`, UID 1000) and `docker-compose.yml` (volume `./data:/data`,
  ports `192.168.1.100:3100:3000` and `100.100.53.111:3100:3000`, password from `.env`). The data folder must be writable by UID 1000 (`sudo chown 1000:1000 data`).
  Ports are bound to specific interfaces, not all interfaces.
- The Docker image was built and tested on the home server on 2026-11-21 (login, create shelf/book/page, editor, restart keeps sessions and data, image paste and drag-and-drop, backup button).

### First test on the server (10 minutes)
1. Run the README steps (copy `.env.example` to `.env`, set password, `chmod 600 .env`, create the data folder with `chown 1000:1000`, `docker compose up -d --build`), open `http://SERVER-IP:3100`.
2. Test login (wrong password, then the right one).
3. Create a shelf, a book and a page, write text with `**bold**`, Alt+S, reload the page.
4. Check that `data/Shelf/Book/Page.md` really exists on the server.
5. Try rename/move and delete: the own dialogs must appear, not the browser's.
6. Restart the container (`docker compose restart`): pages must still be there and you stay logged in.

### Operating the server
- **Update after code changes:** `git pull` in the clone of the repo on the server, then `docker compose up -d --build` in `mdwiki/`. A plain `docker compose restart` is NOT enough, because
  `public/` and `lib/` are baked into the image. Check with `docker compose ps` that `mdwiki` is `Up` and shows port `3100`; if the ports are missing, use `docker compose up -d --force-recreate`.
  Data and sessions survive a rebuild. After the update press Ctrl+F5 in the browser (cached JS/CSS).
- **Refresh the base image** (security updates of `node:22-alpine`) from time to time: `docker compose build --pull`, then `docker compose up -d`.
- **Backups:** the "Download backup" button in the account menu, plus a weekly cron job on the server (Friday 20:00, kept 60 days; the server is off at night). The backup script is NOT part of the repo.
  The backup skips dot files.

## 11. API quick reference

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/login` | `{password}` |
| POST | `/api/logout` | Log out |
| GET | `/api/session` | checks whether logged in |
| GET | `/api/tree` | Tree of folders and pages |
| GET | `/api/page?path=A/B.md` | Read page |
| PUT | `/api/page` | `{path, content, auto?}` save/create; `auto: true` = autosave or ticked checkbox (keeps fewer versions) |
| POST | `/api/folder` | `{path}` create folder |
| POST | `/api/rename` | `{from, to}` rename/move, updates `[[links]]`; answers `{linksIn: number of changed pages}` |
| GET | `/api/links` | `{pages: [{path, tags, links: [paths]}]}` of every page |
| DELETE | `/api/item?path=` | Move page or folder to the trash |
| GET | `/api/history?path=` | `{current: {time, size}, versions: [{time, size}]}`, newest first |
| GET | `/api/history/version?path=&time=` | `{content}` of one version |
| GET | `/api/trash` | `{days, items: [{id, path, type, pages, deletedAt, daysLeft}]}` |
| POST | `/api/trash/restore` | `{id}` → `{path}` (may be a free name like `Page (restored).md`) |
| DELETE | `/api/trash?id=` or `?all=1` | Delete one entry or everything for good |
| GET | `/api/assets` | List files in `data/assets/` with ready-made Markdown |
| DELETE | `/api/asset?name=` | Move one uploaded asset from `data/assets/` to the trash (plain file name only; 400 on bad names, 404 if missing) |
| GET | `/api/search?q=` | Full-text search |
| POST | `/api/upload?name=x.png` | Upload image or PDF (raw data in the body) |
| GET | `/api/export` | Backup: data folder as `.tar.gz` (with `.history/` and `.trash/`, without `.sessions.json`) |
| GET | `/api/export-page?path=` | Export one page as a `.zip` (the page plus the `/files/` files it uses) |
| GET | `/api/pins` | `{pins: [paths]}` (empty list if `data/pins.json` is missing) |
| PUT | `/api/pins` | `{pins: [paths]}` replace the pin list (validated, see section 14) |
| GET | `/files/assets/x.png` | Serve file (never `.md`) |

## 12. Assets view (rebuilt 2026-12-21)

`showAssets()` / `renderAssets()` in `app.js` (top-nav button "Assets") lists the files in `data/assets/` (the folder editor uploads land in) through `GET /api/assets`.

- **Tiles** (`.asset-card`): picture, name, "Used on n pages" / "Not used", and a copy icon (Markdown link). Everything else, delete included, is in the
  detail dialog, so nothing dangerous sits next to the copy button. PDFs show a "PDF" box; their Markdown is a normal link `[name](url)`.
- **Header:** filter All / Not used (`assetFilter`) and an Upload button (`#assetFile`); files can also be dropped anywhere on the view
  (one set of drag events on `#view`, active while `#assetsDrop` exists; `assetDragCount` keeps the highlight from flickering).
- **Detail dialog** (`openAssetDialog()`, `.modal.asset-dlg`): title bar with name and close button (never on top of the picture), picture left,
  right "Used on", details (dimensions, size, date) and actions (copy, open in new tab, delete set apart). Closes with ×, Esc or a click
  outside; Tab stays inside. PDFs open this dialog too (before: a new tab). Below 760 px everything is stacked.
- **Used on** (`assetUsage()` / `assetNamesIn()` in `server.js`): on every `GET /api/assets` all pages are searched for `/files/assets/<name>`
  (Markdown images and links, `<...>` URLs, HTML `src`/`href`, `%XX` spellings, names with brackets). Nothing is stored, so it is always up to date, also after
  renames. Each file has `usedIn: [{path, count}]`, plus `size` and `mtime`. An example inside a code block counts as a use too (better than a wrong "Not used").
- A click on a page in "Used on" (`openAssetPage()`) opens it, scrolls to the file and frames it briefly. The back arrow returns to the Assets view (`NAV_ASSETS` in `navStack`).
- **Delete:** confirm dialog, with its own text when no page uses the file (`assets.confirmDeleteUnused`), then `DELETE /api/asset?name=`. The server rejects
  empty names, names with `/`, `\` or NUL, dot files and anything where `path.basename(name) !== name` (400), 404 when the file is missing. Deleted files only come back from a backup.
- **Copy:** `navigator.clipboard` only in a secure context; on plain `http://<LAN-IP>:3100` the code falls back to a hidden `<textarea>` + `document.execCommand("copy")`.
- Icons: `i-assets` (now a picture icon), `i-copy`, `i-upload`, `i-open`, `i-close`. Transparent pictures get a light checked background.
- Tested with Playwright (2026-12-21): tiles, filter, copy, dialog (mouse, Esc, focus, tall picture, low window, phone width, light theme), usage list,
  jump to the picture and back, delete with confirm, upload by button and by drop (exactly once). Usage search in `test/assets.js`.

### Name, logo and favicon (updated 2026-12-21)

- The wiki is called **Grimoire** (text `logo.title`: browser tab, top bar, login, home heading; a theme could change it). The repo and the folder `mdwiki/` keep their names.
- `img/grimoire-logo.svg`: white open book on transparent; the fangs ("Pretty fangs" by Lorc, game-icons.net, CC BY 3.0, credit in README.md) and the text lines are cut out with an SVG mask.
  It is NOT used as `<img>`: `.logo-mark` in `style.css` uses it as a CSS `mask`, so the logo takes the text colour (`currentColor`): white in the top bar, `--accent` on the login (`.logo-mark.logo-big`).
  Size in the top bar: 48px box, because the SVG has empty space above and below; the book itself is then 33px high, the same as the wordmark. On mobile (below 760 px) it stays at 32px.
- **Wordmark** (2026-12-21): `img/grimoire-wordmark.svg` is the word "Grimoire" in the font "FairydustB" (Marcel de Jong, "100% Free" on dafont,
  embedding flag unrestricted), converted to outlines with fontTools; the font file is NOT in the repo and must not be added
  (the same goes for other font zips the user tries out). Used as a CSS mask (`.logo-word`, ratio 3.85 : 1) in the top bar and, larger, on the login.
  It is shown only while the title is "Grimoire" (`html.has-wordmark`, set in `applyStaticTexts()`); a theme with another `logo.title`
  gets the plain text. The text title stays in the page (hidden) for screen readers and the browser tab. On mobile only the book logo is shown.
- `img/grimoire-favicon.svg`: the same logo on a black square (visible on light and dark tab bars). `index.html` has `<link rel="icon" id="favicon">`.
- `img/empire-logo.svg` and `img/favicon.svg` (the Imperial emblem) are no longer used since the theme system (2026-12-21); the user wants to keep the files for now.
- On mobile only the logo is shown, not the title (`#logo .logo-title` is hidden below 760 px).

## 13. Tests: how to run them and rules for helpers

Run from the repo root with the portable Node (Node is not on PATH), for example:

```
& '...\temp-files\node\node-v22.14.0-win-x64\node.exe' mdwiki\test\render.js
```

The same for `assets.js`, `zip.js`, `cm6-vendor.js`, `app-lint.js`, `smoke.js` and `pins.js` (results: see section 1).

- `test/render.js` runs the real `md()` and `resolveWikiLink` block of `app.js` (between `// ---- Markdown ----` and `// ---- end Markdown ----`) with a test index
  (`globalThis.index`, `globalThis.sel`). It covers Markdown features, XSS attempts, wiki links (plain, label, missing, same name in two books, path form, code span, XSS, same-book preference, trimmed spaces,
  decoded `data-p`), `slugifyHeading`, heading `data-hid` with duplicates and reset, anchor links, wiki link anchors and image sizes (valid, invalid, XSS, table cell with `\|`).
  `scrollToAnchor` and the click handlers need a browser and are not covered.
- `test/assets.js` starts its own server on a temp data dir and tests the assets API end to end: login required (401), empty list, PNG upload (markdown `![name](url)`), wrong type rejected with 400,
  PDF upload (markdown starts with `[`), delete, and the favicon files (`favicon.svg` contains a `<rect`).
- `test/smoke.js` starts its own server too and covers login, pages, rename/move/delete, security (path tricks), upload, backup export, page export and sessions with restart.

Rules for tests and AI helpers:
- In test strings write HTML entities as unicode escapes (e.g. `'\u0026lt;img'` for `&lt;img`). Some AI file tools convert entities into plain characters and silently corrupt `test/render.js`
  (the `esc()` helper and the security tests). The same trap exists for `decodeHtmlEntities()` in `app.js` and for docs: never write `&lt;` instead of `<` in a Markdown file.
- Do not leave throwaway scripts (`fix_*.js`, `test_extension*.js`, `update_*_test.js`) in the repo. Use `temp-files/scratch/` and delete them afterwards.
- Do not claim tests that were not run, and say so when something needs a browser.
- Never open `public/vendor/` in an AI session (large minified files).

## 14. Quick access: pins, last used, quick search, back button (added 2026-12-20)

### Pins
- Stored on the server in **`data/pins.json`** (a JSON array of wiki paths, in pin order), so they are the same on every device. It is NOT a dot file,
  so the backup includes it. `buildTree()` and the search only list folders and `.md` files, so the file never shows up in the wiki.
- `GET /api/pins` returns `{pins}`; `PUT /api/pins` with `{pins: [...]}` replaces the list. `cleanPins()` in `server.js` rejects non-arrays, non-strings,
  empty strings, strings over 1000 characters, anything `safePath()` rejects (`..`, dot files) and more than 200 entries (all `400`); duplicates are removed.
  Written atomically (temp file + rename).
- `POST /api/rename` and `DELETE /api/item` keep the pins in step on the server (`renamePins()`, `deletePins()`): a folder change also covers every
  pin inside it. A pin whose item is gone some other way is simply not shown (the frontend filters by `index`).
- Frontend: button `#pinsBtn` right of the search bar opens `#pinsMenu` (`renderPinsMenu()`: icon, name, parent path; empty text `pins.empty`).
  The Actions panel has `#pin`, its text is set in `renderActions()` ("Pin" / "Unpin"). It has no `data-t` on purpose, because `renderActions()` sets the text.
  The menu closes on any click outside, like the account menu.

### Last used
- Only on the home screen, in its own box `#recentBox` (in `index.html` directly after `#view`, same look as `#view`) with the heading "Last used".
  `showHome()` calls `renderRecentBox()`; `setView()` hides the box, so every other view clears it. The box stays hidden while the list is empty.
  Stored per browser in `localStorage` (`recentPages`, max 8, newest first).
- `showPage()` calls `rememberRecent()`. Pages that no longer exist are skipped. After a rename the paths are updated with `remapPath()`.

### Quick search (Alt+K)
- `openQuickSearch()`: a dialog with an input; it searches the names and paths of all pages, chapters, books and shelves in `index`
  (every word must appear in the path; name start > name contains > path only; pages before folders; max 20). Empty input shows the last used pages.
- Arrow keys select, Enter opens through `go()` (so the unsaved-changes prompt still works), Esc or a click next to it closes.
- All wiki shortcuts use Alt (see section 15). The global handler ignores Alt+K while another dialog is open; AltGr (Ctrl+Alt) does not trigger it.

### Back button
- `#backBtn` sits in `#viewBar` (in `index.html` directly before `#view`), a full-width row in `#content`: the arrow is in the empty area above
  the page box, at the far left next to the side panel, NOT inside the page box. `renderPageView()` shows the row, `setView()` hides it, so it only
  appears on pages. While editing it is hidden by CSS (`#content:has(#view[hidden]) #viewBar`). Hidden in print. `goBack()` uses the in-app history `navStack`, not the browser history
  (`chrome()` uses `replaceState`, so the browser history does not grow).
- `go()` pushes the current location before it navigates (max 50). `go(path, anchor, { noHistory: true })` skips that; it is used by the back button,
  on start-up and after rename. Entries that no longer exist are skipped.
- With no usable history the button goes one level up (chapter/book/shelf of the page, or home). List views and search results set `sel = ""`,
  so "back" from a page opened there goes to the home screen.

### Texts
- New texts (now in `DEFAULT_TEXT`): `pins.title`, `pins.empty`, `act.pin`, `act.unpin`, `recent.title`, `qs.placeholder`, `qs.nothing`, `qs.hint`, `act.back`.

## 15. Package 2 (added 2026-12-20)

### Shortcuts: Alt, not Ctrl (wish of the user, keep it that way for new defaults; since 2026-12-21 changeable in the settings, section 18)
| Shortcut | Where | Does |
|---|---|---|
| Alt+S | editor | save and stay in the editor |
| Alt+B / Alt+I | editor | bold / italic |
| Alt+L | editor | link `[text](url)` |
| Alt+K | everywhere | quick search |
The Save button (title "Save and close") saves and then closes the editor through `leaveEditor()` (only if the save worked).

### Loading indicator
- `#loadBar` (3 px, at the bottom edge of the top bar) plus `body.busy` (progress cursor). `busyStart()` / `busyEnd()` count running jobs; `busy(promise)` wraps one.
- Every `api()` call goes through it (pages, tree, search, save, pins, rename, delete ...), plus `busyFetch()` for the backup download, page export and uploads,
  and the lazy load of the CM6 editor. It stays at least 300 ms so a quick save is still visible. Manual saves also show "Saving..." in the editor bar.

### Icons in the Actions panel
- Each action button is `<button><svg><use href="#i-..."/></svg><span data-t="...">Text</span></button>`. **Texts go into the `span`**: `data-t` sits on the span,
  and `renderActions()` writes `#newFolder` and `#pin` through `querySelector("span")`. Setting `textContent` on the button would delete the icon.
- Icons (symbols in `index.html`): `i-edit`, `i-page-add`, `i-folder-add`, `i-move`, `i-pin`, `i-download`, `i-print`, `i-trash` (Material icon shapes).

### Cleanup (2026-12-20)
- Deleted from the repo: `mdwiki.tar.gz` (snapshot from 2026-11-19, the early version, also in the Git history), `mdwiki/test/update_render_test.js`
  (one-time script that would overwrite `test/render.js` with an old version) and `mdwiki/test/write_test.js` (scratch, not even valid JavaScript). Nothing referenced them.

## 16. Theme system (added 2026-12-21)

### Theme file
One JSON file. A **simple theme** has only colours and texts, an **advanced theme** also a `style` block (below). Never CSS, JavaScript or a logo:
```json
{ "name": "Blood Moon", "version": "1.0", "base": "dark",
  "colors": { "accent": "#c41e3a", "head": "#2a0008" },
  "texts": { "act.edit": "Inscribe" } }
```
- `base` (`dark`/`light`) decides the starting colours; every colour or text the theme does not set keeps the default.
- Colour keys (`THEME_COLORS` in `app.js` → CSS variable): `bg, panel, fg, muted, line, hover, accent, accentFg, head, headText, danger, code,
  shelf, book, chapter, page, link, headLine` (line under the top bar), `tableHead`, `tableHeadText`, `codeLine` (line left of code blocks), `note, tip, important, warning, caution` (callouts).
  Values: `#rgb`, `#rrggbb` (also with alpha), `rgb()/rgba()/hsl()/hsla()` with numbers only, or `transparent`.
- Text keys: every key of `DEFAULT_TEXT`. Texts may not contain `< > " \``, max 300 characters (so a theme can never inject HTML).
- The Themes view has "Download template": a file with ALL colours (dark defaults) and ALL texts, ready to edit and upload.

### Server (`server.js`)
- Theme files in `data/themes/<id>.json` (id = name in lower case, other characters → `-`), installed list in `data/themes-installed.json`.
  Both are in `data/`, so the backup includes them. `data/themes/` is hidden from the tree, and pages/folders/rename/delete refuse
  the top-level folder `themes` (`isReservedTop()`); a deeper folder called `themes` is a normal wiki folder.
- `validateTheme()` checks everything above and returns readable error messages (shown to the user in a dialog).
- `GET /api/themes` (all themes with `installed`), `POST /api/themes` (raw JSON body, max 256 KB; same name = replace),
  `PUT /api/themes/state {id, installed}`, `DELETE /api/themes?id=`. Names "Light" and "Dark" are refused (built-in).
- **Bundled themes:** `mdwiki/themes/*.json` (today `empire.json` and `elderwood.json`) are copied into `data/themes/` and installed **only on the first start**
  (when `data/themes/` does not exist yet). A deleted bundled theme stays deleted. The `Dockerfile` copies `themes/` (checked by `test/texts.js`).

### Frontend (`app.js`, `index.html`, `style.css`)
- `t(key)` returns the active theme's text, else `DEFAULT_TEXT[key]`. `tf(key, {vars})` fills `{placeholders}`.
- Static texts in `index.html`: `data-t` (text), `data-t-title` (tooltip, also `aria-label` if present), `data-t-ph` (placeholder);
  `applyStaticTexts()` fills them. Elements whose text the code sets (e.g. `#newFolder`, `#pin`, `#current`) have no `data-t`.
- `applyTheme(id)`: built-in → `data-theme="dark|light"`; custom → `data-theme=<base>` + class `custom-theme` + `<style id="themeStyle">`
  from `themeCss()` (`@media screen` only, so print keeps its light look). Then texts, theme menu, `chrome()` and `currentRender()`
  (each view function sets `currentRender`) are redrawn, so everything switches at once. An unknown or uninstalled theme falls back to dark.
- The choice is stored per browser (`theme`); `themeCache` holds the custom theme's CSS so the inline script in `index.html` applies it
  before the page is drawn (no flash). `init()` reads the start page from the URL BEFORE `applyTheme()` (its `chrome()` rewrites the hash).
- Account menu: `#themeList` (built-in + installed themes, the active one marked) and "Manage themes…" (`#openThemes`).
- Themes view `showThemes()`: full width (`#layout.wide` hides both side panels), cards with colour swatches, status, Use / Install /
  Uninstall / Delete; upload by "Choose file" or drag and drop anywhere in the view (`uploadThemes()`). Uninstalling or deleting the
  active theme switches to dark.

### Advanced themes (added 2026-12-22)
- Same JSON file with an optional `style` object; every setting is optional. A theme only **chooses from lists**, the CSS is built by the app,
  so an uploaded file can never contain CSS, addresses or JavaScript. Simple themes work exactly as before.
- **`public/theme-style.js` is the only place** for all of it and is used by both sides: `server.js` calls `validate()` (via `require`), `app.js` calls
  `css()` (inside `themeCss()`, so it is in `themeCache` and there is no flash), `setIcons()` and `runEffect()` (both in `applyThemeExtras()`).
- Settings (`SCHEMA`):

| Setting | Values |
|---|---|
| `background` | `pattern` (see below), `color`, `opacity` 0-0.5, `size` 8-600 (tile width in px), `gradient` (2-4 colours), `angle` 0-360, `vignette` 0-0.8 |
| `header` | `pattern`, `color`, `opacity`, `size`: pattern in the top bar |
| `panels` | `solid`, `veil` (default with a background), `clear`: how much of the background shows through the side panels |
| `corners` | `sharp`, `rounded`, `round` |
| `border` / `borderColor` | `thin`, `double`, `thick`, `dashed`, `none` / colour (default: `line`) |
| `ornament` / `ornamentColor` | `none`, `bracket`, `diamond`, `flourish`, `thorn` in the box corners / colour (default: `accent`, also used by `divider`) |
| `shadow` | `none`, `hard`, `soft`, `glow` |
| `headingFont` | `sans`, `serif`, `book`, `mono`, `engraved`, `medieval`, `blackletter`, `tech` |
| `textFont` | `sans`, `serif`, `book`, `mono` |
| `dropCap` | `true`, `false`: large first letter of a page |
| `divider` | `line`, `diamond`, `flourish`, `stars`, `swords` (the Markdown line `---`) |
| `quote` | `line`, `framed`, `marks` |
| `codeBlock` | `plain`, `framed`, `terminal` |
| `callout` | `filled`, `framed`, `line` |
| `icons` | `default`, `fantasy`, `gothic`, `tech` (shelf, book, chapter, page) |
| `effect` | `none`, `embers`, `snow`, `fog`, `stars`, `fireflies`, or an object `{ "type", "color", "amount" }` (`amount` 0.2-3) |

- Patterns: `none, dots, grid, diagonal, crosshatch, diamonds, hexagons, scales, waves, stars, runes, vines, thorns, circuit, parchment`.
- The pattern lies only on the page background; page box, dialogs and menus keep the plain `panel` colour, so text stays readable.
- Effects: one canvas `#themeEffect` behind the app (`z-index: -1`), about 30 pictures per second. Off with Settings → Appearance → "Show theme effects"
  (`settings.effects`, per browser) and always off with the system setting "reduce motion".
- **Way out:** `/?theme=dark` (or `light`) switches this browser to the built-in theme (inline script in `index.html`).
- Print / PDF is not affected (all rules are `@media screen`). Ornaments are only drawn from 761 px width.
- Themes view: badge "Advanced", button "Download advanced template" (`EXAMPLE` = every setting once).
- Fonts in `public/fonts/`: Cinzel, EB Garamond, Pirata One, MedievalSharp, Orbitron (all SIL Open Font License, texts in `fonts/LICENSES/`), Latin characters
  incl. umlauts, from the npm packages `@fontsource/*`. Icons, patterns and ornaments are drawn for this project.
- New building block: add it to its list in `theme-style.js` (`PATTERNS`, `ORNAMENTS`, `DIVIDERS`, `ICONS`, `FONTS`), `SCHEMA` picks it up; update the table above.
- Not built, idea for later ("level 3"): theme packages as ZIP with own images, fonts and CSS.
- Tested with Playwright (2026-12-22): four themes (three dark, one light), page, home, editor, dialog, Themes view, phone width, switching, reload, setting,
  reduced motion, `?theme=dark`, print, template upload. NOT yet tested on the home server and not in Firefox.
- Fixed on the way: on phones the left side panel (contents) lay over the page, because a later `display: flex` overrode `display: none`.

### Empire
- Since 2026-12-21 the Empire is a normal theme file (`mdwiki/themes/empire.json`) with its colours and texts. The boot sequence,
  the "FOR THE EMPIRE" search trigger, the Imperial logo in the top bar and the uppercase headings are gone (user's decision).
  Its look is kept through the extra colours `link`, `headLine`, `tableHead`, `tableHeadText`, `codeLine`.

### Elderwood (added 2026-12-21)
- A fantasy theme (`mdwiki/themes/elderwood.json`): dark umber background, parchment text, gold accent, forest green top bar with a gold line,
  emerald / gold / amethyst / parchment for shelf / book / chapter / page. Fantasy texts (Library, Tome, Codex, Scroll, Inscribe, Seal, Banish ...).
  As a bundled theme it is only installed automatically on a FIRST start; on an existing server it is uploaded in the Themes view.

### Tests
- `node test/texts.js`: every used text key exists, defaults follow the theme rule, `BUILTIN_COLORS` match `style.css`,
  bundled themes only use known keys, `Dockerfile` copies `themes/`.
- `node test/themes.js`: first start copies/installs Empire, auth, list, upload, replace, validation (CSS/HTML injection, bad keys),
  install/uninstall/delete, reserved folder, a deleted bundled theme is not re-added after a restart.
- Browser test with Playwright (2026-12-21): theme menu, Empire colours/texts, reload without flash and with the page kept, Themes view,
  template download → edit → upload, bad file by drop (error dialog), install, use, uninstall active → dark, delete, switch while editing.

## 17. Toasts (added 2026-12-21)

- `toast(message)` in `app.js` adds a message to `#toasts` (in `index.html` right before the scripts): fixed at the bottom right,
  about as wide as the right side panel (so it also shows when the side panel is hidden: narrow screens, Themes view), above the
  page but below dialogs (`z-index` 90 vs. 100). Newest at the bottom, older ones move up, at most `TOAST_MAX` (5, the oldest is dropped).
- Each toast closes after `TOAST_MS` (4 s) or with its × (`toast.close`); the mouse over a toast pauses its timer. The text is set with
  `textContent` (never HTML). Colours: `--panel`, `--fg`, `--line`, a stripe in `--accent`, so every theme styles it. Hidden in print.
- **Rules (decided with the user):** a toast only for a confirmed action. Not for navigation, search, opening the editor, quick search,
  and **not for autosave** (only the status line "Saved ..."). **Errors stay dialogs** (`uiAlert`), they need attention.
  The status line in the editor bar stays as it is.
- Where: manual save (Save button and Alt+S, `toast.saved`), new page / new folder, rename/move, delete, pin/unpin, upload (editor and
  Assets view, the name the server stored), asset deleted, Markdown link copied (`assets.copied`), page export ZIP, backup download,
  theme saved/installed/uninstalled/deleted, theme picked (`applyTheme(id, { announce: true })`, not on start-up).
- All texts are `toast.*` keys in `DEFAULT_TEXT`; the Empire theme has its own wording for some of them.
- Tested with Playwright (2026-12-21): every toast above, × closes one, max 5, auto close, hover pauses, no toast for autosave,
  Empire texts, visible on a narrow screen.

## 18. Settings (added 2026-12-21)

- Account menu → "Settings…" (`#openSettings`) opens `showSettings()`: full width like the Themes view (`#layout.wide`).
- Settings are stored **per browser** in `localStorage` (`settings`, an object); `SETTINGS_DEFAULT` holds the defaults.
  `setSetting(key, value)` saves, applies at once and shows the toast `toast.settingSaved`.
- **`syncScroll`** "Scroll editor and preview together" (**on** by default): in "Markdown + Preview" each side follows the other, see below.
- **`showSpaces`** "Show spaces and tabs in the editor" (off by default): spaces as small faint dots in the
  vertical middle, tabs as arrows, like VS Code. Only in the CM6 editor, not in the page view; an open editor follows at once.
- Scroll sync: the preview is rendered by `mdWithLines()` (in the Markdown block of `app.js`): same HTML as `md()`, but every top-level block gets
  `data-line` = its 0-based start line (each block parsed on its own with the shared reference links; tested in `test/render.js`).
  `renderPreview()` is the only place that fills `#preview`. `syncFromEditor()` / `syncFromPreview()` map the top line of one side to the other
  through `previewAnchors()` (block positions plus the document end) and interpolate between neighbouring blocks, so tall images and tables stay in step.
  The side that is scrolled leads; the programmatic scroll of the other side is ignored for ~120 ms (no ping-pong). `editorTopLine()` /
  `editorScrollToLine()` take CM6's `documentPadding` into account, and the editor target is applied again two frames later because CM6
  corrects the estimated heights of lines it has not drawn yet. While typing the preview follows the editor. Textarea fallback: proportional only.
- **Keyboard shortcuts** (`settings.keys`, per browser, because every keyboard is different, e.g. extra keys like F13):
  `KEY_ACTIONS` lists the actions with their default combo and where they work (`editor`, `page`, `app`): save, bold, italic, link,
  quick search (defaults Alt+S/B/I/L/K) and edit page, close editor, back (no default). A combo is `Ctrl+Alt+Shift+Meta+<e.code>`
  (only the pressed modifiers), e.g. `Alt+KeyS`, `F13`; `keyLabel()` shows it as `Alt+S`. ONE capture-phase `keydown` listener runs the
  actions for CM6 and the textarea alike (`stopPropagation`, so CM6 does not handle the key too); it does nothing while a dialog or the
  quick search is open. Settings: click a shortcut, press the new keys (Esc cancels); a combo needs Ctrl/Alt/Meta or a non-typing key
  (F1-F24, Insert, Pause, ...), duplicates are refused with a dialog; "Reset" and "Remove" per row. `updateKeyTexts()` keeps the Save tooltip
  in step. "Close the editor" asks about unsaved changes like the Close button.
- Adding a setting: a key in `SETTINGS_DEFAULT`, a `row(...)` in `showSettings()`, texts in `DEFAULT_TEXT` (`settings.*`), and the code that uses it.
- Tested with Playwright (2026-12-21): settings view, toggle stored and toast, dots and tab arrows in the editor, switching off while editing;
  scroll sync with tall images and long tables (editor → preview and preview → editor land on the same heading, mouse wheel, typing,
  no ping-pong, setting off stops it); shortcuts: rebind save to F13 (simulated key event), plain letter and duplicate refused, Esc cancels,
  F14 opens the editor, old Alt+S no longer saves, Alt+B still bold in CM6, Ctrl+S hint names F13, close shortcut, reset, kept after reload.

## 19. Table of contents (added 2026-12-21)

- `#tocBox` / `#toc` in the LEFT side panel below the folder tree `#tree` (`index.html`; wish of the user, first built on the right), filled by `renderToc()` at the end of `renderPageView()`.
- Source: the rendered headings `h1`-`h6` with `data-hid` in `#view .md-body`. Level = heading level; the indent is relative to the highest
  level on the page (`toc-l1` ... `toc-l6`), so a page that starts with `##` is not indented needlessly. Text = the heading text (plain text, escaped).
- A click scrolls to the heading with exactly that `data-hid`, so duplicate titles (`notes`, `notes-1`) each jump to their own heading.
  The heading stops below the sticky back arrow (`scroll-margin-top`).
- `tocSpy()` (on `#content` scroll) marks the heading whose section is at the top; at the very end of the page the last heading counts.
  The marked entry is kept visible inside the list.
- Layout: `#navSide` is a flex column; the folder tree takes the height it needs, the contents the rest (at least 140 px), and both scroll on
  their own (`#toc` with `overflow: auto`, every `.toc-item` `flex: none`), so the contents stay in view next to a long tree. The user can drag the border (section 20). Text `toc.title` ("Contents").
- Hidden while editing, on pages without headings, and on every non-page view (`setView()` hides it). Not shown on narrow screens
  (the left panel is hidden below 760 px) and not printed.
- Tested with Playwright (2026-12-21): levels and indent, duplicate headings, marking while scrolling and at the end, long lists scroll on
  their own without moving the panel, hidden while editing / without headings / on the home screen.

## 20. Resizable side panels (added 2026-12-21)

- Handles: `#navGrip` and `#actGrip` (width of the left / right panel, own grid items next to the panels in `#layout`) and `#tocGrip`
  (height between folder tree and contents, first element of `#tocBox`, so it is hidden together with the contents).
- Width 180 to 600 px, at most 35 % of the window (also in CSS, so a wide panel shrinks in a small window). Dragged below 110 px the panel
  **closes**; a 12 px strip stays to pull it out again (wish of the user: closing only by dragging, no button and no shortcut action).
- Double-click (or Enter on a focused handle): back to the default size; on a closed panel: open with the width from before. Arrow keys: 20 px steps.
- Stored per browser in `localStorage` (`panels`: `nav`, `act`, `tree`, `navClosed`, `actClosed`). Only changed values are stored and set as
  `--nav-w`, `--act-w`, `--tree-h`; without them the defaults in `style.css` apply (280 / 240 px, left 240 px below 1050 px window width).
- The page box stays at most 920 px wide (user's decision). Handles are hidden with their panel: Themes / Settings view (`.wide`), right one
  below 1050 px, both below 760 px, and in print. They lie beside the scrollbars, not on top. Text: `side.resize` (tooltip).
- `#content` and the panels have fixed grid places (`grid-area`); a new full-width layout must set `#content` to `1 / 1` like `.wide` does.
- Tested with Playwright (2026-12-21): dragging, limits, closing and opening, reload, double-click, keys, tree height, small window, editor,
  widths 1000 / 700 / 390 px, Settings view, print. NOT yet tested by hand on the server.

## 21. Trash and versions (added 2026-12-22)

All server logic is in `lib/history.js`; the data are plain files in two dot folders (never in the tree or search, refused by `safePath()`):

```
data/.history/<page path>/<time>.md        older texts, <time> = when that text was written (ms)
data/.trash/<id>/meta.json, item, history  one deleted page, folder or asset with the versions of its pages
```

### Versions
- `PUT /api/page` calls `keepVersion()` BEFORE writing: the text on the disk becomes a version if it differs and is not empty. A problem there is only
  logged and never stops the save.
- Normal saves always keep a version. With `auto: true` (autosave, ticked checkbox) at most one per 5 minutes (`AUTO_GAP_MS`), except when more than half
  of the text disappears. At most 100 versions per page (`MAX_VERSIONS`), the oldest are dropped.
- Versions follow rename and move (also of folders) and go into the trash and back with their page.
- UI: Actions → "Versions" (`showHistory()`): list on the left, "Changes" (line diff against the current page, `diffLines()`), "Page" (rendered) or
  "Markdown" (the whole old text with a copy button) on the right.
  "Restore this version" is a normal save of the old text, so the replaced text is kept as well.

### Trash
- Deleting a page, folder or asset moves it (`toTrash()`). Entries older than 30 days (`TRASH_DAYS`) are removed at the server start, every 12 hours and
  when the trash is opened. Themes are NOT covered (deleting a theme is final).
- Restore never overwrites: if the old place is taken, the entry gets a free name (`Page (restored).md`). Missing folders are created, pins come back.
- UI: account menu → "Trash…" (`showTrash()`).
- Both folders are in the backup, so a deleted file stays in backups for up to 30 days longer.
- Changes made directly in the files (not through the wiki) create no versions.

### Tests
- `node test/history.js`; Playwright (2026-12-22): empty state, checkbox and editor changes, diff, full text, restore, edit shortcut from the view, delete dialog,
  trash with page/folder/asset, restore, delete forever, empty, phone width, Elderwood theme. NOT yet tested on the home server.

## 22. Tags and links between pages (added 2026-12-22)

`public/wiki-meta.js` is used by both sides (`require` in `server.js`, `WikiMeta` in the browser): `tagLine()`, `hideTags()`, `maskCode()`, `findLinks()`,
`makeResolver()`, `updateLinks()`. `makeResolver()` follows the same rules as `resolveWikiLink()` in `app.js`; `test/links.js` compares both, so **change them together**.

### Tags
- Written by hand as `tags: homelab, docker` in the first line of a page; the first line below the first heading works too. Anywhere else it is normal text.
  Tags are lower case, a `#` in front is ignored, separated by commas.
- User's decision: the line is **not shown** in the page view and the preview (also not in "Versions" → "Page" and in print), but it stays in the Markdown and in the
  export. `md()` and `mdWithLines()` replace it with an empty line, so line numbers (scroll sync, checkboxes) stay right.
- Shown as buttons in the right side panel below the actions (`renderMeta()`, `#metaBox`; below the actions so the buttons do not move).
- Tags view `showTags()`: top navigation "Tags", a click on a tag, or `#tag` in the search field. `NAV_TAGS` in `navStack` for the back arrow.

### Backlinks
- "Linked from" in the right side panel: all pages with a `[[link]]` to the open page. Links in code do not count. Like the whole right panel not visible below 1050 px.
- `GET /api/links` reads all pages on every call (nothing is stored). `loadLinks()` calls it in the background after every `refresh()` and save.

### Links after a rename or move
- `fixLinks()` in `server.js`: every link keeps leading to the same page as before. Only links that would break or lead to another page are rewritten, as title if
  that is unambiguous, else as path with the old title as its text. Headings, labels and `\|` in tables stay; code is not touched.
- Every changed page keeps its old text as a version. A problem there never stops the rename. Normal Markdown links (`[x](...)`) are not changed.
- A page name with `]` or `|` cannot be written as a link; such links stay as they are.

### Suggestions in the editor
- `editorSuggestions()` in `app.js`, shown with `@codemirror/autocomplete` (`suggest` option of `createEditor()`): pages after `[[` (not in code) and known tags in
  the tags line. Enter or Tab accepts, Esc closes. Not in the textarea fallback.

### Tests
- `node test/links.js`; `test/render.js` (hidden line); Playwright (2026-12-22): side panel, tags view, back arrow, `#tag` search, suggestions with keyboard, same title
  twice, code, Tab still indents, rename with toast, checkbox on a page with tags, phone width. NOT yet tested on the home server.

## 23. Move by drag and drop (added 2026-12-22)

- Drag a page or folder from the tree or from a card (home, folder, list and tags views) onto a folder: in the tree, the title of the tree, a folder card, the
  breadcrumbs, or the list **"Move to"** (`#moveTo`). That list with all shelves, books and chapters appears below the tree only while dragging, because the tree
  itself shows just the open book. A page in the tree counts as the folder it is in.
- A closed folder opens after 600 ms. Not possible (no highlight): into itself, into something inside it, or where it already is. The order stays alphabetical.
- Moves at once, without a question (user's decision); the toast has an **Undo** button (`toast(message, { label, run })`, such a toast stays twice as long).
- `moveItem(from, to)` in `app.js` is the one function for the rename dialog, drag and drop and undo: unsaved text is asked about first, then the server moves
  (pins, versions and links follow), then the current view is drawn again at the same scroll position.
- Undo is a move back. Links that were rewritten still lead to the right page, but may keep the longer spelling with the path.
- Native HTML drag and drop with its own data type, so nothing is pasted into the editor. The tree must not be redrawn while dragging (the browser would lose the drag).
  No touch support: the phone layout is read-only on purpose.
- Server: a folder cannot be moved into itself (400), a missing source gives 404; before, both could leave empty folders behind.
- Tested with Playwright (2026-12-22) with real mouse drags: all targets, other shelf, closed folder, name conflict, Esc, unsaved text, undo. NOT yet on the home server
  and not in Firefox.

## 24. Diagrams with Mermaid (added 2026-12-22)

- A code block with the language `mermaid` is drawn as a diagram in the page view, the editor preview and "Versions" → "Page". All kinds of Mermaid work
  (flowchart, sequence, pie, mind map, Gantt, state, ER, timeline ...); syntax: https://mermaid.js.org
- `public/vendor/mermaid.min.js` = Mermaid **12.4.1** from npm (5.8 MB, MIT, `mermaid.LICENSE`). It is loaded only when a page has a diagram and loads nothing from the
  internet. 13.0.0 was the newest version but only six days old and rewritten, so 12 was chosen on purpose. To update: replace the file and look at all kinds
  of diagrams in a dark, a light and an advanced theme.
- Static files now have an `ETag` (`serveFile()`), so the browser asks each time but downloads a file only when it changed.
- `drawDiagrams(root, live)` in `app.js` replaces the code block. Colours come from the theme (`diagramConfig()`), a theme needs no extra settings. An SVG has fixed
  colours, so every diagram is drawn a second time in light colours for print / PDF (`.diagram-print`), and `applyTheme()` draws again.
- Preview: drawn 250 ms after the last key; with a mistake the message is shown and the last good drawing stays, faded. Page view: message plus the text.
- Button "Enlarge" (top right on hover) shows the drawing as large as the window (`enlargeDiagram()`).
- Security: `securityLevel: "strict"` (HTML in labels is cleaned, no scripts, no `javascript:` links).
- Trap: `style.css` gives every `svg` the icon size of 18 px. The rules at `.diagram-pic svg` undo that, also for `#dwikidiagramid`, the element Mermaid measures in.
- **Rename** (same day, wish of the user): the button and the dialog only rename (`act.rename`, `prompt.renameTo`, only the name is shown); moving is drag and drop.
  An input with `/` is still taken as a whole path from the top level.
- Tested with Playwright (2026-12-22): seven kinds in four themes, real size, print, mistakes, scripts in labels, preview while typing, enlarge, rename. NOT yet
  tested on the home server and not in Firefox.

## 25. Graph view (added 2026-12-22)

- Top navigation "Graph" (`showGraph()` in `app.js`): every page is a point, every `[[link]]` a line (both directions = one line, links in code do not count). The more
  links, the larger the point. Data: `linkInfo` from `GET /api/links` (section 22), nothing is stored.
- One colour per shelf (`shelfColors()`: colours of the theme first, then evenly spread ones); pages at the top level are grey. The page that was open before has a ring.
- Panel on the left: shelves and tags as filters (both together possible); the other pages are faded, not hidden.
- Mouse over a point: its links and neighbours. Click: open the page, the back arrow returns to the same place and zoom (`NAV_GRAPH`, `graphMemory`, until the page
  is reloaded). Points can be dragged, the map moved and zoomed (wheel, buttons, two fingers).
- `public/graph.js` (`WikiGraph.create()`): own force layout on a canvas, no library, no random numbers, so the map looks the same every time. Points push each other away,
  links pull together, pages of a shelf stay near each other. It stops calculating when everything is calm. With "reduce motion" the finished map appears at once.
  1200 pages take about 1.2 s; names that would cover each other are left out until you zoom in.
- The canvas is transparent, so the background and the effect of an advanced theme stay visible.
- Not in the navigation below 760 px (no room in the top bar).
- Tested with Playwright (2026-12-22): counts, position in the window, hover, drag, pan, zoom, open and back, filters, five themes, resize, 1200 pages. Two-finger zoom
  is NOT tested. NOT yet tested on the home server and not in Firefox.
