import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { cpus, totalmem } from 'node:os';

test('E28 measures local interactions on representative production fixtures', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'One production performance sample set.');
  const samples: Record<string, number[]> = {};
  async function measure(operation: string, work: () => Promise<void>) {
    const start = performance.now();
    await work();
    const timings = samples[operation] ?? [];
    timings.push(performance.now() - start);
    samples[operation] = timings;
  }
  for (let i = 0; i < 5; i++) {
    await measure('planner navigation and initial map', async () => {
      await page.goto('/planner#coverage');
      await expect(page.getByRole('group', { name: 'Schematic road network' })).toBeVisible();
    });
    const inspector = page.getByRole('complementary', { name: 'Village inspector' });
    await measure('village selection and directed route draw', async () => {
      await page.getByRole('group', { name: 'Schematic road network' }).getByRole('button', { name: /Demo Village V02/ }).click();
      await expect(inspector).toContainText('Demo Village V02');
      const edge = page.locator('[data-route-edge] .active-route').first();
      expect(await edge.evaluate(node => (node as SVGPathElement).getTotalLength())).toBeGreaterThan(0);
    });
    await measure('coverage worker threshold recalculation', async () => {
      await page.getByRole('button', { name: '45 min', exact: true }).click();
      await expect(page.getByText('Antivenom layer · 45-minute planning limit')).toBeVisible();
      await expect(inspector).toContainText('Demo Village V02');
    });
    await page.getByLabel('Dataset', { exact: true }).selectOption('2');
    await page.getByRole('button', { name: 'Scenario lab' }).click();
    await measure('stockout simulation and comparison', async () => {
      await page.getByLabel('Scenario preset').selectOption('f1-stockout');
      await expect(page.getByText('5 → 2', { exact: true })).toBeVisible();
    });
    await page.getByLabel('Dataset', { exact: true }).selectOption('3');
    await page.getByRole('button', { name: 'Optimizer' }).click();
    await measure('exact five-village optimization', async () => {
      await page.getByRole('button', { name: 'Run exact model' }).click();
      await expect(page.getByRole('heading', { name: 'B + C', exact: true })).toBeVisible();
    });
    await page.goto('/offline');
    await measure('Atlas manifest/download/hash/semantic validation and save', async () => {
      await page.getByRole('button', { name: i === 0 ? 'Download demo pack' : 'Check and sync package' }).click();
      await expect(page.getByText('atlas-45 v1 verified and saved.')).toBeVisible();
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await measure('field mobile navigation and directory', async () => {
      await page.goto('/field');
      await expect(page.locator('[data-facility]')).toHaveCount(7);
    });
    await measure('Ghatal map and local search on a mobile viewport', async () => {
      await page.goto('/community#map');
      await expect(page.getByLabel('Interactive Ghatal map').locator('canvas')).toBeVisible();
      await page.getByRole('searchbox').fill('Daspur');
      await expect(page.getByRole('button', { name: /Daspur.*Mapped locality/ })).toBeVisible();
    });
    await page.setViewportSize({ width: 1280, height: 720 });
  }
  const results = Object.fromEntries(Object.entries(samples).map(([name, values]) => {
    const sorted = values.map(Math.round).sort((a, b) => a - b);
    return [name, { samples_ms: sorted, p50_ms: sorted[2], p95_ms: sorted[4] }];
  }));
  const artifact = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience/performance.json' : testInfo.outputPath('performance.json');
  await writeFile(artifact, JSON.stringify({ browser: page.context().browser()?.version(), node: process.version,
    cpu: cpus()[0]?.model, logicalCpus: cpus().length, totalMemoryGiB: Math.round(totalmem() / 1024 ** 3),
    method: 'Five local Playwright action-to-visible samples; includes driver and assertion overhead. First run per context starts cold.',
    results }, null, 2) + '\n');
});
