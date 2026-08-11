// The service worker precaches ASSETS with cache.addAll, which rejects *atomically*: a single
// 404 leaves the app with no offline cache at all, silently. That failure only shows up in
// Airplane Mode, so check the list against the disk here instead.
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, 'web');
const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');

const block = /const ASSETS = \[([\s\S]*?)\]/.exec(sw);
if (!block) { console.error('BAD  could not find the ASSETS array in sw.js'); process.exit(1); }

const assets = [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
let bad = 0;

for (const asset of assets) {
  // './' is the app root, served as index.html — check the directory itself.
  const target = asset === './' ? WEB : path.join(WEB, asset);
  const ok = fs.existsSync(target);
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'BAD '} ${asset}`);
}

// The reverse direction: a file that ships but is never precached works online and vanishes
// offline, which is just as bad and much easier to miss. sw.js is exempt — the browser fetches
// the worker script through its own update machinery, and precaching it would fight that.
const shipped = fs.readdirSync(WEB)
  .filter((f) => /\.(js|html|webmanifest)$/.test(f) && f !== 'sw.js');
for (const file of shipped) {
  if (!assets.includes('./' + file)) {
    console.log(`WARN ./${file} exists but is not in ASSETS — it will be missing offline`);
    bad++;
  }
}

console.log(bad ? `\n=== ${bad} asset problem(s) ===` : `\n=== all ${assets.length} assets present ===`);
process.exit(bad ? 1 : 0);
