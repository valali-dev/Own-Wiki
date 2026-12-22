// Advanced themes: the optional "style" block of a theme file (GUIDE.md section 16, "Advanced themes").
// One file for both sides: server.js checks an upload with validate(), app.js builds the CSS with css() and runs the
// effects and icons. A theme only picks from the lists below; it never contains CSS, addresses or JavaScript itself.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ThemeStyle = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const COLOR_RE = /^(#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|transparent|(rgb|hsl)a?\([0-9.,%\s/]+\))$/i;

  // ---- Patterns: tile width and height, and the drawing for a colour c ----
  const line = (d, c, w = 1.5, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const PATTERNS = {
    dots: [24, 24, (c) => `<circle cx="6" cy="6" r="1.8" fill="${c}"/><circle cx="18" cy="18" r="1.8" fill="${c}"/>`],
    grid: [32, 32, (c) => line("M0 .5H32M.5 0V32", c, 1)],
    diagonal: [16, 16, (c) => line("M-4 4L4 -4M0 16L16 0M12 20L20 12", c, 1.2)],
    crosshatch: [20, 20, (c) => line("M0 20L20 0M0 0L20 20", c, 1)],
    diamonds: [40, 56, (c) => line("M20 2L38 28L20 54L2 28Z", c, 1.2) + fill("M20 22L24 28L20 34L16 28Z", c)],
    hexagons: [56, 97, (c) => line("M28 0V16.2L0 32.3V64.7L28 80.8V97M28 16.2L56 32.3V64.7L28 80.8", c, 1.4)],
    scales: [40, 40, (c) => line("M0 0A20 20 0 0 0 40 0M-20 20A20 20 0 0 0 20 20A20 20 0 0 0 60 20", c, 1.3)],
    waves: [60, 24, (c) => line("M0 6Q15 -4 30 6T60 6M0 18Q15 8 30 18T60 18", c, 1.3)],
    stars: [120, 120, (c) =>
      fill("M30 18L32.4 27.6L42 30L32.4 32.4L30 42L27.6 32.4L18 30L27.6 27.6ZM88 74L90 82L98 84L90 86L88 94L86 86L78 84L86 82Z", c) +
      [[70, 20, 1.4], [100, 38, 1], [56, 58, 1.2], [14, 72, 1.1], [40, 98, 1.6], [108, 108, 1.2], [66, 110, 0.9], [8, 8, 0.9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("")],
    runes: [160, 160, (c) =>
      line("M20 14V46M20 18L34 26M20 28L34 36M66 14V46M66 14L80 24L66 32L80 46M112 14V46M132 14V46M112 14L132 46M132 14L112 46" +
        "M16 66V98M16 82L30 66M16 82L30 98M68 66V98M56 76L68 66L80 76M108 66V98L126 80L108 66M146 66V98M138 72L154 92" +
        "M24 118V150M24 134H40M40 118V150M72 118V150M62 128L82 140M104 150V118L118 130L132 118V150", c, 2)],
    vines: [120, 120, (c) =>
      line("M30 0C60 20 60 40 30 60S0 100 30 120M90 0C120 20 120 40 90 60S60 100 90 120", c, 1.6) +
      fill("M50 26C62 14 74 18 76 26C66 34 56 34 50 26ZM10 90C22 98 28 92 28 84C18 78 10 82 10 90ZM40 52C52 52 58 62 54 70C44 68 38 62 40 52ZM16 104C14 114 4 116 0 112C2 104 8 100 16 104Z" +
        "M110 26C122 14 134 18 136 26C126 34 116 34 110 26ZM-10 26C2 14 14 18 16 26C6 34 -4 34 -10 26ZM70 90C82 98 88 92 88 84C78 78 70 82 70 90ZM100 52C112 52 118 62 114 70C104 68 98 62 100 52Z", c)],
    thorns: [120, 120, (c) =>
      line("M0 30Q30 6 60 30T120 30M0 90Q30 114 60 90T120 90M30 18Q50 60 30 102M90 42Q70 60 90 78", c, 2) +
      fill("M18 20L12 4L26 17ZM46 21L58 10L54 26ZM76 40L74 56L84 42ZM106 40L116 54L112 36ZM18 100L10 116L26 103ZM46 99L60 108L54 94ZM76 80L74 64L84 78ZM106 80L118 66L112 84ZM38 48L54 44L40 58ZM39 66L24 74L38 78Z", c)],
    circuit: [120, 120, (c) =>
      line("M0 20H40L56 36V70M120 20H88L74 34M20 120V84L36 68M120 80H92L78 94V120M0 80H12M56 88V100L36 120M20 0V6M36 0V6M78 0V6", c, 1.6) +
      [[56, 74], [71, 37], [39, 65], [16, 80], [56, 84], [20, 10], [36, 10], [78, 10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="${c}" stroke-width="1.6"/>`).join("")],
    parchment: [320, 320, (c) =>
      `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="5" seed="7" stitchTiles="stitch"/>` +
      `<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.9 1.1 0 0 -1.05" result="a"/><feFlood flood-color="${c}"/><feComposite in2="a" operator="in"/></filter>` +
      `<rect width="320" height="320" filter="url(#n)"/>`],
  };
  // ---- Corner ornaments, drawn for the top left corner of a 56x56 box and mirrored for the others ----
  const ORNAMENTS = {
    bracket: (c) => line("M2 26V2H26M8 18V8H18", c, 2),
    diamond: (c) => line("M2 54V14L14 2H54M8 40V20L20 8H40", c, 1.5) + fill("M14 7L21 14L14 21L7 14Z", c),
    flourish: (c) =>
      line("M3 54V16Q3 3 16 3H54M9 50C9 34 12 26 20 26C27 26 27 17 20 17C15 17 15 23 19 23M50 9C34 9 26 12 26 20C26 27 17 27 17 20", c, 1.6) +
      fill("M9 50C5 44 5 40 9 35C13 40 13 44 9 50ZM50 9C44 5 40 5 35 9C40 13 44 13 50 9Z", c),
    thorn: (c) =>
      line("M3 55C3 30 4 22 10 10C22 4 30 3 55 3M10 10L24 24", c, 2) + fill("M4 34L16 27L5.5 24ZM34 4L27 16L24 5.5ZM3.4 46L12 42L4 39ZM46 3.4L42 12L39 4ZM24 24L16 20L20 16Z", c),
  };
  // ---- Dividers (---): centre piece, 96x22 ----
  const DIVIDERS = {
    diamond: (c) => fill("M48 3L56 11L48 19L40 11Z", c) + line("M30 11H36M60 11H66", c, 1.5) + fill("M26 8L29 11L26 14L23 11ZM70 8L73 11L70 14L67 11Z", c),
    flourish: (c) => line("M48 11C42 1 30 1 28 9C27 15 35 16 35 11M48 11C54 1 66 1 68 9C69 15 61 16 61 11M28 9C24 13 16 13 8 11M68 9C72 13 80 13 88 11", c, 1.6) + fill("M48 8L52 14L48 20L44 14Z", c),
    stars: (c) => fill("M48 1L50.5 8.5L58 11L50.5 13.5L48 21L45.5 13.5L38 11L45.5 8.5ZM24 6L25.3 9.7L29 11L25.3 12.3L24 16L22.7 12.3L19 11L22.7 9.7ZM72 6L73.3 9.7L77 11L73.3 12.3L72 16L70.7 12.3L67 11L70.7 9.7Z", c),
    swords: (c) => line("M20 4L66 18M30 2L26 10M76 4L30 18M66 2L70 10M20 4L14 2M76 4L82 2", c, 2),
  };
  // ---- Icon sets: one 24x24 path per level (filled, evenodd) ----
  const ICONS = {
    fantasy: {
      shelf: "M3 3h3v2h2V3h3v2h2V3h3v2h2V3h3v7l-2 2v9H5v-9l-2-2V3zm9 9a3 3 0 0 0-3 3v4h6v-4a3 3 0 0 0-3-3z",
      book: "M6 2h13v17H7a1 1 0 0 0 0 2h12v1H7a3 3 0 0 1-3-3V4a2 2 0 0 1 2-2zm6.5 4L9 10.5l3.5 4.5 3.5-4.5L12.5 6z",
      chapter: "M4 2h16v3h-1v17l-7-5-7 5V5H4V2zm8 5l-1.2 2.6-2.8.3 2.1 1.9-.6 2.8 2.5-1.4 2.5 1.4-.6-2.8L16 9.9l-2.8-.3L12 7z",
      page: "M6 2h13a3 3 0 0 1 3 3v2h-4v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2h2V4a2 2 0 0 1 2-2zm1 5v2h8V7H7zm0 4v2h8v-2H7z",
    },
    gothic: {
      shelf: "M12 1c5 3.500 8 7.500 8 12v9H4v-9c0-4.500 3-8.500 8-12zm-1 5.500C8 9 6.500 11 6.500 13.500H11v-7zm2 0v7h4.500C17.500 11 16 9 13 6.500zM6.500 15.500v4H11v-4H6.500zm6.500 0v4h4.500v-4H13z",
      book: "M6 2h13v17H7a1 1 0 0 0 0 2h12v1H7a3 3 0 0 1-3-3V4a2 2 0 0 1 2-2zm7.500 3.500a5 5 0 1 0 3 8.800 4.500 4.500 0 0 1-3-8.800z",
      chapter: "M12 1c2 2.500 2.800 3.800 2.800 5.200a2.800 2.800 0 0 1-5.600 0C9.200 4.800 10 3.500 12 1zM9 10h6v9h4v3H5v-3h4v-9z",
      page: "M21 2C12 2 6 7 5 15l-2 7h2l1.500-4.500C13 17.500 17 14 18 10h-4l5-2c1-2 1.700-4 2-6zM8 15c1.500-4 4-6.500 8-8.500-3 2.500-5 5-6.500 8.500H8z",
    },
    tech: {
      shelf: "M12 1l9.500 5.500v11L12 23l-9.500-5.500v-11L12 1zm0 2.400L5 7.400l7 4 7-4-7-4zM4.500 9.200v7.200l6.500 3.700v-7.200L4.500 9.200zm15 0L13 12.900v7.200l6.500-3.700V9.200z",
      book: "M4 3h16l1 1v5l-1 1H4L3 9V4l1-1zm1 2v3h9V5H5zm11 .500v2h2v-2h-2zM4 13h16l1 1v5l-1 1H4l-1-1v-5l1-1zm1 2v3h9v-3H5zm11 .500v2h2v-2h-2z",
      chapter: "M8 1h2v3h4V1h2v3h4v4h3v2h-3v4h3v2h-3v4h-4v3h-2v-3h-4v3H8v-3H4v-4H1v-2h3v-4H1V8h3V4h4V1zM6 6v12h12V6H6zm3 3h6v6H9V9z",
      page: "M4 2h11l5 5v15H8l-4-4V2zm2 2v13.200L8.800 20H18V9h-5V4H6zm2 7h8v2H8v-2zm0 4h8v2H8v-2z",
    },
  };
  // ---- Fonts: families from public/fonts/ (@font-face in style.css) with system fonts behind them ----
  const FONTS = {
    sans: 'system-ui,-apple-system,"Segoe UI",sans-serif',
    serif: 'Georgia,"Times New Roman",serif',
    book: '"Grimoire Garamond",Georgia,serif',
    mono: "ui-monospace,Menlo,Consolas,monospace",
    engraved: '"Grimoire Cinzel",Georgia,serif',
    medieval: '"Grimoire Medieval",Georgia,serif',
    blackletter: '"Grimoire Blackletter",Georgia,serif',
    tech: '"Grimoire Tech",system-ui,sans-serif',
  };
  const EFFECTS = ["embers", "snow", "fog", "stars", "fireflies"];

  // ---- What a style block may contain ----
  const list = (...values) => ({ kind: "list", values });
  const num = (min, max) => ({ kind: "num", min, max });
  const color = { kind: "color" }, bool = { kind: "bool" };
  const group = (keys) => ({ kind: "group", keys });
  const pattern = { pattern: list("none", ...Object.keys(PATTERNS)), color, opacity: num(0, 0.5), size: num(8, 600) };
  const SCHEMA = {
    background: group({ ...pattern, gradient: { kind: "colors", min: 2, max: 4 }, angle: num(0, 360), vignette: num(0, 0.8) }),
    header: group(pattern),
    panels: list("solid", "veil", "clear"),
    corners: list("sharp", "rounded", "round"),
    border: list("thin", "double", "thick", "dashed", "none"),
    borderColor: color,
    ornament: list("none", ...Object.keys(ORNAMENTS)),
    ornamentColor: color,
    shadow: list("none", "hard", "soft", "glow"),
    headingFont: list(...Object.keys(FONTS)),
    textFont: list("sans", "serif", "book", "mono"),
    dropCap: bool,
    divider: list("line", ...Object.keys(DIVIDERS)),
    quote: list("line", "framed", "marks"),
    codeBlock: list("plain", "framed", "terminal"),
    callout: list("filled", "framed", "line"),
    icons: list("default", ...Object.keys(ICONS)),
    effect: { kind: "effect", keys: { type: list("none", ...EFFECTS), color, amount: num(0.2, 3) } },
  };
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  // Checks a style block; returns the cleaned block, readable problems go into errors.
  function validate(style, errors) {
    if (!isObj(style)) return errors.push('"style" must be an object.'), {};
    const check = (value, rule, name) => {
      if (rule.kind === "effect" && typeof value === "string") return check(value, rule.keys.type, name);
      if (rule.kind === "group" || rule.kind === "effect") {
        if (!isObj(value)) return void errors.push(`${name} must be an object.`);
        return walk(value, rule.keys, name + " ");
      }
      if (rule.kind === "list") {
        if (rule.values.includes(value)) return value;
        errors.push(`${name} must be one of: ${rule.values.join(", ")}.`);
      } else if (rule.kind === "num") {
        if (typeof value === "number" && value >= rule.min && value <= rule.max) return value;
        errors.push(`${name} must be a number from ${rule.min} to ${rule.max}.`);
      } else if (rule.kind === "bool") {
        if (typeof value === "boolean") return value;
        errors.push(`${name} must be true or false.`);
      } else if (rule.kind === "color") {
        if (typeof value === "string" && COLOR_RE.test(value.trim())) return value.trim();
        errors.push(`${name} must look like #1a2b3c, rgb(...) or hsl(...).`);
      } else if (rule.kind === "colors") {
        if (Array.isArray(value) && value.length >= rule.min && value.length <= rule.max && value.every((v) => typeof v === "string" && COLOR_RE.test(v.trim()))) return value.map((v) => v.trim());
        errors.push(`${name} must be a list of ${rule.min} to ${rule.max} colours.`);
      }
    };
    const walk = (obj, keys, prefix) => {
      const out = {};
      for (const [k, v] of Object.entries(obj)) {
        if (!Object.prototype.hasOwnProperty.call(keys, k)) {
          errors.push(`Unknown style setting "${prefix}${String(k).slice(0, 60)}". Allowed: ${Object.keys(keys).join(", ")}.`);
          continue;
        }
        const clean = check(v, keys[k], `Style "${prefix}${k}"`);
        if (clean !== undefined) out[k] = clean;
      }
      return out;
    };
    return walk(style, SCHEMA, "");
  }

  // ---- CSS ----
  const svg = (w, h, body, attrs = "") => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${attrs}>${body}</svg>`).replace(/[()']/g, (c) => "%" + c.charCodeAt(0).toString(16))}")`;
  const patternImage = (p, fallbackColor, fallbackOpacity) => {
    if (!p || !p.pattern || !PATTERNS[p.pattern]) return null;
    const [w, h, draw] = PATTERNS[p.pattern];
    const size = p.size || w;
    return { image: svg(w, h, `<g opacity="${p.opacity === undefined ? fallbackOpacity : p.opacity}">${draw(p.color || fallbackColor)}</g>`), size: `${size}px ${Math.round((size * h * 100) / w) / 100}px` };
  };
  const BOXES = ["#view", "#recentBox", ".modal", "#loginForm"]; // the big boxes: border, ornament and shadow
  // CSS rules for a style block. colors: ALL colours of the theme (defaults filled in), used where the style sets none.
  function css(style, colors) {
    if (!isObj(style)) return "";
    const R = "html.custom-theme";
    const sel = (...list) => list.map((s) => `${R} ${s}`).join(",");
    const out = [];
    const rule = (selector, body) => out.push(`${selector}{${body}}`);

    // Background: vignette over pattern over gradient over --bg
    const bg = style.background || {};
    const layers = [];
    if (bg.vignette) layers.push([`radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,${bg.vignette}))`, "100% 100%"]);
    const pat = patternImage(bg, colors.accent, 0.08);
    if (pat) layers.push([pat.image, pat.size]);
    if (bg.gradient) layers.push([`linear-gradient(${bg.angle === undefined ? 180 : bg.angle}deg,${bg.gradient.join(",")})`, "100% 100%"]);
    if (layers.length) rule(sel("body"), `background-image:${layers.map((l) => l[0]).join(",")};background-size:${layers.map((l) => l[1]).join(",")};background-attachment:fixed`);
    // Side panels carry small text: by default the background only shines through faintly
    const effect = effectOf(style);
    const panels = style.panels || (layers.length || effect ? "veil" : "clear");
    if (panels !== "clear") rule(sel("aside"), `background:${panels === "solid" ? "var(--bg)" : "color-mix(in srgb,var(--bg) 78%,transparent)"}`);
    const head = patternImage(style.header, colors.headLine, 0.2);
    if (head) rule(sel("#top"), `background-image:${head.image};background-size:${head.size}`);

    // Corners (the global square rule in style.css is !important, so these are too)
    const radius = { rounded: [6, 10], round: [14, 20] }[style.corners];
    if (radius) {
      const small = ["button", "input:not([type=checkbox])", ".card", ".asset-card", ".theme-card", ".toast", ".node", ".toc-item", ".md-body pre", ".md-body code", ".md-body img", ".md-body blockquote", ".callout", ".seg", ".pin-item", ".recent-item", ".qs-item", ".theme-badge", "#acctMenu", "#pinsMenu"];
      rule(sel(...small), `border-radius:${radius[0]}px!important`);
      rule(sel(...BOXES), `border-radius:${radius[1]}px!important`);
      rule(sel(".seg button", ".md-body pre code"), "border-radius:0!important");
      rule(sel(".seg", ".card", ".asset-card"), "overflow:hidden");
    }
    // Border and shadow
    const bc = style.borderColor || colors.line;
    const border = { thin: `1px solid ${bc}`, double: `4px double ${bc}`, thick: `3px solid ${bc}`, dashed: `2px dashed ${bc}`, none: "0" }[style.border || (style.borderColor ? "thin" : "")];
    if (border) rule(sel(...BOXES), `border:${border}`);
    const shadow = { none: "none", hard: "6px 6px 0 rgba(0,0,0,.35)", soft: "0 10px 34px rgba(0,0,0,.4)", glow: `0 0 26px ${mix(colors.accent, 38)}` }[style.shadow];
    if (shadow) rule(sel(...BOXES, "#acctMenu", "#pinsMenu", ".toast"), `box-shadow:${shadow}`);
    // Corner ornaments, with some more room between them and the text
    if (ORNAMENTS[style.ornament]) {
      const body = ORNAMENTS[style.ornament](style.ornamentColor || colors.accent);
      const flip = (x, y) => svg(56, 56, `<g transform="translate(${x < 0 ? 56 : 0} ${y < 0 ? 56 : 0}) scale(${x} ${y})">${body}</g>`);
      out.push(`@media (min-width:761px){${sel(...BOXES)}{background-image:${[flip(1, 1), flip(-1, 1), flip(1, -1), flip(-1, -1)].join(",")};background-repeat:no-repeat;background-size:44px 44px;background-position:left 7px top 7px,right 7px top 7px,left 7px bottom 7px,right 7px bottom 7px}}`);
      out.push(`@media (min-width:761px){${sel("#view", "#recentBox")}{padding:44px 50px}}`);
      rule(sel(".modal:not(.asset-dlg):not(.qs)"), "padding:38px 34px");
      rule(sel(".modal.asset-dlg", ".modal.qs"), "background-image:none");
      rule(sel("#loginForm"), "width:320px;padding:44px 36px");
    }
    // Fonts
    if (FONTS[style.textFont]) {
      rule(sel("body"), `font-family:${FONTS[style.textFont]}`);
      if (style.textFont === "book") rule(sel("body"), "font-size:16.5px"), rule(sel(".md-body"), "font-size:18px");
    }
    if (FONTS[style.headingFont]) {
      const single = ["medieval", "blackletter"].includes(style.headingFont); // these fonts have no bold cut
      rule(sel(".md-body :is(h1,h2,h3,h4)", "h1.vh", "h2.vh", ".settings-group", ".card h3"), `font-family:${FONTS[style.headingFont]}${single ? ";font-weight:400" : ""}`);
      if (style.headingFont === "blackletter") {
        rule(sel(".md-body h1", "h1.vh"), "font-size:38px");
        rule(sel(".md-body h2"), "font-size:29px");
        rule(sel(".md-body h3", "h2.vh"), "font-size:24px");
        rule(sel(".card h3"), "font-size:20px");
      }
    }
    if (style.dropCap) {
      rule(sel("#view .md-body>p:first-of-type"), "display:flow-root;min-height:3.6em");
      rule(sel("#view .md-body>p:first-of-type::first-letter"), `float:left;font-size:3.5em;line-height:.85;padding:.06em .1em 0 0;color:var(--accent);font-family:${FONTS[style.headingFont] || "inherit"}`);
    }
    // Markdown parts
    if (DIVIDERS[style.divider]) {
      const c = style.ornamentColor || colors.accent;
      const half = `linear-gradient(${c},${c})`;
      rule(sel(".md-body hr"), `border:0;height:22px;margin:1.6em 0;background:${svg(96, 22, DIVIDERS[style.divider](c))} center/96px 22px no-repeat,${half} left center/calc(50% - 58px) 1px no-repeat,${half} right center/calc(50% - 58px) 1px no-repeat`);
    }
    if (style.quote === "framed") rule(sel(".md-body blockquote"), "border:1px solid var(--accent);border-left-width:4px;background:var(--hover);padding:6px 18px");
    if (style.quote === "marks") {
      rule(sel(".md-body blockquote"), "position:relative;border-left:0;padding:4px 20px 4px 52px;font-style:italic");
      rule(sel(".md-body blockquote::before"), 'content:"\\201C";position:absolute;left:8px;top:-2px;font:normal 72px/1 Georgia,serif;color:var(--accent)');
    }
    if (style.callout === "framed") rule(sel(".callout"), "border:1px solid var(--n);border-left-width:4px;background:none");
    if (style.callout === "line") rule(sel(".callout"), "background:none");
    if (style.codeBlock === "framed" || style.codeBlock === "terminal") rule(sel(".md-body .code-copy"), "box-shadow:6px 0 0 var(--code)"); // keeps the frame on the right visible
    if (style.codeBlock === "framed") rule(sel(".md-body pre"), "border:1px solid var(--accent)");
    if (style.codeBlock === "terminal") {
      rule(sel(".md-body pre"), "border:1px solid var(--line);border-top:22px solid var(--head)");
      rule(sel(".md-body .code-copy"), "top:28px");
    }
    return out.join("");
  }
  const mix = (c, percent) => `color-mix(in srgb,${c} ${percent}%,transparent)`;
  // The effect in its long form, or null
  function effectOf(style) {
    const e = style && style.effect;
    const o = typeof e === "string" ? { type: e } : isObj(e) ? e : null;
    return o && EFFECTS.includes(o.type) ? { amount: 1, ...o } : null;
  }

  // ---- Effects: one canvas behind the whole app (browser only) ----
  let stopEffect = null;
  function runEffect(effect, fallbackColor) {
    if (stopEffect) stopEffect();
    stopEffect = null;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    if (!effect || still.matches) return;
    const cv = document.createElement("canvas");
    cv.id = "themeEffect";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const g = cv.getContext("2d");
    const type = effect.type;
    const tint = effect.color || { embers: "#ff8a3c", snow: "#ffffff", stars: "#ffffff", fog: "#9aa3b2", fireflies: "#d8f06a" }[type] || fallbackColor;
    // One soft round spot in the effect's colour, drawn many times
    const spot = document.createElement("canvas");
    spot.width = spot.height = 128;
    const s = spot.getContext("2d");
    const grad = s.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(type === "fog" ? 0.4 : 0.25, type === "fog" ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.6)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    s.fillStyle = grad;
    s.fillRect(0, 0, 128, 128);
    s.globalCompositeOperation = "source-in";
    s.fillStyle = tint;
    s.fillRect(0, 0, 128, 128);

    const rnd = (a, b) => a + Math.random() * (b - a);
    let W = 0, H = 0, parts = [];
    const make = (anywhere) => {
      const p = { x: rnd(0, W), y: rnd(0, H), t: rnd(0, 6.28) };
      if (type === "embers") Object.assign(p, { r: rnd(2, 5), vx: rnd(-8, 8), vy: rnd(-38, -14), a: rnd(0.45, 1) }, anywhere ? {} : { y: H + 8 });
      if (type === "snow") Object.assign(p, { r: rnd(2, 5), vx: rnd(-6, 6), vy: rnd(16, 42), a: rnd(0.35, 0.85) }, anywhere ? {} : { y: -8 });
      if (type === "stars") Object.assign(p, { r: rnd(1.5, 4), vx: 0, vy: 0, a: rnd(0.4, 0.95) });
      if (type === "fireflies") Object.assign(p, { r: rnd(4, 8), vx: rnd(-14, 14), vy: rnd(-10, 10), a: 0.9 });
      if (type === "fog") Object.assign(p, { r: rnd(240, 480), vx: rnd(5, 16) * (Math.random() < 0.5 ? -1 : 1), vy: 0, a: rnd(0.07, 0.15), y: rnd(H * 0.2, H * 1.05) });
      return p;
    };
    const base = { embers: 45, snow: 80, stars: 90, fireflies: 24, fog: 9 }[type];
    const resize = () => {
      W = cv.width = innerWidth;
      H = cv.height = innerHeight;
      const share = type === "fog" ? 1 : Math.min(1.6, (W * H) / 2073600);
      parts = Array.from({ length: Math.max(3, Math.round(base * effect.amount * share)) }, () => make(true));
    };
    let last = 0, frame = 0;
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return; // about 30 pictures per second are enough
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.t += dt;
        p.x += (p.vx + (type === "embers" || type === "snow" ? Math.sin(p.t * 1.3) * 10 : 0)) * dt;
        p.y += p.vy * dt;
        let a = p.a;
        if (type === "embers") a *= Math.min(1, Math.max(0, p.y / (H * 0.7))) * (0.7 + 0.3 * Math.sin(p.t * 5));
        if (type === "stars") a *= 0.55 + 0.45 * Math.sin(p.t * 1.4);
        if (type === "fireflies") {
          a *= Math.max(0, Math.sin(p.t * 1.1));
          p.vx += rnd(-12, 12) * dt;
          p.vy += rnd(-12, 12) * dt;
        }
        if (p.x < -p.r) p.x = W + p.r;
        else if (p.x > W + p.r) p.x = -p.r;
        if ((type === "embers" && (p.y < -p.r || a <= 0.01)) || (type === "snow" && p.y > H + p.r)) parts[i] = make(false);
        else if (type === "fireflies") p.y = p.y < -p.r ? H + p.r : p.y > H + p.r ? -p.r : p.y;
        g.globalAlpha = Math.max(0, Math.min(1, a));
        g.drawImage(spot, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame); // hidden tabs get no frames from the browser anyway
      removeEventListener("resize", resize);
      still.removeEventListener("change", onStill);
      cv.remove();
    };
    const onStill = () => still.matches && stop();
    resize();
    addEventListener("resize", resize);
    still.addEventListener("change", onStill);
    frame = requestAnimationFrame(draw);
    stopEffect = stop;
  }
  // ---- Icons: swap the drawing inside the <symbol>s of index.html, so every icon changes at once ----
  const originals = {};
  function setIcons(set) {
    for (const kind of ["shelf", "book", "chapter", "page"]) {
      const path = document.querySelector(`#i-${kind} path`);
      if (!path) continue;
      originals[kind] = originals[kind] || path.getAttribute("d");
      path.setAttribute("d", ICONS[set] ? ICONS[set][kind] : originals[kind]);
      if (ICONS[set]) path.setAttribute("fill-rule", "evenodd");
      else path.removeAttribute("fill-rule");
    }
  }

  // Every setting once, for "Download advanced template"
  const EXAMPLE = {
    background: { pattern: "stars", color: "#4c8dff", opacity: 0.18, size: 160, gradient: ["#0f1218", "#141a2b"], angle: 180, vignette: 0.35 },
    header: { pattern: "diagonal", color: "#ffffff", opacity: 0.07, size: 16 },
    panels: "veil", corners: "rounded", border: "double", borderColor: "#4c8dff", ornament: "flourish", ornamentColor: "#4c8dff", shadow: "soft",
    headingFont: "engraved", textFont: "sans", dropCap: true, divider: "diamond", quote: "framed", codeBlock: "terminal", callout: "framed", icons: "fantasy",
    effect: { type: "stars", color: "#ffffff", amount: 1 },
  };
  return { SCHEMA, PATTERNS, ORNAMENTS, DIVIDERS, ICONS, FONTS, EFFECTS, EXAMPLE, validate, css, effectOf, runEffect, setIcons };
});
