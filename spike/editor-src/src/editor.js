// CodeMirror 6 editor for the Haskell practice app, bundled to a single self-hosted file.
//
// Everything here has to survive being loaded from a service-worker cache with no network,
// so there are no CDN references and no dynamic imports — esbuild flattens this into one IIFE
// that assigns `window.HsEditor`.
//
// The app degrades to its original <textarea> if this file fails to load, so nothing in here
// is load-bearing for correctness; it is purely the editing experience.

import { EditorState, StateEffect, StateField, Prec } from '@codemirror/state';
import {
  EditorView, keymap, lineNumbers, highlightSpecialChars, drawSelection,
  highlightActiveLineGutter, Decoration,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  StreamLanguage, indentUnit, indentService, bracketMatching,
  syntaxHighlighting, HighlightStyle,
} from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { haskell } from '@codemirror/legacy-modes/mode/haskell';
import { tags as t } from '@lezer/highlight';

const INDENT = '  '; // matches the symbol strip's Tab button and the old textarea's tab-size

// The legacy stream mode gives tokens but no indentation or language data, so both are
// supplied here. Note both halves are needed: `.data.of(...)` alone registers the language
// data without installing the language, which silently yields no syntax tree and therefore
// no highlighting at all.
const haskellMode = StreamLanguage.define(haskell);
const haskellLanguage = [
  haskellMode,
  haskellMode.data.of({
    commentTokens: { line: '--', block: { open: '{-', close: '-}' } },
    // Deliberately no `'` — it is a legitimate identifier character in Haskell (`xs'`), and
    // auto-closing it turns the most idiomatic name in the language into a fight.
    closeBrackets: { brackets: ['(', '[', '{', '"'] },
  }),
];

// A line that opens a layout block should indent the next one. This is not a real
// implementation of the offside rule — it is the 90% case, and matching the previous line
// otherwise is what a Haskell programmer expects from Enter.
const OPENS_BLOCK = /(^|[\s)\]])(=|->|\bdo\b|\bwhere\b|\bof\b|\blet\b|\bthen\b|\belse\b)\s*$/;

// `pos` is where the break happens, not the start of the new line, so the line to copy is
// the one at `pos` with a backwards bias — that is the text that will end up above the caret.
const haskellIndent = indentService.of((cx, pos) => {
  const { text } = cx.lineAt(pos, -1);
  if (text.trim()) {
    return cx.lineIndent(pos, -1) + (OPENS_BLOCK.test(text.replace(/--.*$/, '')) ? INDENT.length : 0);
  }
  // Breaking on a blank line: line up with the last line that actually had something on it.
  for (let n = cx.state.doc.lineAt(pos).number - 1; n >= 1; n--) {
    const prev = cx.state.doc.line(n);
    if (prev.text.trim()) return cx.countColumn(prev.text, prev.text.search(/\S/));
  }
  return 0;
});

// Colours come from the app's CSS custom properties so the palette stays defined in one
// place (index.html); the fallbacks keep the editor legible if it is ever loaded standalone.
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.moduleKeyword, t.controlKeyword], color: 'var(--accent, #b07cff)' },
  { tag: [t.definitionKeyword, t.operatorKeyword], color: 'var(--accent, #b07cff)' },
  { tag: [t.typeName, t.className, t.namespace], color: 'var(--type, #7cc7ff)' },
  { tag: [t.string, t.character, t.special(t.string)], color: 'var(--pass, #3ecf8e)' },
  { tag: [t.number, t.bool, t.literal], color: 'var(--num, #ffb86c)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--dim, #8b93a5)', fontStyle: 'italic' },
  { tag: [t.operator, t.punctuation, t.separator], color: 'var(--op, #c3cbdb)' },
  { tag: t.variableName, color: 'var(--ink, #e6e9ef)' },
  { tag: t.invalid, color: 'var(--fail, #ff6b6b)' },
]);

