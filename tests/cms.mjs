import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { setTimeout as delay } from 'node:timers/promises';

const probe = createServer().listen(0, '127.0.0.1');
await once(probe, 'listening');
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = 'http://127.0.0.1:' + port;
const dir = mkdtempSync(join(tmpdir(), 'cms-'));
const token = randomBytes(32).toString('hex');
const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
  {
    env: { ...process.env, CMS_ADMIN_TOKEN: token, SITE_URL: base, DATA_DIR: dir },
    stdio: 'inherit',
  },
);
let browser;
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base + '/admin')).ok) break;
    } catch {}
    await delay(200);
  }
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXE,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  context.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const click = async (mode, p = page) => p.click('button[value="' + mode + '"]');
  const html = async (path) => (await fetch(base + path)).text();
  const fill = async (name, value, p = page) => p.fill('[name="' + name + '"]', value);
  const saved = async (mode) => {
    await click(mode);
    await page.waitForURL('**&saved=' + mode);
  };
  await page.goto(base + '/admin');
  await fill('token', 'invalid');
  await click('login');
  await page.waitForSelector('[role=alert]');
  await fill('token', token);
  await click('login');
  await page.waitForSelector('a.primary');
  const session = (await context.cookies()).find((c) => c.name === 'cms_session');
  assert.ok(session.httpOnly && session.sameSite === 'Strict');
  assert.equal(session.path, '/admin');
  await page.click('a.primary');
  await fill('slug', 'cms-demo');
  await fill('title-vi', 'Bài thử nghiệm');
  await click('publish');
  await page.waitForSelector('[role=alert]');
  await saved('draft');
  assert.equal((await fetch(base + '/vi/tin-tuc/cms-demo')).status, 404);
  assert.ok(!(await html('/sitemap.xml')).includes('cms-demo'));
  const edit = '/admin?kind=news&edit=cms-demo';
  await page.goto(base + edit);
  const stale = await context.newPage();
  await stale.goto(base + edit);
  for (const lang of ['vi', 'en', 'zh']) {
    for (const name of ['title', 'body', 'summary', 'category']) {
      await fill(name + '-' + lang, 'CMS ' + name + ' ' + lang);
    }
  }
  await page.setInputFiles('[name=upload]', 'public/icon.svg');
  await click('publish');
  await page.getByText(/Ảnh phải là/).waitFor();
  await page.setInputFiles('[name=upload]', 'public/images/factory.webp');
  await saved('publish');
  await click('draft', stale);
  await stale.getByText(/bản ghi đã thay đổi/).waitFor();
  await stale.close();
  await page.goto(base + '/vi');
  assert.equal(await page.locator('.news-card').count(),3);
  assert.ok((await page.locator('.news-card').allTextContents()).some(t=>t.includes('CMS title vi')));
  await page.goto(base + '/vi/tin-tuc');
  assert.equal(await page.locator('.news-card').count(),4);
  const xml = await html('/sitemap.xml');
  for (const [lang, path] of [
    ['vi', 'tin-tuc'],
    ['en', 'news'],
    ['zh', 'news'],
  ]) {
    const url = '/' + lang + '/' + path + '/cms-demo';
    assert.ok(xml.includes(url));
    const body = await html(url);
    assert.ok(body.includes('CMS title ' + lang) && body.includes('CMS body ' + lang));
    const media = body.match(/\/media\/[0-9a-f]{64}/)[0];
    assert.equal((await fetch(base + media)).headers.get('content-type'), 'image/webp');
  }
  await page.goto(base + edit);
  await fill('title-vi', 'Riêng tư');
  await saved('draft');
  const live = await html('/vi/tin-tuc/cms-demo');
  assert.ok(live.includes('CMS title vi') && !live.includes('Riêng tư'));
  await page.goto(base + edit);
  page.once('dialog', (dialog) => dialog.accept());
  await saved('hide');
  assert.equal((await fetch(base + '/vi/tin-tuc/cms-demo')).status, 404);
  assert.ok(!(await html('/sitemap.xml')).includes('cms-demo'));
  for (const [kind, path] of [
    ['products', '/vi/san-pham/demo-products'],
    ['gallery', '/vi/thu-vien-hinh'],
    ['careers', '/vi/tuyen-dung'],
  ]) {
    await page.goto(base + '/admin?kind=' + kind + '&create=1');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await fill('slug', 'demo-' + kind);
    if (kind === 'products') await fill('code', 'TEST');
    for (const lang of ['vi', 'en', 'zh']) {
      for (const name of kind === 'gallery' ? ['title'] : ['title', 'summary', 'body']) {
        await fill(name + '-' + lang, kind + ' ' + name + ' ' + lang);
      }
    }
    await saved('publish');
    assert.ok((await html(path)).includes(kind + ' title vi'), kind);
  }
  const backup = spawnSync(process.execPath, ['scripts/backup.mjs'], {
    encoding: 'utf8',
    env: { ...process.env, DATA_DIR: dir, BACKUP_DIR: join(dir, 'backup') },
  });
  assert.equal(backup.status, 0, backup.stderr);
  const restored = new DatabaseSync(JSON.parse(backup.stdout).file, { readOnly: true });
  try {
    assert.equal(
      restored.prepare('SELECT count(*) AS n FROM cms_entries WHERE live IS NOT NULL').get().n,
      3,
    );
    assert.equal(restored.prepare('SELECT count(*) AS n FROM cms_sessions').get().n, 0);
    assert.equal(restored.prepare('SELECT count(*) AS n FROM cms_media').get().n, 1);
  } finally {
    restored.close();
  }
  await click('logout');
  await page.waitForSelector('[name=token]');
  await context.addCookies([session]);
  await page.goto(base + edit);
  assert.equal(await page.locator('[name=token]').count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    'PASS CMS login, draft, publication, images, conflicts, translations, sitemap, withdrawal and session revocation',
  );
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  if (server.exitCode === null && server.signalCode === null) await once(server, 'exit');
  rmSync(dir, { recursive: true, force: true });
}
