import { games, makeProfile, readProfiles, summary, readHistory, rollingPeak } from "../src/lib/game-library.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { analyze, circuits, compareRuns, demoTrace, importSecondRun, longestRun, MAX_BYTES, plotPoints, readTrace, WINDOW } from "../src/lib/frame-times.ts";
import { featureNote, gameIsRunning, liveCaption, parseNvidiaQuery, tempLabel, vramLabel } from "../src/lib/pbz-live.ts";
import { frameCapLabel, parsePbzSettings } from "../src/lib/pbz-settings.ts";
import { smoothStreak } from "../src/lib/smooth-streak.ts";
import { streakLesson } from "../src/lib/streak-lesson.ts";

test("reads plain and quoted CSV streams, rounding ms to microseconds", () => {
  assert.deepEqual(readTrace("16.6666\n\n12.1"), [16667, 12100]);
  assert.deepEqual(readTrace('\uFEFFApplication,"Frame Time (ms)"\r\n"game, one","17.5"\r\n'), [17500]);
  assert.deepEqual(readTrace("Frame,MsBetweenPresents\n1,8"), [8000]);
});

test("rejects mixed streams, unknown headers, malformed rows and invalid times", () => {
  for (const text of ["", "FPS\n60", "-1", "0", "FrameTimeMs", "1\nNaN", "1\n1,2", "1\n0.00001",
    "FrameTime,MsBetweenPresents\n12,15", "ProcessID,FrameTime\n1,2\n2,4", '1\n"12', "1\n".repeat(100001)]) {
    assert.throws(() => readTrace(text));
  }
});

test("the lesson board and counters match the second practice example", () => {
  const [, budget, ...values] = smoothStreak.tests[1].input.trim().split(/\s+/).map(Number);
  for (const step of streakLesson.steps) {
    assert.deepEqual(step.cells, values);
    if (!step.pointers) continue;
    const prefix = values.slice(0, step.pointers.i + 1);
    assert.equal(step.stats.best, longestRun(prefix, budget));
    assert.equal(step.stats.current, prefix.length - 1 - prefix.findLastIndex(t => t > budget));
  }
});

test("uses total time and the slowest ceil(1%) intervals", () => {
  const values = [...Array(99).fill(10000), 20000, 30000];
  const { average, low, peak } = analyze(values);
  assert.equal(average, 101e6 / 1040000);
  assert.equal(peak, 30000);
  assert.equal(low, 40);
  assert.equal(analyze(values.slice(0, 99)).low, null);
  assert.equal(values[0], 10000);
});

test("long captures retain isolated peaks", () => {
  const values = Array(100000).fill(12345);
  values[53029] = 65000;
  const points = plotPoints(values);
  assert.ok(points.length <= 800);
  assert.ok(points.some(p => p.index === 53029 && p.time === 65000));
});

test("the first demo window is the first C++ test and all expected answers agree", () => {
  for (const [index, item] of smoothStreak.tests.entries()) {
    const [n, budget, ...values] = item.input.trim().split(/\s+/).map(Number);
    assert.equal(n, values.length);
    if (index === 0) {
      assert.deepEqual(values, demoTrace.slice(0, WINDOW));
      assert.equal(budget, Math.floor(1e6 / 60));
    }
    assert.equal(String(longestRun(values, budget)), item.expected);
  }
});

test("identical runs show no change and short runs withhold the 1% low", () => {
  const times = Array.from({ length: 120 }, (_, i) => 15000 + (i % 5) * 200);
  const same = compareRuns(times, times.slice(), 16666);
  assert.equal(times[0], 15000);
  for (const row of [same.average, same.low, same.peak, same.overBudget]) {
    assert.equal(row.change.percent, 0);
    assert.equal(row.change.direction, "same");
    assert.equal(row.label, "No change");
  }
  assert.equal(same.overBudget.points, 0);

  const short = times.slice(0, 40);
  const brief = compareRuns(short, short.slice(), 16666);
  assert.equal(brief.low.a, null);
  assert.equal(brief.low.b, null);
  assert.equal(brief.low.change.percent, null);
  assert.equal(brief.low.change.direction, "unavailable");
  assert.equal(brief.low.label, "Unavailable below 100 frames");
  assert.equal(brief.average.label, "No change");

  const mixed = compareRuns(short, times, 16666);
  assert.equal(mixed.low.a, null);
  assert.ok(mixed.low.b > 0);
  assert.equal(mixed.low.label, "Unavailable below 100 frames");
});

