// CodeMirror 6 editor for the wiki.
// All CM6 packages are vendored locally in vendor/cm6/ (see tools/fetch-cm6.mjs),
// all imports rewritten to local paths, so this works fully offline.
// app.js loads this module dynamically; if anything fails, it falls back to the plain <textarea>.
import { EditorView, keymap, highlightActiveLine, highlightWhitespace } from "./vendor/cm6/@codemirror__view.js";
import { EditorState, Compartment, EditorSelection } from "./vendor/cm6/@codemirror__state.js";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "./vendor/cm6/@codemirror__commands.js";
import { markdown, markdownLanguage } from "./vendor/cm6/@codemirror__lang-markdown.js";
import { syntaxHighlighting, HighlightStyle, bracketMatching } from "./vendor/cm6/@codemirror__language.js";
import { tags as t } from "./vendor/cm6/@lezer__highlight.js";

// Creates a Markdown editor inside `host`.
// opts.value     initial text
// opts.onUpdate  called with the full text on every change
// opts.onCommand called as onCommand(name, view) for Alt-b / Alt-i / Alt-l / Alt-s; return true if handled
// opts.showSpaces show spaces as small dots and tabs as arrows (setting "Show spaces", like VS Code)
export function createEditor(host, { value = "", onUpdate, onCommand, showSpaces = false } = {}) {
  const editable = new Compartment();
  const whitespace = new Compartment();
  const spacesExt = (on) => (on ? highlightWhitespace() : []);
  const run = (name) => (view) => (onCommand ? onCommand(name, view) : false) || false;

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
          // All wiki shortcuts use Alt (not Ctrl). Alt-k is the quick search, so the link is Alt-l.
          { key: "Alt-b", run: run("bold") },
          { key: "Alt-i", run: run("italic") },
          { key: "Alt-l", run: run("link") },
          { key: "Alt-s", run: run("save") },
          indentWithTab,
        ]),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown({ base: markdownLanguage }),
        syntaxHighlighting(highlight),
        bracketMatching(),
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