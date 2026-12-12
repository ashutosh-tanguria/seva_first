import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('captures actual desktop, mobile, and scenario evidence', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'One screenshot set is sufficient');
  const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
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

test('captures route, registry, optimizer, and published mobile screenshots', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'One screenshot set is sufficient');
  const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
  await mkdir(evidence, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/planner#coverage');
  await page.getByLabel('Dataset', { exact: true }).selectOption('1');
  await expect(page.getByRole('complementary', { name: 'Village inspector' })).toContainText('35 min');
  await page.screenshot({ path: `${evidence}/hero-route.png` });
  await page.getByRole('button', { name: 'Ventilation', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Village inspector' })).toContainText('65 min');
  await page.screenshot({ path: `${evidence}/advanced-route.png` });
  await page.getByRole('group', { name: 'Schematic road network' }).getByRole('button', { name: /Demo Hospital C/ }).click();
  await expect(page.getByRole('complementary', { name: 'Facility inspector' })).toContainText('Stale');
  await page.screenshot({ path: `${evidence}/facility-inspector.png` });
  await page.getByRole('group', { name: 'Schematic road network' }).getByRole('button', { name: /Demo Village V01/ }).click();
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Scenario preset').selectOption('bridge-closed');
  await expect(page.locator('[data-closed-edge]')).toHaveCount(1);
  await page.screenshot({ path: `${evidence}/shared-bridge.png` });

  await page.getByLabel('Dataset', { exact: true }).selectOption('3');
  await page.getByRole('button', { name: 'Optimizer' }).click();
  await page.getByRole('button', { name: 'Run exact model' }).click();
  await expect(page.getByRole('region', { name: 'Resource optimizer' }).getByText('15,000 residents')).toBeVisible();
  await page.screenshot({ path: `${evidence}/optimizer.png` });
  await page.goto('/offline');
  await page.getByRole('button', { name: 'Download demo pack' }).click();
  await expect(page.getByText('Offline package ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Backend reachable', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/network-reachable.png` });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/field');
  await page.getByRole('searchbox', { name: 'Find your demonstration village' }).fill('V01');
  await page.getByRole('button', { name: /Demo Village V01/ }).click();
  await page.screenshot({ path: `${evidence}/community-mobile.png` });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await expect(page.getByText('ব্রাউজারে ইন্টারনেট সংযোগ নেই')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/community-bengali-offline.png`, fullPage: true });
});
