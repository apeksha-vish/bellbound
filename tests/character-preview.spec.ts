import { expect, test } from '@playwright/test';

test('loads the supplied animated model and changes clips', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Credits' }).click();
  await page.getByRole('button', { name: 'Preview animated character' }).click();
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  await expect(page.getByRole('button', { name: 'Walk' })).toBeEnabled();
  await page.getByRole('button', { name: 'Walk' }).click();
  await expect(page.getByRole('status')).toContainText('Walk animation playing');
  await page.getByRole('button', { name: 'Clap' }).click();
  await expect(page.getByRole('status')).toContainText('Clapping animation playing');
  await page.screenshot({ path: 'test-results/character-preview.png', fullPage: true });
  await page.getByRole('button', { name: 'Credits' }).click();
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('loads a local GLB and restores the bundled model', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Credits' }).click();
  await page.getByRole('button', { name: 'Preview animated character' }).click();
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  await page.locator('#preview-model-file').setInputFiles('assets/incoming/characters/Male_Shirt.glb');
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  await expect(page.getByRole('button', { name: 'Walk' })).toBeVisible();
  await page.getByRole('button', { name: 'Bundled model' }).click();
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  expect(errors).toEqual([]);
});

test('browses GLB files in a selected folder and previews one on click', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Credits' }).click();
  await page.getByRole('button', { name: 'Preview animated character' }).click();
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  await page.locator('#preview-model-folder').setInputFiles('assets/incoming');
  const browser = page.getByRole('complementary', { name: 'Model folder browser' });
  await expect(browser).toContainText(/\d+ GLB files found/);
  await expect(browser.getByText('incoming')).toBeVisible();
  await expect(browser.getByText('characters')).toBeVisible();
  await browser.getByRole('button', { name: 'Male_Shirt.glb' }).click();
  await expect(page.getByRole('status')).toContainText('Model ready', { timeout: 20000 });
  await expect(page.getByRole('button', { name: 'Walk' })).toBeVisible();
  await page.screenshot({ path: 'test-results/character-folder-browser.png', fullPage: true });
  expect(errors).toEqual([]);
});
