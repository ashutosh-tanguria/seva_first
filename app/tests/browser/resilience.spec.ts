import { expect, test } from '@playwright/test';
import { installAtlas } from './helpers';

test('E21/E22 package backup, concurrent saves and quota failure preserve a verified package', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Quota fault injection and concurrent publisher saves are exercised once.');
  await installAtlas(page);
  const backup = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export package' }).click();
  const file = await backup;
  expect(file.suggestedFilename()).toBe('synthetic-atlas-45-v1.atlas.json');
  const other = await context.newPage();
  await other.goto('/offline');
  const sync = 'Check and sync package';
  await Promise.all([page.getByRole('button', { name: sync }).click(), other.getByRole('button', { name: sync }).click()]);
  const selectors = [page, other].map(tab => tab.getByText('atlas-45 v1 verified and saved.'));
  await Promise.all(selectors.map(selector => expect(selector).toBeVisible()));
  await page.selectOption('[aria-label="Package dataset"]', 'stockout-six');
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'stockout-six') throw new DOMException('Browser storage quota exceeded.', 'QuotaExceededError');
      return original.call(this, value, key);
    };
  });
  await page.getByRole('button', { name: 'Download demo pack' }).click();
  await expect(page.getByRole('alert')).toContainText('quota exceeded');
  await expect(page.getByText(/No usable local package/)).toBeVisible();
  await page.getByLabel('Package dataset').selectOption('atlas-45');
  await expect(page.getByText('Offline package ready', { exact: true })).toBeVisible();

  const clean = await context.browser()!.newContext();
  try {
    const tab = await clean.newPage();
    await tab.goto('http://127.0.0.1:4173/offline');
    await tab.getByLabel('Import publisher backup').setInputFiles((await file.path())!);
    await expect(tab.getByText('Validated backup saved.')).toBeVisible();
    await expect(tab.getByText('Offline package ready', { exact: true })).toBeVisible();
  } finally { await clean.close(); }
});

test('E18/E21 rejects a corrupted shell and recovers with matching production assets', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium airplane mode and binary cache fault injection.');
  await installAtlas(page);
  await page.evaluate(async () => {
    const name = (await caches.keys()).find(key => key.startsWith('atlas-shell-'))!;
    const cache = await caches.open(name);
    await cache.put('/index.html', new Response('<p>Broken cached shell</p>', { headers: { 'Content-Type': 'text/html' } }));
  });
  await context.setOffline(true);
  const response = await page.goto('/field');
  expect(response?.status()).toBe(503);
  await expect(page.locator('body')).toContainText('Offline shell unavailable');
  await context.setOffline(false);
  await page.goto('/offline');
  await expect(page.getByText(/Offline shell incomplete/)).toBeVisible();
  await page.getByRole('button', { name: 'Repair offline shell' }).click();
  await expect(page.getByText('Offline shell repaired.')).toBeVisible();
  await context.setOffline(true);
  await page.goto('/field');
  await expect(page.getByText('Saved offline directory')).toBeVisible();
});

test('E21 browser storage denial leaves the community empty', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Storage denial injected once.');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new DOMException('Storage denied.', 'SecurityError'); } });
  });
  await page.goto('/field');
  await expect(page.getByText('Browser storage is unavailable. Use previously distributed printed information.')).toBeVisible();
  await expect(page.locator('[data-facility]')).toHaveCount(0);
});

test('E27 the production API is read-only and returns only listed content-addressed paths', async ({ request }) => {
  const forbidden = await request.post('/api/datasets/atlas-45/manifest', { data: { mode: 'synthetic' } });
  expect(forbidden.status()).toBe(405);
  expect((await forbidden.json()).error.code).toBe('read_only');
  expect((await request.get('/api/snapshots/%2E%2E%2Fpackage.json')).status()).toBe(404);
  const manifest = await request.get('/api/datasets/atlas-45/manifest');
  expect(manifest.headers()['cache-control']).toBe('no-store');
  const blob = await request.get((await manifest.json()).entries[0].path);
  expect(blob.status()).toBe(200);
  expect(blob.headers()['cache-control']).toContain('immutable');
  const page = await request.get('/community');
  expect(page.headers()['content-security-policy']).toContain("script-src 'self';");
  expect(page.headers()['permissions-policy']).toContain('geolocation=(self)');
});

test('E26 community zoom at 360px keeps the urgent message and manual search usable', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await installAtlas(page);
  await page.goto('/field');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect(page.getByText('Known or suspected snakebite? Seek urgent medical assessment now.')).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Find your demonstration village' });
  await search.focus();
  await page.keyboard.type('V01');
  await page.keyboard.press('Enter');
  await expect(page.locator('.community-selection')).toContainText('Demo Village V01');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('E17 persists the shell and verified Atlas across a full Chromium process restart', async ({ playwright, browserName }) => {
  test.skip(browserName !== 'chromium', 'Persistent Chrome profile exercised once.');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const profile = await mkdtemp(join(tmpdir(), 'atlas-persistent-'));
  try {
    const first = await playwright.chromium.launchPersistentContext(profile, { baseURL: 'http://127.0.0.1:4173' });
    try { await installAtlas(first.pages()[0]); } finally { await first.close(); }
    const reopened = await playwright.chromium.launchPersistentContext(profile, { baseURL: 'http://127.0.0.1:4173', offline: true });
    try {
      const page = reopened.pages()[0];
      await page.goto('/field');
      await expect(page.getByText('Saved offline directory')).toBeVisible();
      await expect(page.getByRole('searchbox', { name: 'Find your demonstration village' })).toBeVisible();
    } finally { await reopened.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});

test('release reset removes local packages and preserves the installed shell', async ({ page }) => {
  await installAtlas(page);
  await page.getByText('Reset local demonstration', { exact: true }).click();
  await page.getByRole('button', { name: 'Clear local demo data' }).click();
  await expect(page.getByText(/Local packages, drafts and publication history cleared/)).toBeVisible();
  await expect(page.getByText('Offline shell ready', { exact: true })).toBeVisible();
  await expect(page.getByText(/No usable local package/)).toBeVisible();
  await page.getByRole('button', { name: 'Download demo pack' }).click();
  await expect(page.getByText('Offline package ready', { exact: true })).toBeVisible();
});
