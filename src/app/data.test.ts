import { describe, expect, it } from 'vitest';
import { chapters, createSave, defaultProfile, defaultSettings, isChapterAvailable, mouseSensitivityDefault, mouseSensitivityMax, mouseSensitivityMin, profileSchema, readSave, readSettings, SAVE_KEY, SETTINGS_KEY, writeSave, writeSettings } from './data';

function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } };
}

describe('character profiles', () => {
  it('provides five stable default roles and accepts Unicode names', () => {
    expect(defaultProfile).toEqual({ player: 'Aarav', crush: 'Ananya', otherGirl: 'Meera', bestFriend: 'Kabir', crushLoveInterest: 'Rohan' });
    expect(profileSchema.parse({ ...defaultProfile, player: '  आरव  ' }).player).toBe('आरव');
  });
  it('rejects empty, markup and overly long names', () => {
    for (const player of [' ', '<b>', 'x'.repeat(33)]) expect(profileSchema.safeParse({ ...defaultProfile, player }).success).toBe(false);
  });
});

describe('local persistence', () => {
  it('round-trips a versioned save', () => {
    const storage = memoryStorage();
    const save = createSave(defaultProfile, new Date('2026-01-01T00:00:00.000Z'));
    writeSave(storage, save);
    expect(readSave(storage)).toEqual(save);
  });
  it('rejects corrupted and unsupported saves', () => {
    const storage = memoryStorage();
    storage.setItem(SAVE_KEY, '{broken');
    expect(readSave(storage)).toBeNull();
    storage.setItem(SAVE_KEY, JSON.stringify({ ...createSave(defaultProfile), version: 2 }));
    expect(readSave(storage)).toBeNull();
  });
  it('round-trips settings and recovers from invalid values', () => {
    const storage = memoryStorage();
    writeSettings(storage, { ...defaultSettings, fov: 90 });
    expect(readSettings(storage).fov).toBe(90);
    storage.setItem(SETTINGS_KEY, '{broken');
    expect(readSettings(storage)).toEqual(defaultSettings);
  });
  it('migrates older, overly fast sensitivity without losing other settings', () => {
    const storage = memoryStorage();
    storage.setItem(SETTINGS_KEY, JSON.stringify({ ...defaultSettings, mouseSensitivity: 0.004, fov: 90 }));
    expect(readSettings(storage)).toMatchObject({ mouseSensitivity: mouseSensitivityDefault, fov: 90 });
    expect(mouseSensitivityMin).toBeLessThan(mouseSensitivityDefault);
    expect(mouseSensitivityDefault).toBeLessThan(mouseSensitivityMax);
  });
  it('adds a comfortable walking speed to older saved settings', () => {
    const storage = memoryStorage();
    const olderSettings: Partial<typeof defaultSettings> = { ...defaultSettings };
    delete olderSettings.walkSpeed;
    storage.setItem(SETTINGS_KEY, JSON.stringify(olderSettings));
    expect(readSettings(storage).walkSpeed).toBe(0.3);
  });
});

it('makes Chapter 01 available while later chapters remain locked', () => {
  expect(chapters).toHaveLength(10);
  expect(isChapterAvailable(1)).toBe(true);
  expect(chapters.slice(1).every((_, index) => !isChapterAvailable(index + 2))).toBe(true);
});
