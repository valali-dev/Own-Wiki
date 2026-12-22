# Grimoire

Single-user wiki for Markdown (the code lives in the folder `mdwiki/`). One password, no database: all pages are plain `.md` files in a folder.
Backup and export = copy the `data/` folder.

Looks like a small book shelf: **Shelves → Books → Chapters → Pages**, with a flat, square design
(sharp corners, light and dark theme).

## Getting started

**All commands run inside the `mdwiki/` folder (`cd mdwiki`).**

1. Copy `.env.example` to `.env` and set a strong password:
   `cp .env.example .env && chmod 600 .env`
2. Create the data folder with correct ownership (container runs as user `node`, UID 1000):
   `mkdir -p data && sudo chown 1000:1000 data`
3. `docker compose up -d --build`
4. Open `http://SERVER-IP:3100` in your browser and enter the password.

> **Note:** The two IPs in `docker-compose.yml` ports are the author's server IPs and must be changed to your own server IPs (or use `3100:3000` only for local tests).

Without Docker (for testing, Node 18+ required):
`APP_PASSWORD=secret DATA_DIR=./data node server.js`

## Structure

```
server.js            Backend (Node standard library only, no npm packages)
lib/zip.js           Dependency-free ZIP writer for the page export
public/index.html    User interface
public/app.js        Frontend logic (login, tree, editor, search, own dialogs)
public/cm-editor.js  CodeMirror 6 editor glue module (lazy-loaded)
public/style.css     Appearance (square design, light/dark switchable, print styles)
public/vendor/       marked + CodeMirror 6 (vendored, offline, no CDN)
test/smoke.js        Server tests (node test/smoke.js)
test/render.js       Markdown renderer + XSS tests (node test/render.js)
test/assets.js       Assets API tests (node test/assets.js)
test/zip.js          ZIP writer tests (node test/zip.js)
test/pins.js         Pins API tests (node test/pins.js)
test/links.js        Tags, links between pages, rename (node test/links.js)
test/history.js      Versions and trash tests (node test/history.js)
test/themes.js       Themes API tests (node test/themes.js)
test/texts.js        Text keys, theme colours, bundled themes (node test/texts.js)
test/cm6-vendor.js   CM6 vendor integrity test (node test/cm6-vendor.js)
test/app-lint.js     app.js lint for `$("#...")` bug (node test/app-lint.js)
themes/              Themes bundled with the app (copied into data/themes/ on the first start)
tools/fetch-cm6.mjs  Downloads and verifies CM6 vendor packages (node tools/fetch-cm6.mjs)
Dockerfile
docker-compose.yml
data/                your pages (created on startup, mounted as a volume)
data/assets/         uploaded images
```

## Update

`git pull`, then `docker compose up -d --build` in `mdwiki/`. A plain `docker compose restart` is NOT enough because `public/` and `lib/` are baked into the image.

## Themes

Account menu → "Manage themes…": drop a theme file (`.json`: colours and texts, advanced themes also background patterns, borders, fonts, icons and effects) into the Themes view, click "Install",
then pick it in the account menu. "Download template" gives a file with every colour and text to start from.
Light and Dark are built in; the Empire theme is bundled (`themes/empire.json`) and installed on the first start.

## Mobile layout

The mobile layout is read-only on purpose; edit on the desktop layout.

## Configuration (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `APP_PASSWORD` | (required) | The one and only password |
| `PORT` | 3000 | Port inside the container |
| `DATA_DIR` | `./data` (`/data` in the image) | Folder containing the pages |
| `COOKIE_SECURE` | false | Set to `true` as soon as HTTPS is in front (e.g. `tailscale serve`), otherwise login over HTTP won't work |

Sessions are stored (as hashes) in `data/.sessions.json`, so a container restart does not log you out.

## Backup and export

- The account menu has "Download backup" (downloads `data/` as `.tar.gz`, without `.sessions.json`).
- One page can be exported from the Actions panel: "Export Markdown (ZIP)" (the page plus the images and files it uses, with relative links) and "Export PDF" (opens the browser's print dialog with a print-friendly layout; choose "Save as PDF").
- For automatic backups on the server use cron, for example this line (adjust the paths):
  `0 3 * * * tar czf /path/to/backups/own-wiki-$(date +\%F).tar.gz --exclude=".sessions.json*" -C /path/to/mdwiki/data .`
  Inside a crontab the `%` must be written as `\%`.
- Old backups should be deleted regularly, for example with `find /path/to/backups -name "own-wiki-*.tar.gz" -mtime +14 -delete`.

## Credits

- Logo: the open book is an own drawing; the fangs on its left page are the "Pretty fangs" icon by
  [Lorc](https://lorcblog.blogspot.com/), from [game-icons.net](https://game-icons.net), licensed under
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Files: `public/img/grimoire-logo.svg`, `public/img/grimoire-favicon.svg`.
- Wordmark "Grimoire" (`public/img/grimoire-wordmark.svg`): the word set in the font "FairydustB" by Marcel de Jong
  ([marceldejong.com](http://www.marceldejong.com)), listed as "100% Free" on [dafont.com](https://www.dafont.com/fairydustb.font),
  converted to outlines. The font file itself is not part of the repository.
- Markdown renderer: marked (`public/vendor/marked.LICENSE`); editor: CodeMirror 6 (`public/vendor/cm6/LICENSES/`).

Continue with **GUIDE.md**.
