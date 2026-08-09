// Where the time actually goes. The shape is the point: booting the toplevel dominates, and
// everything after it is cheap — which is why the browser keeps one runner frame alive for the
// whole session instead of building a fresh one per run the way the Haskell app does.
const { newToplevel } = require('./ocaml-node');
const { runProblem } = require('./web/harness');
const { PROBLEMS } = require('./web/problems');
const REFERENCE = require('./references');

const time = (label, f) => {
  const t0 = Date.now();
  const out = f();
  console.log(`${label.padEnd(34)} ${String(Date.now() - t0).padStart(6)}ms`);
  return out;
};

const top = time('boot (parse 9.6 MB + initialize)', () => newToplevel());
time('reset', () => top.reset());

const run = (slug) => runProblem(top, REFERENCE[slug], PROBLEMS.find((p) => p.slug === slug).tests, () => {});
for (const slug of ['leap', 'two-fer', 'sieve', 'roman-numerals', 'binary-tree']) {
  time(`run ${slug}`, () => run(slug));
}
time('run leap again (warm)', () => run('leap'));

const all = Date.now();
for (const p of PROBLEMS) run(p.slug);
console.log(`\nall ${PROBLEMS.length} problems, one warm toplevel: ${Date.now() - all}ms`);
