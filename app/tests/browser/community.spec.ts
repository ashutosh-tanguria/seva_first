import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { installAtlas } from './helpers';

test('E13/E23–E26 manual mobile directory, Bengali card, offline printing and planning isolation', async ({ page, context, browserName }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await context.clearPermissions();
  await installAtlas(page);
  const external: string[] = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/') && !request.url().startsWith('blob:')) external.push(request.url());
  });
  const card = page.locator('.referral-card');
  const hash = async () => createHash('sha256').update((await card.locator('.card-record').allTextContents()).join('')).digest('hex');
  await page.goto('/field');
  await expect(page.getByText('Known or suspected snakebite? Seek urgent medical assessment now.')).toBeInViewport();
  await page.getByRole('searchbox', { name: 'Find your demonstration village' }).fill('V01');
  await page.getByRole('button', { name: /Demo Village V01/ }).click();
  await page.locator('[data-facility=F1] summary').click();
  await expect(page.locator('[data-facility=F1]')).toContainText('Recorded available');
  await page.getByRole('button', { name: 'Print village card' }).click();
  await expect(card).toHaveCount(2);
  const original = await hash();

  await page.goto('/planner#coverage');
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByLabel('Scenario preset').selectOption({ index: 1 });
  await expect(page.getByText('Hypothetical scenario', { exact: true })).toBeVisible();
  await page.goto('/field');
  await page.getByRole('button', { name: 'Print village card' }).click();
  expect(await hash()).toBe(original);

  if (browserName === 'chromium') {
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText('Saved offline directory')).toBeVisible();
    await expect(page.getByText('Browser reports offline', { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await expect(page.getByRole('heading', { name: 'গ্রামের স্বাস্থ্যসেবা তথ্য' })).toBeVisible();
  await expect(page.locator('#directory').getByText('নমুনা গ্রাম V01', { exact: true })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'প্রদর্শনীর গ্রাম খুঁজুন' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'গ্রামের কার্ড ছাপুন' }).click();
  await expect(card.locator('[lang=bn]').first()).toBeVisible();
  await expect(page.locator('.card-watermark')).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  if (browserName === 'chromium') {
    const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
    await mkdir(evidence, { recursive: true });
    await page.pdf({ path: `${evidence}/village-card-a4.pdf`, preferCSSPageSize: true });
    await page.getByLabel('কাগজের মাপ').selectOption('A5');
    await expect(page.locator('.card-watermark')).toHaveCount(4);
    await page.pdf({ path: `${evidence}/village-card-a5.pdf`, preferCSSPageSize: true });
    await page.getByRole('button', { name: 'সংক্ষিপ্ত কার্ড' }).click();
    await expect(page.locator('.card-watermark')).toHaveCount(1);
    const compactPdf = await page.pdf({ path: `${evidence}/village-card-quick-a5.pdf`, preferCSSPageSize: true });
    expect(compactPdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    await context.setOffline(false);
  }
  expect(external).toEqual([]);
});

test('E12 verifies and publishes a local capability revision, leaving unapproved drafts private', async ({ page, context }) => {
  await installAtlas(page);
  await page.goto('/planner#coverage');
  await page.getByRole('button', { name: 'Facilities', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search facility records' }).fill('F1');
  await page.getByRole('region', { name: 'Search facilities' }).getByRole('button', { name: /Demo Hospital F1/ }).click();
  const editor = page.getByRole('region', { name: 'Demo verification editor' });
  await editor.getByLabel('Recorded status').selectOption('conflicting');
  await editor.getByRole('button', { name: 'Validate and save draft' }).click();
  await expect(editor.getByText('Draft validated and saved.')).toBeVisible();

  const community = await context.newPage();
  await community.goto('/field');
  const f1 = community.locator('[data-facility=F1]');
  await f1.locator('summary').click();
  await expect(f1.locator('dl div').filter({ hasText: 'Antivenom' })).toContainText('Recorded available');
  await editor.getByRole('button', { name: 'Approve demo review' }).click();
  await editor.getByRole('button', { name: 'Publish local snapshot' }).click();
  await expect(page.getByText(/Snapshot atlas-45 · v2/)).toBeVisible();
  await expect(community.getByText(/atlas-45 · v2 · Locally published demo record/)).toBeVisible();
  await expect(f1.locator('dl div').filter({ hasText: 'Antivenom' })).toContainText('Conflicting');
  await page.goto('/offline');
  await page.getByRole('button', { name: 'Use publisher package' }).click();
  await expect(page.getByText('atlas-45 · v1 · Publisher snapshot')).toBeVisible();
  await expect(f1.locator('dl div').filter({ hasText: 'Antivenom' })).toContainText('Recorded available');
});

test('supports Hindi community mode, readiness status guide, and inline field observation draft', async ({ page }, testInfo) => {
  const evidence = process.env.ATLAS_EVIDENCE === '1' ? 'docs/evidence/experience' : testInfo.outputPath();
  await page.setViewportSize({ width: 430, height: 932 });
  await installAtlas(page);
  await page.goto('/community');
  await expect(page.getByRole('region', { name: 'What readiness status means' })).toBeVisible();
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('heading', { name: 'स्थानीय स्वास्थ्य जानकारी' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'तैयारी स्थिति का क्या अर्थ है' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(430);
  if (process.env.ATLAS_EVIDENCE === '1') {
    await mkdir(evidence, { recursive: true });
    await page.screenshot({ path: `${evidence}/community-hindi-430.png` });
  }

  await page.getByRole('button', { name: 'English' }).click();
  await page.goto('/field');
  await expect(page.getByText(/Read-only publisher snapshot/)).toBeVisible();
  await page.locator('[data-facility=F1] summary').click();
  await page.locator('[data-facility=F1]').getByRole('button', { name: /Record field verification/ }).click();
  const editor = page.getByRole('region', { name: 'Demo verification editor' });
  await editor.getByLabel('Recorded status').selectOption('unavailable');
  await editor.getByLabel('Field observation note').fill('Demo cold-chain check');
  await editor.getByRole('button', { name: 'Validate and save draft' }).click();
  await expect(editor.getByText(/Demo cold-chain check/)).toBeVisible();
  await editor.getByRole('button', { name: 'Approve demo review' }).click();
  await editor.getByRole('button', { name: 'Publish local snapshot' }).click();
  await expect(page.getByText(/Local revision active in this browser only/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Export local field log/ })).toBeVisible();
  if (process.env.ATLAS_EVIDENCE === '1') {
    await page.screenshot({ path: `${evidence}/field-verification-430.png` });
  }
});
