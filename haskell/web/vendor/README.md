# Third-party

Everything here is vendored so the app works offline, which is the entire point of it.

## MicroHs

`mhs-embed.js` and `mhs-embed.wasm` are **not** part of this project. They are the MicroHs
Haskell compiler (version 0.16.6.0) compiled to WebAssembly with emscripten, downloaded
unmodified from <https://microhs.org/web-mhs/>.

- Project: <https://github.com/augustss/MicroHs>
- Copyright 2023-2026 Lennart Augustsson
- Licensed under the Apache License, Version 2.0 — see `MicroHs-LICENSE.txt`

## CodeMirror

`codemirror.js` is a build output, not a download: `../../editor/` bundles CodeMirror 6 together
with this project's own editor setup (Haskell mode, theme, keymap, indentation) into one IIFE.
Regenerate it with `npm install && npm run build` in `haskell/editor/`; the source that goes with
it is `haskell/editor/src/editor.js`.

- Project: <https://codemirror.net/>
- CodeMirror 6 — `@codemirror/view` 6.43.8, `state` 6.7.1, `language` 6.12.4, `commands` 6.10.4,
  `lint` 6.9.7, `autocomplete` 6.20.3, `legacy-modes` 6.5.3, `@lezer/highlight` 1.2.3
- Copyright (C) 2018-2021 by Marijn Haverbeke and others
- Licensed under the MIT License — see `CodeMirror-LICENSE.txt`
