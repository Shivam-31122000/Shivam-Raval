// Visual quality tiers and device capability detection.

export type Quality = "high" | "balanced" | "performance" | "off";

export interface QualitySettings {
  dpr: [number, number];
  particles: number;
  bloom: boolean;
  shadows: boolean;
  antialias: boolean;
  /** Draw optional decorative meshes (extra panels, rings, debris). */
  detail: boolean;
}

export const QUALITY: Record<Exclude<Quality, "off">, QualitySettings> = {
  high: { dpr: [1, 1.75], particles: 1600, bloom: true, shadows: false, antialias: true, detail: true },
  balanced: { dpr: [0.9, 1.3], particles: 900, bloom: false, shadows: false, antialias: true, detail: true },
  performance: { dpr: [0.65, 1], particles: 380, bloom: false, shadows: false, antialias: false, detail: false },
};

export const QUALITY_LABELS: Record<Quality, string> = {
  high: "High quality",
  balanced: "Balanced",
  performance: "Performance",
  off: "3D off (classic)",
};

const STORAGE_KEY = "sr.quality";

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** GPU name, when the browser exposes it (used to pick a sensible default). */
function gpuName(): string {
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch {
    return "";
  }
}

export function detectQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const gpu = gpuName();
  const strongGpu = /RTX|GTX 1[6-9]|GTX [2-9]\d|Radeon RX|Radeon Pro|Apple M\d|Arc A/i.test(gpu);
  const weakGpu = /Intel\(R\) (UHD|HD) Graphics|Mali|Adreno \(TM\) [1-5]|PowerVR|SwiftShader|llvmpipe/i.test(gpu);

  if (coarse || small) return strongGpu || (cores >= 8 && memory >= 8 && !weakGpu) ? "balanced" : "performance";
  if (weakGpu || cores <= 4 || memory <= 4) return "performance";
  if (strongGpu) return "high";
  return "balanced";
}

export function loadQuality(): Quality | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "high" || v === "balanced" || v === "performance" || v === "off" ? v : null;
  } catch {
    return null;
  }
}

export function saveQuality(q: Quality) {
  try {
    localStorage.setItem(STORAGE_KEY, q);
  } catch {
    /* storage unavailable */
  }
}
