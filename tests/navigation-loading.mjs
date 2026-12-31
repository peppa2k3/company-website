// Real Next production server and Chromium. No outside network or live CMS.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const socket = net.createServer().listen(0, '127.0.0.1');
await once(socket, 'listening');
const port = socket.address().port;
await new Promise(r => socket.close(r));
const base = 'http://127.0.0.1:' + port;
const dir = mkdtempSync(join(tmpdir(), 'company-navigation-test-'));
const server = spawn(process.execPath, [resolve('node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)], {
  env: { ...process.env, SITE_URL: base, DATA_DIR: dir, NEXT_TELEMETRY_DISABLED: '1' },
  stdio: ['ignore','pipe','pipe'],
});
let logs = '';
server.stdout.on('data', x => logs += x);
server.stderr.on('data', x => logs += x);
const delay = ms => new Promise(r => setTimeout(r, ms));
const progress = '[data-navigation-progress]';
const skeleton = '[data-navigation-skeleton]';
const feedback = progress + ',' + skeleton;
let browser;
let releaseRoute = () => {};
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base + '/vi', { signal: AbortSignal.timeout(1000) })).ok) {
        ready = true;
        break;
      }
    } catch {}
    await delay(250);
  }
  assert.ok(ready, 'Server did not start: ' + logs);
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXE ? {
      executablePath: process.env.BROWSER_EXE,
      args: ['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu'],
    } : {}),
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Intercept all target responses including Next prefetch traffic, making the
  // slow navigation deterministic without arbitrary sleeps on server code.
  let gate = new Promise(resolve => releaseRoute = resolve);
  const aboutRoute = url => url.pathname === '/vi/gioi-thieu';
  await page.route(aboutRoute, async route => {
    await gate;
    await route.continue();
  });
  await page.goto(base + '/vi', { waitUntil: 'domcontentloaded' });
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.waitForTimeout(400);
  await page.locator('.desktop-nav a[href="/vi/gioi-thieu"]').click({ noWaitAfter: true });
  await page.waitForSelector(feedback, { state: 'visible', timeout: 5000 });
  assert.match(await page.locator(feedback).first().innerText(), /Đang tải trang/);
  // Feedback must not globally block links, text selection, or focus.
  if (await page.locator(progress).count()) {
    assert.equal(await page.locator(progress).evaluate(e => getComputedStyle(e).pointerEvents), 'none');
  }
  releaseRoute();
  await page.waitForURL(base + '/vi/gioi-thieu');
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.locator(feedback).waitFor({ state: 'hidden', timeout: 10000 });
  await page.unroute(aboutRoute);
  console.log('PASS: slow internal Next Link shows Vietnamese loading, then clears after route commit');

  // Native click fallback is filtered before any loading timer is scheduled.
  // Prevent the default at window bubble (after our document listener) so
  // tests neither visit an external page nor create a real download/tab.
  await page.evaluate(() => {
    const stopExternalAction = event => event.preventDefault();
    window.addEventListener('click', stopExternalAction);
    const fixtures = [
      { href: '#main' },
      { href: location.pathname + location.search },
      { href: 'https://example.invalid/' },
      { href: 'mailto:fixture@example.invalid' },
      { href: '/vi/san-pham', target: '_blank' },
      { href: '/vi/san-pham', download: '' },
      { href: '/vi/san-pham', ctrlKey: true },
      { href: '/vi/san-pham', metaKey: true },
      { href: '/vi/san-pham', shiftKey: true },
      { href: '/vi/san-pham', altKey: true },
      { href: '/vi/san-pham', cancel: true },
    ];
    for (const f of fixtures) {
      const link = document.createElement('a');
      link.href = f.href;
      if (f.target) link.target = f.target;
      if (f.download !== undefined) link.setAttribute('download', f.download);
      if (f.cancel) link.addEventListener('click', event => event.preventDefault());
      document.body.append(link);
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0,
        ctrlKey: !!f.ctrlKey, metaKey: !!f.metaKey, shiftKey: !!f.shiftKey, altKey: !!f.altKey }));
      link.remove();
    }
    window.removeEventListener('click', stopExternalAction);
  });
  await page.waitForTimeout(220);
  assert.equal(await page.locator(feedback).count(), 0);
  // A real hash-only history entry is safe and does not start the indicator.
  await page.evaluate(() => { location.hash = 'main'; });
  await page.waitForTimeout(220);
  assert.equal(await page.locator(progress).count(), 0);
  console.log('PASS: ignores same-page, hash, external, mailto, download, new-tab, modified and canceled native clicks');

  // Keyboard navigation and Back/Forward preserve the target language.
  const english = page.getByRole('link', { name: 'EN', exact: true });
  await english.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(base + '/en/about');
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.locator(feedback).waitFor({ state: 'hidden' });
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.goBack();
  await page.waitForURL(url => url.pathname === '/vi/gioi-thieu');
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.locator(feedback).waitFor({ state: 'hidden' });
  await page.goForward();
  await page.waitForURL(base + '/en/about');
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.locator(feedback).waitFor({ state: 'hidden' });
  console.log('PASS: keyboard locale link plus back/forward, with no stuck feedback');

  // Simulate an accepted route that never commits. The bounded fallback must
  // remove the indicator, and reduced motion keeps animation disabled.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('company:navigation-start', { detail: '/en/news' })));
  await page.locator(progress).waitFor({ state: 'visible' });
  assert.match(await page.locator(progress).innerText(), /Loading page/);
  assert.equal(await page.locator('.navigation-spinner').evaluate(e => getComputedStyle(e).animationName), 'none');
  await page.locator(progress).waitFor({ state: 'hidden', timeout: 17000 });
  console.log('PASS: English label, reduced motion, and 15 second timeout recovery');

  await page.getByRole('link', { name: '中文', exact: true }).click();
  await page.waitForURL(base + '/zh/about');
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('company:navigation-start', { detail: '/zh/news' })));
  await page.locator(progress).waitFor({ state: 'visible' });
  assert.match(await page.locator(progress).innerText(), /正在加载页面/);
  // Document lifecycle also clears state.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await page.locator(progress).waitFor({ state: 'hidden' });
  console.log('PASS: Chinese label and document restoration reset');

  await page.goto(base + '/admin', { waitUntil: 'networkidle' });
  // The admin uses ordinary href links; test a query-only transition without
  // loading sensitive content or needing a real administrator token.
  // Playwright waits for full-document navigation before locator checks;
  // stop only at the window phase (after the document listener) to inspect
  // the feedback, then visit the same destination to verify lifecycle reset.
  await page.evaluate(() => {
    const a = document.createElement('a');
    a.href = '/admin?kind=news';
    a.textContent = 'Fixture';
    document.body.append(a);
    const stop = event => event.preventDefault();
    window.addEventListener('click', stop, { once: true });
    a.click();
    a.remove();
  });
  await page.locator(progress).waitFor({ state: 'visible' });
  assert.match(await page.locator(progress).innerText(), /Đang tải trang/);
  await page.goto(base + '/admin?kind=news', { waitUntil: 'domcontentloaded' });
  await page.locator('main h1').waitFor({ state: 'visible' });
  await page.locator(feedback).waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('PASS: CMS native link/query navigation and no client-side errors');
} catch (err) {
  console.error(logs.slice(-5000));
  throw err;
} finally {
  releaseRoute();
  await browser?.close();
  server.kill();
  await new Promise(resolve => {
    if (server.exitCode !== null || server.signalCode !== null) return resolve();
    server.once('exit', resolve);
    setTimeout(resolve, 2000).unref();
  });
  rmSync(dir, { recursive: true, force: true });
}
