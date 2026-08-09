// Every problem's tests must go green against a reference solution.
// Catches typos in test expressions and expected values before they confuse the learner.
//
// `--fresh` gives each problem its own toplevel context instead of reusing one with reset()
// between problems. The two modes must agree; if they ever disagree, reset() is leaking state
// from one problem into the next, which is the one way this engine could quietly lie.
const path = require('path');
const { newToplevel } = require('./ocaml-node');
const { runProblem } = require('./web/harness');
const { PROBLEMS } = require('./web/problems');
const REFERENCE = require('./references');

const fresh = process.argv.includes('--fresh');
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);

let bad = 0;
let shared = fresh ? null : newToplevel();

for (const p of PROBLEMS) {
  if (only && p.slug !== only) continue;
  const solution = REFERENCE[p.slug];
  if (!solution) { console.log(`??   ${p.slug}: no reference solution`); bad++; continue; }

  const top = fresh ? newToplevel() : shared;
  const started = Date.now();
  const results = [];
  let done = null;
  runProblem(top, solution, p.tests, (e) => (e.type === 'done' ? (done = e) : results.push(e)));

  const failed = results.filter((r) => !r.pass);
  const ok = done.status === 'pass' && results.length === p.tests.length;
  if (!ok) bad++;

  console.log(
    `${ok ? 'OK  ' : 'BAD '} ${p.slug.padEnd(24)} ${String(Date.now() - started).padStart(5)}ms  ` +
    `${results.length}/${p.tests.length} tests, ${failed.length} failed, status=${done.status}`);
  for (const f of failed) console.log(`        ✗ ${f.name}: ${f.detail}`);
  if (done.text) console.log(indent(done.text));
}

function indent(text) {
  return text.split('\n').map((l) => '        ' + l).join('\n');
}

console.log(bad
  ? `\n=== ${bad} problem(s) need attention ===`
  : `\n=== all problems verified green (${fresh ? 'fresh contexts' : 'shared toplevel'}) ===`);
process.exit(bad ? 1 : 0);
