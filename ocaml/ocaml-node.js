// Loads the engine under Node so the verifier scripts run the *same* artifact the app ships.
//
// This is where the toplevel earns its keep over the Haskell setup: js_of_ocaml output is
// ordinary JavaScript, so there is no emscripten glue to hand-feed, no wasm to instantiate, no
// Module object to pre-seed and no filesystem to fake. Compile the bundle once (it is 9.6 MB,
// so that costs about half a second) and every fresh context after that is cheap.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const BUNDLE = path.join(__dirname, 'web', 'vendor', 'ocaml-toplevel.js');
let script = null;

/**
 * A toplevel in its own context. Separate contexts share no globals, so `--fresh` in the
 * verifier really is fresh — that is the control that proves `reset()` between problems is
 * not quietly leaking state.
 */
function newToplevel() {
  if (!script) {
    script = new vm.Script(fs.readFileSync(BUNDLE, 'utf8'), { filename: 'ocaml-toplevel.js' });
  }
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, TextEncoder, TextDecoder };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  script.runInContext(sandbox);
  sandbox.OCamlTop.initialize();
  return sandbox.OCamlTop;
}

module.exports = { newToplevel, BUNDLE };
