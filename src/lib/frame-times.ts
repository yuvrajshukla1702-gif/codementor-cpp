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
