// CodeMirror 6 editor for the wiki.
// All CM6 packages are vendored locally in vendor/cm6/ (see tools/fetch-cm6.mjs),
// all imports rewritten to local paths, so this works fully offline.
// app.js loads this module dynamically; if anything fails, it falls back to the plain <textarea>.
import { EditorView, keymap, highlightActiveLine, highlightWhitespace } from "./vendor/cm6/@codemirror__view.js";
import { EditorState, Compartment, EditorSelection } from "./vendor/cm6/@codemirror__state.js";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "./vendor/cm6/@codemirror__commands.js";
import { markdown, markdownLanguage } from "./vendor/cm6/@codemirror__lang-markdown.js";
import { syntaxHighlighting, HighlightStyle, bracketMatching } from "./vendor/cm6/@codemirror__language.js";
import { autocompletion, acceptCompletion } from "./vendor/cm6/@codemirror__autocomplete.js";
import { tags as t } from "./vendor/cm6/@lezer__highlight.js";

// Creates a Markdown editor inside `host`.
// opts.value     initial text
// opts.onUpdate  called with the full text on every change
// opts.onCommand kept for compatibility (no longer used: the shortcuts live in app.js)
// opts.suggest   called while typing with { before, after, lineNumber, text() } of the line with the cursor; returns null or
//                { from, options: [{ label, detail, insert, closeWith }] } (from = column where the replaced text starts)
// opts.showSpaces show spaces as small dots and tabs as arrows (setting "Show spaces", like VS Code)
export function createEditor(host, { value = "", onUpdate, onCommand, suggest, showSpaces = false } = {}) {
  const editable = new Compartment();
  const whitespace = new Compartment();
  const spacesExt = (on) => (on ? highlightWhitespace() : []);
  const run = (name) => (view) => (onCommand ? onCommand(name, view) : false) || false;

  // Suggestions for [[links]] and tags; app.js decides what fits, so nothing is filtered here
  const suggestions = (ctx) => {
    const line = ctx.state.doc.lineAt(ctx.pos);
    const col = ctx.pos - line.from;
    const r = suggest({ before: line.text.slice(0, col), after: line.text.slice(col), lineNumber: line.number - 1, text: () => ctx.state.doc.toString() });
    if (!r || !r.options.length) return null;
    return {
      from: line.from + r.from,
      filter: false,
      options: r.options.map((o) => ({
        label: o.label,
        detail: o.detail,
        apply: (v, _c, from, to) => {
          // "]]" that is already there is used, not doubled
          const end = o.closeWith && v.state.sliceDoc(to, to + o.closeWith.length) === o.closeWith ? to + o.closeWith.length : to;
          const insert = o.insert + (o.closeWith || "");
          v.dispatch({ changes: { from, to: end, insert }, selection: { anchor: from + insert.length }, userEvent: "input.complete", scrollIntoView: true });
        },
      })),
    };
  };

  // All colors come from the CSS variables of style.css, so light and dark theme both work.
  const theme = EditorView.theme(
    {
      "&": { backgroundColor: "var(--panel)", color: "var(--fg)" },
      ".cm-content": { caretColor: "var(--fg)" },
      ".cm-gutters": { backgroundColor: "var(--panel)", color: "var(--muted)", border: "none" },
      // Visible spaces: a small, faint dot in the vertical middle of each space (like VS Code), in the theme's muted colour
      ".cm-highlightSpace": {
        backgroundImage: "radial-gradient(circle at 50% 55%, color-mix(in srgb, var(--muted) 60%, transparent) 11%, transparent 13%)",
        backgroundPosition: "center",
      },
      ".cm-highlightTab": { opacity: "0.45" },
      ".cm-tooltip": { backgroundColor: "var(--panel)", color: "var(--fg)", border: "1px solid var(--line)", boxShadow: "4px 4px 0 rgba(0,0,0,.35)" },
      ".cm-tooltip.cm-tooltip-autocomplete > ul": { fontFamily: "inherit", fontSize: "14px", maxHeight: "16em", maxWidth: "min(560px, 90vw)" },
      ".cm-tooltip.cm-tooltip-autocomplete > ul > li": { padding: "4px 10px" },
      ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--accent)", color: "var(--accent-fg)" },
      ".cm-completionDetail": { fontStyle: "normal", fontSize: "12.5px", opacity: "0.75", marginLeft: "10px" },
    },
    { dark: document.documentElement.dataset.theme === "dark" },
  );
  const highlight = HighlightStyle.define([
    { tag: t.heading, color: "var(--head-text)", fontWeight: "bold" },
    { tag: t.emphasis, fontStyle: "italic" },
    { tag: t.strong, fontWeight: "bold" },
    { tag: t.strikethrough, textDecoration: "line-through" },
    { tag: t.link, color: "var(--accent)", textDecoration: "underline" },
    { tag: t.url, color: "var(--accent)" },
    { tag: t.quote, color: "var(--muted)", fontStyle: "italic" },
    { tag: t.monospace, color: "var(--c-chapter)" },
    { tag: t.processingInstruction, color: "var(--muted)" },
    { tag: t.comment, color: "var(--muted)", fontStyle: "italic" },
    { tag: t.atom, color: "var(--c-shelf)" },
    { tag: t.number, color: "var(--c-shelf)" },
    { tag: t.string, color: "var(--c-page)" },
    { tag: t.keyword, color: "var(--c-book)" },
    { tag: t.punctuation, color: "var(--muted)" },
    { tag: t.invalid, color: "var(--danger)" },
  ]);

  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: value,
      extensions: [
        keymap.of([
          // The wiki shortcuts (save, bold, italic, link ...) are NOT here: app.js handles them in a capture-phase
          // keydown listener before CM6 sees the key, so they can be changed in the settings.
          { key: "Tab", run: acceptCompletion }, // only while suggestions are open
          indentWithTab,
        ]),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown({ base: markdownLanguage }),
        syntaxHighlighting(highlight),
        bracketMatching(),
        suggest ? autocompletion({ override: [suggestions], icons: false }) : [],
        highlightActiveLine(),
        editable.of(EditorView.editable.of(true)),
        whitespace.of(spacesExt(showSpaces)),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && onUpdate) onUpdate(u.state.doc.toString());
        }),
        theme,
      ],
    }),
  });

  return {
    view,
    getValue: () => view.state.doc.toString(),
    setValue: (v) =>
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: String(v) } }),
    focus: () => view.focus(),
    setDisabled: (d) =>
      view.dispatch({ effects: editable.reconfigure(EditorView.editable.of(!d)) }),
    setShowSpaces: (on) => view.dispatch({ effects: whitespace.reconfigure(spacesExt(on)) }),
  };
}

export { EditorSelection };
