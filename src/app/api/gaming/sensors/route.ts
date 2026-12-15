import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { allowedRequest } from "@/lib/pc-library";
import {
  cpuLoad,
  parseGpuCsv,
  parseGpuName,
  parseHostSensors,
  type HostSensors,
  type SensorSample,
} from "@/lib/hw-monitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = promisify(execFile);
const powershell = path.join(
  process.env.SystemRoot || "C:\\Windows",
  "System32",
  "WindowsPowerShell",
  "v1.0",
  "powershell.exe",
);
// Fixed read-only query. Nothing from the request is interpolated into it.
const hostScript = [
  "$ErrorActionPreference='SilentlyContinue'",
  "$bestHp=$null; $bestK=$null; $bestC=-999.0",
  "foreach ($zone in @(Get-CimInstance -ClassName Win32_PerfFormattedData_Counters_ThermalZoneInformation)) {",
  "  $hp=$null; $k=$null; $c=$null",
  "  if ($null -ne $zone.HighPrecisionTemperature -and [string]$zone.HighPrecisionTemperature -match '^[0-9]+$') { $hp=[int]$zone.HighPrecisionTemperature }",
  "  if ($null -ne $zone.Temperature -and [string]$zone.Temperature -match '^[0-9]+$') { $k=[int]$zone.Temperature }",
  "  if ($null -ne $hp -and $hp -ge 2000 -and $hp -le 4500) { $c=$hp/10 - 273.15 }",
  "  elseif ($null -ne $k -and $k -ge 250 -and $k -le 400) { $c=$k - 273.15 }",
  "  if ($null -ne $c -and $c -gt $bestC) { $bestC=$c; $bestHp=$hp; $bestK=$k }",
  "}",
  "$rpm=$null; $state='absent'",
  "foreach ($fan in @(Get-CimInstance Win32_Fan)) {",
  "  if ($state -eq 'absent') { $state='present' }",
  "  if ($fan.ActiveCooling -eq $true -or $fan.Availability -eq 3) { $state='running' }",
  "  if ($null -ne $fan.DesiredSpeed -and [string]$fan.DesiredSpeed -match '^[0-9]+$') { $n=[int]$fan.DesiredSpeed; if ($n -gt 0 -and ($null -eq $rpm -or $n -gt $rpm)) { $rpm=$n } }",
  "}",
  "$mhz=$null",
  "try { $sample=(Get-Counter -Counter '\\Processor Information(_Total)\\Processor Frequency' -ErrorAction Stop).CounterSamples[0].CookedValue; if ($sample -gt 0) { $mhz=[int][math]::Round($sample) } } catch {}",
  "$cpu=Get-CimInstance Win32_Processor | Select-Object -First 1",
  "if ($null -eq $mhz -and $null -ne $cpu.CurrentClockSpeed) { $mhz=[int]$cpu.CurrentClockSpeed }",
  "$name=''",
  "if ($null -ne $cpu.Name) { $name=([string]$cpu.Name).Trim() }",
  "Write-Output ('hp=' + $(if ($null -eq $bestHp) {''} else {$bestHp}))",
  "Write-Output ('k=' + $(if ($null -eq $bestK) {''} else {$bestK}))",
  "Write-Output ('mhz=' + $(if ($null -eq $mhz) {''} else {$mhz}))",
  "Write-Output ('fanRpm=' + $(if ($null -eq $rpm) {''} else {$rpm}))",
  "Write-Output ('fanState=' + $state)",
  "Write-Output ('cpuName=' + $name)",
].join("\n");
const gpuArgs = [
  "--query-gpu=utilization.gpu,utilization.memory,temperature.gpu,fan.speed,clocks.gr,clocks.mem,power.draw,power.limit,memory.used,memory.total",
  "--format=csv,noheader,nounits",
];

function snap() {
  return os.cpus().map((cpu) => {
    const times = cpu.times;
    return {
      idle: times.idle,
      total: times.user + times.nice + times.sys + times.idle + times.irq,
    };
  });
}

async function nvidia(args: string[]) {
  try {
    const result = await run("nvidia-smi", args, {
      timeout: 4000,
      windowsHide: true,
    });
    return result.stdout;
  } catch {
    return "";
  }
}

const emptyHost = (): HostSensors => ({
  cpuTempC: null,
  cpuMHz: null,
  cpuName: null,
  fanRpm: null,
  fanState: "absent",
});
let hostCache: { at: number; value: HostSensors } | null = null;
let hostFlight: Promise<HostSensors> | null = null;

async function readHost() {
  try {
    const result = await run(
      powershell,
      ["-NoProfile", "-NonInteractive", "-Command", hostScript],
      { timeout: 8000, windowsHide: true },
    );
    return parseHostSensors(result.stdout);
  } catch {
    return emptyHost();
  }
}

function hostReading() {
  if (hostCache && Date.now() - hostCache.at < 4000) {
    return Promise.resolve(hostCache.value);
  }
  if (!hostFlight) {
    hostFlight = readHost()
      .then((value) => {
        hostCache = { at: Date.now(), value };
        return value;
      })
      .finally(() => {
        hostFlight = null;
      });
  }
  return hostFlight;
}

async function sample(): Promise<SensorSample> {
  const first = snap();
  const [gpuText, nameText, host] = await Promise.all([
    nvidia(gpuArgs),
    nvidia(["--query-gpu=name", "--format=csv,noheader"]),
    hostReading(),
    new Promise((resolve) => setTimeout(resolve, 200)),
  ]);
  const line =
    gpuText
      .split(/\r?\n/)
      .map((item) => item.trim())
      .find(Boolean) ?? "";
  const gpu = parseGpuCsv(line);
  const total = os.totalmem();
  const used = Math.max(0, total - os.freemem());
  return {
    name: parseGpuName(nameText),
    gpuUtil: gpu?.gpuUtil ?? null,
    memUtil: gpu?.memUtil ?? null,
    tempC: gpu?.tempC ?? null,
    fan: gpu?.fan ?? null,
    coreMHz: gpu?.coreMHz ?? null,
    memMHz: gpu?.memMHz ?? null,
    powerW: gpu?.powerW ?? null,
    powerLimitW: gpu?.powerLimitW ?? null,
    vramUsedMb: gpu?.vramUsedMb ?? null,
    vramTotalMb: gpu?.vramTotalMb ?? null,
    cpu: cpuLoad(first, snap()),
    cpuTempC: host.cpuTempC,
    cpuMHz: host.cpuMHz,
    cpuName: host.cpuName,
    fanRpm: host.fanRpm,
    fanState: host.fanState,
    ramUsedGb: used / 1024 ** 3,
    ramTotalGb: total / 1024 ** 3,
  };
}

export async function GET(request: Request) {
  if (process.platform !== "win32" || !allowedRequest(request.headers, false)) {
    return Response.json(
      { error: "Open Gaming Lab on this Windows PC to read sensors." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  return Response.json(await sample(), {
    headers: { "Cache-Control": "no-store" },
  });
}
