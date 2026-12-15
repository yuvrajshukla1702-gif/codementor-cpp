export type GpuFields = {
  gpuUtil: number | null;
  memUtil: number | null;
  tempC: number | null;
  fan: number | null;
  coreMHz: number | null;
  memMHz: number | null;
  powerW: number | null;
  powerLimitW: number | null;
  vramUsedMb: number | null;
  vramTotalMb: number | null;
};

export type FanState = "absent" | "present" | "running";

export type HostSensors = {
  cpuTempC: number | null;
  cpuMHz: number | null;
  cpuName: string | null;
  fanRpm: number | null;
  fanState: FanState;
};

export type SensorSample = GpuFields &
  HostSensors & {
    name: string | null;
    cpu: number | null;
    ramUsedGb: number;
    ramTotalGb: number;
  };

const emptyGpu = (): GpuFields => ({
  gpuUtil: null,
  memUtil: null,
  tempC: null,
  fan: null,
  coreMHz: null,
  memMHz: null,
  powerW: null,
  powerLimitW: null,
  vramUsedMb: null,
  vramTotalMb: null,
});

function reading(raw: string, min: number, max: number) {
  if (!raw || /^\[?n\/a\]?$/i.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) return null;
  return value;
}

// nvidia-smi CSV with nounits. The name is queried separately because it can contain commas.
export function parseGpuCsv(line: string): GpuFields | null {
  const fields = line.split(",").map((part) => part.trim());
  if (fields.length !== 10) return null;
  const gpuUtil = reading(fields[0], 0, 100);
  const memUtil = reading(fields[1], 0, 100);
  const tempC = reading(fields[2], 0, 120);
  const fan = reading(fields[3], 0, 150);
  const coreMHz = reading(fields[4], 0, 6000);
  const memMHz = reading(fields[5], 0, 20000);
  const powerW = reading(fields[6], 0, 2000);
  const powerLimitW = reading(fields[7], 0, 2000);
  const vramUsedMb = reading(fields[8], 0, 262144);
  const vramTotalMb = reading(fields[9], 1, 262144);
  if (
    vramUsedMb !== null &&
    vramTotalMb !== null &&
    vramUsedMb > vramTotalMb + 1
  )
    return null;
  if (gpuUtil === null && tempC === null && vramTotalMb === null) return null;
  return {
    gpuUtil,
    memUtil,
    tempC,
    fan,
    coreMHz,
    memMHz,
    powerW,
    powerLimitW,
    vramUsedMb,
    vramTotalMb,
  };
}

export function parseGpuName(text: string) {
  const name = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !/^name$/i.test(line));
  if (!name || name.length > 80) return null;
  return name;
}

export function cpuLoad(
  first: { idle: number; total: number }[],
  second: { idle: number; total: number }[],
) {
  let idle = 0;
  let total = 0;
  const count = Math.min(first.length, second.length);
  for (let i = 0; i < count; i++) {
    idle += second[i].idle - first[i].idle;
    total += second[i].total - first[i].total;
  }
  if (total <= 0) return null;
  const value = (1 - idle / total) * 100;
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return value;
}

function whole(raw: string | undefined) {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

// Windows thermal zones are Kelvin, or tenths of a Kelvin in the high-precision counter.
export function zoneCelsius(hp: number | null, kelvin: number | null) {
  const fromHp =
    hp !== null && hp >= 2000 && hp <= 4500 ? hp / 10 - 273.15 : null;
  const fromKelvin =
    kelvin !== null && kelvin >= 250 && kelvin <= 400 ? kelvin - 273.15 : null;
  const celsius = fromHp ?? fromKelvin;
  if (celsius === null || celsius < 0 || celsius > 120) return null;
  return Math.round((celsius + Number.EPSILON) * 10) / 10;
}

export function parseHostSensors(text: string): HostSensors {
  const fields = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const split = line.indexOf("=");
    if (split <= 0) continue;
    const key = line.slice(0, split).trim();
    if (!/^[A-Za-z]+$/.test(key)) continue;
    fields.set(key, line.slice(split + 1).trim());
  }
  const mhz = whole(fields.get("mhz"));
  const rpm = whole(fields.get("fanRpm"));
  const state = fields.get("fanState");
  const name = (fields.get("cpuName") ?? "").replace(/\s+/g, " ").trim();
  const fanState: FanState =
    state === "running" || state === "present" || state === "absent"
      ? state
      : "absent";
  return {
    cpuTempC: zoneCelsius(whole(fields.get("hp")), whole(fields.get("k"))),
    cpuMHz: mhz !== null && mhz >= 100 && mhz <= 8000 ? mhz : null,
    cpuName: name && name.length <= 80 ? name : null,
    fanRpm: rpm !== null && rpm >= 1 && rpm <= 20000 ? rpm : null,
    fanState,
  };
}

export function pushSample<T>(history: T[], sample: T, limit = 60) {
  const next =
    history.length >= limit
      ? history.slice(history.length - limit + 1)
      : history.slice();
  next.push(sample);
  return next;
}

export function blankSample(partial: Partial<SensorSample> = {}): SensorSample {
  return {
    ...emptyGpu(),
    name: null,
    cpu: null,
    cpuTempC: null,
    cpuMHz: null,
    cpuName: null,
    fanRpm: null,
    fanState: "absent",
    ramUsedGb: 0,
    ramTotalGb: 0,
    ...partial,
  };
}
