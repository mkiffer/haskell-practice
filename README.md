# Haskell Practice

Exercism-style Haskell problems that compile and run **entirely on-device**, so they work on an
iPad with the radio off. Real type-checking, real test failures, no server.

**→ [Open the app](https://mkiffer.github.io/haskell-practice/)** (add to Home Screen for offline use)

26 problems, 129 tests. The compiler is [MicroHs](https://github.com/augustss/MicroHs) built to
WebAssembly and the editor is [CodeMirror 6](https://codemirror.net/); both are self-hosted,
2.2 MB all in.

See [spike/README.md](spike/README.md) for how it works, the measured timings, and the
non-obvious things that had to be worked around to get a Haskell compiler running in a browser.

## Offline

The service worker precaches everything on first visit. To verify before a flight: load the
page, run a problem, Add to Home Screen, then turn on Airplane Mode and launch it from the
Home Screen icon.

## Development

```bash
cd spike
node verify-problems.js   # every problem vs a reference solution — keep this green
python3 -m http.server 8791 --directory web
```

Problems live in `spike/web/problems.js` as data. Adding one means adding a reference solution
to `spike/references.js` and re-running the verifier.

> **Spoiler warning:** `spike/references.js` contains worked solutions to every problem.
