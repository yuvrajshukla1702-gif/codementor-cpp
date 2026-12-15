"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import {
  analyze,
  circuits,
  compareRuns,
  importSecondRun,
  longestRun,
  MAX_BYTES,
  readTrace,
  WINDOW,
} from "@/lib/frame-times";
import { FrameChart } from "./FrameChart";
import { WorldArt } from "./WorldArt";
import { LibraryBar } from "./LibraryBar";
import { RunHistory } from "./RunHistory";
import { games, readProfiles, rollingPeak, type Game } from "@/lib/game-library";
import { InstalledGame } from "./InstalledGame";

function Challenge({ times, start, budget }: { times: number[]; start: number; budget: number }) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [mode, setMode] = useState(0);
  const width = Math.min(3, times.length);
  const quests = [
    {
      title: "Longest Smooth Streak",
      question: "What's the longest streak of frames at or below " + budget + " µs?",
      answer: longestRun(times, budget),
      hint: "Har OK frame pe count badhao. Late frame aate hi count zero karo. Sabse bada count yaad rakho.",
      retry: "A late frame breaks the current run.",
    },
    {
      title: "Count the misses",
      question: "How many of these frames took more than " + budget + " µs?",
      answer: times.filter((t) => t > budget).length,
      hint: "Sirf Late waale frames gino. Budget ke barabar ho toh OK hai.",
      retry: "Count each late frame once.",
    },
    {
      title: "Slowest window",
      question:
        "What is the largest total time in µs for " +
        width +
        " consecutive " +
        (width === 1 ? "frame?" : "frames?"),
      answer: rollingPeak(times, width),
      hint: "Pehli window ka sum nikalo. Agla number jodo, pehla hatao aur maximum yaad rakho.",
      retry: "Slide one frame at a time and compare the sums.",
    },
  ];
  const quest = quests[mode];
  const correct = Number(answer) === quest.answer;
  return (
    <section id="lab-quest" className="card lab-quest flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="eyebrow !text-[var(--accent-2)]">C++ quest · Arrays</span>
        <span className="chip chip-brand">Easy</span>
      </div>
      <div className="quest-picker" role="group" aria-label="Choose a question">
        {["Streak", "Misses", "Window"].map((label, i) => (
          <button
            key={label}
            aria-pressed={mode === i}
            onClick={() => {
              setMode(i);
              setAnswer("");
              setChecked(false);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div key={mode} className="quest-question">
        <h2 className="font-display text-2xl">{quest.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{quest.question}</p>
      </div>
      <div>
        <div className="mb-2 flex justify-between text-xs text-[var(--muted)]">
          <span>
            Frames {start + 1}–{start + times.length}
          </span>
          <span>1 ms = 1,000 µs</span>
        </div>
        <ol className="grid grid-cols-5 gap-1.5">
          {times.map((time, i) => (
            <li
              key={i}
              className={
                "flex min-h-11 flex-col items-center justify-center rounded-lg border py-1 font-mono text-xs " +
                (time <= budget
                  ? "border-lime-400/15 bg-lime-400/5 text-[var(--accent)]"
                  : "border-amber-300/20 bg-amber-400/5 text-[var(--warn)]")
              }
            >
              <span className={time > 99999 ? "break-all text-[10px]" : ""}>{time}</span>
              <span className="text-[10px]">{time <= budget ? "OK" : "Late"}</span>
            </li>
          ))}
        </ol>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(true);
        }}
        className="flex gap-2"
      >
        <input
          className="input min-w-0"
          aria-label={mode === 0 ? "Longest streak in frames" : quest.title}
          placeholder="Your answer"
          type="number"
          min={0}
          max={mode === 2 ? undefined : times.length}
          required
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setChecked(false);
          }}
        />
        <button type="submit" className="btn">
          Check
        </button>
      </form>
      <div aria-live="polite" className="text-sm">
        {checked &&
          (correct ? (
            <p className="text-[var(--accent)]">Correct! Try another window or question.</p>
          ) : (
            <p className="text-[var(--warn)]">Try again. {quest.retry}</p>
          ))}
      </div>
      <details key={mode} className="-mt-3 text-sm text-[var(--muted)]">
        <summary className="cursor-pointer text-[var(--accent-2)]">Hint in Hinglish</summary>
        <p className="mt-2">{quest.hint}</p>
      </details>
      <Link href="/practice/smooth-streak" className="btn btn-primary mt-auto w-full">
        {mode === 0 ? "Solve in C++" : "Practice the streak in C++"}
      </Link>
      <p className="-mt-2 text-center text-xs text-[var(--muted)]">
        The judge uses fixed examples, including the first demo run.
      </p>
    </section>
  );
}

function fpsText(value: number) {
  return value.toFixed(1);
}

function timeText(microseconds: number) {
  return (microseconds / 1000).toFixed(2) + " ms";
}

function shareText(rate: number) {
  return (rate * 100).toFixed(1) + "%";
}

const profileKey = "cm:game-library:v1";
export function GamingLab() {
  const [custom, setCustom] = useState<Game[]>([]);
  const [current, setCurrent] = useState("pbz");
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState("");
  const [visited, setVisited] = useState(["pbz"]);
  const all = [...games, ...custom];
  const active = all.find((g) => g.id === current) ?? games[0];

  useEffect(() => {
    try {
      const profiles = readProfiles(localStorage.getItem(profileKey));
      setCustom(profiles);
      const last = localStorage.getItem("cm:last-game");
      if (last && [...games, ...profiles].some((g) => g.id === last)) {
        setCurrent(last);
        setVisited([last]);
      }
      setPaused(localStorage.getItem("cm:motion-paused") === "yes");
    } catch {
      setNotice("Browser storage is unavailable. Changes last for this visit.");
    }
  }, []);
  function save(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      setNotice("Browser storage is unavailable. Changes last for this visit.");
    }
  }
  function choose(id: string) {
    setVisited((v) => (v.includes(id) ? v : [...v, id]));
    setCurrent(id);
    save("cm:last-game", id);
  }
  return (
    <div className="gaming-hub" data-theme={active.theme} data-paused={paused}>
      <div className="lab-wipe" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <LibraryBar
        games={all}
        selected={current}
        choose={choose}
        add={(game) => {
          const next = [...custom, game];
          setCustom(next);
          save(profileKey, JSON.stringify(next));
          choose(game.id);
        }}
      />
      {notice && <p role="status">{notice}</p>}
      {all
        .filter((g) => visited.includes(g.id))
        .map((game) => (
          <WorldSession
            key={game.id}
            game={game}
            active={game.id === current}
            paused={paused}
            toggle={() => {
              setPaused(!paused);
              save("cm:motion-paused", paused ? "no" : "yes");
            }}
          />
        ))}
    </div>
  );
}

