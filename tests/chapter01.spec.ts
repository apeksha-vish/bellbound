import { expect, test, type Page } from '@playwright/test';

const base = {
  version: 1,
  profile: { player: 'Tara', crush: 'Nisha', otherGirl: 'Meera', bestFriend: 'Kabir', crushLoveInterest: 'Rohan' },
  currentChapter: 1,
  checkpoint: 'chapter-01-M05',
  completedChapters: [],
  playtimeSeconds: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastPlayedAt: '2026-01-01T00:00:00.000Z',
};
const chapter = {
  mission: 'M05', environment: 'school', alarmOff: true, bagCollected: true, uniformReady: true,
  parentSpoken: true, parentChoice: 'packed',
};
async function loadCheckpoint(page: Page, overrides: Record<string, unknown>, path = '/') {
  await page.goto(path);
  await page.evaluate(({ save, progress }) => {
    localStorage.setItem('bellbound.save.v1', JSON.stringify({ ...save, checkpoint: 'chapter-01-' + progress.mission, chapter01: progress }));
  }, { save: base, progress: { ...chapter, ...overrides } });
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.locator('.chapter-hud small')).toContainText('WASD');
}

test('school courtyard renders and friend conversation starts', async ({ page }) => {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  await loadCheckpoint(page, {});
  await expect(page.locator('canvas')).toBeVisible();
  await page.screenshot({ path: 'test-results/chapter01-courtyard.png' });
  await page.locator('canvas').click({ position: { x: 600, y: 500 } });
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS');
  await page.keyboard.down('w');
  try { await expect(page.getByText(/Talk to your best friend/)).toBeVisible({ timeout: 7000 }); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('e');
  await expect(page.getByLabel('An old joke')).toBeVisible();
  await expect(page.getByText(/Kabir/).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/chapter01-friend-dialogue.png' });
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Talk to your crush near the classroom.')).toBeVisible();
  expect(errors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('classroom quiz survives refresh and records each answer', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M07', teacherSpoken: true, seated: true, quizAnswers: [] });
  await expect(page.getByLabel('Classroom quiz')).toBeVisible();
  await page.screenshot({ path: 'test-results/chapter01-classroom.png' });
  await page.getByRole('button', { name: 'The water cycle' }).click();
  await expect(page.getByText(/Correct/)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.getByText('Which fraction is one half?')).toBeVisible();
  await page.getByRole('button', { name: '2/4' }).click();
  await page.getByRole('button', { name: 'Next question' }).click();
  await page.getByRole('button', { name: 'Offer help' }).click();
  await page.getByRole('button', { name: 'Finish class' }).click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01.quizAnswers);
  expect(stored).toEqual([0, 1, 2]);
  await expect(page.locator('.interaction-prompt')).toContainText('Stand up after class');
  await page.keyboard.press('e');
  await expect(page.getByText('Talk to the girl waiting outside class.')).toBeVisible();
});

test('final conversation completes chapter and persists completion', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await loadCheckpoint(page, { mission: 'M10', canteenVisited: true });
  await expect(page.getByText(/Tell your friend your decision/)).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.getByLabel('A secret decision')).toBeVisible();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.screenshot({ path: 'test-results/chapter01-final-dialogue.png' });
  await page.getByRole('button', { name: 'I will write the letter tonight.' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter 01 Complete' })).toBeVisible();
  await expect(page.getByLabel('Chapter complete')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: 'test-results/chapter01-complete.png' });
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}'));
  expect(stored.chapter01.mission).toBe('COMPLETE');
  expect(stored.completedChapters).toContain(1);
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter 01 Complete' })).toBeVisible();
  expect(errors).toEqual([]);
});




test('pointer lock, movement, escape and the school gate collision work', async ({ page }) => {
  await loadCheckpoint(page, {}, '/?debug');
  const canvas = page.locator('canvas');
  await expect.poll(() => canvas.getAttribute('data-ready')).toBe('true');
  const initial = (await canvas.getAttribute('data-camera'))!.split(',').map(Number);
  expect(Number(await canvas.getAttribute('data-meshes'))).toBeGreaterThan(100);
  await canvas.click({ position: { x: 600, y: 500 } });
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS');
  await page.keyboard.down('w');
  try { await expect(page.getByText(/Talk to your best friend/)).toBeVisible({ timeout: 7000 }); }
  finally { await page.keyboard.up('w'); }
  await expect.poll(async () => Number((await canvas.getAttribute('data-camera'))!.split(',')[2])).toBeGreaterThan(initial[2] + 1);
  const moved = (await canvas.getAttribute('data-camera'))!.split(',').map(Number);
  expect(moved[1]).toBeGreaterThan(1.3);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull();
  await page.getByRole('button', { name: 'Resume' }).click();
  await canvas.click({ position: { x: 600, y: 500 } });
  await page.keyboard.down('s');
  try {
    await expect.poll(async () => Number((await canvas.getAttribute('data-camera'))!.split(',')[2]), { timeout: 10000 }).toBeLessThan(-12.2);
    const wall = Number((await canvas.getAttribute('data-camera'))!.split(',')[2]);
    await page.waitForTimeout(650);
    const stopped = Number((await canvas.getAttribute('data-camera'))!.split(',')[2]);
    expect(Math.abs(stopped - wall)).toBeLessThan(0.2);
    expect(stopped).toBeGreaterThan(-13.2);
  } finally { await page.keyboard.up('s'); }
});



async function approach(page: Page, label: string) {
  const prompt = page.locator('.interaction-prompt');
  await page.locator('canvas').click({ position: { x: 600, y: 500 } });
  if (!(await prompt.count()) || !(await prompt.textContent())?.includes(label)) {
    await page.keyboard.down('w');
    try { await expect(prompt).toContainText(label, { timeout: 7000 }); }
    finally { await page.keyboard.up('w'); }
  }
}

test('parent response advances to the school departure checkpoint', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M03', environment: 'home', parentSpoken: false, parentChoice: null });
  await approach(page, 'Talk to parent');
  await page.keyboard.press('e');
  await expect(page.getByLabel('Before the first bell')).toBeVisible();
  expect(await page.getByText(/Tara/).count()).toBeGreaterThan(0);
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Everything is ready. I promise.' }).click();
  await expect(page.getByText('Leave home and head to school.')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M04', parentChoice: 'packed', environment: 'home' });
});

test('crush and second girl choices persist at their mission checkpoints', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M06' });
  await approach(page, 'Talk to your crush');
  await page.keyboard.press('e');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'I would like that. Really.' }).click();
  await expect(page.getByText('Talk to your class teacher.')).toBeVisible();
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M07', crushChoice: 'honest' });
  await loadCheckpoint(page, { mission: 'M08' });
  await approach(page, 'Talk outside class');
  await page.keyboard.press('e');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Thanks. That was thoughtful of you.' }).click();
  await expect(page.getByText('Visit the canteen, then meet your friend.')).toBeVisible();
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M09', otherChoice: 'kind' });
});

