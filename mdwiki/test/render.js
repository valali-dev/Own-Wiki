// Run: node test/render.js   (tests md() from public/app.js: Markdown features + XSS attempts)
const fs=require('fs');
const marked=require(require('path').join(__dirname,'..','public','vendor','marked.umd.js'));
globalThis.marked=marked;
globalThis.WikiMeta=require('../public/wiki-meta.js');
const src=fs.readFileSync(require('path').join(__dirname,'..','public','app.js'),'utf8').replace(/\r/g,'');
const esc=(s)=>String(s).replace(/&/g,'\u0026amp;').replace(/</g,'\u0026lt;').replace(/>/g,'\u0026gt;').replace(/"/g,'\u0026quot;');
const block=src.slice(src.indexOf('// ---- Markdown ----'),src.indexOf('// ---- end Markdown ----'));
const md=new Function('marked','esc',block+';return md;')(marked,esc);
// Also get slugifyHeading for testing
const slugifyBlock = src.slice(src.indexOf('function slugifyHeading'), src.indexOf('// Module-level Map for heading slug counters'));
const slugifyHeading = new Function('esc', slugifyBlock + '; return slugifyHeading;')(esc);
let fail=0;
const t=(name,input,mustHave=[],mustNot=[])=>{
  const out=md(input);
  const bad=[...mustHave.filter(x=>!out.includes(x)).map(x=>'missing '+x),...mustNot.filter(x=>out.toLowerCase().includes(x)).map(x=>'forbidden '+x)];
  console.log(bad.length?'FAIL':'ok  ',name,bad.length?'\n   '+bad.join('\n   ')+'\n   OUT: '+out.replace(/\n/g,'\\n'):'');
  if(bad.length)fail++;
};
const ts=(name,fn)=>{
  try { fn(); console.log('ok  ', name); }
  catch(e) { console.log('FAIL', name, '\n   '+e.message); fail++; }
};
// --- security
t('script tag','<script>alert(1)</script>',['\u0026lt;script\u0026gt;'],['<script']);
t('img onerror','<img src=x onerror=alert(1)>',['&lt;img'],['<img']);
t('inline html','a <b onclick="x()">b</b> c',['&lt;b'],['<b ']);
t('js link','[x](javascript:alert(1))',['href="#"'],['javascript:']);
t('js link mixed case','[x](JaVaScRiPt:alert(1))',['href="#"'],['javascript:']);
t('js link entity','[x](java&#115;cript:alert(1))',[],['href="javascript']);
t('data image','![x](data:text/html;base64,AAAA)',['src="#"'],['data:']);
t('autolink js','<javascript:alert(1)>',[],['href="javascript']);
t('attr breakout','[x](http://a.b/"onmouseover="alert(1))',[],['onmouseover="']);
t('alt breakout','![a" onerror="x](/a.png)',[],['onerror="']);
t('title breakout','[x](http://a.b "t\\" onclick=\\"y")',[],['onclick="']);
t('html block','<div onclick="x()">hi</div>\n\ntext',['&lt;div'],['<div']);
t('iframe','<iframe src="//evil"></iframe>',['&lt;iframe'],['<iframe']);
t('code keeps html','```\n<script>x</script>\n```',['&lt;script&gt;'],['<script']);
// --- features
t('mermaid block stays escaped text for drawDiagrams()','```mermaid\ngraph LR\nA[<img src=x>] --> B\n```',['<pre><code class="language-mermaid">','&lt;img'],['<img']);
t('tags line is hidden','tags: homelab, docker\n# Title\ntext',['<h1','<p>text</p>'],['tags:','homelab']);
t('tags line below the title is hidden','# Title\ntags: homelab\ntext',['<h1','<p>text</p>'],['tags:','homelab']);
t('tags: in the text stays','a\n\ntags: b',['tags: b']);
t('callout','> [!WARNING]\n> Be **careful**\n>\n> second',['class="callout callout-warning"','<span>Warning</span>','<p>Be <strong>careful</strong></p>','<p>second</p>'],['[!warning]','<blockquote']);
t('callout with title and list','> [!tip] My *title*\n> - a\n> - b',['callout-tip','<span>My <em>title</em></span>','<li>a'],['[!tip]']);
t('callout only marker','> [!NOTE]',['callout-note','<span>Note</span>'],['<p>']);
t('callout keeps wiki link and escapes','> [!CAUTION] <b>x</b>\n> <img src=x onerror=1> [y](javascript:1)',['callout-caution','&lt;b&gt;','&lt;img'],['<b>','<img','javascript:']);
t('unknown callout stays a quote','> [!FOO]\n> x',['<blockquote>','[!FOO]'],['callout']);
t('marker inside a quote stays text','> text\n> [!NOTE]',['<blockquote>'],['callout']);
t('normal quote','> a\n> > b',['<blockquote>\n<p>a</p>\n<blockquote>']);
ts('task in a callout can be found',()=>{ const f=new Function('marked','esc',block+';return findTask;')(marked,esc); const s='> [!TIP]\n> - [ ] a\n> - [x] b'; const h=f(s,1); if(!h||s[h.at]!=='x') throw new Error(JSON.stringify(h)); });
t('headings','# H1\n## H2',['<h1','<h2']);
t('bold/italic/strike','**b** *i* ~~s~~ _u_',['<strong>b','<em>i','<del>s','<em>u']);
t('inline code','use `a<b`',['<code>a&lt;b</code>']);
t('code lang','```js\nlet a=1\n```',['language-js']);
t('task list','- [x] done\n- [ ] todo',['type="checkbox"','checked']);
// Ticking a checkbox outside the editor: findTask() must hit exactly the right [ ] in the Markdown
const findTask=new Function('marked','esc',block+';return findTask;')(marked,esc);
const tick=(src,nr)=>{ const h=findTask(src,nr); return h?src.slice(0,h.at)+h.mark+src.slice(h.at+1):null; };
const same=(a,b)=>{ if(a!==b) throw new Error('got '+JSON.stringify(a)+', expected '+JSON.stringify(b)); };
ts('task tick and untick',()=>{ same(tick('- [ ] a\n- [x] b',0),'- [x] a\n- [x] b'); same(tick('- [ ] a\n- [X] b',1),'- [ ] a\n- [ ] b'); });
ts('task same text in a code block',()=>same(tick('```\n- [ ] a\n```\n\n- [ ] a\n\n    - [ ] a',0),'```\n- [ ] a\n```\n\n- [x] a\n\n    - [ ] a'));
ts('task nested, numbered, quoted, loose',()=>{
  const src='1. [ ] a\n   - [ ] b\n\n     more\n   - [x] c\n\n> - [ ] d\n> * [ ] e\n\n+ [ ] f\n\n+ [ ] f\n';
  const at=[...src.matchAll(/\[[ x]\]/g)].map(m=>m.index+1);
  at.forEach((p,i)=>same(tick(src,i),src.slice(0,p)+(src[p]==='x'?' ':'x')+src.slice(p+1)));
});
ts('task Windows line ends stay',()=>same(tick('- [ ] a\r\n- [ ] b\r\n',1),'- [ ] a\r\n- [x] b\r\n'));
ts('task no such checkbox',()=>{ same(tick('- [ ] a',1),null); same(tick('text [ ] and `- [ ] x`',0),null); });
ts('task inline code and links in the text',()=>same(tick('- [ ] `[ ]` see [x](y)\n- [ ] z',0),'- [x] `[ ]` see [x](y)\n- [ ] z'));
t('nested list','- a\n  - b\n    - c',['<ul>']);
t('ordered','1. a\n2. b',['<ol>']);
t('table align','| a | b |\n|:--|--:|\n| 1 | 2 |',['<table>','align="left"','align="right"']);
t('blockquote','> q\n> > nested',['<blockquote>']);
t('quote in list','- item\n\n  > quoted',['<blockquote>']);
t('autolink bare','see https://example.com/x ok',['href="https://example.com/x"']);
t('autolink angle','<https://example.com>',['href="https://example.com"']);
t('link target','[a](https://x.y)',['target="_blank"','rel="noopener"']);
t('relative link','[a](/files/assets/x.png)',['href="/files/assets/x.png"']);
t('image','![alt](/files/assets/x.png "T")',['<img alt="alt" src="/files/assets/x.png" title="T">']);
t('hr','a\n\n---\n\nb',['<hr']);
t('hard break (2 spaces)','a  \nb',['<br']);
t('hard break (backslash)','a\\\nb',['<br']);
t('escaped star','\\*not em\\*',['*not em*'],['<em>']);
t('amp in url','[a](http://x.y/?a=1&b=2)',['a=1&amp;b=2']);
t('empty','',[]);

// --- slugifyHeading tests ---
ts('slugifyHeading: umlauts', () => {
  const r = slugifyHeading("Änderungstabelle");
  if (r !== "änderungstabelle") throw new Error(`expected "änderungstabelle", got "${r}"`);
});
ts('slugifyHeading: hello world', () => {
  const r = slugifyHeading("Hello, World!");
  if (r !== "hello-world") throw new Error(`expected "hello-world", got "${r}"`);
});
ts('slugifyHeading: multiple spaces', () => {
  const r = slugifyHeading("  Two   spaces ");
  if (r !== "two-spaces") throw new Error(`expected "two-spaces", got "${r}"`);
});
ts('slugifyHeading: Q&A', () => {
  const r = slugifyHeading("Q&A");
  if (r !== "qa") throw new Error(`expected "qa", got "${r}"`);
});
ts('slugifyHeading: empty', () => {
  const r = slugifyHeading("");
  if (r !== "") throw new Error(`expected "", got "${r}"`);
});

// --- Heading tests (data-hid, duplicates, no id=) ---
t('heading basic', '# Notes', ['data-hid="notes"'], [' id=']);
t('heading duplicate', '# Notes\n## Notes\n### Notes', ['data-hid="notes"', 'data-hid="notes-1"', 'data-hid="notes-2"'], [' id=']);
// Note: calling md() twice gives the same result (counter resets) - tested by running heading basic again
t('heading counter resets', '# Notes', ['data-hid="notes"'], [' id=']);
t('heading with markdown', '## **Bold** and `code`', ['data-hid="bold-and-code"'], [' id=']);
t('heading Q&A', '## Q&A', ['data-hid="qa"'], [' id=']);
t('fold closed', '## Contents [-]\n\ntext', ['<h2 data-hid="contents" data-fold="closed">Contents</h2>']);
t('fold open, with markup', '### My **big** list [+]', ['data-hid="my-big-list" data-fold="open">My <strong>big</strong> list</h3>']);
t('fold duplicate slug', '# A\n## A [-]', ['data-hid="a-1" data-fold="closed"']);
t('fold: normal text stays', '# a \\[-]\n# b `[-]`\n# c[-]\n# d [ ]\n# [-] e\n# f [x]', ['a [-]</h1>','<code>[-]</code>','c[-]</h1>','d [ ]</h1>','[-] e</h1>'], ['data-fold']);
t('heading xss', '# <script>alert(1)</script>', ['data-hid="scriptalert1script"', '\u0026lt;script\u0026gt;'], [' id=', '<script']);

// --- Link tests (anchor links, regular links) ---
t('anchor link', '[x](#änderungstabelle)', ['data-anchor="änderungstabelle"'], ['target=', 'rel=']);
t('anchor link encoded', '[x](#%C3%A4nderung)', ['data-anchor="änderung"'], ['target=', 'rel=']);
t('regular link', '[x](https://example.com)', ['target="_blank"', 'rel="noopener"'], ['data-anchor']);
t('anchor link xss', '[x](<#a"b onmouseover=x>)', ['data-anchor="a\u0026quot;b onmouseover=x'], ['" onmouseover=', 'target=', 'rel=']);

// ---- wiki link tests (use the REAL resolveWikiLink from app.js) ----
globalThis.index = new Map([
  ['Book1',               { path:'Book1',                name:'Book1',       type:'folder', depth:2, parent:'' }],
  ['Book2',               { path:'Book2',                name:'Book2',       type:'folder', depth:2, parent:'' }],
  ['Book1/PageA.md',      { path:'Book1/PageA.md',       name:'PageA',       type:'page',   depth:3, parent:'Book1' }],
  ['Book2/PageA.md',      { path:'Book2/PageA.md',       name:'PageA',       type:'page',   depth:3, parent:'Book2' }],
  ['Book2/PageB.md',      { path:'Book2/PageB.md',       name:'PageB',       type:'page',   depth:3, parent:'Book2' }],
  ['Technik',             { path:'Technik',              name:'Technik',     type:'folder', depth:2, parent:'' }],
  ['Technik/Homelab',     { path:'Technik/Homelab',      name:'Homelab',     type:'folder', depth:3, parent:'Technik' }],
  ['Technik/Homelab/Docker.md', { path:'Technik/Homelab/Docker.md', name:'Docker', type:'page', depth:4, parent:'Technik/Homelab' }],
  ['C# Notes.md',         { path:'C# Notes.md',          name:'C# Notes',    type:'page',   depth:3, parent:'' }],
]);

globalThis.sel = '';
// plain link: [[PageA]] → resolves to first by path (Book1/PageA.md)
t('wiki plain','[[PageA]]',['data-p="Book1/PageA.md"','href="#Book1%2FPageA.md"'],['wikilink-missing']);
// link with label: [[PageA|My Label]]
t('wiki label','[[PageA|My Label]]',['data-p="Book1/PageA.md"','>My Label<'],['wikilink-missing']);
// missing page
t('wiki missing','[[Nope]]',['wikilink-missing'],['href="#']);
// same title in two books, sel empty → first by path
t('wiki two books','[[PageA]]',['data-p="Book1/PageA.md"'],['Book2']);
// path form [[Technik/Homelab/Docker]]
t('wiki path form','[[Technik/Homelab/Docker]]',['data-p="Technik/Homelab/Docker.md"'],['wikilink-missing']);
// link inside a code span stays literal
t('wiki code span','text `[[PageA]]` more',['<code>[[PageA]]</code>'],['href="#']);
// XSS in name: [[<img src=x onerror=alert(1)>]]
t('wiki xss name','[['+'<img src=x onerror=alert(1)>'+']]',['\u0026lt;img src=x onerror=alert(1)\u0026gt;'],['<img src=x']);
// XSS in label: [[PageA|<img src=x onerror=alert(1)>]]
t('wiki xss label','[[PageA|'+'<img src=x onerror=alert(1)>' +']]',['\u0026lt;img'],['<img']);
// same-book preference: sel is a page in Book2 → [[PageA]] resolves to Book2/PageA.md
globalThis.sel = 'Book2/PageB.md';
t('wiki same book','[[PageA]]',['data-p="Book2/PageA.md"'],['Book1/PageA']);
// spaces [[ PageA | Label ]] are trimmed
globalThis.sel = '';
t('wiki spaces','[[ PageA | My Label ]]',['data-p="Book1/PageA.md"','>My Label<'],['wikilink-missing']);
// data-p is DECODED (no %2F); the href keeps %2F on purpose
t('wiki data-p decoded','[[PageA]]',['data-p="Book1/PageA.md"'],['data-p="Book1%2F']);

// --- Wiki link anchor tests ---
globalThis.sel = 'Book1/PageA.md';
// [[Page#Heading]] - page exists, heading anchor
t('wiki anchor', '[[PageA#Introduction]]', ['data-p="Book1/PageA.md"', 'data-a="Introduction"', '>PageA \u0026gt; Introduction<'], ['wikilink-missing']);
// [[Page#Heading|Label]] - with custom label
t('wiki anchor label', '[[PageA#Introduction|Intro]]', ['data-p="Book1/PageA.md"', 'data-a="Introduction"', '>Intro<'], ['wikilink-missing']);
// [[#Heading]] - current page
t('wiki anchor current', '[[#Introduction]]', ['data-p="Book1/PageA.md"', 'data-a="Introduction"', '>Introduction<'], ['wikilink-missing']);
// Page titled "C# Notes" still resolves as a whole (contains #)
t('wiki page with hash', '[[C# Notes]]', ['data-p="C# Notes.md"'], ['wikilink-missing']);
// XSS in heading part escaped
t('wiki anchor xss', '[[PageA#<script>x</script>]]', ['data-a="\u0026lt;script\u0026gt;x\u0026lt;\/script\u0026gt;"', '\u0026lt;script\u0026gt;'], ['<script']);
// Missing page with "#" -> wikilink-missing span
t('wiki anchor missing page', '[[Nope#Heading]]', ['wikilink-missing'], ['data-p=', 'data-a=']);

// --- Image size tests ---
t('image size w x h', '![Logo|300x200](/files/assets/a.png)', ['alt="Logo"', 'width="300"', 'height="200"', 'style="width:300px;max-width:100%;height:auto;aspect-ratio:300 / 200"'], []);
t('image size w only', '![Logo|300](/files/assets/a.png)', ['alt="Logo"', 'width="300"', 'style="width:300px;max-width:100%;height:auto"'], ['height=', 'aspect-ratio']);
t('image size empty alt', '![|300](/files/assets/a.png)', ['alt=""', 'width="300"'], []);
t('image size zero', '![Logo|0](/files/assets/a.png)', ['alt="Logo|0"'], ['width=', 'height=']);
t('image size too large', '![Logo|99999](/files/assets/a.png)', ['alt="Logo|99999"'], ['width=', 'height=']);
t('image size non-numeric', '![Logo|abc](/files/assets/a.png)', ['alt="Logo|abc"'], ['width=', 'height=']);
t('image plain', '![a b](/files/assets/x.png)', ['alt="a b"', 'src="/files/assets/x.png"'], ['width=', 'height=', 'style=']);
t('image xss in alt', '![a" onerror="x](/files/assets/a.png)', ['alt="a\u0026quot; onerror=\u0026quot;x"'], ['" onerror=', 'width=', 'height=']);
// Table cell with pipe in alt - marked may not give unescaped alt
t('image in table cell', '| ![a\\|300](/x.png) |\n|---|\n| cell |', ['alt="a"', 'width="300"'], []);

// --- mdWithLines (editor preview with data-line for scroll sync): same HTML as md(), plus correct source lines
const mdWithLines=new Function('marked','esc',block+';return mdWithLines;')(marked,esc);
{
  const doc='# Title\n\nFirst paragraph\nstill first\n\n## Sub\n\n- a\n- b\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n```\ncode\n```\n\n> quote\n\n[ref][r] and [[Missing]]\n\n[r]: http://example.com\n';
  const plain=md(doc), lined=mdWithLines(doc);
  ts('mdWithLines renders the same HTML as md() (without data-line)',()=>{ const a=lined.replace(/ data-line="\d+"/g,'').replace(/\s+/g,''), b=plain.replace(/\s+/g,''); if(a!==b) throw new Error('differs:\n'+a+'\n'+b); });
  const lines=[...lined.matchAll(/<(\w+) data-line="(\d+)"/g)].map(m=>m[1]+':'+m[2]).join(' ');
  ts('mdWithLines marks each block with its start line',()=>{ const want='h1:0 p:2 h2:5 ul:7 table:10 pre:14 blockquote:18 p:20'; if(lines!==want) throw new Error('got '+lines); });
  ts('mdWithLines keeps reference links working',()=>{ if(!lined.includes('href="http://example.com"')) throw new Error('reference link lost'); });
  ts('mdWithLines keeps the XSS protection',()=>{ const o=mdWithLines('<script>alert(1)</script>\n\n[x](javascript:alert(1))'); if(/<script|javascript:/i.test(o)) throw new Error(o); });
}

console.log(fail?`\n${fail} FAILED`:'\nall passed');
process.exit(fail?1:0);
