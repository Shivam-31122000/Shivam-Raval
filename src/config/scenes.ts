// The seven scenes of the story. Each maps to one HTML <section id> and one
// stage in the 3D world. Colors drive fog, lights, grid and UI accents.

export type SceneId =
  | "intro"
  | "about"
  | "skills"
  | "experience"
  | "projects"
  | "achievements"
  | "contact";

export interface SceneConfig {
  id: SceneId;
  label: string;
  /** Accent used for lights, grid lines and UI. */
  accent: string;
  /** Fog / sky color. */
  fog: string;
  /** Fog density (FogExp2). */
  fogDensity: number;
  /** World-space Z of the stage center. */
  z: number;
}

export const SCENES: SceneConfig[] = [
  { id: "intro", label: "Intro", accent: "#7dd3fc", fog: "#04060c", fogDensity: 0.055, z: 0 },
  { id: "about", label: "About", accent: "#ffb86b", fog: "#0b0806", fogDensity: 0.045, z: -40 },
  { id: "skills", label: "Skills", accent: "#3ddc84", fog: "#030a08", fogDensity: 0.038, z: -82 },
  { id: "experience", label: "Experience", accent: "#60a5fa", fog: "#040713", fogDensity: 0.04, z: -128 },
  { id: "projects", label: "Projects", accent: "#a78bfa", fog: "#08051a", fogDensity: 0.04, z: -186 },
  { id: "achievements", label: "Achievements", accent: "#fbbf24", fog: "#0e0904", fogDensity: 0.042, z: -228 },
  { id: "contact", label: "Contact", accent: "#3ddc84", fog: "#0b1a16", fogDensity: 0.03, z: -270 },
];

export const sceneIndex = (id: SceneId) => SCENES.findIndex((s) => s.id === id);

/** Z positions of the portals that separate consecutive stages. */
export const PORTALS_Z = [-20, -61, -104, -160, -208, -249];
