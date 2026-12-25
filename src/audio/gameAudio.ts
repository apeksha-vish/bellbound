import type { Settings } from '../app/data';

export const audioPaths = {
  menu: '/assets/shared/audio/menu-theme.mp3',
  alarm: '/assets/shared/audio/alarm.wav',
  footsteps: '/assets/shared/audio/footsteps.wav',
  morning: '/assets/shared/audio/morning.wav',
} as const;
export type AudioCue = keyof typeof audioPaths;

export function cueVolume(settings: Settings, cue: AudioCue): number {
  const category = cue === 'menu' ? settings.musicVolume : settings.effectsVolume;
  return settings.masterVolume * category / 10_000;
}

export class GameAudio {
  private nodes = new Map<AudioCue, HTMLAudioElement>();
  private available = new Set<AudioCue>();
  private settings: Settings;

  constructor(settings: Settings) { this.settings = settings; }

  async probe(): Promise<Set<AudioCue>> {
    const results = await Promise.all((Object.entries(audioPaths) as [AudioCue, string][]).map(async ([cue, path]) => {
      try {
        const response = await fetch(path, { method: 'HEAD' });
        return [cue, response.ok && (response.headers.get('content-type')?.startsWith('audio/') ?? false)] as const;
      } catch { return [cue, false] as const; }
    }));
    this.available = new Set(results.filter(([, ok]) => ok).map(([cue]) => cue));
    return new Set(this.available);
  }

  has(cue: AudioCue): boolean { return this.available.has(cue); }
  setSettings(settings: Settings): void {
    this.settings = settings;
    for (const [cue, node] of this.nodes) node.volume = cueVolume(settings, cue);
  }
  play(cue: AudioCue): void {
    if (!this.available.has(cue)) return;
    let node = this.nodes.get(cue);
    if (!node) {
      node = new Audio(audioPaths[cue]);
      node.loop = cue !== 'alarm';
      node.preload = 'auto';
      this.nodes.set(cue, node);
    }
    node.volume = cueVolume(this.settings, cue);
    void node.play().catch(() => { /* Browser playback needs a user gesture. */ });
  }
  stop(cue: AudioCue): void { this.nodes.get(cue)?.pause(); }
  stopAll(): void { for (const node of this.nodes.values()) node.pause(); }
  dispose(): void { this.stopAll(); this.nodes.clear(); }
}
