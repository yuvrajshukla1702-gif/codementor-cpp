// Input is milliseconds. Keep integer microseconds throughout the lab and the C++ task.
export const MAX_BYTES = 5 * 1024 * 1024;
export const WINDOW = 10;

export const demo = [14800, 15200, 21000, 13500, 16100, 14600, 15400, 18000, 14300, 14100];
export const demoTrace = Array.from({ length: 300 }, (_, i) => {
  if (i < demo.length) return demo[i];
  const base = 14300 + 1250 * Math.sin(i / 9) + 820 * Math.cos(i * 1.71) + 420 * Math.sin(i * 12);
  const load = (i > 85 && i < 128) || (i > 205 && i < 231) ? 2600 : 0;
  const spike = i === 216 ? 19800 : i % 57 === 0 ? 11200 : i % 29 === 0 ? 5800 : 0;
  return Math.round(base + load + spike);
});

// Fixed examples make a classroom dry run repeatable. These are never hardware measurements.
export const circuits = [
  { name: "Neon Circuit", theme: "neon", times: demoTrace, detail: "Mixed pace" },
  { name: "Polar Sprint", theme: "polar", detail: "Fast laps",
    times: Array.from({length: 360}, (_, i) =>
      Math.round(8250 + 1100 * Math.sin(i / 11) + 690 * Math.cos(i * 1.6) + (i % 67 === 5 ? 12500 : 0))) },
  { name: "Solar Drift", theme: "solar", detail: "Heavy stutters",
    times: Array.from({length: 240}, (_, i) =>
      Math.round(15200 + 2500 * Math.cos(i / 6) + 1350 * Math.sin(i * 2) + (i % 52 < 3 ? 18500 : 0))) },
];

function cells(line: string, row: number) {
  const values: string[] = [];
  const field = /[ \t]*(?:"((?:[^"]|"")*)"|([^",]*))[ \t]*(,|$)/y;
  while (true) {
    const match = field.exec(line);
    if (!match) throw new Error("Invalid CSV quoting at row " + row + ".");
    values.push((match[1] ?? match[2]).trim());
    if (!match[3]) return values;
  }
}

export function readTrace(csv: string): number[] {
  const rows = csv.trim().split(/\r\n?|\n/);
  const first = cells(rows[0], 1);
  const numeric = /^(?:\d+\.?\d*|\.\d+)$/;
  const bare = first.length === 1 && numeric.test(first[0]);
  const headers = first.map(s => s.toLowerCase().replace(/[ _()\[\]-]/g, ""));
  const columns = headers.flatMap((s, i) =>
    ["frametimems", "frametime", "msbetweenpresents", "msbetweendisplaychange"].includes(s) ? [i] : []);
  if (!bare && columns.length !== 1) {
    throw new Error("Use one frame-time column in ms. Keep only one timing stream, for example FrameTimeMs.");
  }
  const column = bare ? 0 : columns[0];
  const streams = headers.flatMap((s, i) => ["application", "processid", "swapchainaddress"].includes(s) ? [i] : []);
  let stream: string | undefined;
  const times: number[] = [];
  for (let i = bare ? 0 : 1; i < rows.length; i++) {
    if (!rows[i].trim()) continue;
    const fields = cells(rows[i], i + 1);
    const value = fields[column];
    const us = Math.round(Number(value) * 1000);
    if (fields.length !== first.length || !numeric.test(value) || !(us >= 1 && us <= 2147483647)) {
      throw new Error("Check row " + (i + 1) + ". Use a positive frame time in ms and a decimal point.");
    }
    const key = JSON.stringify(streams.map(index => fields[index]));
    if (stream !== undefined && key !== stream) throw new Error("Choose a single process and swap chain before importing.");
    stream = key;
    times.push(us);
    if (times.length > 100000) throw new Error("Select a shorter capture of up to 100,000 frames.");
  }
  if (!times.length) throw new Error("No frame times found. Add at least one sample.");
  return times;
}

export function analyze(times: number[]) {
  const sorted = [...times].sort((a, b) => b - a);
  const fps = (values: number[]) => 1e6 * values.length / values.reduce((a, b) => a + b, 0);
  return {
    average: fps(times),
    low: times.length < 100 ? null : fps(sorted.slice(0, Math.ceil(times.length / 100))),
    peak: sorted[0],
  };
}

export type RunChange = {
  percent: number | null;
  direction: "higher" | "lower" | "same" | "unavailable";
};

// Percent is the absolute change from A to B. Direction names that change.
// A non-positive baseline cannot be a percentage, so it stays unavailable.
export function percentChange(baseline: number, next: number): RunChange {
  if (!Number.isFinite(baseline) || !Number.isFinite(next) || !(baseline > 0)) {
    return { percent: null, direction: "unavailable" };
  }
  const ratio = (next - baseline) / baseline;
  if (ratio === 0) return { percent: 0, direction: "same" };
  return { percent: Math.abs(ratio) * 100, direction: ratio > 0 ? "higher" : "lower" };
}

