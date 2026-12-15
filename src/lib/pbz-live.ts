// Current machine readings and libraries shipped with the install.
// A GPU sample is not a Phantom Blade Zero frame-time capture.

export type GpuSample = {
  util: number;
  tempC: number;
  vramUsedMb: number;
  vramTotalMb: number;
};

export type PbzFeatures = {
  dlss: boolean;
  frameGeneration: boolean;
  reflex: boolean;
  rayReconstruction: boolean;
};

export type PbzLive = {
  gameRunning: boolean | null;
  gpu: GpuSample | null;
  cpuPercent: number | null;
  memory: { usedGb: number; totalGb: number };
  features: PbzFeatures;
};

export function parseNvidiaQuery(text: string): GpuSample | null {
  const line = text.split(/\r?\n/).map(item => item.trim()).find(item => item && !item.startsWith("NVIDIA-SMI"));
  if (!line) return null;
  const [util, tempC, vramUsedMb, vramTotalMb] = line.split(",").map(item => Number(item.trim()));
  if (![util, tempC, vramUsedMb, vramTotalMb].every(Number.isFinite)) return null;
  if (util < 0 || util > 100 || tempC < 0 || tempC > 130 || vramUsedMb < 0 || vramTotalMb <= 0 || vramUsedMb > vramTotalMb + 1) {
    return null;
  }
  return { util, tempC, vramUsedMb, vramTotalMb };
}

export function gameIsRunning(text: string) {
  const token = text.trim().split(/\r?\n/).map(line => line.trim().toLowerCase()).filter(Boolean).at(-1);
  if (token === "running") return true;
  if (token === "stopped") return false;
  return text.split(/\r?\n/).some(line => /^\s*"?PBZ\.exe"?\s*,/i.test(line));
}

export function liveCaption(gameRunning: boolean | null) {
  if (gameRunning === true) {
    return "Phantom Blade Zero is running. GPU load, temperature, and VRAM are the card right now. They are not a logged FPS or 1% low.";
  }
  if (gameRunning === false) {
    return "Phantom Blade Zero is not running. GPU load, temperature, and VRAM are the desktop, not gameplay.";
  }
  return "The game process was not checked. GPU figures are the card right now, not a logged FPS.";
}

export function featureNote(features: PbzFeatures, rayTracingLevel: number | null) {
  if (!features.rayReconstruction) return "Ray Reconstruction was not found in this install.";
  if (rayTracingLevel === 0) {
    return "Ray Reconstruction is in the install. Ray tracing is saved as 0, so the settings file does not show it turned on.";
  }
  return "Ray Reconstruction is in the install. The saved settings do not say whether it is enabled.";
}

export function percentLabel(value: number) {
  return Math.round(value) + "%";
}

export function tempLabel(celsius: number) {
  const rounded = Math.round(celsius * 10) / 10;
  return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + "°C";
}

export function vramLabel(usedMb: number, totalMb: number) {
  const gb = (mb: number) => (mb / 1024).toFixed(1);
  return gb(usedMb) + " / " + gb(totalMb) + " GB";
}

export function memoryLabel(usedGb: number, totalGb: number) {
  return usedGb.toFixed(1) + " / " + totalGb.toFixed(1) + " GB";
}
