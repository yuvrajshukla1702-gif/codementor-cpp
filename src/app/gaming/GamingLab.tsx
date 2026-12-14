"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { analyze, circuits, longestRun, MAX_BYTES, readTrace, WINDOW } from "@/lib/frame-times";
import { FrameChart } from "./FrameChart";
import { CircuitScene } from "./CircuitScene";

function Challenge({ times, start, budget }: { times: number[]; start: number; budget: number }) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = Number(answer) === longestRun(times, budget);
  return (
    <section id="lab-quest" className="card lab-quest flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="eyebrow !text-[var(--accent-2)]">C++ quest · Arrays</span>
        <span className="chip chip-brand">Easy</span>
      </div>
      <div>
        <h2 className="font-display text-2xl">Longest Smooth Streak</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          How many consecutive frames stay at or below <strong className="text-[var(--ink)]">{budget} µs</strong> in the longest run?
        </p>
      </div>
      <div>
        <div className="mb-2 flex justify-between text-xs text-[var(--muted)]">
          <span>Frames {start + 1}–{start + times.length}</span>
          <span>1 ms = 1,000 µs</span>
        </div>
        <ol className="grid grid-cols-5 gap-1.5">
          {times.map((time, i) => (
            <li key={i} className={"flex min-h-11 flex-col items-center justify-center rounded-lg border py-1 font-mono text-xs " +
              (time <= budget ? "border-lime-400/15 bg-lime-400/5 text-[var(--accent)]" : "border-amber-300/20 bg-amber-400/5 text-[var(--warn)]")}>
              <span className={time > 99999 ? "break-all text-[10px]" : ""}>{time}</span>
              <span className="text-[10px]">{time <= budget ? "OK" : "Late"}</span>
            </li>
          ))}
        </ol>
      </div>
      <form onSubmit={e => { e.preventDefault(); setChecked(true); }} className="flex gap-2">
        <input className="input min-w-0" aria-label="Longest streak in frames" placeholder="Your answer" type="number"
          min={0} max={times.length} required value={answer}
          onChange={e => { setAnswer(e.target.value); setChecked(false); }} />
        <button type="submit" className="btn">Check</button>
      </form>
      <div aria-live="polite" className="text-sm">
        {checked && (correct ?
          <p className="text-[var(--accent)]">Correct! Try it in C++ with seven test cases.</p> :
          <p className="text-[var(--warn)]">Try again. A late frame breaks the current run.</p>)}
      </div>
      <details className="-mt-3 text-sm text-[var(--muted)]">
        <summary className="cursor-pointer text-[var(--accent-2)]">Hint in Hinglish</summary>
        <p className="mt-2">Har OK frame pe count badhao. Late frame aate hi count zero karo. Sabse bada count yaad rakho.</p>
      </details>
      <Link href="/practice/smooth-streak" className="btn btn-primary mt-auto w-full">
        Solve in C++
      </Link>
      <p className="-mt-2 text-center text-xs text-[var(--muted)]">The judge uses fixed examples, including the first demo run.</p>
    </section>
  );
}

