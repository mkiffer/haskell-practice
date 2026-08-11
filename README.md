# Practice

Exercism-style problems that compile and run **entirely on-device**, so they work on an iPad
with the radio off. Real type-checking, real test failures, no server. Two languages, two apps,
one idea.

**→ [Haskell](https://mkiffer.github.io/haskell-practice/)** — 26 problems, 129 tests, nine
lessons. The compiler is [MicroHs](https://github.com/augustss/MicroHs) built to WebAssembly;
the whole app is 2.2 MB. See [haskell/README.md](haskell/README.md).

**→ [OCaml](https://mkiffer.github.io/haskell-practice/ocaml/)** — 30 problems, 183 tests, ten
lessons, the first of which is an orientation for arriving from Haskell. The engine is an OCaml
toplevel built to JavaScript by
[js_of_ocaml](https://ocsigen.org/js_of_ocaml/); it is bigger, at 9.6 MB, and about ten times
faster per run because the toplevel stays warm. See [ocaml/README.md](ocaml/README.md).

Both are edited in CodeMirror with syntax highlighting and compiler errors marked on the line
they refer to. Add either to the Home Screen for offline use — they are separate apps with
separate caches and separate progress.

The two share no code, deliberately. What they share is a shape: problems and lessons as plain
data, prose as typed blocks rather than Markdown, a hidden test harness generated from the
problem, and verifier scripts that run every problem against a reference solution before anyone
ships it. Whether that shape survived contact with a language whose only in-browser engine is a
REPL is the interesting part, and [ocaml/README.md](ocaml/README.md) is where that is written
down.

## Offline

Each app's service worker precaches everything on first visit. To verify before a flight: load
the page, run a problem, Add to Home Screen, then turn on Airplane Mode and launch it from the
Home Screen icon.

## Development

```bash
cd haskell   # or: cd ocaml
node verify-problems.js   # every problem vs a reference solution — keep this green
python3 -m http.server 8791 --directory web
```

Problems live in each app's `web/problems.js` as data. Adding one means adding a reference
solution to `references.js` and re-running the verifier.

Both apps are served as static directories with no build step. The exceptions are committed
build outputs: `editor/` bundles CodeMirror into `web/vendor/codemirror.js` in each app, and
`ocaml/toplevel/` compiles the OCaml engine into `ocaml/web/vendor/ocaml-toplevel.js`. Neither
runs in CI; see the per-app README for what they need.

> **Spoiler warning:** both `references.js` files contain worked solutions to every problem.
