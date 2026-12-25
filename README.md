# Bellbound

Bellbound is a browser-first, single-player cinematic game in development. The current scene is an engine test, not a chapter.

The startup menu includes name customization, one local save slot, settings and chapter previews. Chapter 01 Stage A has a playable bedroom and home opening with M01–M03 and checkpoint saves; the chapter is not complete. The original engine sandbox remains accessible through Credits. Subtitles and graphics presets are reserved for future systems. Local names and progress are stored only in this browser.

The landing page has reduced-motion-aware animation. Local menu music, alarm, footsteps and morning ambience are supported when files are present under `public/assets/shared/audio/`; they are currently absent, so playback is disabled. See the audio README and asset registry before adding files.

Install Node.js and pnpm, then run `pnpm install` and `pnpm dev`. On Windows PowerShell where script execution is disabled, use `pnpm.cmd`. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and `pnpm test:e2e` for checks. Vercel can use the Vite framework preset, `pnpm install`, `pnpm build`, and `dist` as output; no deployment has been performed.