test('canteen visit and lunch conversation unlock the final decision', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M09' });
  await expect(page.locator('.interaction-prompt')).toContainText('Get lunch at the canteen');
  await page.keyboard.press('e');
  await expect(page.getByLabel('Lunch break')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Meet your friend after lunch. You can explore first.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.locator('.interaction-prompt')).toContainText('Meet your friend');
  await page.keyboard.press('e');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Tell your friend what you have decided.')).toBeVisible();
});




test('leaving home plays the school arrival and restores the school checkpoint', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M04', environment: 'home' }, '/?debug');
  const canvas = page.locator('canvas');
  await canvas.click({ position: { x: 600, y: 500 } });
  await page.keyboard.down('d');
  try { await expect.poll(async () => Number((await canvas.getAttribute('data-camera'))!.split(',')[0]), { intervals: [50], timeout: 7000 }).toBeGreaterThan(1.45); }
  finally { await page.keyboard.up('d'); }
  await page.keyboard.down('w');
  try { await expect(page.locator('.interaction-prompt')).toContainText('Leave for school', { timeout: 8000 }); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('e');
  await expect(page.getByRole('heading', { name: 'Another School Day' })).toBeVisible();
  await expect(page.getByLabel('School arrival')).toHaveCSS('opacity', '1');
  await expect.poll(async () => Number(await canvas.getAttribute('data-meshes'))).toBeGreaterThan(100);
  await page.screenshot({ path: 'test-results/chapter01-arrival.png' });
  await page.getByRole('button', { name: 'Enter school' }).click();
  await expect(page.getByText('Find your best friend in the courtyard.')).toBeVisible();
  await expect.poll(() => canvas.getAttribute('data-ready')).toBe('true');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M05', environment: 'school' });
});




