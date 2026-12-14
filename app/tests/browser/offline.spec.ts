import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

async function portForTest() {
  const listener = createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const address = listener.address();
  if (!address || typeof address === 'string') throw new Error('Could not allocate a test port.');
  await new Promise<void>(resolve => listener.close(() => resolve()));
  return address.port;
}

import { installAtlas } from './helpers';

test('E14–E20 real publisher restart, offline planner, interrupted sync, validated update and rollback', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'Chromium exercises context-level airplane mode and real publisher restart.');
  const port = await portForTest();
  const origin = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  async function start(version: number) {
    server = spawn(process.execPath, [fileURLToPath(new URL('../../server/index.mjs', import.meta.url))], {
      env: { ...process.env, ATLAS_PORT: String(port), ATLAS_VERSION: String(version) }, stdio: ['ignore', 'pipe', 'inherit'],
    });
    const output = await Promise.race([once(server.stdout!, 'data'), once(server, 'exit')]);
    expect(String(output[0])).toContain(`Atlas v${version}`);
  }
  async function stop() {
    if (!server || server.exitCode !== null) return;
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  const body = page.locator('body');
  const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
  await page.setViewportSize({ width: 1440, height: 900 });
  try {
    await start(1);
    await page.goto(origin + '/offline');
    await expect(body).toContainText('Backend reachable');
    await page.getByRole('button', { name: 'Download demo pack' }).click();
    await expect(body).toContainText('Offline package ready');
    await expect(body).toContainText('atlas-45 · v1');
    const v1Manifest = await (await page.request.get(origin + '/api/datasets/atlas-45/manifest')).json();
    await stop();
    await page.getByRole('button', { name: 'Check backend' }).click();
    await expect(body).toContainText('Backend unreachable');
    await page.screenshot({ path: `${evidence}/network-outage.png` });
    await expect(body).toContainText('Offline package ready');
    await context.setOffline(true);
    await page.goto(origin + '/planner#coverage');
    await expect(page.getByRole('group', { name: 'Schematic road network' })).toBeVisible();
    await page.getByRole('button', { name: '45 min', exact: true }).click();
    await expect(page.getByRole('button', { name: '45 min', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Dataset', { exact: true }).selectOption('2');
    await page.getByRole('button', { name: 'Scenario lab' }).click();
    await page.getByLabel('Scenario preset').selectOption('f1-stockout');
    await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
    await page.getByLabel('Dataset', { exact: true }).selectOption('3');
    await page.getByRole('button', { name: 'Optimizer' }).click();
    await page.getByRole('button', { name: 'Run exact model' }).click();
    await expect(page.getByRole('heading', { name: 'B + C', exact: true })).toBeVisible();
    await page.getByRole('link', { name: /browser reports offline/i }).click();
    await expect(body).toContainText('Offline package ready');
    await expect(page.locator('dl div').filter({ hasText: 'Last successful response' }).locator('dd')).not.toHaveText('—');

    await start(2);
    await page.route('**/api/snapshots/*.json', route => route.abort());
    await context.setOffline(false);
    await expect(page.getByRole('alert')).toContainText('Showing saved package');
    await expect(body).toContainText('atlas-45 · v1');
    await page.unroute('**/api/snapshots/*.json');
    await page.route('**/api/snapshots/*.json', route => route.fulfill({
      contentType: 'application/json', status: 200, body: '{}',
    }));
    await page.getByRole('button', { name: 'Check and sync package' }).click();
    await expect(page.getByRole('alert')).toContainText('integrity check failed');
    await expect(body).toContainText('atlas-45 · v1');
    await page.unroute('**/api/snapshots/*.json');
    await page.getByRole('button', { name: 'Check and sync package' }).click();
    await expect(body).toContainText('atlas-45 · v2');
    await page.screenshot({ path: `${evidence}/network-recovered-v2.png` });
    await page.getByRole('button', { name: 'Use previous publisher version' }).click();
    await expect(body).toContainText('atlas-45 · v1 · Publisher rollback');
    await page.getByRole('button', { name: 'Check and sync package' }).click();
    await expect(body).toContainText('atlas-45 · v2');
    await page.route('**/api/datasets/atlas-45/manifest', route => route.fulfill({ json: v1Manifest }));
    await page.getByRole('button', { name: 'Check and sync package' }).click();
    await expect(page.getByRole('alert')).toContainText('version regressed');
    await expect(body).toContainText('atlas-45 · v2');
    await page.unroute('**/api/datasets/atlas-45/manifest');
    await page.evaluate(() => new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('readiness-v1', 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('directory', 'readwrite');
        const store = tx.objectStore('directory');
        const request = store.get('atlas-45');
        request.onsuccess = () => store.put({ ...request.result, remote: { ...request.result.remote, content: '{}' } }, 'atlas-45');
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    }));
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('A saved package failed validation');
    await expect(body).toContainText('atlas-45 · v1');
    await page.getByRole('button', { name: 'Check and sync package' }).click();
    await expect(body).toContainText('atlas-45 · v2');
  } finally {
    await context.setOffline(false);
    await stop();
  }
});

test('E15/E19 detects unverified responses and unsupported package versions', async ({ page }) => {
  await installAtlas(page);
  await page.route('**/api/health?*', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<html>Sign in</html>' }));
  await page.getByRole('button', { name: 'Check backend' }).click();
  await expect(page.getByText('Unexpected backend response')).toBeVisible();
  await page.unroute('**/api/health?*');
  await page.getByRole('button', { name: 'Check backend' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Backend reachable' })).toBeVisible();
  await page.route('**/api/datasets/atlas-45/manifest', async route => {
    const manifest = await (await route.fetch()).json();
    await route.fulfill({ json: { ...manifest, schema_version: 999 } });
  });
  await page.getByRole('button', { name: 'Check and sync package' }).click();
  await expect(page.getByRole('alert')).toContainText('unsupported schema version');
  await expect(page.getByText('Offline package ready', { exact: true })).toBeVisible();
});

test('E18/E21 offline cold first load differs from installed shell with no package', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium airplane mode');
  await context.setOffline(true);
  await expect(page.goto('/offline')).rejects.toThrow();
  await context.setOffline(false);
  await page.goto('/offline');
  await expect(page.getByText('Offline shell ready', { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/No usable local package/)).toBeVisible();
});
