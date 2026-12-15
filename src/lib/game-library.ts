export const themes = ["moon", "neon", "polar", "solar", "blocks"] as const;
export type Theme = (typeof themes)[number];
export type Game = { id: string; title: string; theme: Theme; subtitle: string };

export const games: Game[] = [
  { id: "pbz", title: "Phantom Blade Zero", theme: "moon", subtitle: "Action RPG" },
  { id:"roblox",title:"Roblox",theme:"blocks",subtitle:"Sandbox" },
  { id: "neon", title: "Neon Circuit", theme: "neon", subtitle: "Midnight racing" },
  { id: "polar", title: "Polar Sprint", theme: "polar", subtitle: "Northern lights" },
  { id: "solar", title: "Solar Drift", theme: "solar", subtitle: "Orbital flight" },
];

export function makeProfile(title: string, theme: Theme, existing: Game[], id: string): Game {
  const trimmed = title.trim().replace(/\s+/g, " ");
  if (!trimmed || trimmed.length > 48) throw new Error("Enter a title up to 48 characters.");
  if (existing.some((g) => g.title.toLowerCase() === trimmed.toLowerCase()))
    throw new Error("This game is already in the library.");
  if (!themes.includes(theme)) throw new Error("Select a scene.");
  return { id, title: trimmed, theme, subtitle: "My game" };
}

export function readProfiles(raw: string | null): Game[] {
  const result: Game[] = [];
  try {
    const saved = JSON.parse(raw ?? "[]");
    if (!Array.isArray(saved)) return [];
    for (const g of saved) {
      if (typeof g?.id !== "string" || !g.id.startsWith("user-") || result.some((x) => x.id === g.id))
        continue;
      try {
        result.push(makeProfile(g.title, g.theme, [...games, ...result], g.id));
      } catch {
        continue;
      }
    }
  } catch {
    return [];
  }
  return result;
}

export type Summary = {
  id: string;
  savedAt: string;
  title: string;
  gameId: string;
  source: "demo" | "csv";
  target: number;
  frames: number;
  fps: number;
  low: number | null;
  peakMs: number;
  late: number;
};

// Explicit allowlist. Never spread a capture, a filename or a device report into storage.
export function summary(
  gameId: string,
  title: string,
  source: Summary["source"],
  target: number,
  frames: number,
  stats: { average: number; low: number | null; peak: number },
  late: number,
  id: string,
): Summary {
  return {
    id,
    savedAt: new Date().toISOString(),
    gameId,
    title: title.trim().slice(0, 48) || "Untitled run",
    source,
    target,
    frames,
    fps: stats.average,
    low: stats.low,
    peakMs: stats.peak / 1000,
    late,
  };
}

export function readHistory(raw: string | null): Summary[] {
  try {
    const items = JSON.parse(raw ?? "[]");
    if (!Array.isArray(items)) return [];
    return items
      .filter(
        (s: Summary) =>
          typeof s?.id === "string" &&
          typeof s.title === "string" &&
          typeof s.gameId === "string" &&
          ["demo", "csv"].includes(s.source) &&
          Number.isFinite(Date.parse(s.savedAt)) &&
          [s.frames, s.target, s.fps, s.peakMs, s.late].every(Number.isFinite) &&
          (s.low === null || Number.isFinite(s.low)),
      )
      .map(({ id, savedAt, gameId, title, source, target, frames, fps, low, peakMs, late }) => ({
        id,
        savedAt,
        gameId,
        title,
        source,
        target,
        frames,
        fps,
        low,
        peakMs,
        late,
      }));
  } catch {
    return [];
  }
}

export function rollingPeak(times: number[], width: number) {
  if (!Number.isInteger(width) || width < 1 || width > times.length) throw new Error("Invalid window");
  let total = 0,
    best = 0;
  for (let i = 0; i < times.length; i++) {
    total += times[i];
    if (i >= width) total -= times[i - width];
    if (i >= width - 1) best = Math.max(best, total);
  }
  return best;
}