const theme = EditorView.theme({
  '&': {
    color: 'var(--ink, #e6e9ef)',
    backgroundColor: 'var(--panel, #171a21)',
    border: '1px solid var(--line, #262b36)',
    borderRadius: '.6rem',
    // Never below 16px: iOS zooms the page when a smaller field takes focus.
    fontSize: '16px',
    overflow: 'hidden',
  },
  '&.cm-focused': { outline: '2px solid var(--accent, #b07cff)', outlineOffset: '-1px' },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    lineHeight: '1.45',
    minHeight: '15rem',
    // Momentum scrolling inside the editor rather than dragging the whole page.
    WebkitOverflowScrolling: 'touch',
  },
  '.cm-content': { padding: '.75rem 0', caretColor: 'var(--accent, #b07cff)' },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    color: 'var(--dim, #8b93a5)',
    border: 'none',
    paddingLeft: '.4rem',
  },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink, #e6e9ef)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftWidth: '2px', borderLeftColor: 'var(--accent, #b07cff)' },
  '&.cm-focused .cm-matchingBracket': {
    backgroundColor: 'rgba(176,124,255,.25)',
    outline: '1px solid var(--accent, #b07cff)',
  },
  '&.cm-focused .cm-nonmatchingBracket': { backgroundColor: 'rgba(255,107,107,.25)' },
  '.cm-errorLine': { backgroundColor: 'rgba(255,107,107,.13)', boxShadow: 'inset 2px 0 0 var(--fail, #ff6b6b)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'rgba(176,124,255,.3)',
  },
}, { dark: true });

// --- error lines -------------------------------------------------------------
// mhs reports `"./Solution.hs": line 4, col 16: ...`. Marking that line closes the gap
// between the diagnostic and the code it is talking about.
const setErrorLines = StateEffect.define();

const errorField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects) {
      if (!e.is(setErrorLines)) continue;
      const marks = [];
      for (const n of e.value) {
        if (n >= 1 && n <= tr.state.doc.lines) {
          marks.push(Decoration.line({ class: 'cm-errorLine' }).range(tr.state.doc.line(n).from));
        }
      }
      return Decoration.set(marks, true);
    }
    // Editing invalidates the diagnostic, so the highlight clears as soon as you type.
    return tr.docChanged ? Decoration.none : deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/**
 * Create an editor. Returns the same small interface the textarea fallback implements:
 * getValue / setValue / insert / focus / showErrorLines.
 */
function create(parent, { doc = '', onChange } = {}) {
  const extensions = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    drawSelection(),
    EditorView.lineWrapping, // long type signatures beat the width of an iPad in split view
    indentUnit.of(INDENT),
    // getIndentation takes the first service that answers, and this one always answers —
    // so it has to outrank whatever the stream mode registers.
    Prec.highest(haskellIndent),
    haskellLanguage,
    syntaxHighlighting(highlight),
    bracketMatching(),
    closeBrackets(),
    errorField,
    theme,
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
    EditorView.contentAttributes.of({
      autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', translate: 'no',
      'aria-label': 'Haskell solution',
    }),
    EditorView.updateListener.of((u) => { if (u.docChanged && onChange) onChange(u.state.doc.toString()); }),
  ];

  const view = new EditorView({ parent, state: EditorState.create({ doc, extensions }) });

  return {
    getValue: () => view.state.doc.toString(),

    // Switching problems is a fresh start: a whole new state, so undo cannot reach back
    // into the previous problem's code.
    setValue(text) {
      view.setState(EditorState.create({ doc: text, extensions }));
      view.scrollDOM.scrollTop = 0;
    },

    insert(text) {
      view.dispatch(view.state.replaceSelection(text));
      view.focus();
    },

    focus: () => view.focus(),

    showErrorLines(lines) {
      view.dispatch({ effects: setErrorLines.of(lines) });
      const first = lines.find((n) => n >= 1 && n <= view.state.doc.lines);
      if (first) view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(first).from, { y: 'center' }) });
    },
  };
}

window.HsEditor = { create };