test("percent changes name the direction from A to B", () => {
  const heavy = Array(100).fill(20000);
  const light = Array(100).fill(10000);
  const compared = compareRuns(heavy, light, 16666);
  assert.equal(compared.average.change.direction, "higher");
  assert.equal(compared.average.change.percent, 100);
  assert.equal(compared.average.label, "B is 100.0% higher than A");
  assert.equal(compared.low.label, "B is 100.0% higher than A");
  assert.equal(compared.peak.change.direction, "lower");
  assert.equal(compared.peak.change.percent, 50);
  assert.equal(compared.peak.label, "B is 50.0% shorter than A");
  assert.equal(heavy[0], 20000);
});

test("a rejected second file keeps that run and leaves the first trace unchanged", () => {
  const runA = readTrace("16.6\n16.7");
  const beforeA = runA.slice();
  const runB = readTrace("12\n13");
  const failed = importSecondRun(runB, "FPS\n60", 8);
  assert.equal(failed.times, runB);
  assert.equal(typeof failed.error, "string");
  assert.ok(failed.error.length > 0);
  assert.deepEqual(runA, beforeA);
  const empty = importSecondRun(null, "1\nNaN", 5);
  assert.equal(empty.times, null);
  assert.ok(empty.error);
  const huge = importSecondRun(runB, "12", MAX_BYTES + 1);
  assert.equal(huge.times, runB);
  assert.match(huge.error, /5 MiB/);
  const replaced = importSecondRun(runB, "18.5", 4);
  assert.deepEqual(replaced.times, [18500]);
  assert.equal(replaced.error, null);
  assert.notEqual(replaced.times, runB);
});

test("a zero late-frame baseline reports percentage points instead of a relative percent", () => {
  const smooth = Array(100).fill(10000);
  const mixed = Array(100).fill(10000);
  mixed[0] = 30000;
  const compared = compareRuns(smooth, mixed, 16666);
  assert.equal(compared.overBudget.a, 0);
  assert.equal(compared.overBudget.points, 1);
  assert.equal(compared.overBudget.change.direction, "unavailable");
  assert.equal(compared.overBudget.label, "Relative change unavailable (B is 1.0 percentage points higher than A)");
});

test("the saved Phantom Blade Zero profile is settings, not a measured frame rate", () => {
  const sample = [
    "[GraphicsQualitySettings]",
    "gq.Ind.RayTracingQualityLevel=0",
    "gq.MotionBlurQualityLevel=1",
    "gq.ShadowQualityLevel=3",
    "[/Script/ProjectPBZ.PBZSettingsLocal]",
    "FrameRateLimit_OnBattery=60.000000",
    "FrameRateLimit_InMenu=144.000000",
    "FrameRateLimit_WhenBackgrounded=30.000000",
    "bUseVSync=False",
    "bUseDynamicResolution=False",
    "ResolutionSizeX=2560",
    "ResolutionSizeY=1440",
    "LastUserConfirmedResolutionSizeX=2560",
    "LastUserConfirmedResolutionSizeY=1440",
    "FullscreenMode=0",
    "FrameRateLimit=0.000000",
    "bUseHDRDisplayOutput=False",
    "GraphicsQualityLevel=-1",
    "[PBZQuickVerify]",
    "AdapterName=NVIDIA GeForce RTX 4050 Laptop GPU",
    "DriverVer=621.01",
    "VRAMGB=6",
    "CPUBrand=12th Gen Intel(R) Core(TM) i5-12450HX",
    "NumCores=8",
    "RAMGB=16",
  ].join("\n");
  const profile = parsePbzSettings(sample);
  assert.equal(profile.found, true);
  if (!profile.found) return;
  assert.deepEqual([profile.resolution.width, profile.resolution.height, profile.resolution.confirmed], [2560, 1440, true]);
  assert.equal(profile.fullscreenLabel, "Fullscreen");
  assert.equal(profile.vsync, false);
  assert.equal(profile.graphicsPreset, -1);
  assert.equal(profile.measuredFps, null);
  assert.equal(frameCapLabel(profile.frameCaps.pluggedIn), "No cap");
  assert.equal(frameCapLabel(profile.frameCaps.menu), "144 FPS");
  assert.equal(profile.hardware.gpu, "NVIDIA GeForce RTX 4050 Laptop GPU");
  assert.equal(profile.qualities.find(item => item.name === "Ray tracing").level, 0);
  assert.equal(parsePbzSettings("bUseVSync=False").found, false);
});

