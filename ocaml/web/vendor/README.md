# Third-party

Everything here is vendored so the app works offline, which is the entire point of it.

## The OCaml toplevel

`ocaml-toplevel.js` is a build output, not a download: `../../toplevel/` compiles this
project's own `ocaml_toplevel.ml` against `compiler-libs.toplevel` and `js_of_ocaml-toplevel`,
and js_of_ocaml turns the resulting bytecode into JavaScript with the standard library's `.cmi`
files embedded. Regenerate it with `../../toplevel/build.sh`, which documents the packages it
needs.

Almost all of the 9.6 MB is not this project: it is the OCaml compiler, because a toplevel
compiles each phrase you type before it can run it, and the interface files it needs to
typecheck against.

- OCaml 4.14.1 — standard library and `compiler-libs`
  - Copyright © 1996-2019 Institut National de Recherche en Informatique et en Automatique
  - LGPL-2.1 with the OCaml linking exception — see `OCaml-LICENSE.txt`
- js_of_ocaml 5.6.0 — <https://ocsigen.org/js_of_ocaml/>
  - Copyright © 2010-2024 Jérôme Vouillon, Hugo Heuzard and others
  - LGPL-2.1-or-later with the OCaml linking exception — see `js_of_ocaml-LICENSE.txt`

Both carry the linking exception, which is what makes shipping the linked artifact here fine.

## CodeMirror

`codemirror.js` is a build output too: `../../editor/` bundles CodeMirror 6 together with this
project's own editor setup (OCaml mode, theme, keymap, indentation) into one IIFE. Regenerate it
with `npm install && npm run build` in `ocaml/editor/`; the source that goes with it is
`ocaml/editor/src/editor.js`.

- Project: <https://codemirror.net/>
- CodeMirror 6 — `@codemirror/view` 6.43.8, `state` 6.7.1, `language` 6.12.4, `commands` 6.10.4,
  `lint` 6.9.7, `autocomplete` 6.20.3, `legacy-modes` 6.5.3, `@lezer/highlight` 1.2.3
- Copyright (C) 2018-2021 by Marijn Haverbeke and others
- Licensed under the MIT License — see `CodeMirror-LICENSE.txt`
