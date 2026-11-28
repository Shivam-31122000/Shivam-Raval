import * as THREE from "three";
import { PORTALS_Z, SCENES } from "@/config/scenes";
import { smoothstep } from "./utils/math";

/** Per-frame environment values shared by every 3D component (no React). */
export const envState = {
  accent: new THREE.Color(SCENES[0].accent),
  fog: new THREE.Color(SCENES[0].fog),
  density: SCENES[0].fogDensity,
  /** Continuous scene index derived from the camera position (0..6). */
  sceneFloat: 0,
};

/**
 * One shared light that travels with the camera from stage to stage. Keeping
 * the number of lights constant means shaders never recompile mid-journey.
 */
export const stageLight = { color: new THREE.Color(SCENES[0].accent) };

/** What the character brain decided this frame (also drives a GLB avatar). */
export const charState = {
  position: new THREE.Vector3(),
  speed: 0,
  yaw: 0,
  loco: "idle" as string,
  gesture: null as string | null,
  jaw: 0,
  smile: 0,
  blink: 0,
};

const accents = SCENES.map((s) => new THREE.Color(s.accent));
const fogs = SCENES.map((s) => new THREE.Color(s.fog));

/** Environment blends as the camera passes through each portal. */
export function updateEnv(cameraZ: number) {
  let f = 0;
  for (const pz of PORTALS_Z) f += smoothstep(pz + 3, pz - 3, cameraZ);
  envState.sceneFloat = f;
  const i = Math.min(SCENES.length - 1, Math.floor(f));
  const j = Math.min(SCENES.length - 1, i + 1);
  const k = f - i;
  envState.accent.copy(accents[i]).lerp(accents[j], k);
  envState.fog.copy(fogs[i]).lerp(fogs[j], k);
  envState.density = SCENES[i].fogDensity + (SCENES[j].fogDensity - SCENES[i].fogDensity) * k;
}
