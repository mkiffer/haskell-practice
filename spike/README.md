# Haskell practice on the iPad

Real Haskell — compiled, type-checked and tested **offline, on-device**. The engine is
[MicroHs](https://github.com/augustss/MicroHs) 0.16.6.0 compiled to WebAssembly
(`vendor/mhs-embed.{js,wasm}`, 1.9 MB total, from microhs.org). No network at runtime.

**26 problems, 129 tests**, all verified green against reference solutions. Confirmed running
on the iPad.

| Tier | Problems |
|---|---|
| Warm-up | Two Fer, Leap Year, Reverse String, RNA Transcription, Hamming |
| Lists & folds | Isogram, Pangram, Acronym, Scrabble Score, Difference of Squares, Sum of Multiples |
| Real thinking | Anagram, Nucleotide Count, Run-Length Encoding, Atbash Cipher, Luhn, Raindrops, Armstrong Numbers, Collatz |
| Laziness & recursion | Sieve of Eratosthenes, Pascal's Triangle, Prime Factors, Matching Brackets |
| Stretch | Roman Numerals, Allergies, Binary Search |

Solutions persist in `localStorage` per problem, and a problem is ticked once all its tests pass.

The problems are also arranged into a **teaching path** of nine lessons (`web/lessons.js`) —
a concept spine that explains folds, laziness, `Maybe` and the rest before handing you the
exercise that needs them, with pattern notes on the few problems that teach an approach rather
than a language feature. Each lesson is two substantial reading steps that interleave prose,
code and monospace diagrams, then its exercises. Every code sample is compiled against the
shipped MicroHs wasm by `verify-lessons.js`, so nothing in the prose can fail to build on the
device. The flat picker survives as "All problems" on the path screen.

## The editor

CodeMirror 6, self-hosted (`web/vendor/codemirror.js`, built from `editor/`): Haskell
highlighting, bracket matching and auto-close, undo history, line numbers, line wrapping, and
`Tab` for indent. `Cmd-Enter` runs the tests. Compile and runtime errors in `Solution.hs` are
parsed out of mhs's output and marked on the offending line — line numbers exist here mostly
because every mhs diagnostic carries `line N, col M`.

Two pieces are hand-written because there is no Lezer grammar for Haskell, only the legacy
stream mode: the highlight style (keyed to the app's palette) and indentation. The indent rule
is deliberately shallow — carry the previous line's indentation, step in after `where`, `do`,
`of`, `let`, `=`, `$` or `->`. Haskell's layout rule cannot be recovered from tokens, and an
editor that guesses wrong is worse than one that does the boring thing.

`'` is excluded from auto-closing: it is a legal identifier character, and closing it would
fight every `xs'` you type.

The old `<textarea>` is still in the page as a fallback. `?editor=plain` selects it, and so does
any failure to load or mount the bundle — the app says so in the status line rather than
leaving you with no editor.

## The key discovery

The embedded program is not a locked-down REPL — it is the **full `mhs` batch compiler**, and
the emscripten glue honours `Module.arguments` as real `argv`. `mhs --help` lists `-r`
("Run directly"). So the whole test-runner reduces to:

1. Write `Solution.hs` (the learner's code) and `Spec.hs` (hidden tests) into the in-memory FS.
2. Run with `['-r', '-i/work', 'Spec']`.
3. Parse `PASS\t<name>` / `FAIL\t<name>\t<detail>` off stdout.

The public microhs.org IDE drives an interactive REPL by pushing bytes through
`Module._set_input_char` and scraping xterm. **We do not need that**, and shouldn't — batch
mode is synchronous, gives clean stdout, and needs no terminal emulator.

## What runs where

| File | Purpose |
|---|---|
| `web/` | The actual spike — open this on the iPad |
| `web/runner.html` | Sandbox for one run: fresh JS context + wasm, removed to kill runaway code |
| `web/problems.js` | Problems as data (stub + `[name, expr, expected]` tests) → generated `Spec.hs` |
| `web/lessons.js` | The teaching path: lessons as ordered steps, referencing problems by slug |
| `web/vendor/codemirror.js` | Built editor bundle (337 KB min) — the output of `editor/`, committed |
| `editor/` | Dev-only source for that bundle; the one part of the project with a build step |
| `mhs-node.js` | Same runner under Node, for a fast CLI feedback loop |
| `verify-problems.js` | Runs every problem against a reference solution — must be green before shipping |
| `verify-lessons.js` | Resolves every lesson's slugs and compiles every lesson example |
| `check-assets.js` | Asserts the service worker's `ASSETS` list matches what is on disk |
| `references.js` | The reference solutions. Test-only; never shipped to the app |
| `bench.js`, `error-test.js`, `runner-test.js` | Evidence for the numbers below |

```bash
node verify-problems.js   # all 26 problems vs reference solutions (~2 min) — keep this green
node verify-lessons.js    # lesson slugs resolve, all 28 samples compile (~2 min)
node check-assets.js      # every precached asset exists (instant)
node runner-test.js       # end-to-end: 5 passing, 1 deliberate failure
node bench.js             # timings
node error-test.js        # what a broken solution looks like
```

**Adding a problem**: add it to `web/problems.js`, add a reference solution to `references.js`
under the same slug, then run `verify-problems.js`. It catches typos in expected values and,
importantly, non-terminating test expressions — that is how the original sieve test
(`take 5 (filter even primes)`, which hangs forever) was caught. A new problem also has to be
placed in a lesson: `verify-lessons.js` fails on any problem that is in no lesson.

**Adding or editing a lesson**: edit `web/lessons.js`, then run `verify-lessons.js`. A step is
either `read` (prose) or `exercise` (a problem by slug); code is a *block* inside a step's
`blocks`, not a step of its own, so prose can introduce a snippet instead of only following it.
Anything you want proven to compile goes in a `{ sample }` block — those are wrapped and run
against the real MicroHs wasm. `{ code }` is an uncompiled fragment (keep it to type signatures
and expression sketches), and `{ figure }` is a monospace diagram, rejected if any line is too
wide for the pane it renders in. `{ h }` is a subheading that breaks a long page into named
sections; it is rejected if it is the last block in a step, since that is a section title with
no section. A block key outside the documented six is also rejected — the renderer skips what
it does not recognise, so a typo would otherwise vanish from the page with no error anywhere.

Compiling is not correctness. A `{ sample }` can build and still teach the wrong thing — an
alphabet-shift snippet guarded on `isAlpha` but doing lowercase-relative arithmetic passed the
verifier for weeks while silently mangling every capital letter. Reason through the edge cases
by hand too.

**Adding a file to `web/`**: add it to `ASSETS` in `web/sw.js`, bump `CACHE`, and run
`check-assets.js`. `addAll` rejects atomically, so one missing entry leaves the app with no
offline cache at all — and you would only find out in Airplane Mode.

**Changing the editor**: edit `editor/src/editor.js`, then

```bash
cd editor && npm install && npm run build   # → web/vendor/codemirror.js
```

The output is committed, because the app has to be servable as a static directory with no build
step at runtime. Nothing else in the project is built.

Serving `web/` locally: `python3 -m http.server 8791 --directory web`

## Measured (M-series Mac)

In the browser — the configuration that actually ships:

| Case | Time |
|---|---|
| Leap year, all 5 tests passing | **1.8 s** |
| Leap year, one failing (shows expected/got) | 2.2 s |
| Sieve of Eratosthenes (infinite lists) | 2.3 s |
| Type error | 1.0 s |

Under Node the same wasm takes 4.5–5.4 s, so **the browser is roughly 2× faster** than the CLI
harness; treat the Node figures in `bench.js` as a pessimistic floor. Most of the time is fixed
startup (instantiate wasm + load embedded `base`) rather than compiling the problem, so run time
barely varies with problem size, and a type error fails fast.

Under 2 s per run is a perfectly good edit-test loop.

## Error messages are better than expected

```
"./Solution.hs": line 4, col 16: Cannot satisfy constraint: Num Bool
"./Solution.hs": line 4, col 12: found: =  expected: - LQIdent ( UQIdent [ ...
"./Solution.hs",4:12: implement me          <- runtime error, with location
"./Spec.hs": line 5, col 16: undefined value: isLeap
```

Line and column on everything, including runtime `error` calls. Terser than GHC, but usable.

## Gotchas found (all handled in the code)

- **Compile errors never print the completion sentinel** — mhs aborts. The runner watches for
  diagnostic patterns and settles ~400 ms after the last one, otherwise every failed compile
  would sit until the timeout and be misreported as an infinite loop.
- **`-CW` / `-CR` compilation cache traps the wasm** (`RuntimeError: unreachable`). That kills
  the obvious fix for the 4.5 s startup. See "open questions".
- **mhs cannot run in a Web Worker.** This was the big one. A worker gets a much smaller stack
  than a main thread, and MicroHs's evaluator recurses deeply enough to blow it ~200 ms in with
  `RangeError: Maximum call stack size exceeded` — no Haskell-level diagnostic, just a dead run.
  The same code on a main thread works first time. Hence `runner.html`: an iframe runs on a main
  thread (full stack) while still giving a hard kill switch (remove the iframe) and a fresh JS
  context per run. Same-origin iframes share the parent's event loop, but mhs yields constantly
  via `requestAnimationFrame`, so the UI keeps painting.
- **`Module.locateFile` is required.** Emscripten resolves `mhs-embed.wasm` against the *loading
  document*, not the script. Without it the fetch 404s and the wasm loader reports
  `expected magic word 00 61 73 6d, found 3c 21 44 4f` — that's `<!DO`, i.e. it's parsing the
  404 HTML page as wasm. This failure looked exactly like "slow" from the outside, which is why
  wasm/abort patterns are now in the runner's fatal-error list.
- **Node ignores a pre-set `Module`**: the glue's `var Module = typeof Module != "undefined" …`
  is shadowed by the hoisted CommonJS-local `var`. `mhs-node.js` loads it via `vm` in a context
  with a global `Module`, matching browser `<script>` semantics. Browsers are unaffected.
- **No `Data.Map` / `Data.Set`.** The rest of `base` is generous (Data.List/Char/Bits/IORef/
  STRef/Ratio/Foldable/Traversable/ByteString/Text/Printf). Use `sort`/`group`/assoc lists.
- `-i/work` matters: without it mhs won't find the modules.
- **A successful run only ends when it prints the sentinel.** mhs sets `noExitRuntime`, so
  `onExit`/`quit` never fire and a program that succeeds silently just sits there until the
  timeout — indistinguishable from an infinite loop. This bit `verify-lessons.js`: compiling a
  lesson example appeared to hang until its wrapper's `main` was given a `putStrLn` of the
  sentinel. A failing compile settles fine, because the diagnostics trip the fatal watcher.
  Note also that mhs requires a `main` even when you only want a type-check.

## Status

**Working end-to-end on the iPad, in Airplane Mode, from the Home Screen icon.** That closes
both risks that made this project uncertain: peak memory (MicroHs holds up on-device, including
the deepest-recursion problem, the sieve) and offline caching.

**Lessons and narrative navigation are done** (`web/lessons.js`): nine lessons, 43 steps,
all 26 problems placed, 28 compile-verified samples and 7 diagrams.

**The editor is done** (`editor/` → `web/vendor/codemirror.js`): CodeMirror 6 with Haskell
highlighting, hand-written indentation, and mhs diagnostics marked on the line they refer to.
Verified in the browser; **still to confirm on the iPad itself** — CodeMirror is
contenteditable, which is well-trodden with the Magic Keyboard attached but has not been tried
here undocked. `?editor=plain` is the way back to the textarea if it misbehaves.

Remaining ideas:

- If startup ever needs trimming, the lever is a custom emscripten build embedding only `base`
  (the stock bundle also carries a `canvhs` graphics package), since the `-C` cache is broken.

## Try it on the iPad

```bash
python3 -m http.server 8791 --directory web
```

1. Open `http://<mac-lan-ip>:8791/` on the iPad (same Wi-Fi).
2. Run a problem once — this populates the offline cache.
3. Share → **Add to Home Screen**.
4. **Verify offline before you rely on it**: turn on Airplane Mode, launch from the Home Screen
   icon, and run a problem. If it works there, it works at 30,000 feet.

For a flight without the Mac, host `web/` anywhere static (GitHub Pages will do) and repeat
steps 2–4 against that URL — the service worker is what makes it work offline, and it only
populates on a real visit.

Dev flags: `?nosw=1` bypasses (and clears) the offline cache; `?timeout=900` raises the per-run
kill timer; `?editor=plain` falls back to the old textarea. Bump `APP_VERSION` in `index.html` whenever `runner.html` changes, or the browser
will serve a stale runner.
