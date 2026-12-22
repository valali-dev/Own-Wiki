'use strict';
// Static checks for the theme system (no server needed). Run: node test/texts.js
// - every text key used in app.js (t("..."), tf("..."), level names) and index.html (data-t, data-t-title, data-t-ph) exists in DEFAULT_TEXT
// - BUILTIN_COLORS in app.js match the colour variables in style.css, every THEME_COLORS variable is defined in style.css
// - the bundled themes are valid JSON with known colour and text keys, and the Dockerfile copies the themes/ folder
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8').replace(/\r/g, '');
const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public', 'style.css'), 'utf8').replace(/\r/g, '');
let fails = 0, passes = 0;
const ok = (c, name) => { if (c) { passes++; console.log('  ok   ' + name); } else { fails++; console.log('  FAIL ' + name); } };
const grab = (name) => {
  const a = app.indexOf('const ' + name + ' = {');
  const b = app.indexOf('\n};', a);
  return Function('return ' + app.slice(a + ('const ' + name + ' = ').length, b + 2))();
};
const DEFAULT_TEXT = grab('DEFAULT_TEXT'), THEME_COLORS = grab('THEME_COLORS'), BUILTIN_COLORS = grab('BUILTIN_COLORS');

console.log('Text keys');
const code = app.replace(/^\s*\/\/.*$/gm, ''); // ignore comment lines
const used = new Set([...code.matchAll(/\bt[f]?\(\s*"([a-zA-Z0-9.]+)"/g)].map(m => m[1]));
for (const m of html.matchAll(/data-t(?:-title|-ph)?="([^"]+)"/g)) used.add(m[1]);
for (const k of ['shelf', 'book', 'chapter', 'page']) { used.add('level.' + k); used.add('level.' + k + '.plural'); }
for (const k of ['save', 'bold', 'italic', 'link', 'quickSearch', 'edit', 'closeEditor', 'back']) used.add('key.' + k); // t("key." + id)
for (const k of ['note', 'tip', 'important', 'warning', 'caution']) used.add('callout.' + k); // t("callout." + kind)
for (const k of ['empty.noShelves', 'empty.noBooks', 'empty.noChapters', 'prompt.newPage.root', 'prompt.newFolder.root', 'status.saved']) used.add(k);
const missing = [...used].filter(k => !k.endsWith('.') && !(k in DEFAULT_TEXT)); // "key." is a prefix (t("key." + id)), its keys are added above
ok(missing.length === 0, 'every used text key is in DEFAULT_TEXT' + (missing.length ? ': missing ' + missing.join(', ') : ''));
ok(Object.keys(DEFAULT_TEXT).length > 100, 'DEFAULT_TEXT has all texts (' + Object.keys(DEFAULT_TEXT).length + ')');
ok(Object.values(DEFAULT_TEXT).every(v => !/[<>"`]/.test(v)), 'default texts follow the theme rule (no < > " `), so the template can be uploaded as it is');
ok(!/EMPIRE_TEXT|runEmpireBoot|for the empire/i.test(app), 'the old Empire easter egg is gone');

console.log('Colours');
const block = (sel) => { const i = css.indexOf(sel + ' {'); return css.slice(i, css.indexOf('}', i)); };
const norm = (c) => { c = String(c).toLowerCase(); return /^#[0-9a-f]{3}$/.test(c) ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; };
const varsOf = (b) => Object.fromEntries([...b.matchAll(/(--[a-z-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const lightVars = varsOf(block(':root')), darkVars = varsOf(block('[data-theme="dark"]'));
for (const [theme, vars] of [['light', lightVars], ['dark', darkVars]]) {
  const wrong = Object.entries(THEME_COLORS).filter(([k, v]) => norm(vars[v] || '') !== norm(BUILTIN_COLORS[theme][k])).map(([k, v]) => k + ' (' + v + ')');
  ok(wrong.length === 0, 'BUILTIN_COLORS.' + theme + ' matches style.css' + (wrong.length ? ': ' + wrong.join(', ') : ''));
}

const serverKeys = [...fs.readFileSync(path.join(root, 'server.js'), 'utf8').match(/THEME_COLOR_KEYS = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
ok(serverKeys.join() === Object.keys(THEME_COLORS).join(), 'server.js and app.js know the same theme colours');

console.log('Syntax highlighting (vendor/highlight.min.js)');
const hljs = Function(fs.readFileSync(path.join(root, 'public', 'vendor', 'highlight.min.js'), 'utf8') + ';return hljs;')();
const langs = ['bash', 'sh', 'yaml', 'yml', 'json', 'js', 'ts', 'python', 'java', 'html', 'css', 'sql', 'ini', 'toml', 'php', 'csharp', 'dockerfile', 'powershell', 'ps1', 'nginx', 'bat', 'apache', 'properties', 'http', 'diff'].filter(l => !hljs.getLanguage(l));
ok(langs.length === 0, 'all expected languages are there' + (langs.length ? ': missing ' + langs.join(', ') : ''));
ok(!/<img/.test(hljs.highlight('echo "<img src=x>"', { language: 'bash' }).value), 'highlighted code is escaped');

console.log('Diagrams (vendor/mermaid.min.js)');
const mm = fs.readFileSync(path.join(root, 'public', 'vendor', 'mermaid.min.js'), 'utf8');
ok(!/<script[^>]+src=|import\(\s*["']https?:/.test(mm) && !/fetch\(\s*["'`]https?:/.test(mm), 'mermaid loads nothing from the internet');

console.log('Bundled themes');
const dir = path.join(root, 'themes');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
ok(files.includes('empire.json'), 'themes/empire.json is bundled');
for (const f of files) {
  let t = null;
  try { t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { /* reported below */ }
  ok(t && typeof t.name === 'string', f + ' is valid JSON with a name');
  if (!t) continue;
  const badC = Object.keys(t.colors || {}).filter(k => !(k in THEME_COLORS));
  ok(badC.length === 0, f + ': only known colours' + (badC.length ? ' (unknown: ' + badC.join(', ') + ')' : ''));
  const badT = Object.keys(t.texts || {}).filter(k => !(k in DEFAULT_TEXT));
  ok(badT.length === 0, f + ': only known text keys' + (badT.length ? ' (unknown: ' + badT.join(', ') + ')' : ''));
}

console.log('Advanced themes (public/theme-style.js)');
const TS = require('../public/theme-style.js');
const errs = [];
TS.validate(TS.EXAMPLE, errs);
ok(errs.length === 0, 'the example of the advanced template is valid' + (errs.length ? ': ' + errs.join(' ') : ''));
ok(Object.keys(TS.SCHEMA).every(k => k in TS.EXAMPLE), 'the example uses every setting');
// Every value of every list must give CSS without leftovers of missing values
let badCss = [];
const tryCss = (style, what) => { const out = TS.css(style, BUILTIN_COLORS.dark); if (/undefined|NaN|null/.test(out) || (out.match(/{/g) || []).length !== (out.match(/}/g) || []).length) badCss.push(what); };
for (const [k, r] of Object.entries(TS.SCHEMA)) if (r.kind === 'list') for (const v of r.values) tryCss({ [k]: v }, k + ' ' + v);
for (const v of TS.SCHEMA.background.keys.pattern.values) { tryCss({ background: { pattern: v } }, 'background ' + v); tryCss({ header: { pattern: v } }, 'header ' + v); }
tryCss(TS.EXAMPLE, 'example'); tryCss({}, 'empty');
ok(badCss.length === 0, 'every setting gives clean CSS' + (badCss.length ? ': ' + badCss.join(', ') : ''));
const fonts = [...css.matchAll(/@font-face \{ font-family: "([^"]+)"; src: url\(([^)]+)\)/g)];
ok(fonts.length > 0 && fonts.every(m => fs.existsSync(path.join(root, 'public', m[2]))), 'every font file in style.css exists');
const named = Object.values(TS.FONTS).flatMap(f => [...f.matchAll(/"(Grimoire [^"]+)"/g)].map(m => m[1]));
ok(named.every(n => fonts.some(m => m[1] === n)), 'every font of a theme has an @font-face');
ok(/^COPY themes \.\/themes$/m.test(fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8')), 'Dockerfile copies themes/ (bundled themes must be in the image)');

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