export function GamingLab() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(0);
  const [capture, setCapture] = useState<{times: number[]; name: string} | null>(null);
  const [usingFile, setUsingFile] = useState(false);
  const [paused, setPaused] = useState(false);
  const circuit = circuits[selected];
  const fileTrace = usingFile ? capture : null;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(60);
  const [start, setStart] = useState(0);
  const { times, name } = fileTrace ?? circuit;
  const budget = Math.floor(1e6 / target);
  const stats = useMemo(() => analyze(times), [times]);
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

  const metrics = [
    ["Average FPS", stats.average.toFixed(1), "Across all intervals"],
    ["1% low FPS", stats.low?.toFixed(1) ?? "—", stats.low === null ? "Needs 100 frames" : "Slowest 1% of frames"],
    ["Peak frame time", (stats.peak / 1000).toFixed(2) + " ms", "Frame " + (peakAt + 1)],
    ["Over budget", (late * 100 / times.length).toFixed(1) + "%", late + " of " + times.length + " frames"],
  ];
  return (
    <div className="gaming-hub" data-theme={circuit.theme} data-paused={paused}>
      <div className="lab-wipe" aria-hidden="true"><i /><i /><i /></div>
      <header className="circuit-hero">
        <CircuitScene key={circuit.theme} />
        <div className="circuit-copy">
          <span className="lab-kicker"><Icon name="gamepad" size={20} /> CodeMentor Arcade</span>
          <h1>Gaming <em>Lab</em></h1>
          <p>Spot the stutter. Trace the frames. Solve the C++ quest.</p>
          <div className="circuit-actions">
            <button className="btn btn-primary" onClick={() => {
              const quest = document.getElementById("lab-quest");
              quest?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
              quest?.querySelector("input")?.focus({ preventScroll: true });
            }}>Play challenge</button>
            <button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5" />
              </svg>
              {busy ? "Reading…" : "Import CSV"}
            </button>
          </div>
          <input ref={fileInput} hidden type="file" accept=".csv,text/csv" onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }} />
        </div>
        <button className="lab-motion" aria-label={paused ? "Resume animation" : "Pause animation"}
          title={paused ? "Resume animation" : "Pause animation"} onClick={() => setPaused(v => !v)}>
          {paused ? <Icon name="play" /> : <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 2h3v12H3zm7 0h3v12h-3z" /></svg>}
        </button>
      </header>
      <div className="lab-controls">
        <div role="group" aria-label="Demo runs" className="lab-runs">
          {circuits.map((run, i) => (
            <button type="button" key={run.theme} data-run={run.theme}
              disabled={busy} aria-pressed={!fileTrace && selected === i}
              onClick={() => {
                setSelected(i);
                setUsingFile(false);
                setStart(0);
                setError("");
              }}>
              <svg width="44" height="32" viewBox="0 0 60 40" fill="none" aria-hidden="true">
                <path d={[
                  "M4 29Q0 14 15 17L34 6Q44 2 53 10Q60 18 51 24L40 34H23L20 28Z",
                  "M8 34L3 24L15 7L42 5Q58 5 53 17L47 29L34 34L24 22L17 34Z",
                  "M6 22L19 8L34 18L47 4Q60 7 54 20L47 34H33L22 27L14 35Q4 36 6 22Z",
                ][i]} stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
              </svg>
              <span>{run.name}<small>{run.detail}</small></span>
            </button>
          ))}
        </div>
        <label className="lab-target">Target
          <select value={target} onChange={e => setTarget(Number(e.target.value))}>
            {[30, 60, 90, 120, 144].map(v => <option key={v} value={v}>{v} FPS</option>)}
          </select>
          <Icon name="chevronDown" />
        </label>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-[var(--warn)]">{error} Current chart unchanged.</p>}
      <div className="lab-source" aria-live="polite">
        <span>{fileTrace ? "Local CSV" : "Synthetic demo"}</span>
        <strong>{name}</strong> · {times.length} frames
        {capture && <button className="text-[var(--accent-2)]" disabled={busy}
          onClick={() => { setUsingFile(!fileTrace); setStart(0); setError(""); }}>
          {fileTrace ? "Restore demo" : "View imported CSV"}</button>}
        {capture && <button onClick={() => {
          setCapture(null); setUsingFile(false); setStart(0); setError("");
        }}>Clear CSV</button>}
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
            <h2 className="font-display text-2xl">Frame pacing</h2>
            <button className="btn btn-sm" onClick={() => setStart(Math.floor(peakAt / WINDOW) * WINDOW)}>Jump to peak</button>
          </div>
          <FrameChart key={circuit.theme + name} times={times} peak={stats.peak} budget={budget} start={start} select={setStart} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
            <p className="text-sm text-[var(--muted)]">{times.length > WINDOW ? "Select a section to practice." : "Practicing the full capture."}</p>
            <div className="flex items-center gap-3">
              <button aria-label="Previous frames" className="btn btn-sm" disabled={start === 0} onClick={() => setStart(start - WINDOW)}><Icon name="chevronLeft" /></button>
              <span className="font-mono text-xs" aria-live="polite">{start + 1}–{end}</span>
              <button aria-label="Next frames" className="btn btn-sm" disabled={end >= times.length} onClick={() => setStart(start + WINDOW)}><Icon name="chevronRight" /></button>
            </div>
          </div>
        </section>
        <Challenge key={JSON.stringify([name, start, target, times.slice(start, end)])} times={times.slice(start, end)} start={start} budget={budget} />
      </div>
      <details className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
        <summary className="cursor-pointer">CSV format, privacy and FPS calculations</summary>
        <p className="mt-2">Use one positive interval in milliseconds per row, or a comma-separated capture with one timing column named FrameTimeMs, Frame Time (ms), FrameTime, MsBetweenPresents or MsBetweenDisplayChange. Limit 5 MiB and 100,000 frames. The file stays in this tab and clears on reload.</p>
        <p className="mt-2">FPS measures the selected stream. Intervals alone cannot distinguish rendered and generated frames. Average FPS is the reciprocal of mean frame time in seconds. The 1% low uses the slowest 1% of intervals, rounded up to a whole frame. Samples round to the nearest microsecond and the budget rounds down.</p>
      </details>
    </div>
  );
}
