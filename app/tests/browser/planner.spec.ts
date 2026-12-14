import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('switches independent fixtures, computes graph paths and filters coverage', async ({ page }) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/') && !request.url().startsWith('blob:')) external.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByText('Synthetic demonstration', { exact: true })).toBeVisible();
  const map = page.getByRole('group', { name: 'Schematic road network' });
  await expect(map).toBeVisible();
  await expect(page.getByLabel('Coverage indicators')).toContainText('1,46,946');
  await expect(map.locator('[data-route-edge]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(map).toHaveClass(/zoomed/);
  await page.getByRole('button', { name: '45 min', exact: true }).click();
  await expect(map).toHaveClass(/zoomed/);
  await page.getByRole('button', { name: 'Reset map view' }).click();
  await expect(map).not.toHaveClass(/zoomed/);
  await page.getByLabel('Village markers').selectOption('uncertain_within');
  await expect(map.locator('[data-marker=village]:not([aria-pressed=true]):not(.uncertain_within)')).toHaveCount(0);
  await page.getByLabel('Dataset', { exact: true }).selectOption({ label: 'Hero / routing' });
  await expect(page.getByText(/Snapshot hero-routing · v1/)).toBeVisible();
  const inspector = page.getByRole('complementary', { name: 'Village inspector' });
  await expect(inspector).toContainText('35 min');
  await expect(inspector).toContainText('15 min');
  await inspector.getByRole('button', { name: /Hospital A/ }).click();
  await expect(map.locator('[data-route-edge]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ventilation', exact: true }).click();
  await expect(inspector).toContainText('65 min');
  await page.getByLabel('Custom limit in minutes').fill('65');
  await page.getByRole('button', { name: 'Apply custom threshold' }).click();
  await expect(inspector.getByText('Confirmed within limit', { exact: true })).toBeVisible();
  await map.getByRole('button', { name: /Demo Hospital C/ }).click();
  const facility = page.getByRole('complementary', { name: 'Facility inspector' });
  await expect(facility.getByText('Stale', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('recomputes stockouts and bridge failures while keeping published records unchanged', async ({ page }) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation');
  await page.getByLabel('Dataset', { exact: true }).selectOption('2');
  await navigation.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Scenario preset').selectOption('f1-stockout');
  await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
  const inspector = page.getByRole('complementary', { name: 'Village inspector' });
  await expect(inspector).toContainText('40 min');
  await expect(page.getByText('Hypothetical scenario', { exact: true })).toBeVisible();

  await navigation.getByRole('button', { name: 'Facilities' }).click();
  await page.getByRole('searchbox', { name: 'Search facility records' }).fill('F1');
  await page.getByRole('region', { name: 'Search facilities' }).getByRole('button', { name: /Hospital F1/ }).click();
  await expect(page.getByRole('complementary', { name: 'Facility inspector' }).locator('dl > div').filter({ hasText: 'Antivenom' })).toContainText('Recorded available');

  await navigation.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByRole('region', { name: 'Scenario controls' }).getByRole('button', { name: 'Reset baseline' }).click();
  await expect(page.getByText('5 → 5', { exact: true })).toBeVisible();
  await page.getByLabel('Dataset', { exact: true }).selectOption('1');
  await page.getByLabel('Scenario preset').selectOption('bridge-closed');
  await expect(page.locator('[data-closed-edge]')).toHaveCount(1);
  await expect(inspector.getByText('No reachable confirmed facility for this layer.')).toBeVisible();
  await page.getByLabel('Disruption', { exact: true }).selectOption('facility');
  await page.getByLabel('Target', { exact: true }).selectOption('A');
  await page.getByRole('button', { name: 'Add disruption' }).click();
  await expect(page.getByText('A facility closed', { exact: true })).toBeVisible();
  await expect(inspector.getByText('No reachable confirmed facility for this layer.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove A facility closed' }).click();
  await expect(page.getByText('A facility closed', { exact: true })).toBeHidden();
});

test('runs nominal and robust optimization and exports a labelled planning report', async ({ page }) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation');
  await page.getByLabel('Dataset', { exact: true }).selectOption('3');
  await navigation.getByRole('button', { name: 'Optimizer' }).click();
  const optimizer = page.getByRole('region', { name: 'Resource optimizer' });
  await optimizer.getByRole('button', { name: 'Run exact model' }).click();
  await expect(optimizer.getByRole('heading', { name: 'B + C' })).toBeVisible();
  await expect(optimizer.getByText('15,000 residents', { exact: true })).toBeVisible();
  await optimizer.getByRole('checkbox', { name: 'Robust across all fixture scenarios' }).check();
  await optimizer.getByRole('button', { name: 'Run exact model' }).click();
  await expect(optimizer.getByRole('heading', { name: 'A + C' })).toBeVisible();
  await expect(optimizer.getByText('10,000 residents', { exact: true })).toBeVisible();
  await optimizer.getByRole('button', { name: 'Show upgrades on map' }).click();
  await expect(page.getByText('Hypothetical scenario', { exact: true })).toBeVisible();
  await navigation.getByRole('button', { name: 'Reports' }).click();
  const report = page.getByRole('region', { name: 'Coverage sensitivity' });
  const download = page.waitForEvent('download');
  await report.getByRole('button', { name: 'Planning JSON' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^synthetic-optimization-five-v1-/);
  const parsed = JSON.parse(await readFile((await file.path())!, 'utf8'));
  expect(parsed).toMatchObject({ mode: 'synthetic', dataset_version: 1, current: { selected_candidates: ['A', 'C'], confirmed_population: 10000 } });
  await page.getByRole('button', { name: 'Reset baseline' }).click();
  await expect(page.getByLabel('Coverage indicators')).toContainText('0%');
});

test('390 px planner has no horizontal overflow and supports keyboard list selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Schematic road network' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search village records' }).fill('V10');
  const row = page.getByRole('button', { name: /Demo Village V10/ });
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('complementary', { name: 'Village inspector' })).toContainText('Demo Village V10');
  await expect(page.getByText('Synthetic demonstration', { exact: true })).toBeVisible();
});

test('E10/E27 prints the staged report and exports the published and scenario facility states', async ({ page }) => {
  await page.goto('/planner#coverage');
  await page.getByLabel('Dataset', { exact: true }).selectOption('2');
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Scenario preset').selectOption('f1-stockout');
  await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  const report = page.getByRole('region', { name: 'Coverage sensitivity' });
  await expect(report).toContainText('F1 Stockout');
  await expect(report).toContainText('SHA-256');
  const downloading = page.waitForEvent('download');
  await report.getByRole('button', { name: 'Facility CSV' }).click();
  const file = await downloading;
  const csv = await readFile((await file.path())!, 'utf8');
  expect(csv).toContain('"sha256","provenance","scenario"');
  expect(csv).toMatch(/"synthetic".*"f1-stockout".*"F1","Demo Hospital F1","antivenom","available","available","unavailable"/);
  await page.evaluate(() => {
    window.print = () => document.body.setAttribute('data-printed', 'yes');
  });
  await report.getByRole('button', { name: 'Print report' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes');
  await page.emulateMedia({ media: 'print' });
  await expect(report).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Planning workspace' })).toBeHidden();
});
