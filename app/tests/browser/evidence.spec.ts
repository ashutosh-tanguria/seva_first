import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('captures actual desktop, mobile, and scenario evidence', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'One screenshot set is sufficient');
  const evidence = 'docs/evidence';
  await mkdir(evidence, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Schematic road network' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/planner-desktop.png` });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${evidence}/planner-mobile.png`, fullPage: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel('Dataset', { exact: true }).selectOption('2');
  await page.getByRole('navigation').getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Scenario preset').selectOption('f1-stockout');
  await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/stockout-scenario.png` });
});
