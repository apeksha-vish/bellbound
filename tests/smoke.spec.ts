import { expect, test } from '@playwright/test';

test('engine scene loads, renders and resizes without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const canvas = page.getByRole('img', { name: 'Bellbound engine test scene' });
  await expect(page.getByRole('status')).toContainText('WASD');
  await expect(canvas).toBeVisible();
  const initial = await canvas.boundingBox();
  expect(initial?.width).toBeGreaterThan(500);
  await page.screenshot({ path: 'test-results/scene-desktop.png' });
  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(800);
  expect(errors).toEqual([]);
});
