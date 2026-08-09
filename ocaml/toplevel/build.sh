#!/bin/sh
# Rebuilds the engine. Rare — the output is committed, exactly like web/vendor/codemirror.js.
#
# Needs an OCaml toolchain. On Ubuntu 24.04 the whole thing is packaged, no opam switch needed:
#   apt-get install ocaml-nox ocaml-findlib ocaml-dune js-of-ocaml libjs-of-ocaml-dev
#
# Do NOT add -linkall to the executable's link_flags. It forces every module of every linked
# archive into the bytecode, and --toplevel then embeds a .cmi for each one: 26 MB instead of
# 9.6 MB, for compiler-libs interfaces no learner will ever reference. Without it the stdlib
# is still fully available — verified by ocaml/verify-problems.js.
set -eu
cd "$(dirname "$0")"
dune build ./ocaml_toplevel.bc
# --opt 3 is jsoo's most aggressive profile. Minifying the result with esbuild afterwards is
# not worth it: it saves 1.3 MB raw and *costs* 16 KB gzipped, which is what actually ships.
js_of_ocaml --toplevel --no-source-map --opt 3 \
  -o ../web/vendor/ocaml-toplevel.js _build/default/ocaml_toplevel.bc
ls -l ../web/vendor/ocaml-toplevel.js
