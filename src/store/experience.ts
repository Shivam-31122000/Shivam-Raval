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
  /** True once the character has finished walking in and faces the visitor. */
  arrived: false,
  /** Render-clock time of the last tap on the character (high five). */
  highFiveAt: -10,
  /** Render-clock time of the last camera shake impulse. */
  shakeAt: -10,
  /** Facial performance driven by the greeting director / speech. */
  talk: { speaking: false, level: 0, smile: 0, brow: 0 },
  /** Gesture requested by the greeting director (null = none). */
  gesture: null as string | null,
  /** Where the character's head is on screen (px), for the speech bubble. */
  headScreen: { x: 0, y: 0, visible: false },
};

export interface Bubble {
  id: number;
  text: string;
  /** Show the "see my journey" call to action under the text. */
  cta?: boolean;
  /** Show Shivam's photo with the introduction. */
  intro?: boolean;
}

export interface UiState {
  entered: boolean;
  scene: number;
  activeProject: number;
  activeMilestone: number;
  selectedSkill: string | null;
  quality: Quality;
  webgl: boolean;
  reducedMotion: boolean;
  bubble: Bubble | null;
  greetingDone: boolean;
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
  bubble: null,
  greetingDone: false,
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
