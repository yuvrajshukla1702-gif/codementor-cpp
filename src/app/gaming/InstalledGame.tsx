"use client";

import { useEffect, useState } from "react";
import { featureNote, liveCaption, memoryLabel, percentLabel, tempLabel, vramLabel, type PbzLive } from "@/lib/pbz-live";
import { frameCapLabel, type PbzProfile } from "@/lib/pbz-settings";

type Report = (PbzProfile & { installFound: boolean; live: PbzLive }) | { found: false; installFound?: boolean; reason?: string; live?: PbzLive };

const featureNames = [
  ["dlss", "DLSS"],
  ["frameGeneration", "Frame Generation"],
  ["reflex", "Reflex"],
  ["rayReconstruction", "Ray Reconstruction"],
] as const;

export function InstalledGame() {
  const [local,setLocal] = useState<boolean|null>(null);
  useEffect(()=>{setLocal(["localhost","127.0.0.1","[::1]"].includes(window.location.hostname));},[]);
  if (local === null) return null;
  if (!local) return <section className="card lab-game world-history">
    <h2>Local PC required</h2>
    <p>Open Gaming Lab on localhost in the Windows project to read saved Phantom Blade Zero settings and current PC sensors. You can compare CSV files here.</p>
  </section>;
  return <DeviceReport/>;
}

function DeviceReport() {
  const [report, setReport] = useState<Report | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  function load() {
    setRefreshing(true);
    return fetch("/api/gaming/pbz")
      .then(async response => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<Report>;
      })
      .then(body => { setReport(body); setFailed(false); })
      .catch(() => setFailed(true))
      .finally(() => setRefreshing(false));
  }

  useEffect(() => { void load(); }, []);

  return (
    <section className="card lab-game p-5 sm:p-6" aria-labelledby="pbz-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="eyebrow !text-[var(--accent)]">This PC</span>
          <h2 id="pbz-title" className="mt-1 font-display text-2xl">Phantom Blade Zero</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip">{failed ? "Unavailable" : !report ? "Reading" : report.found ? "Saved settings" : "Not found"}</span>
          <button type="button" className="btn btn-sm" disabled={refreshing} onClick={() => void load()}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>
      {failed && <p className="mt-3 text-sm text-[var(--warn)]" role="alert">Saved settings could not be read. The practice chart is unchanged.</p>}
      {!failed && !report && <p className="mt-3 text-sm text-[var(--muted)]">Reading the saved graphics file…</p>}
      {report && !report.found && (
        <p className="mt-3 text-sm text-[var(--muted)]">
          {report.installFound ? "The install folder is here, but the saved graphics file was not readable." : "Phantom Blade Zero was not found in C:\\Games\\Phantom Blade Zero."}
          {" "}No frame rate is shown for it.
        </p>
      )}
      {report && report.found && (
        <>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
            {report.installFound ? "Installed at C:\\Games\\Phantom Blade Zero." : "The saved graphics file is present. The install folder was not found."}
            {" "}These are the options the game last wrote. They are not a live FPS, temperature, or VRAM reading.
          </p>
          <dl className="lab-game-grid">
            <div>
              <dt>Output</dt>
              <dd>{report.resolution.width} × {report.resolution.height}</dd>
              <dd>{report.resolution.confirmed ? "Last confirmed size" : "Not the last confirmed size"}</dd>
            </div>
            <div>
              <dt>Display</dt>
              <dd>{report.fullscreenLabel}</dd>
              <dd>{report.vsync ? "VSync on" : "VSync off"} · {report.hdr ? "HDR on" : "HDR off"}</dd>
            </div>
            <div>
              <dt>Plugged in</dt>
              <dd>{frameCapLabel(report.frameCaps.pluggedIn)}</dd>
              <dd>Menu {frameCapLabel(report.frameCaps.menu)}</dd>
            </div>
            <div>
              <dt>Battery / background</dt>
              <dd>{frameCapLabel(report.frameCaps.battery)}</dd>
              <dd>Background {frameCapLabel(report.frameCaps.background)}</dd>
            </div>
          </dl>
          {report.hardware && (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Hardware recorded by the game — {report.hardware.gpu}, {report.hardware.vramGb || "unknown"} GB VRAM, driver {report.hardware.driver}. {report.hardware.cpu}, {report.hardware.cores || "unknown"} cores, {report.hardware.ramGb || "unknown"} GB RAM.
            </p>
          )}
          <p className="mt-2 text-sm text-[var(--muted)]">
            Gameplay FPS and 1% low are not measured. Temperature and VRAM in Right now are the card at this moment, and they describe the game only while it is running. A steady 60 rendered FPS allows about 16.67 ms per frame. The chart below is a practice trace until you import a capture from this game.
            {report.dynamicResolution ? " Dynamic resolution is on." : " Dynamic resolution is off."}
            {report.graphicsPreset === -1 ? " The graphics preset is custom." : ` The graphics preset is saved as ${report.graphicsPreset}.`}
          </p>
          <ul className="lab-qualities" aria-label="Saved quality levels">
            {report.qualities.map(item => (
              <li key={item.name}><span>{item.name}</span> {item.level}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-[var(--muted)]">Quality numbers are the saved levels. The in-game menu names were not opened, so a number is not labeled Low or Epic.</p>
          {report.live && <LiveNow live={report.live} rayTracing={report.qualities.find(item => item.name === "Ray tracing")?.level ?? null} />}
        </>
      )}
      {report && !report.found && report.live && <LiveNow live={report.live} rayTracing={null} />}
    </section>
  );
}

function LiveNow({ live, rayTracing }: { live: PbzLive; rayTracing: number | null }) {
  const gpu = live.gpu;
  return (
    <div className="mt-5 border-t border-[var(--line)] pt-5">
      <h3 className="font-display text-xl">Right now</h3>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">{liveCaption(live.gameRunning)}</p>
      <dl className="lab-game-grid">
        <div>
          <dt>Game</dt>
          <dd>{live.gameRunning === null ? "Not checked" : live.gameRunning ? "Running" : "Not running"}</dd>
          <dd>PBZ.exe</dd>
        </div>
        <div>
          <dt>GPU load</dt>
          <dd>{gpu ? percentLabel(gpu.util) : "Unavailable"}</dd>
          <dd>{live.cpuPercent === null ? "CPU not sampled" : "CPU " + percentLabel(live.cpuPercent)}</dd>
        </div>
        <div>
          <dt>GPU temperature</dt>
          <dd>{gpu ? tempLabel(gpu.tempC) : "Unavailable"}</dd>
          <dd>Sensor on the card</dd>
        </div>
        <div>
          <dt>VRAM</dt>
          <dd>{gpu ? vramLabel(gpu.vramUsedMb, gpu.vramTotalMb) : "Unavailable"}</dd>
          <dd>RAM {memoryLabel(live.memory.usedGb, live.memory.totalGb)}</dd>
        </div>
      </dl>
      <ul className="lab-qualities" aria-label="Libraries in the Phantom Blade Zero install">
        {featureNames.map(([key, name]) => (
          <li key={key}><span>{name}</span> {live.features[key] ? "present" : "not in this install"}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[var(--muted)]">{featureNote(live.features, rayTracing)} A present library is not the same as the option being turned on.</p>
    </div>
  );
}
