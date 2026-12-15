"use client";
import { useEffect, useState } from "react";
import { readHistory, summary, type Game, type Summary } from "@/lib/game-library";

export function RunHistory({
  game,
  source,
  target,
  frames,
  stats,
  late,
}: {
  game: Game;
  source: "demo" | "csv";
  target: number;
  frames: number;
  stats: { average: number; low: number | null; peak: number };
  late: number;
}) {
  const storageKey = "cm:runs:v1:" + game.id;
  const [items, setItems] = useState<Summary[]>([]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [removed, setRemoved] = useState<Summary | null>(null);
  useEffect(() => {
    try {
      setItems(readHistory(localStorage.getItem(storageKey)));
    } catch {
      setMessage("Browser storage is unavailable. You can still analyze a run.");
    }
  }, [storageKey]);

  function commit(change: (current: Summary[]) => Summary[], status: string) {
    try {
      const next = change(readHistory(localStorage.getItem(storageKey)));
      localStorage.setItem(storageKey, JSON.stringify(next));
      setItems(next);
      setMessage(status);
      return true;
    } catch {
      setMessage("Could not save this change. Check browser storage.");
      return false;
    }
  }
  function exportRuns() {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ game: game.title, runs: items }, null, 2)], { type: "application/json" }),
    );
    a.href = url;
    a.download = "codementor-runs.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="card world-history">
      <div className="world-row">
        <h2>Run history</h2>
        <button className="btn btn-sm" disabled={!items.length} onClick={exportRuns}>
          Export JSON
        </button>
      </div>
      <p>Save run A for {game.title} on this browser. Only the summary and your label are stored.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const record = summary(game.id, name, source, target, frames, stats, late, crypto.randomUUID());
          if (commit((current) => [record, ...current], "Saved " + record.title + ".")) setName("");
        }}
      >
        <input
          className="input"
          aria-label="Run label"
          required
          pattern=".*\S.*"
          maxLength={48}
          placeholder="Name this run"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">
          Save run A
        </button>
      </form>
      <div role="status">
        {message}{" "}
        {removed && (
          <button
            className="btn btn-sm"
            onClick={() => {
              if (
                commit((current) => [removed, ...current.filter((s) => s.id !== removed.id)], "Run restored.")
              )
                setRemoved(null);
            }}
          >
            Undo delete
          </button>
        )}
      </div>
      {items.length === 0 && <p>No saved runs for this game yet.</p>}
      {items.map((item) => (
        <article key={item.id}>
          <div>
            <strong>{item.title}</strong> · {item.source === "csv" ? "Imported CSV" : "Synthetic demo"}
            <p>
              {new Date(item.savedAt).toLocaleString()} · {item.frames} frames · {item.target} FPS target
            </p>
            <p>
              {item.fps.toFixed(1)} FPS avg · {item.low?.toFixed(1) ?? "—"} FPS 1% low ·{" "}
              {item.peakMs.toFixed(2)} ms peak · {item.late} late
            </p>
          </div>
          <button
            className="btn btn-sm"
            onClick={() => {
              if (commit((current) => current.filter((s) => s.id !== item.id), "Deleted " + item.title + "."))
                setRemoved(item);
            }}
          >
            Delete
          </button>
        </article>
      ))}
    </section>
  );
}
