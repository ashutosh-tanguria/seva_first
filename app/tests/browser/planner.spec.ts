import { expect, test } from '@playwright/test';

test('loads the synthetic map and switches independent datasets', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByText(/Synthetic demonstration/)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Schematic road network' })).toBeVisible();
  await page.getByLabel('Dataset').selectOption({ label: 'Hero / routing' });
  await expect(page.getByText(/hero-routing ·/)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Evaluated 1 villages');
  expect(errors).toEqual([]);
});
