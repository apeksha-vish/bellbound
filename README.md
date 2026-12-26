# Bellbound

Bellbound is a browser-first, single-player, first-person narrative game. Chapter 01, An Ordinary Morning, has a playable route from the alarm at home through a school day and its closing decision. Chapter 02 remains locked. The separate engine sandbox is available from Credits.

Create a story to choose character names. The browser stores one local save with mission checkpoints, dialogue choices, relationships and quiz answers. Continue restores the current Chapter 01 environment. The completion screen offers replay, which replaces Chapter 01 progress after confirmation. Settings include walking speed, mouse sensitivity, field of view, volume and reduced motion.

Use WASD to move, the mouse to look, E to interact and Escape to release pointer lock or pause. The school includes a courtyard, classroom and canteen. For optional development diagnostics, open the game with `?debug` in the URL; normal gameplay hides them.

Audio hooks are present, but no local audio files are bundled, so playback is silent and the menu music control is disabled. All shipped Chapter 01 environments and characters use procedural geometry; no third-party asset is included. See `docs/assets/SOURCES.md`.

Install Node.js and pnpm, then run `pnpm install` and `pnpm dev`. On Windows PowerShell with script execution disabled, use `pnpm.cmd`. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and `pnpm test:e2e` for checks. Vercel can use its Vite preset, `pnpm install`, `pnpm build`, and `dist` as output. No public deployment has been performed.