test('New Story reaches the parent checkpoint through the bedroom interactions', async ({ page }) => {
  await page.goto('/?debug');
  await page.getByRole('button', { name: 'New Story' }).click();
  await page.getByLabel('Your name').fill('Tara');
  await page.getByRole('button', { name: 'Begin Story' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  const canvas = page.locator('canvas');
  await expect(page.locator('.interaction-prompt')).toContainText('Turn off alarm');
  await page.keyboard.press('e');
  await expect(page.locator('.interaction-prompt')).toContainText('Pick up schoolbag');
  await page.keyboard.press('e');
  await expect(page.getByText('Get your uniform ready.')).toBeVisible();
  await canvas.click({ position: { x: 600, y: 500 } });
  await page.keyboard.down('w');
  try { await expect.poll(async () => Number((await canvas.getAttribute('data-camera'))!.split(',')[2]), { intervals: [50], timeout: 7000 }).toBeGreaterThan(-0.8); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.down('d');
  try { await expect(page.locator('.interaction-prompt')).toContainText('Get ready for school', { timeout: 8000 }); }
  finally { await page.keyboard.up('d'); }
  await page.keyboard.press('e');
  await expect(page.getByText('Leave the bedroom.')).toBeVisible();
  for (let i = 0; i < 14; i++) {
    const x = Number((await canvas.getAttribute('data-camera'))!.split(',')[0]);
    if (x < 1.5) break;
    await page.keyboard.down('a');
    await page.waitForTimeout(90);
    await page.keyboard.up('a');
    await page.waitForTimeout(300);
  }
  expect(Number((await canvas.getAttribute('data-camera'))!.split(',')[0])).toBeLessThan(1.5);
  await page.keyboard.down('w');
  try { await expect(page.locator('.interaction-prompt')).toContainText('Leave bedroom', { timeout: 8000 }); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('e');
  await expect(page.getByText('Talk with your parent before leaving.')).toBeVisible();
  await approach(page, 'Talk to parent');
  await page.keyboard.press('e');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Almost. One more minute.' }).click();
  await expect(page.getByText('Leave home and head to school.')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M04', bagCollected: true, uniformReady: true, parentChoice: 'almost' });
});





test('teacher conversation and desk interaction start first period', async ({ page }) => {
  await loadCheckpoint(page, { mission: 'M07', teacherSpoken: false, seated: false });
  await approach(page, 'Speak to the teacher');
  await page.keyboard.press('e');
  await expect(page.getByLabel('First period')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Sit at your desk.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Enter Chapter 01' }).click();
  await expect(page.locator('.interaction-prompt')).toContainText('Sit at your desk');
  await page.keyboard.press('e');
  await expect(page.getByLabel('Classroom quiz')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bellbound.save.v1') ?? '{}').chapter01);
  expect(stored).toMatchObject({ mission: 'M07', teacherSpoken: true, seated: true });
});
