# OCaml practice on the iPad

Real OCaml — parsed, type-checked and tested **offline, on-device**. The engine is an OCaml
toplevel compiled to JavaScript by [js_of_ocaml](https://ocsigen.org/js_of_ocaml/)
(`web/vendor/ocaml-toplevel.js`, 9.6 MB, built from `toplevel/`). No network at runtime.

**30 problems, 183 tests**, all verified green against reference solutions.

| Tier | Problems |
|---|---|
| Warm-up | Two Fer, Leap Year, Raindrops |
| Recursion | Reverse String, Prime Factors |
| Lists & pipelines | RNA Transcription, Difference of Squares, Pangram |
| Folds | Scrabble Score, Sum of Multiples, Luhn |
| Option | Hamming, Collatz, Binary Search |
| Variants & records | Shapes, Binary Search Tree, Robot Simulator |
| Modules & stdlib | Word Count, Anagram, Nucleotide Count, Isogram |
| Mutability & arrays | Sieve, Matching Brackets, Atbash Cipher |
| Sequences & mixed practice | Fibonacci, Acronym, Armstrong, RLE, Roman Numerals, Allergies |

Solutions persist in `localStorage` per problem, and a problem is ticked once all its tests
pass. The problems are also arranged into a **teaching path** of ten lessons
(`web/lessons.js`) — a concept spine that explains folds, `option`, variants and the rest
before handing you the exercise that needs them, opening with an exercise-free lesson on coming
to OCaml from Haskell. Every code sample in the prose is evaluated
against the shipped toplevel by `verify-lessons.js`, so nothing in the prose can fail to build
on the device.

## Why this is not just the Haskell app with different words

The sibling app in `../haskell/` runs MicroHs compiled to WebAssembly: a batch compiler with
argv and a filesystem, so a run means writing `Solution.hs` and a hidden `Spec.hs` into a
pseudo-FS and invoking a compiler on them.

OCaml has no such thing in a browser. `wasm_of_ocaml` cannot build a toplevel — it has no
dynlink — so the only engine available is js_of_ocaml's toplevel, and the unit of work is a
*phrase*, not a file. That changes three things:

**There is no hidden Spec module.** A test is one phrase evaluated in the environment the
learner's code just built:

```
((is_leap 1900) = (false));;   ->   - : bool = false
```

Nothing is bound by that phrase, so the test code cannot collide with anything the learner
named, and there is no wrapper whose lines have to be subtracted back off an error position.

**The value printer replaces `show`.** OCaml has no `Show` class and no generic printer — but a
toplevel does, derived from the typer, which is how it prints `- : int list = [1; 2; 3]` at a
prompt. Asking it to render each side of a failed comparison is what produces
`expected [1; 2] but got [2; 1]`, with no ppx and no per-test printer to keep in sync. That is
what lets a test stay a `[name, expression, expected]` triple, exactly as in the Haskell app.

**Diagnostics arrive structurally.** `Location.error_of_exn` hands back the compiler's own
location record, so `web/index.html` has no location regexes, no `FATAL` pattern, no settle
timer and no done-sentinel. A run is a request and a response.

## The editor

CodeMirror 6, self-hosted (`web/vendor/codemirror.js`, built from `editor/`): OCaml
highlighting, bracket matching and auto-close, undo history, line numbers, line wrapping, and
`Tab` for indent. `Cmd-Enter` runs the tests. Type and syntax errors are marked on the offending
line — and, unlike the Haskell app, across the offending *span*, because the compiler reports
where an expression ends as well as where it starts.

Indentation is hand-written and deliberately shallow, for the same reason as in the Haskell
app: the legacy stream mode gives tokens but no structure. Carry the previous line's
indentation, step in after a token that opens something, and return to column 0 after `;;`.

`'` is excluded from auto-closing for three reasons where Haskell only had one: it is a legal
identifier character (`xs'`), the char-literal delimiter (`'a'`), and the type-variable sigil
(`'a t`).

## What runs where

`web/harness.js` is loaded by both the browser runner and the Node verifiers, so the two cannot
drift. It owns the whole protocol: build the phrase, read the answer, ask for a rendering when
a test fails.

`web/runner.html` hosts the toplevel in a hidden iframe. Not a Worker — js_of_ocaml compiles
OCaml recursion into JavaScript recursion, and a worker's smaller stack would give out on a
learner's non-tail-recursive fold long before the main thread would. The frame is also the kill
switch: removing it aborts a runaway program.

Unlike the Haskell runner, the frame is created once and kept. Parsing 9.6 MB of JavaScript
costs about half a second; resetting the toplevel environment costs single-digit milliseconds.
Rebuilding per run would invert the cost model. The frame is torn down only on a timeout or a
fatal.

## Measured

Node, on this machine:

| | |
|---|---|
| boot (parse 9.6 MB + `initialize`) | 266 ms |
| `reset` between runs | 7 ms |
| one problem, warm | 46–136 ms |
| all 30 problems, one warm toplevel | 2.3 s |

Chromium, driving the actual UI:

| | |
|---|---|
| first Run after opening an exercise (cold: includes toplevel boot) | 0.9 s |
| every Run after that | 0.0–0.2 s |

For comparison, the Haskell app is 1.8–2.3 s on *every* run, because it re-instantiates the
wasm each time. Here the cost is paid once. The frame is warmed when an exercise opens rather
than when Run is pressed, so even the first run is usually warm by the time it is asked for.

## Development

```bash
node verify-problems.js          # every problem vs a reference solution — keep this green
node verify-problems.js --fresh  # the same, one virgin toplevel per problem
node verify-lessons.js           # lesson structure, every sample and every stub compiles
node check-assets.js             # service worker ASSETS vs disk, both directions
node runner-test.js              # end to end, with a deliberate failure
node bench.js                    # where the time goes
python3 -m http.server 8791 --directory web
```

Problems live in `web/problems.js` as data. Adding one means adding a reference solution to
`references.js` and re-running the verifier — and putting it in a lesson, or `verify-lessons.js`
fails.

Lessons live in `web/lessons.js`, whose header comment is the authoring contract: a step is
`read` or `exercise`, and prose is built from six typed blocks (`h`, `p`, `tip`, `code`,
`sample`, `figure`) rather than Markdown. `verify-lessons.js` rejects a block key outside those
six and a heading with nothing after it — the renderer silently skips what it does not
recognise, so a typo would otherwise disappear from the page with no error anywhere.

The app is served as a static directory with no build step. Two things are exceptions, both
committed as build output:

- `editor/` bundles CodeMirror into `web/vendor/codemirror.js` (`npm install && npm run build`).
- `toplevel/` compiles the engine into `web/vendor/ocaml-toplevel.js` (`toplevel/build.sh`).

Neither runs in CI. Rebuilding the engine needs an OCaml toolchain; on Ubuntu 24.04 the whole
thing is packaged and no opam switch is required:

```bash
apt-get install ocaml-nox ocaml-findlib ocaml-dune js-of-ocaml libjs-of-ocaml-dev
```

> **Spoiler warning:** `references.js` contains worked solutions to every problem.

## Gotchas found (all handled in the code)

**js_of_ocaml's `globaldeadcode` pass breaks runtime-compiled phrases.** Constants belonging to
a phrase compiled at runtime are eliminated, so `"hi";;` evaluates to `undefined`,
`String.length "hello"` reads `.length` off nothing, and `Some 1` prints as
`<unknown constructor>` — while anything computed by a stdlib call comes back correctly, which
makes the bug look intermittent rather than total. `initialize` disables the pass.

**`-linkall` costs 16 MB.** It drags every module of every linked archive into the bytecode, and
`--toplevel` then embeds a `.cmi` for each — almost all of them `compiler-libs` interfaces no
learner will ever reference. Without it the whole standard library is still available;
`verify-problems.js` is what proves that.

**`parse_toplevel_phrase` requires `;;`.** The engine parses with the `use_file` grammar instead,
so a learner writes ordinary OCaml with no `;;` anywhere. Otherwise the app would be teaching a
habit that does not survive contact with a real `.ml` file.

**An `int` is 32 bits here, not 63.** `max_int` is 2147483647 and a larger literal does not even
parse. A solution that works on a native OCaml build can overflow in this app.

**`let top = ...` is a redeclaration error in a browser.** Every `Window` already has a
read-only `top`, and a top-level `let top` in `runner.html` killed the whole script with no
output beyond one console line.

**Unannotated stubs put the error where the learner cannot see it.** Every stub annotates its
argument and return types, so a wrong implementation is a type error in the learner's own
buffer. Without the annotation OCaml infers the type from the wrong body and the complaint
surfaces inside the hidden test phrase.

**Compiling is not correctness.** A lesson sample can typecheck and still teach the wrong
thing; a reference solution can pass a test that asserts the wrong value. Three of this app's
30 problems shipped with a wrong expected value in the first draft, and the verifier caught all
three only because the reference solutions were written independently of the tests.
