import { expect, test } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';

test('mobile journeys expose official calling, localized geographic search and unverified facilities', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const external: string[] = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
  });
  await page.goto('/community');
  await expect(page.getByRole('heading', { name: 'Local health information' })).toBeInViewport();
  const phone = page.getByRole('link', { name: 'Open dialer · 112' });
  await expect(phone).toHaveAttribute('href', 'tel:112');
  await page.evaluate(() => {
    document.querySelector<HTMLAnchorElement>('a[href="tel:112"]')?.addEventListener('click', event => {
      event.preventDefault();
      document.body.dataset.dialTarget = (event.currentTarget as HTMLAnchorElement).getAttribute('href') ?? '';
    });
  });
  await phone.click();
  await expect(page.locator('body')).toHaveAttribute('data-dial-target', 'tel:112');
  await page.getByRole('link', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await page.getByRole('searchbox').fill('ঘাটাল');
  await page.getByRole('button', { name: /ঘাটাল.*মানচিত্রে এলাকা/ }).click();
  await expect(page.getByRole('heading', { name: 'ঘাটাল', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'এই এলাকা বেছে নিন' }).click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.getByRole('link', { name: 'Facilities', exact: true }).click();
  await page.getByRole('searchbox').fill('sub-divisional');
  await page.getByRole('button', { name: /Ghatal Sub Divisional Hospital/ }).click();
  const details = page.getByRole('region', { name: 'Ghatal Sub Divisional Hospital' });
  await expect(details).toContainText('Current services and emergency readiness are unverified.');
  await expect(details.getByText('03225255064')).toBeVisible();
  await expect(details.getByRole('link', { name: 'District hospital directory' })).toHaveAttribute('href', /paschimmedinipur\.gov\.in/);
  await page.getByRole('button', { name: 'Show on map' }).click();
  await expect(page.getByRole('heading', { name: 'Ghatal Sub Divisional Hospital' })).toBeVisible();
  await expect(page.getByText('Clinical distribution locked', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(external).toEqual([]);
});

test('Ghatal planner displays a worker-derived road route and preserves primary workspace isolation', async ({ page }) => {
  await page.goto('/planner');
  const canvas = page.getByLabel('Interactive Ghatal map');
  await expect(canvas).toBeVisible();
  await expect(canvas.locator('canvas')).toBeVisible();
  await page.getByText('Inspect mapped road connectivity', { exact: true }).click();
  await page.getByRole('button', { name: 'Calculate road distance' }).click();
  await expect(page.getByText(/\d+\.\d+ km of mapped road/)).toBeVisible();
  await page.getByRole('button', { name: 'Coverage map', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Schematic road network' })).toBeVisible();
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Dataset', { exact: true }).selectOption('2');
  await page.getByLabel('Scenario preset').selectOption('f1-stockout');
  await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Disruption active resident coverage' })).toBeVisible();
  await page.getByRole('button', { name: 'Coverage map', exact: true }).click();
  await expect(page.getByText('Hypothetical scenario', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByRole('button', { name: 'Show on coverage map' }).click();
  await expect(page.getByText('Hypothetical scenario', { exact: true })).toBeVisible();
});

test('location remains optional and handles permission granted, outside the area and denial', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Geolocation coordinates are emulated in Chromium.');
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 22.65, longitude: 87.73, accuracy: 50 });
  await page.goto('/community#map');
  await expect(page.getByText(/Approximate device location/)).toBeHidden();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/Approximate device location/)).toBeVisible();
  await page.getByRole('button', { name: 'Clear location' }).click();
  await expect(page.getByText(/Approximate device location/)).toBeHidden();
  await context.setGeolocation({ latitude: 30, longitude: 88, accuracy: 50 });
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/outside this map/)).toBeVisible();
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_success, fail) => fail?.({
      code: 1, message: 'Denied by the test', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
    });
  });
  await page.reload();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/Location access was declined/)).toBeVisible();
  await expect(page.getByRole('searchbox')).toBeVisible();
});

