# CodeMentor C++ • Gaming Lab roadmap

The goal is to teach one C++ concept at a time using data from games. A learner picks a run, sees a frame-time spike, predicts an answer, then solves the same type of problem in C++. Keep the question in English. Offer a Hinglish hint before revealing code.

## Cursor handoff · 16 December 2026

Use the existing feature/gaming-lab branch. Cursor's earlier work is preserved in 215cb32 and the first themed profiles in e945906. The latest version opens straight into an illustrated game shelf. Select **CodeMentor** in the top right to return to the learning dashboard.

### Play on Windows

1. Double-click **Gaming-Lab.cmd** inside the project on your laptop. The launcher binds to [127.0.0.1:3210](http://127.0.0.1:3210/gaming) and opens the library. Keep its window open. Ctrl+C stops the local server. Rebuild with `npm run build` after changing the source. New checkouts require `npm ci` first.
2. Open **Installed** or use **Add game → Find installed games** to rescan. This build checks the registered Roblox Store package with the signed Xbox helper under C:\XboxGames\Roblox, and complete app manifests under the default Program Files (x86) Steam installation with a signed Steam client. It does not scan arbitrary folders, alternative drives, or shortcuts. A request to the Windows launcher is not proof a process reached the title screen.
3. Only an explicit Play action can request a launch. The local route recompiles the allowed list before handing off to Windows or Steam. The previous unverified Phantom Blade Zero folder is detected for reference only and cannot launch. Do not map a custom profile to an executable. Do not expose this server on the network.
4. The private static site has no native access. Its PC action explains how to open the launcher. The three Arcade titles are original short, themed versions of the same lane-dodging game with pause and best scores. Use A/D, arrow keys or the on-screen controls. In the library, left and right change selection and / opens search.
5. Use **Manage** for local JPG, PNG or WebP wallpaper changes and to restore artwork. Custom profiles support rename and reversible removal. Browser preferences, high scores, favorite games and history are per origin. Wallpaper blobs stay in IndexedDB. Removing a profile keeps its wallpaper and summaries so Undo can restore them during the current visit.

### Shipped and ready to use

1. In **Library**, move between games to crossfade the theme background. Each world plays its own short entrance: a blade slash, a night-circuit glitch, an aurora, a solar flare, or assembling blocks. Pressing Play starts that entrance and, in the same moment, opens an installed game or the arcade stage. The entrance never delays the launch. Automatic motion respects reduced motion. The pause control saves your preference. Installed Steam games use their Steam cover, with the theme image underneath if the cover is missing.
2. Select a **practice trace** separately from the game. All built-in traces are synthetic. A game's name and saved graphics settings cannot establish FPS. Import CSV replaces that game's run A. Compare runs accepts run B at the same target. Switching games retains both captures and the target in memory for this visit. Leaving Gaming Lab or reloading drops raw samples.
3. Under **Run history**, give run A a label and save it. Each profile has its own summaries. Export JSON, delete and undo are available. The label, source type, time, FPS, target, frame count, late count and peak are stored. File names, GPU readings and raw frames are excluded. Avoid sensitive labels. Browser data is per origin and clearing it removes these records.
4. Try **Streak**, **Misses** and **Window**. Each asks about the selected chart slice and has a Hinglish hint. The last two are browser exercises. Only the streak exercise has a full C++ judge and teacher walkthrough. The fixed opening example at 60 FPS has a streak of 4.
5. In the local Windows app, select Phantom Blade Zero, then **Performance → This PC** to load Cursor's read-only settings and sensor report. The hosted preview explains why this requires localhost. Presence of DLLs cannot verify that a graphics feature is active. The PC report is never sent into the demo chart.

## Start in Cursor

Open the folder containing this file and package.json. Use the local feature/gaming-lab branch or the supplied source ZIP. A fresh clone of the GitHub default branch may lack this work. Check git status before editing. Preserve any unrelated changes.

Use Node 24, npm and a working C++17 compiler for local judging. In PowerShell, run the following from the repo root on a fresh checkout. Skip npm ci when the lockfile is unchanged and dependencies are present.

```powershell
npm ci
$env:DATABASE_URL = "file:./dev.db"
npm run db:push
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open http://127.0.0.1:3000/gaming. Keep this development server on loopback. Use a new dev database and stop if Prisma asks to reset a populated database. If Turbopack has trouble, use `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3000` instead. Never commit .env, captures or SQLite databases.

### Two places to test

- **Full project** — Next.js App Router, React, TypeScript, Tailwind and Prisma. Routes include /gaming, /practice and /practice/smooth-streak. This is the source to edit in Cursor. The native judge launches g++ locally. On this Windows machine the previous g++ check hit a DLL relocation error. Run `g++ --version` before testing submissions.
- **Private web preview** — [open the hub](https://codementor-gaming-lab-7a7816a.exquisitecape256.chatgpt.site/#/gaming). This is a separate static build using hash routes. The editor accepts text. Native compilation, AI requests, cloud voices, submissions and account sync need server support. A local commit does not refresh the private preview or the original public site.

## Map of the current code

| Change | Start here | Keep working |
| --- | --- | --- |
| Home, navigation and Ctrl+K | src/components/HeroCta.tsx, Nav.tsx, CommandMenu.tsx | Existing routes and normal link behavior |
| Gaming hub | src/app/gaming/LibraryBar.tsx, Artwork.tsx, console.css | Entry motion, scene controls, imported CSV and target FPS |
| Frame calculations and graph | src/lib/frame-times.ts, src/app/gaming/FrameChart.tsx | Integer microseconds, selectable windows and full-resolution statistics |
| C++ question | src/lib/smooth-streak.ts, curriculum.ts, streak-lesson.ts, teacher-shows.ts | First example matches the initial ten frames at 60 FPS |
| Mentor and progress | src/components/PracticeStudio.tsx, src/lib/gamify.ts | XP comes from verified solves |
| Judge | src/app/api/judge/route.ts, src/lib/judge.ts | Local trusted code only. Never expose this native runner to public submissions |
| Regression tests | tests/gaming.test.mjs | Add failing cases before changing the math |

### New files worth reading

- src/app/gaming/LibraryBar.tsx owns the library, profiles and pause preference. Artwork.tsx and public/games provide the new scenes. Arcade.tsx handles the browser mini-games. The older SVG art remains available for reuse.
- Gaming-Lab.cmd calls tools/local-lab.mjs. The Windows-only route lives in src/app/api/gaming/library/route.ts with whitelisting and manifest parsing in src/lib/pc-library.ts. The environment flag GAMING_LAB_LOCAL=1 is for the loopback launcher only. The private site has no native server.
- src/app/gaming/GamingLab.tsx owns performance tools. A keyed WorldSession for each visited game keeps CSV data separate. Inactive sessions return null, stopping their graphics. A switch resets the currently typed quiz answer.
- src/app/gaming/RunHistory.tsx saves small summaries in localStorage under cm:runs:v1:<id>. src/lib/game-library.ts validates profiles and summaries and calculates rolling-window answers. The first version uses localStorage for small records instead of the previously proposed IndexedDB. Use IndexedDB if the dataset grows.
- src/app/gaming/InstalledGame.tsx, src/app/api/gaming/pbz/route.ts, src/lib/pbz-settings.ts and src/lib/pbz-live.ts contain Cursor's PC integration. Keep the native server local. The browser's localhost check is a UI guard, not API access control.

## Optional browser preview for Cursor

Run from the repository root after a successful production build. The preview has its own development dependencies. The standard Next.js project does not require this step.

```powershell
npm ci --prefix tools/preview
npm run build --prefix tools/preview
npm test --prefix tools/preview
```

Open .next/preview/index.html in a browser. The build bundles the source with browser routing, compiled CSS, a plain editor and local API placeholders. The headless DOM check covers navigation, adding a game, animation controls, per-game comparisons, history and quiz input. Opening the file does not publish anything. Use a local Next.js session to test actual server behavior. Keep credentials, local captures, databases and personal files out of deployment artifacts.

## Next five hours in Cursor

| Time | Milestone | Acceptance check |
| --- | --- | --- |
| 0–30 min | Run the baseline checks. Verify the full app and the optional preview separately. | All 19 unit tests pass. Open a different game and return without losing A or B. |
| 30–95 min | Add library sorting by name and favorite, with a reset option. | Selection, A/B captures and history survive sorting. |
| 95–165 min | Add a comparison chart with distinct A/B colors and aligned elapsed time. | Unequal captures display their actual durations. Missing 1% low stays unavailable. |
| 165–235 min | Give Misses and Window full C++ problems, tests and Hinglish dry runs. | Match browser predictions, handle short arrays, and use a 64-bit sum. |
| 235–275 min | Add verified solve badges and resume links. | Estimates and quiz predictions grant no XP. Repeat submissions do not double rewards. |
| 275–300 min | Test keyboard, mobile, reduced motion and private preview. | Check 360 px width, long names, 144 FPS targets and 100,000 samples. |

## Later milestones

1. **Better captures.** Add a mapping screen for multi-column exports. Require an explicit stream choice. Label rendered and displayed frames separately when the source identifies them. Show unknown otherwise.
2. **Personal coaching.** After an incorrect guess, highlight the first broken run. Ask the learner to trace current and best before offering another hint. Keep imported samples on-device.
3. **Optional desktop companion.** Begin with read-only import of existing sensor logs. Align timestamps before comparing temperatures and frame times. Label unavailable sensors. Never claim live GPU data from a demo trace.
4. **Hosted judging.** Keep the private demo separate until a reviewed execution service can isolate each submission with resource limits, no secrets and no network. Add authentication, rate limits and private progress storage before taking other users' code.

## Checks for every change

```powershell
node --test tests/*.test.mjs
npx tsc --noEmit
npx eslint src/app/gaming src/lib/frame-times.ts tests/gaming.test.mjs
npm run build
node tools/local-lab.mjs --check
```

Stop the dev server before a production build. Google fonts may require network access. Check the home button, main navigation and command menu. Open a demo, switch runs, import a file, jump to the peak, select the last partial window and open Solve in C++. Verify reduced motion skips decorative movement and leaves the chart usable.

## First prompt to paste into Cursor

> Read ROADMAP.md, git status, the game-library helpers, LibraryBar, RunHistory and GamingLab. Keep existing Cursor changes, animations, quiz behavior, CSV isolation and the read-only PC integration intact. Add sorting by title and favorite with stable IDs, reset and tests. Preserve loopback restrictions and thumbnail scrolling. Never start a game automatically. Run the unit tests, TypeScript, ESLint, production build and optional browser check. Update ROADMAP.md with what passed. Leave GitHub, deployment, game files and NVIDIA settings unchanged.
