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

Solutions persist in `localStorage` per problem, and a problem is ticked in the picker once all
its tests pass.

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
| `web/vendor/editor.js` | Generated. CodeMirror 6 + the Haskell setup, built from `editor-src/` |
| `editor-src/` | Source and build for that bundle. Not needed to run or deploy the app |
| `mhs-node.js` | Same runner under Node, for a fast CLI feedback loop |
| `verify-problems.js` | Runs every problem against a reference solution — must be green before shipping |
| `references.js` | The reference solutions. Test-only; never shipped to the app |
| `bench.js`, `error-test.js`, `runner-test.js` | Evidence for the numbers below |

```bash
node verify-problems.js   # all 26 problems vs reference solutions (~2 min) — keep this green
node runner-test.js       # end-to-end: 5 passing, 1 deliberate failure
node bench.js             # timings
node error-test.js        # what a broken solution looks like
```

**Adding a problem**: add it to `web/problems.js`, add a reference solution to `references.js`
under the same slug, then run `verify-problems.js`. It catches typos in expected values and,
importantly, non-terminating test expressions — that is how the original sieve test
(`take 5 (filter even primes)`, which hangs forever) was caught.

Serving `web/` locally: `python3 -m http.server 8791 --directory web`

## The editor

CodeMirror 6, self-hosted. Syntax highlighting, line numbers, bracket matching, undo, and
Enter that keeps the current indentation — plus one unit more after a line ending in `=`,
`do`, `where`, `of`, `let`, `then`, `else` or `->`. That is not the offside rule, just the
common case; it is a starting column, and you can always fix it up.

When a run fails, the line mhs names is highlighted in the editor, and the highlight clears
on your next keystroke. Only `Solution.hs` positions are marked — `Spec.hs` is hidden from
the learner, so its line numbers point at code they cannot see.

Two decisions worth keeping:

- **`'` does not auto-close**, though `(`, `[`, `{` and `"` do. In Haskell `'` is an
  identifier character, and auto-closing it makes `xs'` — the most idiomatic name in the
  language — a fight with the editor.
- **The `<textarea>` is still there.** If `vendor/editor.js` is missing or fails to load, the
  app silently falls back to it. Losing syntax highlighting on a plane is a nuisance; losing
  the ability to type is the end of the session. `browser-test.mjs` covers that path.

The app itself still has no build step — `web/vendor/editor.js` is committed, so deploying is
still "copy `web/` somewhere static". Rebuilding it is only needed if you change the editor:

```bash
cd editor-src
npm ci --omit=dev && npm run build     # regenerates ../web/vendor/editor.js

npm ci && npx playwright install chromium
npm run test:browser                   # 21 checks in a real browser, incl. two real compiles
```

The bundle costs 304 KB next to the compiler's 1.9 MB, so the offline precache grows by about
16%. Startup is unaffected: it is a `<script>` parse, not another wasm instantiation.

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

## Status

**Working end-to-end on the iPad, in Airplane Mode, from the Home Screen icon.** That closes
both risks that made this project uncertain: peak memory (MicroHs holds up on-device, including
the deepest-recursion problem, the sieve) and offline caching.

Remaining work is UX. **A real editor** is now done — see "The editor" above. What is left:

1. **Lessons / narrative navigation** — teach a concept before dropping the learner into the
   exercise, rather than presenting a flat problem picker.
2. If startup ever needs trimming, the lever is a custom emscripten build embedding only `base`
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
kill timer. Bump `APP_VERSION` in `index.html` whenever `runner.html` changes, or the browser
will serve a stale runner.
