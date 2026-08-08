// The app's code editor, bundled to web/vendor/codemirror.js by `npm run build`.
//
// This is the only file in the project with a build step. Everything else ships as it is
// written, because the app has to work offline from a static directory — so the build output
// is committed, and this source exists purely to regenerate it.
//
// It exposes exactly one global, `window.HsEditor`, whose `mount()` returns the same handle
// shape as index.html's textarea fallback. index.html never imports CodeMirror types.

import { EditorState } from '@codemirror/state';
import {
  EditorView, keymap, lineNumbers, highlightSpecialChars, drawSelection,
  highlightActiveLine, highlightActiveLineGutter, rectangularSelection,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  StreamLanguage, HighlightStyle, syntaxHighlighting, bracketMatching,
  indentOnInput, indentUnit, indentService,
} from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { lintGutter, setDiagnostics } from '@codemirror/lint';
import { haskell } from '@codemirror/legacy-modes/mode/haskell';
import { tags } from '@lezer/highlight';

const INDENT = '  ';

// There is no Lezer grammar for Haskell, so the legacy stream mode gives us tokens but no
// structure — and therefore no indentation. Haskell's layout rule can't be recovered from
// tokens, so this deliberately does the shallow, predictable thing: carry the previous line's
// indentation, and step in one unit after the handful of tokens that always open a block.
// Guessing more aggressively would fight the writer more often than it helps them.
const OPENS_BLOCK = /(^|\s)(where|do|of|let)$|[=$]$|->$/;

const haskellIndent = indentService.of((context, pos) => {
  const line = context.lineAt(pos, -1);
  // Scan back past blank lines: indenting off an empty line would always give 0.
  let text = line.text;
  let from = line.from;
  while (!text.trim() && from > 0) {
    const previous = context.lineAt(from - 1, -1);
    text = previous.text;
    from = previous.from;
  }
  if (!text.trim()) return null;

  const indent = /^\s*/.exec(text)[0].length;
  return OPENS_BLOCK.test(text.trimEnd()) ? indent + INDENT.length : indent;
});

// Keyed to the palette in index.html rather than importing a theme package, so the editor
// looks like part of the app instead of a widget dropped into it.
const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: '#b07cff' },
  { tag: [tags.definition(tags.variableName), tags.function(tags.variableName)], color: '#e6e9ef' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: '#5aa9e6' },
  { tag: [tags.string, tags.special(tags.string)], color: '#3ecf8e' },
  { tag: [tags.number, tags.bool, tags.null], color: '#ffb86c' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: '#6c7587', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: '#8b93a5' },
  { tag: tags.meta, color: '#8b93a5' },
  { tag: tags.invalid, color: '#ff6b6b' },
]);

// Mirrors the textarea rules this replaced. The 1rem font size is load-bearing: below 16px
// iOS zooms the whole page when the editor takes focus.
const theme = EditorView.theme({
  '&': {
    color: 'var(--ink)',
    backgroundColor: 'var(--panel)',
    border: '1px solid var(--line)',
    borderRadius: '.6rem',
    fontSize: '1rem',
    maxHeight: '70vh',
  },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    lineHeight: '1.45',
    minHeight: '15rem',
    borderRadius: '.6rem',
  },
  '.cm-content': { padding: '.75rem 0', caretColor: 'var(--accent)' },
  '&.cm-focused': { outline: '1px solid #43356b' },
  '.cm-gutters': {
    backgroundColor: 'var(--panel)',
    color: '#5b6274',
    border: 'none',
    borderTopLeftRadius: '.6rem',
    borderBottomLeftRadius: '.6rem',
  },
  '.cm-activeLine': { backgroundColor: '#1c212b' },
  '.cm-activeLineGutter': { backgroundColor: '#1c212b', color: 'var(--dim)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--accent)', borderLeftWidth: '2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: '#2f3446',
  },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
    backgroundColor: '#33305a', outline: '1px solid #43356b', color: 'inherit',
  },
  '.cm-nonmatchingBracket, &.cm-focused .cm-nonmatchingBracket': { color: 'var(--fail)' },
  '.cm-lintRange-error': {
    // The default is a wavy underline image; a solid rule reads better at this font size.
    backgroundImage: 'none',
    borderBottom: '2px solid var(--fail)',
  },
  '.cm-tooltip': {
    backgroundColor: '#12151c', border: '1px solid var(--line)', borderRadius: '.4rem',
    color: 'var(--ink)', fontSize: '.85rem',
  },
  '.cm-tooltip .cm-diagnostic': { padding: '.4rem .55rem', borderLeft: '3px solid var(--fail)' },
}, { dark: true });

const haskellLanguage = StreamLanguage.define(haskell);

// `'` is a legal identifier character in Haskell (xs', go'), so auto-closing it would fight
// every prime the learner types. Brackets and double quotes only.
const languageData = haskellLanguage.data.of({
  closeBrackets: { brackets: ['(', '[', '{', '"'] },
  commentTokens: { line: '--', block: { open: '{-', close: '-}' } },
});

function mount({ parent, initialValue = '', onChange, onRun }) {
  // Held so setValue() can replace the document without the change being mistaken for typing.
  let programmatic = false;

  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: initialValue,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        drawSelection(),
        rectangularSelection(),
        history(),
        bracketMatching(),
        closeBrackets(),
        indentOnInput(),
        lintGutter(),
        indentUnit.of(INDENT),
        haskellLanguage,
        languageData,
        haskellIndent,
        syntaxHighlighting(highlightStyle),
        EditorView.lineWrapping,
        theme,
        EditorState.tabSize.of(INDENT.length),
        // The iPad may be undocked from its keyboard at any point, so keep the same
        // autocorrect guards the textarea carried.
        EditorView.contentAttributes.of({
          autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', translate: 'no',
        }),
        keymap.of([
          // Before defaultKeymap: Mod-Enter is otherwise insertBlankLine.
          { key: 'Mod-Enter', preventDefault: true, run: () => (onRun?.(), true) },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          // Tab indents rather than moving focus. Escape first, then Tab, still escapes —
          // that is the accessible way out and defaultKeymap keeps it.
          indentWithTab,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !programmatic) onChange?.(update.state.doc.toString());
        }),
      ],
    }),
  });

  // mhs reports 1-based line and column. Everything here clamps, because a diagnostic can
  // outlive the text it referred to — the learner may have edited or deleted those lines.
  const toRange = ({ line, col }) => {
    const doc = view.state.doc;
    const target = doc.line(Math.min(Math.max(line, 1), doc.lines));
    const from = Math.min(target.from + Math.max(col - 1, 0), target.to);
    return { from, to: Math.min(from + 1, target.to) };
  };

  return {
    getValue: () => view.state.doc.toString(),
    setValue(text) {
      programmatic = true;
      // Deliberately no scrollIntoView: loading a problem is followed by a scroll to the top
      // of the step, and CodeMirror's scroll lands after it — the brief would scroll away.
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: text },
        selection: { anchor: 0 },
      });
      programmatic = false;
    },
    insert(text) {
      view.dispatch(view.state.replaceSelection(text));
      view.focus();
    },
    focus: () => view.focus(),
    setDiagnostics(items) {
      view.dispatch(setDiagnostics(view.state, items.map((item) => ({
        ...toRange(item), severity: 'error', message: item.message,
      }))));
    },
    clearDiagnostics() {
      view.dispatch(setDiagnostics(view.state, []));
    },
  };
}

window.HsEditor = { mount };
