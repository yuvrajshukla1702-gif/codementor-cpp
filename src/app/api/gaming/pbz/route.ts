import { execFile } from "child_process";
import { stat, readFile } from "fs/promises";
import os from "os";
import path from "path";
import { promisify } from "util";
import { NextResponse } from "next/server";
import { gameIsRunning, parseNvidiaQuery, type PbzFeatures, type PbzLive } from "@/lib/pbz-live";
import { parsePbzSettings } from "@/lib/pbz-settings";

const run = promisify(execFile);

const settingsPath = path.join(
  os.homedir(),
  "AppData",
  "Local",
  "ProjectPBZ",
  "Saved",
  "Config",
  "Windows",
  "GameUserSettings.ini",
);
const installPath = path.join("C:", "Games", "Phantom Blade Zero");
const featureFiles = {
  dlss: ["Engine", "Plugins", "Runtime", "Nvidia", "DLSS", "Binaries", "ThirdParty", "Win64", "nvngx_dlss.dll"],
  frameGeneration: ["Engine", "Plugins", "Runtime", "Nvidia", "StreamlineCore", "Binaries", "ThirdParty", "Win64", "nvngx_dlssg.dll"],
  reflex: ["Engine", "Plugins", "Runtime", "Nvidia", "StreamlineCore", "Binaries", "ThirdParty", "Win64", "sl.reflex.dll"],
  rayReconstruction: ["Engine", "Plugins", "Runtime", "Nvidia", "DLSS", "Binaries", "ThirdParty", "Win64", "nvngx_dlssd.dll"],
} as const;

async function exists(file: string) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function cpuPercent() {
  const read = () => os.cpus().map(cpu => {
    const times = cpu.times;
    const total = times.user + times.nice + times.sys + times.idle + times.irq;
    return { idle: times.idle, total };
  });
  const first = read();
  await new Promise(resolve => setTimeout(resolve, 250));
  const second = read();
  let idle = 0;
  let total = 0;
  for (let i = 0; i < first.length; i++) {
    const next = second[i];
    if (!next) continue;
    idle += next.idle - first[i].idle;
    total += next.total - first[i].total;
  }
  if (total <= 0) return null;
  return (1 - idle / total) * 100;
}

async function readLive(): Promise<PbzLive> {
  const [gpuText, taskText, cpu, features] = await Promise.all([
    run("nvidia-smi", [
      "--query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total",
      "--format=csv,noheader,nounits",
    ], { timeout: 4000, windowsHide: true }).then(result => result.stdout, () => ""),
    run("powershell", ["-NoProfile", "-Command", "if (Get-Process -Name PBZ -ErrorAction SilentlyContinue) { 'running' } else { 'stopped' }"], { timeout: 5000, windowsHide: true })
      .then(result => result.stdout, () => null),
    cpuPercent(),
    Promise.all((Object.keys(featureFiles) as (keyof PbzFeatures)[]).map(async key => {
      const present = await exists(path.join(installPath, ...featureFiles[key]));
      return [key, present] as const;
    })),
  ]);
  const total = os.totalmem();
  const used = Math.max(0, total - os.freemem());
  return {
    gameRunning: taskText === null ? null : gameIsRunning(taskText),
    gpu: parseNvidiaQuery(gpuText),
    cpuPercent: cpu,
    memory: { usedGb: used / 1024 ** 3, totalGb: total / 1024 ** 3 },
    features: Object.fromEntries(features) as PbzFeatures,
  };
}

export async function GET() {
  let installFound = false;
  try {
    const install = await stat(installPath);
    installFound = install.isDirectory();
  } catch {
    installFound = false;
  }
  const live = await readLive();
  try {
    const text = await readFile(settingsPath, "utf8");
    if (text.length > 65536) {
      return NextResponse.json({ found: false, installFound, live, reason: "The settings file is larger than expected." });
    }
    const profile = parsePbzSettings(text);
    return NextResponse.json({ ...profile, installFound, live });
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    return NextResponse.json(
      { found: false, installFound, live, reason: missing ? undefined : "Could not read the saved settings." },
      { status: missing ? 200 : 500 },
    );
  }
}
