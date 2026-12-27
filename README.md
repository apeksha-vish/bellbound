# Bellbound

Bellbound is a browser-first, single-player, first-person narrative game. Chapter 01, An Ordinary Morning, has a playable route from the alarm at home through a school day and its closing decision. Chapter 02 remains locked. The separate engine sandbox is available from Credits.

Create a story to choose character names. The browser stores one local save with mission checkpoints, dialogue choices, relationships and quiz answers. Continue restores the current Chapter 01 environment. The completion screen offers replay, which replaces Chapter 01 progress after confirmation. Settings include walking speed, mouse sensitivity, field of view, volume and reduced motion.

Use WASD to move, the mouse to look, E to interact and Escape to release pointer lock or pause. The school includes a courtyard, classroom and canteen. For optional development diagnostics, open the game with `?debug` in the URL; normal gameplay hides them.

Audio hooks are present, but no local audio files are bundled, so playback is silent and the menu music control is disabled. Chapter 01 gameplay still uses procedural geometry. I downloaded the model packs from the Quaternius website and included their `assets/incoming/License.txt` (CC0). The models are in `assets/incoming`. I made a plan for where they could go in `docs/chapters/CHAPTER_01_ASSET_PLAN.md`, but they are not all in the game yet.

I used `assets/incoming/import_bpy.py` to export my `.blend` models into `.glb` files and make `assets/incoming/models_manifest.json`, which lists the models and animations. I used this Blender command on my computer:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "D:\Models\import_bpy.py"
```

`D:\Models\import_bpy.py` was where my script was when I ran it. I copied the script into this project afterward. I took help from ChatGPT to generate the Python file. I also made the Character Preview screen so I can pick one GLB or a whole folder and click models to see how they look and which animations work. These exports do not have the textures I want yet.

Install Node.js and pnpm, then run `pnpm install` and `pnpm dev`. On Windows PowerShell with script execution disabled, use `pnpm.cmd`. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and `pnpm test:e2e` for checks. Vercel can use its Vite preset, `pnpm install`, `pnpm build`, and `dist` as output. No public deployment has been performed.