test('validates portable geography and renders a cold offline map after actual online preparation', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Cold flight-mode navigation is exercised in Chromium.');
  await page.goto('/community');
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: /Save area map/ }).click();
  await expect(page.getByText('Area map saved', { exact: true })).toBeVisible();
  await page.getByText('Map files', { exact: true }).click();
  const events = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download map file' }).click();
  const downloaded = await events;
  const bytes = await readFile((await downloaded.path())!);
  const modified = Buffer.from(bytes);
  modified[50] ^= 1;
  await page.getByLabel('Open map file').setInputFiles({ name: 'ghatal.json', mimeType: 'application/json', buffer: modified });
  await expect(page.getByRole('alert')).toContainText('Any saved map was preserved');
  await expect(page.getByText('Area map saved', { exact: true })).toBeVisible();
  await page.getByLabel('Open map file').setInputFiles({ name: 'ghatal.json', mimeType: 'application/json', buffer: bytes });
  await expect(page.getByRole('alert')).toBeHidden();
  await context.setOffline(true);
  const reopened = await context.newPage();
  await reopened.goto('/community#map');
  await expect(reopened.getByLabel('Interactive Ghatal map').locator('canvas')).toBeVisible();
  await expect(reopened.getByText('Area map saved', { exact: true })).toBeVisible();
  await reopened.getByRole('searchbox').fill('Daspur');
  await reopened.getByRole('button', { name: /Daspur.*Mapped locality/ }).click();
  await expect(reopened.getByRole('heading', { name: 'Daspur', exact: true })).toBeVisible();
  await context.setOffline(false);
});

test('captures the new community and geography states in actual browsers', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'Chromium screenshot and offline evidence.');
  const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
  await mkdir(evidence, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/planner');
  await expect(page.getByLabel('Interactive Ghatal map').locator('canvas')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/ghatal-planner-1440.png` });
  await page.getByText('Inspect mapped road connectivity', { exact: true }).click();
  await page.getByRole('button', { name: 'Calculate road distance' }).click();
  await expect(page.getByText(/km of mapped road/)).toBeVisible();
  await page.getByText(/km of mapped road/).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${evidence}/ghatal-road-distance.png` });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Dataset', { exact: true }).selectOption('2');
  await page.getByLabel('Scenario preset').selectOption('f1-stockout');
  await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/scenario-1280.png` });
  await page.getByRole('button', { name: 'Optimizer' }).click();
  await page.getByLabel('Dataset', { exact: true }).selectOption('3');
  await page.getByRole('button', { name: 'Run exact model' }).click();
  await expect(page.getByText('15,000 residents', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/optimization-1280.png` });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/community');
  await expect(page.locator('.community-preview-link > svg')).toBeVisible();
  await page.screenshot({ path: `${evidence}/community-tablet.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${evidence}/community-390.png` });
  await page.getByRole('link', { name: 'Facilities', exact: true }).click();
  await page.getByRole('searchbox').fill('ghatal sub');
  await page.getByRole('button', { name: /Ghatal Sub Divisional Hospital/ }).click();
  await expect(page.getByRole('heading', { name: 'Ghatal Sub Divisional Hospital' })).toBeVisible();
  await page.screenshot({ path: `${evidence}/facility-390.png` });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await page.getByRole('link', { name: 'হোম', exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/community-bengali-360.png` });
  await page.getByRole('link', { name: 'মানচিত্র', exact: true }).click();
  await page.getByRole('button', { name: /এলাকার মানচিত্র সংরক্ষণ করুন/ }).click();
  await expect(page.getByText('এলাকার মানচিত্র সংরক্ষিত', { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel('ঘাটালের মানচিত্র').locator('canvas')).toBeVisible();
  await page.screenshot({ path: `${evidence}/map-bengali-offline-360.png` });
  await page.getByRole('link', { name: 'সাহায্য', exact: true }).click();
  await expect(page.getByText('ব্রাউজারে ইন্টারনেট সংযোগ নেই', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/help-offline-360.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 320, height: 690 });
  await page.getByRole('checkbox', { name: 'বড় অক্ষর' }).check();
  await page.getByRole('link', { name: 'হোম', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.getByRole('link', { name: 'ডায়ালার খুলুন · ১১২' })).toBeInViewport();
  await page.screenshot({ path: `${evidence}/bengali-large-text-320.png` });
});
