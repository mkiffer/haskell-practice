// Loads mhs-embed.js in a vm context so that a pre-seeded global `Module` is honoured,
// exactly as a browser <script> tag would. This is the reference implementation of the
// runner; the browser version is the same logic without the vm wrapper.
const fs = require('fs');
const vm = require('vm');
const path = require('path');

// Single source of truth for the wasm: the copy the app actually ships.
const VENDOR = path.join(__dirname, 'web', 'vendor');
const GLUE = fs.readFileSync(path.join(VENDOR, 'mhs-embed.js'), 'utf8');

/**
 * Compile and run `files` with mhs, returning captured stdout/stderr.
 * Each call gets a completely fresh wasm instance, so runs cannot contaminate each other.
 */
// The spec prints this as its final line; mhs leaves the runtime alive after main
// returns (noExitRuntime), so a sentinel is how we know the run is genuinely done.
const DONE = '##MHS-DONE##';
const FATAL = /uncaught exception|Cannot satisfy|Module not found|line \d+, col \d+|Parse error|undefined variable/i;

function runMhs({ files, args, timeoutMs = 120000, onFirstOutput, collect = [] }) {
  return new Promise((resolve) => {
    const out = [];
    let settled = false;
    const t0 = Date.now();
    let firstOutputMs = null;
    let fatalTimer = null;

    const finish = (status) => {
      if (settled) return;
      settled = true;
      // Pull requested artefacts (e.g. the compilation cache) out of the in-memory FS.
      const collected = {};
      for (const p of collect) {
        try { collected[p] = sandboxModule.FS.readFile(p); } catch { /* absent */ }
      }
      resolve({ status, ms: Date.now() - t0, firstOutputMs, lines: out, collected });
    };

    const record = (s, t) => {
      if (firstOutputMs === null) { firstOutputMs = Date.now() - t0; onFirstOutput?.(firstOutputMs); }
      out.push({ s, t });
      if (typeof t === 'string' && t.includes(DONE)) return setImmediate(() => finish('ok'));
      // A compile error aborts mhs without a sentinel; settle after the diagnostics land.
      if (typeof t === 'string' && FATAL.test(t)) {
        clearTimeout(fatalTimer);
        fatalTimer = setTimeout(() => finish('compile-error'), 400);
      }
    };

    const sandboxModule = {
      arguments: args,
      print: (t) => record('out', t),
      printErr: (t) => record('err', t),
      locateFile: (p) => path.join(VENDOR, p),
      quit: (code) => finish(code === 0 ? 'ok' : 'exit:' + code),
      onExit: (code) => finish(code === 0 ? 'ok' : 'exit:' + code),
      preRun: [function () {
        const FS = sandboxModule.FS;
        FS.mkdir('/work');
        for (const [name, contents] of Object.entries(files)) {
          FS.writeFile('/work/' + name, contents);
        }
        FS.chdir('/work');
      }],
    };

    const sandbox = {
      Module: sandboxModule,
      process, require, module: { exports: {} }, console,
      __dirname: VENDOR,
      __filename: path.join(VENDOR, 'mhs-embed.js'),
      setTimeout, clearTimeout, setInterval, clearInterval, setImmediate,
      TextEncoder, TextDecoder, URL, fetch, performance,
      requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
    };
    sandbox.globalThis = sandbox;

    const timer = setTimeout(() => finish('timeout'), timeoutMs);
    try {
      vm.runInNewContext(GLUE, sandbox, { filename: 'mhs-embed.js' });
    } catch (e) {
      clearTimeout(timer);
      finish('throw:' + (e && e.message));
    }
    // mhs exits the runtime when main returns; onExit/quit resolve us.
    const poll = setInterval(() => {
      if (settled) { clearInterval(poll); clearTimeout(timer); }
    }, 50);
  });
}

module.exports = { runMhs, DONE };
