# Third-party: MicroHs

`mhs-embed.js` and `mhs-embed.wasm` are **not** part of this project. They are the MicroHs
Haskell compiler (version 0.16.6.0) compiled to WebAssembly with emscripten, downloaded
unmodified from <https://microhs.org/web-mhs/>.

- Project: <https://github.com/augustss/MicroHs>
- Copyright 2023-2026 Lennart Augustsson
- Licensed under the Apache License, Version 2.0 — see `MicroHs-LICENSE.txt`

They are vendored here so the app works offline, which is the entire point of it.
