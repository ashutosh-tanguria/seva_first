import { expect, type Page } from '@playwright/test';

export async function installAtlas(page: Page) {
  await page.goto('/offline');
  await expect(page.getByRole('status').filter({ hasText: 'Backend reachable' })).toBeVisible();
  await page.getByRole('button', { name: 'Download demo pack' }).click();
  await expect(page.getByText('Offline package ready', { exact: true })).toBeVisible();
}
