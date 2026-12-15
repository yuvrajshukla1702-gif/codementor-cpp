// Saved Phantom Blade Zero options. These are file values, not a measured frame rate.

const QUALITY_KEYS = [
  ["gq.Ind.RayTracingQualityLevel", "Ray tracing"],
  ["gq.Ind.ResolutionQualityLevel", "Resolution quality"],
  ["gq.MotionBlurQualityLevel", "Motion blur"],
  ["gq.ShadowQualityLevel", "Shadows"],
  ["gq.LightingQualityLevel", "Lighting"],
  ["gq.ViewDistanceLevel", "View distance"],
  ["gq.SceneTextureQualityLevel", "Scene textures"],
  ["gq.CharacterTextureQualityLevel", "Character textures"],
  ["gq.SceneMeshQualityLevel", "Scene mesh"],
  ["gq.CharacterMeshQualityLevel", "Character mesh"],
  ["gq.MaterialQualityLevel", "Materials"],
  ["gq.HairQualityLevel", "Hair"],
  ["gq.SceneDetailLevel", "Scene detail"],
  ["gq.EffectQualityLevel", "Effects"],
  ["gq.PostProcessQualityLevel", "Post-processing"],
  ["gq.AmbientOcclusionQualityLevel", "Ambient occlusion"],
  ["gq.AntiAliasQualityLevel", "Anti-aliasing"],
  ["gq.DepthOfFieldQualityLevel", "Depth of field"],
  ["gq.ReflectionQualityLevel", "Reflections"],
] as const;

const FULLSCREEN = ["Fullscreen", "Windowed fullscreen", "Windowed"];

export type PbzQuality = { name: string; level: number };

export type PbzProfile = {
  found: true;
  resolution: { width: number; height: number; confirmed: boolean };
  fullscreenMode: number;
  fullscreenLabel: string;
  vsync: boolean;
  dynamicResolution: boolean;
  hdr: boolean;
  frameCaps: { pluggedIn: number; battery: number; menu: number; background: number };
  graphicsPreset: number;
  qualities: PbzQuality[];
  hardware: { gpu: string; driver: string; vramGb: number; cpu: string; cores: number; ramGb: number } | null;
  measuredFps: null;
};

export function frameCapLabel(value: number) {
  if (value === 0) return "No cap";
  if (!Number.isFinite(value) || value < 0) return "Not saved";
  return (Number.isInteger(value) ? String(value) : value.toFixed(1)) + " FPS";
}

function entries(text: string) {
  const values = new Map<string, string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith(";") || line.startsWith("[")) continue;
    const split = line.indexOf("=");
    if (split <= 0) continue;
    values.set(line.slice(0, split).trim(), line.slice(split + 1).trim());
  }
  return values;
}

function integer(values: Map<string, string>, key: string) {
  const parsed = Number(values.get(key));
  return Number.isFinite(parsed) ? parsed : null;
}

function flag(values: Map<string, string>, key: string) {
  return /^(true|1)$/i.test(values.get(key) ?? "");
}

export function parsePbzSettings(text: string): PbzProfile | { found: false } {
  const values = entries(text);
  const width = integer(values, "ResolutionSizeX");
  const height = integer(values, "ResolutionSizeY");
  const pluggedIn = integer(values, "FrameRateLimit");
  if (width === null || height === null || width < 1 || height < 1 || pluggedIn === null) return { found: false };
  const mode = integer(values, "FullscreenMode") ?? -1;
  const confirmedWidth = integer(values, "LastUserConfirmedResolutionSizeX");
  const confirmedHeight = integer(values, "LastUserConfirmedResolutionSizeY");
  const gpu = values.get("AdapterName");
  const hardware = gpu
    ? {
        gpu,
        driver: values.get("DriverVer") || "Not saved",
        vramGb: integer(values, "VRAMGB") ?? 0,
        cpu: values.get("CPUBrand") || "Not saved",
        cores: integer(values, "NumCores") ?? 0,
        ramGb: integer(values, "RAMGB") ?? 0,
      }
    : null;
  return {
    found: true,
    resolution: {
      width,
      height,
      confirmed: confirmedWidth === width && confirmedHeight === height,
    },
    fullscreenMode: mode,
    fullscreenLabel: FULLSCREEN[mode] ?? "Saved mode " + mode,
    vsync: flag(values, "bUseVSync"),
    dynamicResolution: flag(values, "bUseDynamicResolution"),
    hdr: flag(values, "bUseHDRDisplayOutput"),
    frameCaps: {
      pluggedIn,
      battery: integer(values, "FrameRateLimit_OnBattery") ?? -1,
      menu: integer(values, "FrameRateLimit_InMenu") ?? -1,
      background: integer(values, "FrameRateLimit_WhenBackgrounded") ?? -1,
    },
    graphicsPreset: integer(values, "GraphicsQualityLevel") ?? integer(values, "r.GraphicsQuality") ?? -1,
    qualities: QUALITY_KEYS.flatMap(([key, name]) => {
      const level = integer(values, key);
      return level === null ? [] : [{ name, level }];
    }),
    hardware,
    measuredFps: null,
  };
}
