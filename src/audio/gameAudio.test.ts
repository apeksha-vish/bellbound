import { expect, it, vi } from 'vitest';
import { GameAudio, cueVolume } from './gameAudio';
import { defaultSettings } from '../app/data';

it('combines master and category volumes without exceeding unity', () => {
  expect(cueVolume(defaultSettings, 'menu')).toBe(0.56);
  expect(cueVolume(defaultSettings, 'footsteps')).toBe(0.64);
  expect(cueVolume({ ...defaultSettings, masterVolume: 0 }, 'alarm')).toBe(0);
});

it('does not treat an HTML fallback page as an audio asset', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = vi.fn(async () => new Response('', { status: 200, headers: { 'content-type': 'text/html' } }));
  try { expect((await new GameAudio(defaultSettings).probe()).size).toBe(0); }
  finally { globalThis.fetch = originalFetch; }
});
