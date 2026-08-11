// Every problem's generated Spec.hs must compile and go green against a reference solution.
// Catches typos in test expressions and expected values before they confuse the learner.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { runMhs } = require('./mhs-node');

// problems.js is a plain script; evaluate it to get PROBLEMS + buildSpec.
const ctx = { console };
vm.createContext(ctx);
const problemsSrc = fs.readFileSync(path.join(__dirname, 'web/problems.js'), 'utf8');
// `const` declarations stay lexical rather than landing on the context object, so take
// them from the script's completion value.
const { PROBLEMS, buildSpec } = vm.runInContext(
  problemsSrc + '\n;({ PROBLEMS, buildSpec });', ctx);

const REFERENCE = require('./references');

(async () => {
  let bad = 0;
  for (const p of PROBLEMS) {
    const solution = REFERENCE[p.slug];
    if (!solution) { console.log(`?? ${p.slug}: no reference solution`); bad++; continue; }

    const r = await runMhs({
      files: { 'Solution.hs': solution, 'Spec.hs': buildSpec(p) },
      args: ['-r', '-i/work', 'Spec'], timeoutMs: 90000,
    });

    const tests = r.lines.filter(l => /^(PASS|FAIL)\t/.test(l.t));
    const failed = tests.filter(l => l.t.startsWith('FAIL'));
    const ok = r.status === 'ok' && tests.length === p.tests.length && failed.length === 0;
    if (!ok) bad++;

    console.log(`${ok ? 'OK  ' : 'BAD '} ${p.slug.padEnd(21)} ${String(r.ms).padStart(5)}ms  ` +
                `${tests.length}/${p.tests.length} tests, ${failed.length} failed, status=${r.status}`);
    for (const f of failed) console.log('       ', f.t.replace(/\t/g, ' '));
    if (!ok) for (const l of r.lines.filter(x => x.s === 'err' && x.t.trim())) {
      console.log('        [err]', l.t.replace(/^.*?uncaught exception:\s*/i, '').slice(0, 160));
    }
  }
  console.log(bad ? `\n=== ${bad} problem(s) need attention ===` : '\n=== all problems verified green ===');
  process.exit(bad ? 1 : 0);
})();