test("a desktop GPU sample stays separate from Phantom Blade Zero gameplay", () => {
  const sample = parseNvidiaQuery("10, 38.28, 1668, 6141\n");
  assert.equal(sample.util, 10);
  assert.equal(tempLabel(sample.tempC), "38.3°C");
  assert.equal(vramLabel(sample.vramUsedMb, sample.vramTotalMb), "1.6 / 6.0 GB");
  assert.equal(parseNvidiaQuery("101, 40, 1, 2"), null);
  assert.equal(parseNvidiaQuery(""), null);
  assert.equal(gameIsRunning("stopped"), false);
  assert.equal(gameIsRunning("running"), true);
  assert.equal(gameIsRunning('"PBZ.exe","1400","Console","1","80,000 K"'), true);
  assert.equal(liveCaption(false), "Phantom Blade Zero is not running. GPU load, temperature, and VRAM are the desktop, not gameplay.");
  const present = { dlss: true, frameGeneration: true, reflex: true, rayReconstruction: true };
  assert.match(featureNote(present, 0), /saved as 0/);
  assert.match(featureNote({ ...present, rayReconstruction: false }, 0), /not found/);
});

test("each circuit has a distinct repeatable run and a solvable opening window", () => {
  assert.equal(circuits[0].times, demoTrace);
  assert.equal(new Set(circuits.map(c => analyze(c.times).average)).size, circuits.length);
  for (const { times } of circuits) {
    assert.ok(times.every(t => Number.isInteger(t) && t > 0));
    const streak = longestRun(times.slice(0, WINDOW), Math.floor(1e6 / 60));
    assert.ok(streak > 0 && streak < WINDOW);
    assert.ok(analyze(times).low > 0);
  }
});

test("custom profiles validate names, unique ids and scene choices", () => {
  const created = makeProfile("  Rally   Run ", "polar", games, "user-1");
  assert.equal(created.title, "Rally Run");
  assert.throws(() => makeProfile("NEON CIRCUIT", "polar", games, "user-9"));
  assert.throws(() => makeProfile("Rally", "invalid", games, "user-9"));
  assert.deepEqual(readProfiles(JSON.stringify([created, created, games[0], null])), [created]);
  assert.deepEqual(readProfiles("invalid"), []);
});

test("run summaries retain measurements and strip raw data and device details", () => {
  const data = { ...analyze([8000, 12500]), filename: "private.csv", times: [8000,12500] };
  const item = summary("pbz","Test","csv",60,2,data,0,"one");
  assert.equal(item.peakMs,12.5);
  assert.equal(item.low,null);
  const restored = readHistory(JSON.stringify([{...item,raw:data},null]));
  assert.deepEqual(restored,[item]);
  assert.ok(!JSON.stringify(restored).includes("private.csv"));
  assert.deepEqual(readHistory("broken"),[]);
});

test("rolling window includes tied peaks and partial practice slices", () => {
  assert.equal(rollingPeak([4,3,8,2,9],3),19);
  assert.equal(rollingPeak([1,2,1],2),3);
  assert.equal(rollingPeak([8],1),8);
  assert.equal(rollingPeak([2147483647,2147483647],2),4294967294);
  assert.throws(()=>rollingPeak([1],2));
});
