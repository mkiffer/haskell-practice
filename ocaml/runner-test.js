// End to end through the real engine: one problem with a deliberate mistake in it, so the
// failure path gets exercised rather than only the happy one. If this prints five passes and
// one useful "expected X but got Y", the whole chain works.
const { newToplevel } = require('./ocaml-node');
const { runProblem } = require('./web/harness');

const SOLUTION = `
let is_leap (year : int) : bool =
  year mod 4 = 0 && year mod 100 <> 0
`;

const TESTS = [
  ['year divisible by 4 is a leap year', 'is_leap 1996', 'true'],
  ['year not divisible by 4 is not', 'is_leap 1997', 'false'],
  ['century is not a leap year', 'is_leap 1900', 'false'],
  ['2024 is a leap year', 'is_leap 2024', 'true'],
  ['1600 is a leap year', 'is_leap 1600', 'true'],  // the one the solution gets wrong
];

const started = Date.now();
const top = newToplevel();
console.log(`toplevel booted in ${Date.now() - started}ms\n`);

runProblem(top, SOLUTION, TESTS, (e) => {
  if (e.type === 'test') console.log(`${e.pass ? '✅' : '❌'} ${e.name}${e.detail ? ' — ' + e.detail : ''}`);
  else console.log(`\n${e.failed}/${e.total} failing, status=${e.status}`);
});
