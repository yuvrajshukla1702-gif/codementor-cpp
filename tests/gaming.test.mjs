import test from "node:test";
import assert from "node:assert/strict";
import { analyze, circuits, demoTrace, longestRun, plotPoints, readTrace, WINDOW } from "../src/lib/frame-times.ts";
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
