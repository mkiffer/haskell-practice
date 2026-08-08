# Third-party

Nothing in this directory is part of this project; it is all vendored so the app works
offline, which is the entire point of it.

## MicroHs

`mhs-embed.js` and `mhs-embed.wasm` are **not** part of this project. They are the MicroHs
Haskell compiler (version 0.16.6.0) compiled to WebAssembly with emscripten, downloaded
unmodified from <https://microhs.org/web-mhs/>.

- Project: <https://github.com/augustss/MicroHs>
- Copyright 2023-2026 Lennart Augustsson
- Licensed under the Apache License, Version 2.0 — see `MicroHs-LICENSE.txt`

## CodeMirror

`editor.js` is a **generated file** — do not edit it here. It is CodeMirror 6 plus this
project's Haskell configuration, bundled by `../../editor-src` (`npm ci && npm run build`).
The source it is built from is `../../editor-src/src/editor.js`; exact package versions are
pinned in that directory's `package.json` and `package-lock.json`.

- Project: <https://codemirror.net/>
- Copyright (C) 2018-2021 by Marijn Haverbeke and others
- Licensed under the MIT License — see `CodeMirror-LICENSE.txt`

The bundle is committed rather than built at deploy time so that serving the app stays a
matter of copying `web/` somewhere static, with no build step in the publish path.