function formatPercent(percent: number) {
  if (percent >= 0.1) return percent.toFixed(1) + "%";
  if (percent >= 0.01) return percent.toFixed(2) + "%";
  return percent.toPrecision(2) + "%";
}

function formatGap(gap: number) {
  const abs = Math.abs(gap);
  if (abs >= 0.1) return abs.toFixed(1);
  if (abs >= 0.01) return abs.toFixed(2);
  return abs.toPrecision(2);
}

function fpsLabel(change: RunChange) {
  if (change.direction === "same") return "No change";
  if (change.direction === "unavailable" || change.percent === null) return "Unavailable";
  const word = change.direction === "higher" ? "higher" : "lower";
  return `B is ${formatPercent(change.percent)} ${word} than A`;
}

function timeLabel(change: RunChange) {
  if (change.direction === "same") return "No change";
  if (change.direction === "unavailable" || change.percent === null) return "Unavailable";
  const word = change.direction === "higher" ? "longer" : "shorter";
  return `B is ${formatPercent(change.percent)} ${word} than A`;
}

function shareLabel(change: RunChange, points: number) {
  if (points === 0 || change.direction === "same") return "No change";
  const gap = `${formatGap(points)} percentage points ${points > 0 ? "higher" : "lower"} than A`;
  if (change.direction === "unavailable" || change.percent === null) {
    return `Relative change unavailable (B is ${gap})`;
  }
  const word = change.direction === "higher" ? "higher" : "lower";
  return `B is ${formatPercent(change.percent)} ${word} than A (${formatGap(points)} percentage points)`;
}

export type ComparedRuns = {
  average: { a: number; b: number; change: RunChange; label: string };
  low: { a: number | null; b: number | null; change: RunChange; label: string };
  peak: { a: number; b: number; change: RunChange; label: string };
  overBudget: { a: number; b: number; points: number; change: RunChange; label: string };
};

// Both runs share one budget. 1% low stays unavailable until each run has 100 frames.
// Over-budget points use frame counts, so a zero baseline is not reported as 0% or infinity.
export function compareRuns(a: number[], b: number[], budget: number): ComparedRuns {
  if (!a.length || !b.length) throw new Error("Both runs need at least one frame.");
  const left = analyze(a);
  const right = analyze(b);
  const late = (times: number[]) => times.reduce((n, time) => n + (time > budget ? 1 : 0), 0);
  const lateA = late(a);
  const lateB = late(b);
  const points = (lateB * a.length - lateA * b.length) * 100 / (a.length * b.length);
  let lowChange: RunChange;
  if (left.low === null || right.low === null) lowChange = { percent: null, direction: "unavailable" };
  else lowChange = percentChange(left.low, right.low);
  const averageChange = percentChange(left.average, right.average);
  const peakChange = percentChange(left.peak, right.peak);
  const shareChange = points === 0
    ? { percent: 0, direction: "same" as const }
    : percentChange(lateA / a.length, lateB / b.length);
  return {
    average: { a: left.average, b: right.average, change: averageChange, label: fpsLabel(averageChange) },
    low: {
      a: left.low,
      b: right.low,
      change: lowChange,
      label: lowChange.direction === "unavailable" && (left.low === null || right.low === null)
        ? "Unavailable below 100 frames"
        : fpsLabel(lowChange),
    },
    peak: { a: left.peak, b: right.peak, change: peakChange, label: timeLabel(peakChange) },
    overBudget: {
      a: lateA / a.length,
      b: lateB / b.length,
      points,
      change: shareChange,
      label: shareLabel(shareChange, points),
    },
  };
}

// A rejected file returns the previous run B. It does not receive run A, so it cannot replace it.
export function importSecondRun(previous: number[] | null, csv: string, bytes: number) {
  if (bytes > MAX_BYTES) return { times: previous, error: "Choose a CSV up to 5 MiB." };
  try {
    return { times: readTrace(csv), error: null };
  } catch (error) {
    return { times: previous, error: error instanceof Error ? error.message : "Unable to read this file." };
  }
}

export function longestRun(times: number[], budget: number) {
  let run = 0, best = 0;
  for (const time of times) {
    run = time <= budget ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// Limit SVG complexity while retaining the worst frame in each bucket.
export function plotPoints(times: number[], limit = 800) {
  const points: { index: number; time: number }[] = [];
  const step = Math.ceil(times.length / limit);
  for (let i = 0; i < times.length; i += step) {
    let index = i;
    for (let j = i + 1; j < Math.min(i + step, times.length); j++) {
      if (times[j] > times[index]) index = j;
    }
    points.push({ index, time: times[index] });
  }
  return points;
}
