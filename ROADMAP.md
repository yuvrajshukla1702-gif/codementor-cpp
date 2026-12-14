# CodeMentor C++ • Gaming Lab roadmap

The goal is to teach one C++ concept at a time using data from games. A learner picks a run, sees a frame-time spike, predicts an answer, then solves the same type of problem in C++. Keep the question in English. Offer a Hinglish hint before revealing code.

## What you can try now

1. Open Gaming Lab from Home, the main menu or Ctrl+K. A short diagonal transition reveals a moving highway. Use the pause button in the top corner to freeze the scene. The operating system's reduced-motion preference skips the effect.
2. Choose **Neon Circuit** for mixed pacing, **Polar Sprint** for a high frame rate with occasional spikes or **Solar Drift** for heavier stuttering. These are deterministic synthetic examples.
3. Choose **Import CSV** for your own session. One positive millisecond interval per line works. A named FrameTimeMs column also works. Try switching to a demo, then choose **View imported CSV**. The capture stays in memory until cleared, replaced or you leave the page.
4. Select **Jump to peak**, then **Play challenge**. Use the longest consecutive group of OK frames. **Solve in C++** opens the fixed judge examples. Imported data stays out of the judge.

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
| Gaming hub | src/app/gaming/GamingLab.tsx, CircuitScene.tsx, gaming.css | Entry motion, scene controls, imported CSV and target FPS |
| Frame calculations and graph | src/lib/frame-times.ts, src/app/gaming/FrameChart.tsx | Integer microseconds, selectable windows and full-resolution statistics |
| C++ question | src/lib/smooth-streak.ts, curriculum.ts, streak-lesson.ts, teacher-shows.ts | First example matches the initial ten frames at 60 FPS |
| Mentor and progress | src/components/PracticeStudio.tsx, src/lib/gamify.ts | XP comes from verified solves |
| Judge | src/app/api/judge/route.ts, src/lib/judge.ts | Local trusted code only. Never expose this native runner to public submissions |
| Regression tests | tests/gaming.test.mjs | Add failing cases before changing the math |

## Next five hours

These are planning estimates. Finish a working slice before moving to the next one. Commit each slice separately.

| Time | Deliverable | Acceptance check |
| --- | --- | --- |
| 0–30 min | Establish a baseline. Run checks below. Try a demo, CSV import, a wrong answer, then a correct answer. | An invalid CSV leaves the previous chart visible. The first demo answer at 60 FPS is 4. Log compiler errors separately. |
| 30–100 min | **Compare two runs.** Add a second file input and a shared target. Use the existing parser and analyze function. | Two identical captures show zero change. A missing 1% low shows an unavailable value. Clearing B keeps A. |
| 100–150 min | **Keep a session history.** Save named summaries in IndexedDB only after the user chooses Save. Include timestamps, target and units. | Reload restores summaries. Delete removes one entry. Export contains no raw frames or local file paths. |
| 150–220 min | **Add the next quest.** Count frames that miss the budget, then add a rolling-window question. Reuse the problem schema and mentor flow. | Each has a beginner hint, example, boundary tests, C++ solution and a dry run that agrees with the tests. |
| 220–270 min | **Remember practice progress.** Show a completed indicator for each solved quest. Add a resume link. | Predictions and repeated visits grant no extra XP. Returning opens the correct problem. |
| 270–300 min | **Release check.** Test keyboard, mobile, reduced motion, file limits and production build. | No horizontal page scroll at 360 px. Check 144 Hz targets, long file names and a 100,000-frame trace. Record failures in the PR. |

## Later milestones

1. **Better captures.** Add a mapping screen for multi-column exports. Require an explicit stream choice. Label rendered and displayed frames separately when the source identifies them. Show unknown otherwise.
2. **Personal coaching.** After an incorrect guess, highlight the first broken run. Ask the learner to trace current and best before offering another hint. Keep imported samples on-device.
3. **Optional desktop companion.** Begin with read-only import of existing sensor logs. Align timestamps before comparing temperatures and frame times. Label unavailable sensors. Never claim live GPU data from a demo trace.
4. **Hosted judging.** Keep the private demo separate until a reviewed execution service can isolate each submission with resource limits, no secrets and no network. Add authentication, rate limits and private progress storage before taking other users' code.

## Checks for every change

```powershell
node --experimental-strip-types --test tests/gaming.test.mjs
npx tsc --noEmit
npx eslint src/app/gaming src/lib/frame-times.ts tests/gaming.test.mjs
npm run build
```

Stop the dev server before a production build. Google fonts may require network access. Check the home button, main navigation and command menu. Open a demo, switch runs, import a file, jump to the peak, select the last partial window and open Solve in C++. Verify reduced motion skips decorative movement and leaves the chart usable.

## First prompt to paste into Cursor

> Read ROADMAP.md and the Gaming Lab files it names. Implement only Compare two runs on this branch. First add tests for identical runs, short runs and errors while importing the second file. Reuse the parser and FPS math. Keep both inputs local, make percentage changes unambiguous and label 1% low as unavailable below 100 frames. Keep the existing chart, scene animation, question and practice links working. Run the tests, type check and lint. Summarize files changed and any unverified behavior. Leave the judge, authentication, hosting and Git remotes alone.
