// Every lesson must point at problems that exist, and every lesson example must actually
// compile under the MicroHs wasm the app ships. A lesson snippet that does not compile is
// otherwise discovered at 30,000 feet.
//
// Deliberately separate from verify-problems.js, which stays the harness regression gate.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { runMhs, DONE } = require('./mhs-node');

// problems.js and lessons.js are plain scripts; evaluate them for their declarations. `const`
// stays lexical rather than landing on the context object, hence the completion-value trick.
const evalScript = (relPath, names) => {
  const ctx = { console };
  vm.createContext(ctx);
  const src = fs.readFileSync(path.join(__dirname, relPath), 'utf8');
  return vm.runInContext(`${src}\n;({ ${names.join(', ')} });`, ctx);
};

const { PROBLEMS } = evalScript('web/problems.js', ['PROBLEMS']);
const { LESSONS, flattenSpine } = evalScript('web/lessons.js', ['LESSONS', 'flattenSpine']);

// mhs needs a `main`, and because the runtime stays alive after main returns (noExitRuntime)
// a successful run only settles once it prints the sentinel. Examples are module bodies, so
// wrap them in both. Keep WRAPPER_LINES in step with the header below.
const WRAPPER_LINES = 2;
const wrapExample = (code) =>
  `module Ex where\n\n${code}\nmain :: IO ()\nmain = putStrLn "${DONE}"\n`;

// mhs reports positions in the wrapped file; shift them back onto the snippet the author wrote.
const reLine = (text) =>
  text.replace(/line (\d+), col (\d+)/g, (_, l, c) => `line ${Number(l) - WRAPPER_LINES}, col ${c}`);

const clean = (text) =>
  text.replace(/^.*?uncaught exception:\s*/i, '').replace(/^error:\s*/i, '').trim();

let bad = 0;
const fail = (msg) => { console.log(`BAD  ${msg}`); bad++; };

// --- structure ---------------------------------------------------------------
const bySlug = new Map(PROBLEMS.map((p) => [p.slug, p]));
const referenced = new Map(); // slug -> [step keys]
const spine = flattenSpine();

for (const { key, step } of spine) {
  if (step.kind === 'exercise') {
    if (!bySlug.has(step.slug)) fail(`${key}: no such problem "${step.slug}"`);
    if (!referenced.has(step.slug)) referenced.set(step.slug, []);
    referenced.get(step.slug).push(key);
  } else if (step.kind === 'example') {
    if (/^main\b/m.test(step.code)) fail(`${key}: example defines its own main; the wrapper supplies one`);
  } else if (step.kind !== 'read') {
    fail(`${key}: unknown step kind "${step.kind}"`);
  }
}

for (const [slug, keys] of referenced) {
  if (keys.length > 1) fail(`problem "${slug}" is used by several steps: ${keys.join(', ')}`);
}
for (const p of PROBLEMS) {
  if (!referenced.has(p.slug)) fail(`problem "${p.slug}" is in no lesson`);
}

const examples = spine.filter((s) => s.step.kind === 'example');
console.log(`${LESSONS.length} lessons, ${spine.length} steps, ` +
            `${referenced.size}/${PROBLEMS.length} problems placed, ${examples.length} examples\n`);

// --- examples compile --------------------------------------------------------
(async () => {
  for (const { key, step } of examples) {
    const r = await runMhs({
      files: { 'Ex.hs': wrapExample(step.code) },
      args: ['-r', '-i/work', 'Ex'], timeoutMs: 90000,
    });
    const ok = r.status === 'ok';
    if (!ok) bad++;
    console.log(`${ok ? 'OK  ' : 'BAD '} ${key.padEnd(18)} ${String(r.ms).padStart(5)}ms  status=${r.status}`);
    if (!ok) {
      for (const l of r.lines) {
        const t = String(l.t ?? '');
        if (l.s === 'err' && t.trim() && !/cannot find config file/.test(t)) {
          console.log('        ', reLine(clean(t)).slice(0, 200));
        }
      }
    }
  }
  console.log(bad ? `\n=== ${bad} problem(s) need attention ===` : '\n=== all lessons verified green ===');
  process.exit(bad ? 1 : 0);
})();