function WorldSession({
  game,
  active,
  paused,
  toggle,
}: {
  game: Game;
  active: boolean;
  paused: boolean;
  toggle: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const secondInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(
    Math.max(
      0,
      circuits.findIndex((c) => c.theme === game.theme),
    ),
  );
  const [capture, setCapture] = useState<{ times: number[]; name: string } | null>(null);
  const [usingFile, setUsingFile] = useState(false);
  const [runB, setRunB] = useState<{ times: number[]; name: string } | null>(null);
  const [compareError, setCompareError] = useState("");
  const [busyB, setBusyB] = useState(false);
  const [panel, setPanel] = useState("analysis");
  const circuit = circuits[selected];
  const fileTrace = usingFile ? capture : null;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(60);
  const [start, setStart] = useState(0);
  const { times, name } = fileTrace ?? circuit;
  const budget = Math.floor(1e6 / target);
  const stats = useMemo(() => analyze(times), [times]);
  const compared = useMemo(
    () => (runB ? compareRuns(times, runB.times, budget) : null),
    [times, runB, budget],
  );
  const late = useMemo(() => times.reduce((n, t) => n + Number(t > budget), 0), [times, budget]);
  const end = Math.min(start + WINDOW, times.length);
  const peakAt = times.indexOf(stats.peak);

  async function load(file: File) {
    setBusy(true);
    try {
      if (file.size > MAX_BYTES) throw new Error("Choose a CSV up to 5 MiB.");
      setCapture({ times: readTrace(await file.text()), name: file.name });
      setUsingFile(true);
      setStart(0);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to read this file.");
    } finally {
      setBusy(false);
    }
  }

  async function loadSecond(file: File) {
    setBusyB(true);
    try {
      const result = importSecondRun(
        runB?.times ?? null,
        file.size > MAX_BYTES ? "" : await file.text(),
        file.size,
      );
      if (result.error || !result.times) {
        setCompareError(result.error ?? "Unable to read this file.");
        return;
      }
      setRunB({ times: result.times, name: file.name });
      setCompareError("");
    } catch {
      setCompareError("Could not read this file.");
    } finally {
      setBusyB(false);
    }
  }

  const metrics = [
    ["Average FPS", stats.average.toFixed(1), "Across all intervals"],
    [
      "1% low FPS",
      stats.low?.toFixed(1) ?? "—",
      stats.low === null ? "Needs 100 frames" : "Slowest 1% of frames",
    ],
    ["Peak frame time", (stats.peak / 1000).toFixed(2) + " ms", "Frame " + (peakAt + 1)],
    ["Over budget", ((late * 100) / times.length).toFixed(1) + "%", late + " of " + times.length + " frames"],
  ];
  if (!active) return null;
  return (
    <div className="world-session">
      <header className="circuit-hero">
        <WorldArt theme={game.theme} />
        <div className="circuit-copy">
          <span className="lab-kicker">
            <Icon name="gamepad" size={20} /> {game.subtitle}
          </span>
          <h2 className={game.title.length > 21 ? "world-long" : ""}>{game.title}</h2>
          <p>
            {game.id === "pbz"
              ? "Explore frame pacing or inspect your saved graphics on the local app."
              : "Explore your frame times and solve a C++ challenge."}
          </p>
          <div className="circuit-actions">
            <button
              className="btn btn-primary"
              onClick={() => {
                const quest = document.getElementById("lab-quest");
                quest?.scrollIntoView({
                  block: "center",
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
                });
                quest?.querySelector("input")?.focus({ preventScroll: true });
              }}
            >
              Play challenge
            </button>
            <button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5" />
              </svg>
              {busy ? "Reading…" : "Import CSV"}
            </button>
          </div>
          <input
            ref={fileInput}
            hidden
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void load(file);
            }}
          />
        </div>
        <button
          className="lab-motion"
          aria-label={paused ? "Resume animation" : "Pause animation"}
          title={paused ? "Resume animation" : "Pause animation"}
          onClick={toggle}
        >
          {paused ? (
            <Icon name="play" />
          ) : (
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M3 2h3v12H3zm7 0h3v12h-3z" />
            </svg>
          )}
        </button>
      </header>
      <div className="world-tools" role="group" aria-label="Game tools">
        {[
          ["analysis", "Analysis"],
          ["compare", "Compare runs"],
          ["history", "Run history"],
          ...(game.id === "pbz" ? [["device", "This PC"]] : []),
        ].map(([key, label]) => (
          <button key={key} aria-pressed={panel === key} onClick={() => setPanel(key)}>
            {label}
          </button>
        ))}
      </div>
      {panel === "device" && game.id === "pbz" && <InstalledGame />}
      {panel === "history" && (
        <RunHistory
          game={game}
          source={fileTrace ? "csv" : "demo"}
          target={target}
          frames={times.length}
          stats={stats}
          late={late}
        />
      )}
      {panel === "compare" && (
        <section className="card lab-compare p-5 sm:p-6" aria-labelledby="compare-title">
          <div className="lab-compare-head">
            <div>
              <h2 id="compare-title" className="font-display text-2xl">
                Compare two runs
              </h2>
              <p id="compare-target" className="mt-1 text-sm text-[var(--muted)]">
                Run A is {name} ({fileTrace ? "local CSV" : "synthetic demo"}). Both runs use the {target} FPS
                target ({budget} µs). Run B stays in this tab.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              disabled={busyB}
              onClick={() => secondInput.current?.click()}
            >
              {busyB ? "Reading…" : runB ? "Replace run B" : "Import run B"}
            </button>
          </div>
          <input
            ref={secondInput}
            hidden
            type="file"
            accept=".csv,text/csv"
            aria-describedby="compare-target"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void loadSecond(file);
            }}
          />
          {compareError && (
            <p role="alert" className="mt-3 text-sm text-[var(--warn)]">
              {compareError} {runB ? "Run A and the current run B are unchanged." : "Run A is unchanged."}
            </p>
          )}
          {runB && compared ? (
            <>
              <div className="lab-source mt-4">
                <span>Run B</span>
                <strong>{runB.name}</strong> · {runB.times.length} frames
                <button
                  type="button"
                  onClick={() => {
                    setRunB(null);
                    setCompareError("");
                  }}
                >
                  Clear run B
                </button>
              </div>
              <div className="lab-compare-scroll">
                <table>
                  <caption className="sr-only">Run A compared with run B at {target} FPS</caption>
                  <thead>
                    <tr>
                      <th scope="col">Metric</th>
                      <th scope="col">Run A</th>
                      <th scope="col">Run B</th>
                      <th scope="col">Change from A to B</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Average FPS</th>
                      <td>{fpsText(compared.average.a)}</td>
                      <td>{fpsText(compared.average.b)}</td>
                      <td>{compared.average.label}</td>
                    </tr>
                    <tr>
                      <th scope="row">1% low FPS</th>
                      <td>{compared.low.a === null ? "—" : fpsText(compared.low.a)}</td>
                      <td>{compared.low.b === null ? "—" : fpsText(compared.low.b)}</td>
                      <td>{compared.low.label}</td>
                    </tr>
                    <tr>
                      <th scope="row">Peak frame time</th>
                      <td>{timeText(compared.peak.a)}</td>
                      <td>{timeText(compared.peak.b)}</td>
                      <td>{compared.peak.label}</td>
                    </tr>
                    <tr>
                      <th scope="row">Over budget</th>
                      <td>{shareText(compared.overBudget.a)}</td>
                      <td>{shareText(compared.overBudget.b)}</td>
                      <td>{compared.overBudget.label}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-[var(--muted)]">
              Import a second CSV to compare it with this chart. A file that cannot be read leaves run A in
              place. Clearing run B also leaves run A in place.
            </p>
          )}
        </section>
      )}
      <div className="world-run-title">Practice traces</div>
      <div className="lab-controls">
        <div role="group" aria-label="Demo runs" className="lab-runs">
          {circuits.map((run, i) => (
            <button
              type="button"
              key={run.theme}
              data-run={run.theme}
              disabled={busy}
              aria-pressed={!fileTrace && selected === i}
              onClick={() => {
                setSelected(i);
                setUsingFile(false);
                setStart(0);
                setError("");
              }}
            >
              <svg width="44" height="32" viewBox="0 0 60 40" fill="none" aria-hidden="true">
                <path
                  d={
                    [
                      "M4 29Q0 14 15 17L34 6Q44 2 53 10Q60 18 51 24L40 34H23L20 28Z",
                      "M8 34L3 24L15 7L42 5Q58 5 53 17L47 29L34 34L24 22L17 34Z",
                      "M6 22L19 8L34 18L47 4Q60 7 54 20L47 34H33L22 27L14 35Q4 36 6 22Z",
                    ][i]
                  }
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                {run.name}
                <small>{run.detail}</small>
              </span>
            </button>
          ))}
        </div>
        <label className="lab-target">
          Target
          <select value={target} onChange={(e) => setTarget(Number(e.target.value))}>
            {[30, 60, 90, 120, 144].map((v) => (
              <option key={v} value={v}>
                {v} FPS
              </option>
            ))}
          </select>
          <Icon name="chevronDown" />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-[var(--warn)]">
          {error} Current chart unchanged.
        </p>
      )}
      <div className="lab-source" aria-live="polite">
        <span>{fileTrace ? "Local CSV" : "Synthetic demo"}</span>
        <strong>{name}</strong> · {times.length} frames
        {capture && (
          <button
            className="text-[var(--accent-2)]"
            disabled={busy}
            onClick={() => {
              setUsingFile(!fileTrace);
              setStart(0);
              setError("");
            }}
          >
            {fileTrace ? "Restore demo" : "View imported CSV"}
          </button>
        )}
        {capture && (
          <button
            onClick={() => {
              setCapture(null);
              setUsingFile(false);
              setStart(0);
              setError("");
            }}
          >
            Clear CSV
          </button>
        )}
      </div>
      <dl className="lab-stats" key={circuit.theme + name}>
        {metrics.map(([title, value, caption]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value}</dd>
            <dd>{caption}</dd>
          </div>
        ))}
      </dl>
      <div className="lab-workspace">
        <section className="card lab-chart min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">Frame pacing</h2>
              <p className="text-sm text-[var(--muted)]">
                {fileTrace
                  ? "Imported intervals from your CSV."
                  : "Practice data only. Import a CSV for actual gameplay results."}
              </p>
            </div>
            <button className="btn btn-sm" onClick={() => setStart(Math.floor(peakAt / WINDOW) * WINDOW)}>
              Jump to peak
            </button>
          </div>
          <FrameChart
            key={circuit.theme + name}
            times={times}
            peak={stats.peak}
            budget={budget}
            start={start}
            select={setStart}
          />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
            <p className="text-sm text-[var(--muted)]">
              {times.length > WINDOW ? "Select a section to practice." : "Practicing the full capture."}
            </p>
            <div className="flex items-center gap-3">
              <button
                aria-label="Previous frames"
                className="btn btn-sm"
                disabled={start === 0}
                onClick={() => setStart(start - WINDOW)}
              >
                <Icon name="chevronLeft" />
              </button>
              <span className="font-mono text-xs" aria-live="polite">
                {start + 1}–{end}
              </span>
              <button
                aria-label="Next frames"
                className="btn btn-sm"
                disabled={end >= times.length}
                onClick={() => setStart(start + WINDOW)}
              >
                <Icon name="chevronRight" />
              </button>
            </div>
          </div>
        </section>
        <Challenge
          key={JSON.stringify([name, start, target, times.slice(start, end)])}
          times={times.slice(start, end)}
          start={start}
          budget={budget}
        />
      </div>
      <details className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
        <summary className="cursor-pointer">CSV format, privacy and FPS calculations</summary>
        <p className="mt-2">
          Use one positive interval in milliseconds per row, or a comma-separated capture with one timing
          column named FrameTimeMs, Frame Time (ms), FrameTime, MsBetweenPresents or MsBetweenDisplayChange.
          Limit 5 MiB and 100,000 frames. The file stays in this tab and clears on reload.
        </p>
        <p className="mt-2">
          FPS measures the selected stream. Intervals alone cannot distinguish rendered and generated frames.
          Average FPS is the reciprocal of mean frame time in seconds. The 1% low uses the slowest 1% of
          intervals, rounded up to a whole frame, and stays unavailable below 100 frames. Samples round to the
          nearest microsecond and the budget rounds down. A second CSV is compared with the chart at the same
          target. Higher FPS is a higher rate. A longer peak is a slower frame. Over budget is the share of
          late frames, shown as a relative change and as percentage points.
        </p>
      </details>
    </div>
  );
}
