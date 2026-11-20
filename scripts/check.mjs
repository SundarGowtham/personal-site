// npm run check  (runs lint:content and the build first)
// Serves dist/ and loads every page in a headless browser, in each reading mode and both themes, asserting:
//   - the right layers are visible for the mode, and no others
//   - no console errors or page errors (figures are scrolled into view so they mount)
//   - shortcuts work and do not fire inside inputs; mode and theme persist across a reload
// Browser: Playwright's Chromium (install once with `npx playwright install chromium`),
// or any Chrome via CHROME_PATH=/path/to/chrome.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST = path.resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;

const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) walk(path.join(d, e.name));
    else if (e.name === 'index.html') pages.push('/' + path.relative(DIST, d).split(path.sep).join('/') + (d === DIST ? '' : '/'));
  }
})(DIST);
pages.sort();

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const MODES = ['paper', 'balanced', 'learner'];
const failures = [];
const fail = (where, msg) => { failures.push(`${where}: ${msg}`); console.log(`  FAIL ${where}: ${msg}`); };

async function open(url, mode, theme, viewport) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'no-preference' });
  await ctx.addInitScript(([m, t]) => {
    if (!sessionStorage.getItem('check-init')) {
      localStorage.setItem('mira-mode', m);
      localStorage.setItem('mira-theme', t);
      sessionStorage.setItem('check-init', '1');
    }
  }, [mode, theme]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.waitForTimeout(250);
  return { ctx, page, errors };
}

// Every .layer whose own modes and its ancestors' modes include the mode must have height; all others must not.
const layerCheck = (mode) => {
  const bad = [];
  for (const el of document.querySelectorAll('.layer')) {
    let expect = true;
    for (let a = el; a; a = a.parentElement && a.parentElement.closest('.layer')) if (!a.classList.contains(`m-${mode}`)) expect = false;
    const h = el.getBoundingClientRect().height;
    const shown = h > 1 && getComputedStyle(el).visibility !== 'hidden';
    if (shown !== expect) bad.push(`${el.id || el.dataset.layer} expected ${expect ? 'visible' : 'hidden'}`);
  }
  return bad;
};

for (const url of pages) {
  for (const mode of MODES) {
    for (const theme of ['light', 'dark']) {
      const viewport = theme === 'light' ? { width: 1280, height: 900 } : { width: 360, height: 780 };
      const where = `${url} [${mode}, ${theme}, ${viewport.width}px]`;
      const { ctx, page, errors } = await open(url, mode, theme, viewport);
      const state = await page.evaluate(() => [document.documentElement.dataset.mode, document.documentElement.dataset.theme]);
      if (state[0] !== mode) fail(where, `data-mode is ${state[0]}`);
      if (state[1] !== theme) fail(where, `data-theme is ${state[1]}`);
      for (const b of await page.evaluate(layerCheck, mode)) fail(where, b);
      if (mode === 'learner') {
        // scroll through so every figure mounts, then flip the theme so every figure redraws
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); }
        });
        await page.keyboard.press('t');
        await page.waitForTimeout(300);
      }
      const kerr = await page.evaluate(() => [...document.querySelectorAll('.katex-error')].map((e) => e.getAttribute('title') || e.textContent).slice(0, 2));
      for (const k of kerr) fail(where, `KaTeX: ${String(k).slice(0, 160)}`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 2) fail(where, `page scrolls sideways by ${wide}px`);
      for (const e of errors) fail(where, `console: ${e.slice(0, 200)}`);
      await ctx.close();
    }
  }
}

// Shortcuts and persistence, on the article.
{
  const url = '/mira/';
  const { ctx, page, errors } = await open(url, 'paper', 'light', { width: 1280, height: 900 });
  const mode = () => page.evaluate(() => document.documentElement.dataset.mode);
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  await page.keyboard.press('3'); await page.waitForTimeout(600);
  if ((await mode()) !== 'learner') fail('shortcuts', '"3" did not select Learner');
  for (const b of await page.evaluate(layerCheck, 'learner')) fail('shortcuts', `after "3": ${b}`);
  await page.keyboard.press('m'); await page.waitForTimeout(600);
  if ((await mode()) !== 'paper') fail('shortcuts', '"m" did not cycle Learner -> Paper');
  await page.keyboard.press('2'); await page.waitForTimeout(600);
  if ((await mode()) !== 'balanced') fail('shortcuts', '"2" did not select Balanced');
  await page.keyboard.press('t'); await page.waitForTimeout(200);
  if ((await theme()) !== 'dark') fail('shortcuts', '"t" did not switch to dark');
  await page.keyboard.press('l'); await page.waitForTimeout(300);
  if ((await theme()) !== 'light') fail('shortcuts', '"l" did not snap to light');
  await page.keyboard.press('d'); await page.waitForTimeout(300);
  if ((await theme()) !== 'dark') fail('shortcuts', '"d" did not snap to dark');
  // the dock follows the reader: still on screen after scrolling far down
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'instant' }));
  await page.waitForTimeout(150);
  const dockOk = await page.evaluate(() => { const r = document.querySelector('.dock')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && r.width > 0; });
  if (!dockOk) fail('dock', 'the floating dock is not on screen after scrolling');
  await page.click('.dock [data-mode-btn="learner"]'); await page.waitForTimeout(400);
  if ((await mode()) !== 'learner') fail('dock', 'clicking Learner in the dock did not select it');
  await page.click('.dock [data-mode-btn="balanced"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'check-input'; document.body.prepend(i); i.focus(); });
  await page.keyboard.press('m'); await page.keyboard.press('3'); await page.waitForTimeout(300);
  if ((await mode()) !== 'balanced') fail('shortcuts', 'a shortcut fired while typing in an input');
  await page.evaluate(() => document.getElementById('check-input').remove());
  await page.keyboard.press('?'); await page.waitForTimeout(200);
  if (!(await page.evaluate(() => !!document.querySelector('dialog[open]')))) fail('shortcuts', '"?" did not open the shortcut list');
  await page.keyboard.press('Escape');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(200);
  if ((await mode()) !== 'balanced' || (await theme()) !== 'dark') fail('persistence', 'mode or theme did not survive a reload');
  for (const e of errors) fail('shortcuts', `console: ${e.slice(0, 200)}`);
  await ctx.close();
}

await browser.close();
server.close();
console.log(`\ncheck: ${pages.length} pages x 3 modes x 2 themes; ${failures.length} failure(s)`);
process.exit(failures.length ? 1 : 0);
