// End-to-end check of the editor in a real browser, including two real mhs compiles.
//
// The rest of this project's checks run under Node, but the editor only exists in a browser,
// so this one needs Playwright:
//
//   npm ci && npx playwright install chromium
//   npm run test:browser
//
// Set PW_CHROMIUM to an explicit Chromium binary if Playwright's own download is unavailable.
//
// It serves ../web itself on an ephemeral port, so nothing needs to be running first.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../web');
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
};

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  try {
    const file = join(ROOT, normalize(p).replace(/^(\.\.[/\\])+/, ''));
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(0, r));
// ?nosw=1: the service worker would serve a stale app across runs.
const base = `http://127.0.0.1:${server.address().port}/index.html?nosw=1`;

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};
const KEY = 'hs-practice:two-fer';
const stored = (p) => p.evaluate((k) => localStorage.getItem(k), KEY);
const settled = (p) => p.waitForFunction(
  () => /passing|failing|error|Timed out|failed/i.test(document.getElementById('status').textContent),
  null, { timeout: 120000 });

const browser = await chromium.launch(
  process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 834, height: 1112 } }); // iPad Air
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.goto(base, { waitUntil: 'load' });

// --- it is actually CodeMirror -----------------------------------------------
check('CodeMirror mounted', await page.locator('.cm-editor').count() === 1);
check('textarea fallback hidden', await page.locator('#code').isHidden());
check('line numbers present', await page.locator('.cm-gutters').count() === 1);

const text = await page.locator('.cm-content').innerText();
check('stub loaded', text.includes('twoFer'));

// Highlighting is the whole point of the language extension, and it silently produces
// nothing if the language is registered without its parser — so assert on real token spans.
const tokens = await page.$eval('.cm-content', (el) => el.querySelectorAll('span').length);
check('syntax highlighting produces tokens', tokens > 0, `${tokens} token spans`);

// Below 16px, iOS zooms the page whenever the editor takes focus.
const fontPx = await page.$eval('.cm-content', (el) => parseFloat(getComputedStyle(el).fontSize));
check('font-size >= 16px (no iOS zoom)', fontPx >= 16, `${fontPx}px`);

// --- editing ------------------------------------------------------------------
await page.locator('.cm-content').click();
await page.keyboard.press('Control+End');
await page.keyboard.type('\n-- scratch');
await page.waitForTimeout(150);
check('edits persist to localStorage', (await stored(page) || '').includes('-- scratch'));

await page.keyboard.type('\nfoo x =');
await page.keyboard.press('Enter');
await page.keyboard.type('bar');
check('Enter indents after `=`', /\n {2}bar/.test(await stored(page)));

await page.keyboard.type('\nzs = (');
await page.waitForTimeout(80);
check('( auto-closes', (await stored(page)).endsWith('()'));

await page.keyboard.press('End');
await page.keyboard.type(" xs'");
await page.waitForTimeout(80);
check("' does not auto-close, so xs' stays typable", (await stored(page)).trimEnd().endsWith("xs'"));

const before = await stored(page);
await page.locator('.syms button', { hasText: '->' }).first().click();
await page.waitForTimeout(80);
const after = await stored(page);
check('symbol strip inserts', after.length > before.length && after.includes('->'));

// --- switching problems --------------------------------------------------------
await page.selectOption('#picker', { label: 'Leap Year' });
await page.waitForTimeout(120);
const leapText = await page.locator('.cm-content').innerText();
check('problem switch swaps content', leapText.includes('isLeap') && !leapText.includes('twoFer'));

await page.locator('.cm-content').click();
await page.keyboard.press('Control+z');
await page.waitForTimeout(80);
check('undo cannot reach back into the previous problem',
      !(await page.locator('.cm-content').innerText()).includes('twoFer'));

// --- real runs ------------------------------------------------------------------
await page.evaluate(() => {
  editor.setValue('module Solution where\n\nisLeap :: Int -> Bool\n'
    + 'isLeap y = y `rem` 4 == 0 && (y `rem` 100 /= 0 || y `rem` 400 == 0)\n');
});
await page.click('#run');
await settled(page);
const green = await page.textContent('#status');
check('a correct solution compiles and passes', /All 5 passing/.test(green), green.trim());
check('no error lines marked on success', await page.locator('.cm-errorLine').count() === 0);

await page.evaluate(() => {
  editor.setValue('module Solution where\n\nisLeap :: Int -> Bool\nisLeap y = y + True\n');
});
await page.click('#run');
await settled(page);
const broken = await page.textContent('#status');
const marked = await page.locator('.cm-errorLine').count();
check('a type error is reported', /error/i.test(broken), broken.trim());
check('the offending line is marked in the editor', marked === 1, `${marked} line(s) marked`);

await page.locator('.cm-content').click();
await page.keyboard.type(' ');
await page.waitForTimeout(80);
check('the mark clears on the next keystroke', await page.locator('.cm-errorLine').count() === 0);

// --- degrades without the bundle -------------------------------------------------
const bare = await browser.newPage();
await bare.route('**/vendor/editor.js', (r) => r.abort());
await bare.goto(base, { waitUntil: 'load' });
await bare.waitForTimeout(200);
check('falls back to the textarea when the bundle fails to load',
      await bare.locator('#code').isVisible() && await bare.locator('.cm-editor').count() === 0);
await bare.locator('#code').click();
await bare.keyboard.type('-- fallback edit');
await bare.waitForTimeout(120);
check('fallback still persists edits', (await stored(bare) || '').includes('-- fallback edit'));

check('no uncaught page errors', pageErrors.length === 0, pageErrors.join(' | '));

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
