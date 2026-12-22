// Tags and [[wiki links]] in the Markdown of a page, see GUIDE.md section 22.
// One file for both sides: server.js uses it for GET /api/links and to update links after a rename,
// app.js to hide the tags line and for the suggestions in the editor.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WikiMeta = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // ---- Tags: "tags: homelab, docker" as the first line of a page (or the first line below its first heading) ----
  // Returns { line, from, to, tags } or null; from/to = position of the line in the text.
  function tagLine(src) {
    let at = 0,
      heading = false;
    const lines = String(src).split("\n");
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i].replace(/\r$/, "");
      const m = /^ {0,3}tags:(.*)$/i.exec(text);
      if (m) return { line: i, from: at, to: at + text.length, tags: cleanTags(m[1]) };
      if (text.trim()) {
        if (heading || !/^ {0,3}#{1,6}\s/.test(text)) return null;
        heading = true;
      }
      at += lines[i].length + 1;
    }
    return null;
  }
  // Lower case, no "#", no duplicates
  function cleanTags(list) {
    const out = [];
    for (const x of String(list).split(",")) {
      const tag = x.trim().replace(/^#+/, "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 60);
      if (tag && !out.includes(tag)) out.push(tag);
    }
    return out;
  }
  // The text without the tags line; the empty line stays, so all line numbers are still right
  function hideTags(src) {
    const t = tagLine(src);
    return t ? src.slice(0, t.from) + src.slice(t.to) : src;
  }

  // ---- Code: same length as the text, but everything in code blocks and `code` is replaced by \0 ----
  function maskCode(src) {
    src = String(src);
    const blank = (s) => s.replace(/[^\n]/g, "\0");
    let out = "",
      plain = "",
      fence = null;
    const flush = () => {
      // `code`: a run of backticks up to the next run of the same length, inside one paragraph
      out += plain.replace(/\\`|(?<!`)(`+)(?!`)((?:(?!\n[ \t]*\n)[^])*?[^`])\1(?!`)/g, (m, ticks) => (ticks ? blank(m) : m));
      plain = "";
    };
    for (const line of src.match(/[^\n]*\n|[^\n]+$/g) || []) {
      const m = /^[ \t>]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)*(`{3,}|~{3,})([^\n]*)/.exec(line);
      if (fence) {
        out += blank(line);
        if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) fence = null;
      } else if (m && !(m[1][0] === "`" && m[2].includes("`"))) {
        flush();
        fence = m[1];
        out += blank(line);
      } else plain += line;
    }
    flush();
    return out;
  }

  // ---- Links ----
  // All [[links]] outside of code: { from, to, target, label, bar }. bar = the separator as written ("|" or "\|" in tables)
  function findLinks(src) {
    const out = [];
    const rx = /(\\*)\[\[([^\]]+)\]\]/g;
    const masked = maskCode(src);
    let m;
    while ((m = rx.exec(masked)) !== null) {
      if (m[1].length % 2 || m[2].includes("\0")) continue; // \[[ is normal text
      const bar = /\\?\|/.exec(m[2]);
      out.push({
        from: m.index + m[1].length,
        to: m.index + m[0].length,
        target: (bar ? m[2].slice(0, bar.index) : m[2]).trim(),
        label: bar ? m[2].slice(bar.index + bar[0].length) : null,
        bar: bar ? bar[0] : "",
      });
    }
    return out;
  }
  // Same rules as resolveWikiLink() in app.js. pages = all page paths in the order of the tree.
  // Returns resolve(target, currentPage) → { path, heading } (heading = "" or "#Heading") or null.
  function makeResolver(pages) {
    const known = new Set(pages);
    const byTitle = new Map();
    const titleOf = (p) => p.slice(p.lastIndexOf("/") + 1).replace(/\.md$/i, "");
    const bookOf = (p) => (p.split("/").length > 2 ? p.split("/").slice(0, 2).join("/") : null);
    for (const p of pages) {
      const k = titleOf(p).toLowerCase();
      if (!byTitle.has(k)) byTitle.set(k, []);
      byTitle.get(k).push(p);
    }
    const page = (name, current) => {
      if (name.includes("/")) {
        const p = name.endsWith(".md") ? name : name + ".md";
        return known.has(p) ? p : null;
      }
      const list = byTitle.get(name.toLowerCase());
      if (!list) return null;
      const book = bookOf(current);
      return (book && list.find((p) => bookOf(p) === book)) || [...list].sort((a, b) => a.localeCompare(b))[0];
    };
    return (target, current) => {
      const whole = page(target, current);
      if (whole) return { path: whole, heading: "" };
      const i = target.indexOf("#");
      if (i < 0) return null;
      const path = i === 0 ? current : page(target.slice(0, i), current);
      return path ? { path, heading: target.slice(i) } : null;
    };
  }
  // The shortest way to write a link to a page: its title if that is unambiguous from here, else its path. null = not possible
  function targetFor(path, heading, current, resolve, preferPath) {
    const noExt = path.replace(/\.md$/, "");
    const title = noExt.slice(noExt.lastIndexOf("/") + 1);
    for (const name of preferPath ? [noExt] : [title, noExt]) {
      if (/[\]|\n]/.test(name)) continue;
      const hit = resolve(name + heading, current);
      if (hit && hit.path === path && hit.heading === heading) return { target: name + heading, title, isPath: name === noExt && name !== title };
    }
    return null;
  }
  // After a rename or move: the text of one page with every link pointing to the same page as before.
  // moved(path) = new path of a page. Links that still work are not touched.
  function updateLinks(src, oldPage, oldResolve, newResolve, moved) {
    const page = moved(oldPage);
    let out = "",
      at = 0;
    for (const l of findLinks(src)) {
      const before = oldResolve(l.target, oldPage);
      if (!before || l.target.startsWith("#")) continue;
      const want = moved(before.path);
      const now = newResolve(l.target, page);
      if (now && now.path === want && now.heading === before.heading) continue;
      const wasPath = l.target.slice(0, l.target.length - before.heading.length).includes("/");
      const next = targetFor(want, before.heading, page, newResolve, wasPath);
      if (!next) continue;
      let label = l.label === null ? "" : l.bar + l.label;
      // A title that has to become a path keeps a short text
      if (l.label === null && next.isPath && !wasPath && !before.heading) label = (/^\s*\|/.test(src.slice(src.lastIndexOf("\n", l.from) + 1, l.from)) ? "\\|" : "|") + next.title;
      out += src.slice(at, l.from) + "[[" + next.target + label + "]]";
      at = l.to;
    }
    return out + src.slice(at);
  }
  return { tagLine, cleanTags, hideTags, maskCode, findLinks, makeResolver, targetFor, updateLinks };
});
