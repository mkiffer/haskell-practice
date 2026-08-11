// Every lesson must point at problems that exist, and every `sample` block must actually
// compile under the MicroHs wasm the app ships. A lesson snippet that does not compile is
// otherwise discovered at 30,000 feet.
//
// Note what this does *not* prove: a sample can compile and still teach the wrong thing. Check
// the semantics by hand — that is how an alphabet-shift snippet that silently mangled every
// uppercase letter survived a green run.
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
// a successful run only settles once it prints the sentinel. Samples are module bodies, so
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

// Figures are drawn with spaces and rendered `white-space: pre`, so an over-wide one scrolls
// rather than wrapping — but scrolling a diagram sideways on an iPad is still miserable. These
// are the widths that fit without scrolling: the full-width prose pane, and the ~22rem left-hand
// column an aside shares with the brief on a landscape iPad.
const FIGURE_WIDTH = 44;
const ASIDE_FIGURE_WIDTH = 34;

// Every `sample` block anywhere in the lessons, in spine order. Keyed by its position so a
// failure names the step and the block within it.
const samples = [];

// The renderer picks a block's kind by looking for a known key and skips the block entirely if
// it finds none, so a misspelled key is not an error anywhere — it is a paragraph that silently
// never appears. This is the only thing that catches that.
const BLOCK_KEYS = new Set(['h', 'p', 'tip', 'code', 'sample', 'figure']);

function checkBlocks(blocks, keyPrefix, figureWidth) {
  (blocks || []).forEach((block, i) => {
    const key = `${keyPrefix}:${i}`;
    const known = Object.keys(block).filter((k) => BLOCK_KEYS.has(k));
    if (known.length === 0) {
      fail(`${key}: block has no known key (has ${Object.keys(block).join(', ') || 'nothing'})`);
    }
    // Two known keys is also a bug: the renderer takes whichever comes first in its own map,
    // not whichever the author wrote first, so the block renders as a kind nobody chose.
    if (known.length > 1) fail(`${key}: block has several kinds (${known.join(', ')})`);

    if ('sample' in block) {
      if (/^main\b/m.test(block.sample)) fail(`${key}: sample defines its own main; the wrapper supplies one`);
      samples.push({ key, code: block.sample });
    } else if ('figure' in block) {
      const over = block.figure.split('\n').filter((l) => l.length > figureWidth);
      if (over.length) fail(`${key}: figure has ${over.length} line(s) wider than ${figureWidth}: ` +
                            `"${over[0].slice(0, 60)}" (${over[0].length})`);
    }
  });
  // A heading with nothing after it is a section title with no section.
  const last = (blocks || [])[(blocks || []).length - 1];
  if (last && typeof last.h === 'string') fail(`${keyPrefix}: last block is a heading, so it heads nothing`);
}

for (const { key, step } of spine) {
  if (step.kind === 'exercise') {
    if (!bySlug.has(step.slug)) fail(`${key}: no such problem "${step.slug}"`);
    if (!referenced.has(step.slug)) referenced.set(step.slug, []);
    referenced.get(step.slug).push(key);
    checkBlocks(step.aside, `${key}:aside`, ASIDE_FIGURE_WIDTH);
  } else if (step.kind === 'read') {
    checkBlocks(step.blocks, key, FIGURE_WIDTH);
  } else {
    fail(`${key}: unknown step kind "${step.kind}"`);
  }
}

for (const [slug, keys] of referenced) {
  if (keys.length > 1) fail(`problem "${slug}" is used by several steps: ${keys.join(', ')}`);
}
for (const p of PROBLEMS) {
  if (!referenced.has(p.slug)) fail(`problem "${p.slug}" is in no lesson`);
}

console.log(`${LESSONS.length} lessons, ${spine.length} steps, ` +
            `${referenced.size}/${PROBLEMS.length} problems placed, ${samples.length} samples\n`);

// --- samples compile ---------------------------------------------------------
(async () => {
  for (const { key, code } of samples) {
    const r = await runMhs({
      files: { 'Ex.hs': wrapExample(code) },
      args: ['-r', '-i/work', 'Ex'], timeoutMs: 90000,
    });
    const ok = r.status === 'ok';
    if (!ok) bad++;
    console.log(`${ok ? 'OK  ' : 'BAD '} ${key.padEnd(24)} ${String(r.ms).padStart(5)}ms  status=${r.status}`);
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
