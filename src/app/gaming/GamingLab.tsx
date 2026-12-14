"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { analyze, demoTrace, longestRun, MAX_BYTES, readTrace, WINDOW } from "@/lib/frame-times";
import { FrameChart } from "./FrameChart";

function Challenge({ times, start, budget }: { times: number[]; start: number; budget: number }) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = Number(answer) === longestRun(times, budget);
  return (
    <section className="card flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="eyebrow !text-[var(--accent-2)]">Arrays / C++</span>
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
        Solve in C++ <Icon name="arrowRight" size={16} />
      </Link>
      <p className="-mt-2 text-center text-xs text-[var(--muted)]">The judge uses fixed examples, including the first demo run.</p>
    </section>
  );
}

const initial = { times: demoTrace, name: "Synthetic demo" };

export function GamingLab() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [trace, setTrace] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(60);
  const [start, setStart] = useState(0);
  const { times, name } = trace;
  const budget = Math.floor(1e6 / target);
  const stats = useMemo(() => analyze(times), [times]);
  const late = useMemo(() => times.reduce((n, t) => n + Number(t > budget), 0), [times, budget]);
  const end = Math.min(start + WINDOW, times.length);
  const peakAt = times.indexOf(stats.peak);

  async function load(file: File) {
    setBusy(true);
    try {
      if (file.size > MAX_BYTES) throw new Error("Choose a CSV up to 5 MiB.");
      setTrace({ times: readTrace(await file.text()), name: file.name });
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
    <div className="mx-auto max-w-[1240px] py-4 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="eyebrow flex items-center gap-2 !text-[var(--accent)]">
            <Icon name="gamepad" size={21} /> Gaming Lab
          </div>
          <h1 className="font-display mt-2 text-3xl tracking-tight sm:text-4xl">From frames to code</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Explore frame pacing, then turn a section of the chart into an arrays challenge.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-[var(--muted)]">Target
            <select className="input !w-auto" value={target} onChange={e => setTarget(Number(e.target.value))}>
              {[30, 60, 90, 120, 144].map(v => <option key={v} value={v}>{v} FPS</option>)}
            </select>
          </label>
          <input type="file" ref={fileInput} accept=".csv,text/csv" hidden onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }} />
          <button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
            {busy ? "Reading…" : "Import CSV"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-[var(--warn)]">{error} Current chart unchanged.</p>}
      <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
        <span className="chip max-w-full"><span className="truncate">{name}</span></span>
        <span>{times.length} frames</span>
        {trace !== initial && <button className="text-[var(--accent-2)]" disabled={busy}
          onClick={() => { setTrace(initial); setStart(0); setError(""); }}>Restore demo</button>}
      </div>
      <dl className="card my-4 grid grid-cols-2 overflow-hidden md:grid-cols-4">
        {metrics.map(([title, value, caption], i) => (
          <div key={title} className={"border-[var(--line)] p-4 sm:p-5 " + (i % 2 ? "border-l " : "md:border-l first:md:border-l-0 ") + (i > 1 ? "border-t md:border-t-0" : "")}>
            <dt className="text-sm text-[var(--muted)]">{title}</dt>
            <dd className={"font-display my-1 break-words text-2xl tabular-nums sm:text-3xl " + (i === 0 ? "text-[var(--accent)]" : "")}>{value}</dd>
            <dd className="text-xs text-[var(--muted)]">{caption}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_390px]">
        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">Frame pacing</h2>
            <button className="btn btn-sm" onClick={() => setStart(Math.floor(peakAt / WINDOW) * WINDOW)}>Jump to peak</button>
          </div>
          <FrameChart times={times} peak={stats.peak} budget={budget} start={start} select={setStart} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
            <p className="text-sm text-[var(--muted)]">{times.length > WINDOW ? "Select a section to practice." : "Practicing the full capture."}</p>
            <div className="flex items-center gap-3">
              <button aria-label="Previous frames" className="btn btn-sm" disabled={start === 0} onClick={() => setStart(start - WINDOW)}><Icon name="chevronLeft" /></button>
              <span className="font-mono text-xs" aria-live="polite">{start + 1}–{end}</span>
              <button aria-label="Next frames" className="btn btn-sm" disabled={end >= times.length} onClick={() => setStart(start + WINDOW)}><Icon name="chevronRight" /></button>
            </div>
          </div>
        </section>
        <Challenge key={JSON.stringify([start, target, times.slice(start, end)])} times={times.slice(start, end)} start={start} budget={budget} />
      </div>
      <details className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
        <summary className="cursor-pointer">CSV format, privacy and FPS calculations</summary>
        <p className="mt-2">Use one positive interval in milliseconds per row, or a comma-separated capture with one timing column named FrameTimeMs, Frame Time (ms), FrameTime, MsBetweenPresents or MsBetweenDisplayChange. Limit 5 MiB and 100,000 frames. The file stays in this tab and clears on reload.</p>
        <p className="mt-2">FPS measures the selected stream. Intervals alone cannot distinguish rendered and generated frames. Average FPS is the reciprocal of mean frame time in seconds. The 1% low uses the slowest 1% of intervals, rounded up to a whole frame. Samples round to the nearest microsecond and the budget rounds down.</p>
      </details>
    </div>
  );
}
