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
  high: { dpr: [1, 2], particles: 2600, bloom: true, shadows: true, antialias: true, detail: true },
  balanced: { dpr: [1, 1.5], particles: 1300, bloom: true, shadows: false, antialias: true, detail: true },
  performance: { dpr: [0.7, 1], particles: 500, bloom: false, shadows: false, antialias: false, detail: false },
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

export function detectQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;

  if (coarse || small) return cores >= 8 && memory >= 6 ? "balanced" : "performance";
  if (cores >= 8 && memory >= 8) return "high";
  if (cores <= 4 || memory <= 4) return "performance";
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
