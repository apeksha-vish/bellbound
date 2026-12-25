import { z } from 'zod';
import { chapter01ProgressSchema, initialChapter01Progress } from '../game/chapters/chapter-01/progress';
import { playerWalkSpeed, playerWalkSpeedMax, playerWalkSpeedMin } from '../game/config';

export const characterIds = ['player', 'crush', 'otherGirl', 'bestFriend', 'crushLoveInterest'] as const;
export const defaultNames = { player: 'Aarav', crush: 'Ananya', otherGirl: 'Meera', bestFriend: 'Kabir', crushLoveInterest: 'Rohan' } as const;
const name = z.string().trim().min(1, 'Enter a name').max(32, 'Use 32 characters or fewer').refine(value => !/[\p{Cc}\p{Cf}<>]/u.test(value), 'Remove control or markup characters');
export const profileSchema = z.object({ player: name, crush: name, otherGirl: name, bestFriend: name, crushLoveInterest: name });
export type Profile = z.infer<typeof profileSchema>;
export const defaultProfile: Profile = { ...defaultNames };

export const chapters = [
  'An Ordinary Morning', 'The Unsent Letter', 'The Last Bell', 'Finding Her', 'Unexpected Courage',
  'The Final Stand', 'Overnight Hero', 'A Broken Heart', 'Someone Who Stayed', 'A New Beginning',
] as const;
export const mouseSensitivityMin = 0.000025;
export const mouseSensitivityMax = 0.0008;
export const mouseSensitivityDefault = 0.0002;
export function isChapterAvailable(chapter: number): boolean {
  void chapter;
  return false; // No story chapter is implemented; the sandbox is separate.
}

export const settingsSchema = z.object({
  masterVolume: z.number().min(0).max(100), musicVolume: z.number().min(0).max(100), effectsVolume: z.number().min(0).max(100),
  mouseSensitivity: z.number().min(mouseSensitivityMin).max(mouseSensitivityMax), fov: z.number().min(60).max(100),
  walkSpeed: z.number().min(playerWalkSpeedMin).max(playerWalkSpeedMax).default(playerWalkSpeed),
  graphicsQuality: z.enum(['low', 'high']), subtitles: z.boolean(), reducedMotion: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;
export const defaultSettings: Settings = { masterVolume: 80, musicVolume: 70, effectsVolume: 80, mouseSensitivity: mouseSensitivityDefault, fov: 75, walkSpeed: playerWalkSpeed, graphicsQuality: 'high', subtitles: true, reducedMotion: false };

export const saveSchema = z.object({
  version: z.literal(1), profile: profileSchema, currentChapter: z.number().int().min(1).max(10),
  checkpoint: z.string().max(80), completedChapters: z.array(z.number().int().min(1).max(10)),
  playtimeSeconds: z.number().int().nonnegative(), createdAt: z.string().datetime(), lastPlayedAt: z.string().datetime(),
  chapter01: chapter01ProgressSchema.optional(),
});
export type Save = z.infer<typeof saveSchema>;
export const SAVE_KEY = 'bellbound.save.v1';
export const SETTINGS_KEY = 'bellbound.settings.v1';

export function createSave(profile: Profile, now = new Date()): Save {
  return saveSchema.parse({ version: 1, profile: profileSchema.parse(profile), currentChapter: 1, checkpoint: 'chapter-01-M01', completedChapters: [], playtimeSeconds: 0, createdAt: now.toISOString(), lastPlayedAt: now.toISOString(), chapter01: initialChapter01Progress });
}
export function readSave(storage: Pick<Storage, 'getItem'>): Save | null {
  try { const raw = storage.getItem(SAVE_KEY); return raw ? saveSchema.safeParse(JSON.parse(raw)).data ?? null : null; } catch { return null; }
}
export function writeSave(storage: Pick<Storage, 'setItem'>, save: Save): void { storage.setItem(SAVE_KEY, JSON.stringify(saveSchema.parse(save))); }
export function readSettings(storage: Pick<Storage, 'getItem'>): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    const value: unknown = JSON.parse(raw);
    if (typeof value === 'object' && value !== null && 'mouseSensitivity' in value && typeof value.mouseSensitivity === 'number' && value.mouseSensitivity > mouseSensitivityMax && value.mouseSensitivity <= 0.02) {
      return settingsSchema.safeParse({ ...value, mouseSensitivity: mouseSensitivityDefault }).data ?? defaultSettings;
    }
    return settingsSchema.safeParse(value).data ?? defaultSettings;
  } catch { return defaultSettings; }
}
export function writeSettings(storage: Pick<Storage, 'setItem'>, settings: Settings): void { storage.setItem(SETTINGS_KEY, JSON.stringify(settingsSchema.parse(settings))); }
