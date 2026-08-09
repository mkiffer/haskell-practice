// The lesson spine has to hold together structurally, and every code sample in it has to
// actually run. Both are easy to get wrong by hand and impossible to notice by reading.
//
// Unlike the Haskell version there is no wrapper to add and no line-number shifting to undo:
// a sample is a run of top-level phrases, which is exactly what the engine already evaluates,
// so an error's line number is the line the author wrote.
const { newToplevel } = require('./ocaml-node');
const { PROBLEMS } = require('./web/problems');
const { LESSONS, flattenSpine } = require('./web/lessons');

// The prose pane and the narrower aside column, in characters. A figure is rendered
// `white-space: pre`, so anything wider is silently cut off on the iPad.
const PROSE_COLS = 44;
const ASIDE_COLS = 34;

let bad = 0;
const fail = (msg) => { console.log('BAD  ' + msg); bad++; };

// ---- structure --------------------------------------------------------------
const bySlug = new Map(PROBLEMS.map((p) => [p.slug, p]));
const seen = new Map();

for (const { lessonId, stepIndex, step } of flattenSpine()) {
  const where = `${lessonId}:${stepIndex}`;
  if (step.kind !== 'exercise') continue;
  if (!bySlug.has(step.slug)) fail(`${where} references unknown problem "${step.slug}"`);
  if (seen.has(step.slug)) fail(`problem "${step.slug}" is in both ${seen.get(step.slug)} and ${where}`);
  seen.set(step.slug, where);
}
for (const p of PROBLEMS) {
  if (!seen.has(p.slug)) fail(`problem "${p.slug}" is in no lesson — it is unreachable from the path`);
}

// ---- figures ----------------------------------------------------------------
const checkFigures = (blocks, cols, where) => {
  for (const b of blocks || []) {
    if (typeof b.figure !== 'string') continue;
    for (const line of b.figure.split('\n')) {
      if ([...line].length > cols) {
        fail(`${where}: figure line is ${[...line].length} cols, limit is ${cols}\n       ${line}`);
      }
    }
  }
};
for (const { lessonId, stepIndex, step } of flattenSpine()) {
  const where = `${lessonId}:${stepIndex}`;
  if (step.kind === 'read') checkFigures(step.blocks, PROSE_COLS, where);
  if (step.kind === 'exercise') checkFigures(step.aside, ASIDE_COLS, where + ' aside');
}

// ---- samples ----------------------------------------------------------------
// Every sample gets a fresh environment. Two lessons are free to teach the same name — and
// they do, `sum` appears twice — without one shadowing the other into a false pass.
const top = newToplevel();
let samples = 0;

for (const { lessonId, stepIndex, step } of flattenSpine()) {
  for (const b of (step.kind === 'read' ? step.blocks : step.aside) || []) {
    if (typeof b.sample !== 'string') continue;
    samples++;
    top.reset();
    const r = top.run(b.sample, false);
    if (r.errors.length || /^Exception:/m.test(r.answers)) {
      fail(`${lessonId}:${stepIndex} sample does not compile`);
      console.log(indent(r.err.trim() || r.answers.trim()));
    }
  }
}

// A stub is the first thing a learner sees, and it has to be valid OCaml on its own —
// otherwise the editor is red before they have typed anything.
for (const p of PROBLEMS) {
  top.reset();
  const r = top.run(p.stub, false);
  if (r.errors.length) {
    fail(`stub for "${p.slug}" does not compile`);
    console.log(indent(r.err.trim()));
  }
}

function indent(text) {
  return text.split('\n').map((l) => '       ' + l).join('\n');
}

console.log(bad
  ? `\n=== ${bad} problem(s) with the lessons ===`
  : `\n=== ${LESSONS.length} lessons, ${flattenSpine().length} steps, ${samples} samples, ` +
    `${PROBLEMS.length} stubs — all good ===`);
process.exit(bad ? 1 : 0);
