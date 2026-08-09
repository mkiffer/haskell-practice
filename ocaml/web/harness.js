// Turning a problem into toplevel phrases, and toplevel output back into test results.
//
// Shared by the browser runner (runner.html) and the Node verifier (ocaml-node.js) so the two
// cannot drift apart. Loaded as a plain script in both; see the export shim at the bottom.
//
// The engine is a *toplevel*, not a batch compiler, so there is no hidden Spec module to
// compile alongside the learner's file. A test is one phrase, evaluated in the same
// environment the learner's code was just evaluated into:
//
//     ((expr) = (expected));;      ->   `- : bool = true`
//
// Nothing is bound by that phrase — `=` on two parenthesised expressions — so the test code
// cannot collide with anything the learner named. When it comes back false we ask the toplevel
// to render each side separately, which is where the "expected X but got Y" text comes from.
// That rendering is the toplevel's own value printer, driven by the typer, and it is what
// stands in for Haskell's `show`: no ppx, no per-test printer, no printer to keep in sync.

const STUB_MARKER = 'implement me';

/** The phrase that decides one test. */
function testPhrase(expr, expected) {
  return `((${expr}) = (${expected}));;`;
}

/** `- : bool = true` -> true. Anything else -> null, so a surprise is never read as a pass. */
function readBool(answers) {
  const m = /^- : bool = (true|false)\s*$/m.exec(answers || '');
  return m ? m[1] === 'true' : null;
}

/** `- : int list = [1; 2]` -> `[1; 2]`. The type is dropped; the learner asked for the value. */
function readValue(answers) {
  const m = /^- : [^=]*= ([\s\S]*)$/m.exec((answers || '').trim());
  return m ? m[1].replace(/\s+/g, ' ').trim() : (answers || '').trim();
}

/** An uncaught exception is reported by the toplevel as an `Exception:` line, not as an error. */
function readException(r) {
  const m = /^Exception: ([\s\S]*?)\.?\s*$/m.exec((r.answers || '') + (r.err || ''));
  return m ? m[1].trim() : null;
}

/**
 * Evaluate the learner's code, then every test, in one fresh environment.
 * `emit(event)` receives, in order: zero or more `test` events, then exactly one `done`.
 * Returning results through a callback rather than an array is what lets the browser stream
 * cards in as they land while Node just collects them.
 */
function runProblem(top, solution, tests, emit) {
  top.reset();

  const source = top.run(solution, false);
  if (source.errors.length) {
    return emit({
      type: 'done', status: 'compile-error',
      diagnostics: source.errors.map((e) => ({
        line: e.line, col: e.col, endLine: e.endLine, endCol: e.endCol,
      })),
      text: source.err.trim(),
    });
  }
  const sourceExn = readException(source);
  if (sourceExn) {
    return emit({ type: 'done', status: 'runtime-error', text: sourceExn, diagnostics: [] });
  }

  let failed = 0;
  let stubbed = 0;
  for (const [name, expr, expected] of tests) {
    const r = top.run(testPhrase(expr, expected), true);

    // A type error here is almost always the learner's function having a different type than
    // the stub promised, so it is worth saying that rather than dumping the raw message.
    if (r.errors.length) {
      failed++;
      emit({ type: 'test', name, pass: false, detail: firstLine(r.err) });
      continue;
    }

    const exn = readException(r);
    if (exn) {
      failed++;
      if (exn.includes(STUB_MARKER)) stubbed++;
      emit({ type: 'test', name, pass: false, detail: exn });
      continue;
    }

    const ok = readBool(r.answers);
    if (ok === true) {
      emit({ type: 'test', name, pass: true });
      continue;
    }

    failed++;
    // Only now, and only for this test, is it worth paying for two more phrases.
    const got = readValue(top.run(`(${expr});;`, true).answers);
    const want = readValue(top.run(`(${expected});;`, true).answers);
    emit({
      type: 'test', name, pass: false,
      detail: ok === false ? `expected ${want} but got ${got}` : firstLine(r.err) || 'no result',
    });
  }

  emit({
    type: 'done',
    status: failed === 0 ? 'pass' : (stubbed === tests.length ? 'not-implemented' : 'fail'),
    failed, total: tests.length, diagnostics: [],
  });
}

const firstLine = (s) => (s || '').trim().split('\n').slice(0, 3).join(' ').trim();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { testPhrase, readBool, readValue, readException, runProblem, STUB_MARKER };
}
