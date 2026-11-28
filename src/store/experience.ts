import { useSyncExternalStore } from "react";
import type { Quality } from "@/config/quality";

/**
 * Two kinds of state live here:
 *
 * 1. `live` — values that change every frame (scroll story time, pointer).
 *    They are mutated in place and read inside render loops. Never cause
 *    React renders.
 * 2. `ui` — discrete values (current scene, active project, selected skill,
 *    quality, entered). Changing them notifies subscribers so React UI and
 *    the 3D scene can react.
 */

export const live = {
  /** Continuous story time: sceneIndex + local progress (0..SCENES.length). */
  story: 0,
  /** Per-frame smoothed scroll velocity in story units / second. */
  velocity: 0,
  /** Normalised pointer (-1..1), desktop only. */
  pointer: { x: 0, y: 0 },
  /** Intro entrance progress 0..1, tweened after the visitor enters. */
  intro: 0,
  /** Timestamp of the last character poke (click), for the reaction gesture. */
  pokedAt: -10,
};

export interface UiState {
  entered: boolean;
  scene: number;
  activeProject: number;
  activeMilestone: number;
  selectedSkill: string | null;
  quality: Quality;
  webgl: boolean;
  reducedMotion: boolean;
}

let ui: UiState = {
  entered: false,
  scene: 0,
  activeProject: 0,
  activeMilestone: 0,
  selectedSkill: null,
  quality: "balanced",
  webgl: true,
  reducedMotion: false,
};

const listeners = new Set<() => void>();

export const getUi = () => ui;

export const setUi = (patch: Partial<UiState>) => {
  let changed = false;
  for (const key in patch) {
    const k = key as keyof UiState;
    if (ui[k] !== patch[k]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
};

export const subscribeUi = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    subscribeUi,
    () => selector(ui),
    () => selector(ui),
  );
}
