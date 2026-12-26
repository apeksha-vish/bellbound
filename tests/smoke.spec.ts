import { expect, test } from '@playwright/test';

test('menu, setup, and sandbox load without runtime errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'BELLBOUND' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Music unavailable' })).toBeDisabled();
  await expect(page.locator('.menu-content')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: 'test-results/menu-desktop.png' });
  await page.getByRole('button', { name: 'New Story' }).click();
  await expect(page.getByLabel('Your name')).toHaveValue('Aarav');
  await page.getByRole('button', { name: 'Begin Story' }).click();
  await expect(page.getByRole('heading', { name: 'An Ordinary Morning' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  const canvas = page.locator('canvas[aria-label="Bellbound Chapter 01 scene"]');
  await expect(page.getByRole('status')).toContainText('WASD');
  await expect(canvas).toBeVisible();
  const initial = await canvas.boundingBox();
  expect(initial?.width).toBeGreaterThan(500);
  await page.screenshot({ path: 'test-results/scene-desktop.png' });
  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(800);
  expect(errors).toEqual([]);
});

test('names and continue persist after refresh', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New Story' }).click();
  await page.getByLabel('Your name').fill('आरव');
  await page.getByRole('button', { name: 'Begin Story' }).click();
  await page.reload();
  await expect(page.getByText('Welcome back, आरव.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'An Ordinary Morning' })).toBeVisible();
});

test('settings persist and future chapters remain locked', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByLabel('Mouse sensitivity')).toHaveAttribute('min', '0.000025');
  await expect(page.getByLabel('Mouse sensitivity')).toHaveValue('0.0002');
  await expect(page.getByLabel('Walking speed')).toHaveValue('0.3');
  await page.getByLabel('Reduced motion').check();
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByLabel('Reduced motion')).toBeChecked();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Chapter Selection' }).click();
  await expect(page.locator('.chapter-list li')).toHaveCount(10);
  await expect(page.locator('.chapter-list li').first()).toContainText('Available');
  await expect(page.locator('.chapter-list li').nth(1)).toContainText('Coming soon');
  await page.locator('.chapter-entry').click();
  await expect(page.getByRole('heading', { name: 'Make this story yours.' })).toBeVisible();
});

test('pause returns to menu and enables continue', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New Story' }).click();
  await page.getByRole('button', { name: 'Begin Story' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Return to Main Menu' }).click();
  await expect(page.getByRole('heading', { name: 'BELLBOUND' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('alarm interaction advances and restores the first checkpoint', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New Story' }).click();
  await page.getByRole('button', { name: 'Begin Story' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.getByText(/Turn off alarm/)).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.getByText('Pick up your schoolbag.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.getByText('Pick up your schoolbag.')).toBeVisible();
});
