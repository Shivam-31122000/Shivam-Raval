// Scroll choreography for the character and the camera.
//
// Story time `s` runs from 0 to 7 (one unit per scene, see ScrollController).
// Keyframes place the character and camera in world space. Between keys the
// path is a Catmull-Rom spline; keys marked `stop` ease in/out so the
// character decelerates, performs a gesture and moves on — no teleports.

import { catmull, easeInOutCubic, lerp } from "./utils/math";

export type Vec3 = [number, number, number];

export type Action =
  | "idle"
  | "wave"
  | "point"
  | "welcome"
  | "present"
  | "type"
  | "holo"
  | "celebrate"
  | "goodbye"
  | "sitType"
  | "finale";

/** `camera` faces the lens, `path` faces the direction of travel, a number is a fixed world yaw. */
export type Face = "camera" | "path" | number;

export interface Key {
  s: number;
  char: Vec3;
  cam: Vec3;
  look: Vec3;
  action?: Action;
  face?: Face;
  stop?: boolean;
  /** Where the look target sits on screen (NDC). Desktop only; mobile frames above the text. */
  frame?: [number, number];
  /** Gesture side: 1 = character's left hand, -1 = right hand. */
  side?: 1 | -1;
}

const MILESTONE_Z = (i: number) => -116 - 8 * i;
export const milestoneZ = MILESTONE_Z;

const R: [number, number] = [0.34, 0]; // character right of the text panel

const experienceKeys: Key[] = [0, 1, 2, 3, 4].map((i) => {
  const z = MILESTONE_Z(i);
  return {
    s: 3 + 0.1 + 0.2 * i,
    char: [0, 0, z - 0.4] as Vec3,
    cam: [5.8, 1.8, z - 0.6] as Vec3,
    look: [-0.8, 1.3, z - 1.3] as Vec3,
    action: "present" as Action,
    face: "camera" as Face,
    side: 1 as const,
    stop: true,
    frame: [0.3, 0] as [number, number],
  };
});

export const KEYS: Key[] = [
  // 01 — Intro: the character has just arrived on the light platform.
  { s: 0, char: [0, 0, 0], cam: [0, 1.45, 6.2], look: [0, 1.15, 0], face: "camera", action: "idle", stop: true, frame: R },
  { s: 0.22, char: [0, 0, 0], cam: [0.2, 1.5, 5.6], look: [0, 1.2, 0], face: "camera", action: "welcome", stop: true, frame: R },
  { s: 0.4, char: [0, 0, -2.5], cam: [1.2, 1.7, 4.2], look: [0, 1.2, -4], face: "path" },
  { s: 0.75, char: [0, 0, -15], cam: [1.4, 2.1, -7.5], look: [0, 1.4, -18], face: "path" },
  { s: 1.0, char: [0, 0, -27], cam: [1.2, 1.9, -20.4], look: [0, 1.2, -30], face: "path" },

  // 02 — About: camera swings round; character walks toward the lens, then works at the desk.
  { s: 1.16, char: [0, 0, -32], cam: [3.6, 1.6, -37], look: [0, 1.2, -32], face: "path" },
  { s: 1.4, char: [0, 0, -37], cam: [0.6, 1.5, -43.5], look: [0, 1.15, -37.2], face: "camera", action: "point", side: -1, stop: true, frame: R },
  { s: 1.52, char: [0, 0, -37], cam: [0.4, 1.5, -43], look: [0, 1.15, -37.2], face: "camera", action: "welcome", stop: true, frame: R },
  { s: 1.68, char: [2.1, 0, -40.2], cam: [-0.4, 1.6, -45.2], look: [1.9, 0.95, -40.4], face: -Math.PI / 2, action: "sitType", stop: true, frame: R },
  { s: 1.84, char: [2.1, 0, -40.2], cam: [-0.8, 1.65, -44.6], look: [1.9, 0.95, -40.4], face: -Math.PI / 2, action: "sitType", stop: true, frame: R },
  { s: 2.0, char: [0.4, 0, -55], cam: [-1.2, 2.0, -46], look: [0, 1.2, -57], face: "path" },

  // 03 — Skills: lift-off into the technology universe.
  { s: 2.1, char: [0, 1.6, -67], cam: [0.4, 2.6, -59.5], look: [0, 2.0, -70], face: "path" },
  { s: 2.3, char: [0, 3.0, -80], cam: [0, 3.25, -71.5], look: [0, 3.0, -80], face: "camera", action: "holo", stop: true, frame: R },
  { s: 2.55, char: [-1.0, 3.3, -81.5], cam: [4.6, 3.6, -75], look: [-0.6, 3.1, -81.5], face: "camera", action: "holo", stop: true, frame: R },
  { s: 2.8, char: [0.6, 3.0, -82.5], cam: [-3.6, 2.9, -75], look: [0.4, 3.0, -82.5], face: "camera", action: "point", side: -1, stop: true, frame: R },
  { s: 2.96, char: [0, 1.4, -96], cam: [1.4, 2.5, -87], look: [0, 1.5, -99], face: "path" },

  // 04 — Experience: walk the career timeline, stopping at each milestone.
  { s: 3.04, char: [0, 0, -110], cam: [3.6, 1.8, -105], look: [0, 1.1, -113], face: "path" },
  ...experienceKeys,
  { s: 3.98, char: [0, 0, -156], cam: [4.4, 2.0, -152], look: [0, 1.2, -158], face: "path" },

  // 05 — Projects: present the holographic phone.
  { s: 4.06, char: [0, 0, -168], cam: [1.4, 2.0, -161], look: [0, 1.3, -171], face: "path" },
  { s: 4.18, char: [-0.8, 0, -185.2], cam: [0.3, 2.0, -177.4], look: [0.55, 1.95, -186.2], face: "camera", action: "present", side: 1, stop: true, frame: R },
  { s: 4.5, char: [-0.8, 0, -185.2], cam: [-1.6, 2.25, -178], look: [0.55, 1.95, -186.2], face: "camera", action: "holo", stop: true, frame: R },
  { s: 4.82, char: [-0.8, 0, -185.2], cam: [1.6, 1.85, -178.4], look: [0.55, 1.95, -186.2], face: "camera", action: "present", side: 1, stop: true, frame: R },
  { s: 4.96, char: [0, 0, -199], cam: [2, 2, -191], look: [0, 1.2, -201], face: "path" },

  // 06 — Achievements: celebrate among the certificates.
  { s: 5.06, char: [0, 0, -214], cam: [1.5, 2, -207.5], look: [0, 1.2, -216], face: "path" },
  { s: 5.24, char: [0, 0, -227], cam: [0, 2.2, -218.8], look: [0, 1.8, -228], face: "camera", action: "celebrate", stop: true, frame: R },
  { s: 5.55, char: [0, 0, -227], cam: [-1.8, 2.3, -219.5], look: [0, 1.8, -228], face: "camera", action: "point", side: -1, stop: true, frame: R },
  { s: 5.8, char: [0, 0, -227], cam: [1.6, 2.1, -219.5], look: [0, 1.8, -228], face: "camera", action: "celebrate", stop: true, frame: R },
  { s: 5.95, char: [0, 0, -240], cam: [1.5, 2, -232.5], look: [0, 1.2, -242], face: "path" },

  // 07 — Contact: approach the portal, turn and say goodbye.
  { s: 6.06, char: [0, 0, -255], cam: [1, 2, -248.5], look: [0, 1.3, -258], face: "path" },
  { s: 6.38, char: [0, 0, -265.5], cam: [0, 2.6, -255.5], look: [0, 2.8, -272], face: "path", frame: R },
  { s: 6.62, char: [0, 0, -267], cam: [0, 1.8, -259.6], look: [0, 1.6, -268], face: "camera", action: "goodbye", stop: true, frame: R },
  { s: 6.82, char: [0, 0, -267], cam: [0, 1.9, -259.4], look: [0, 1.65, -268], face: "camera", action: "goodbye", stop: true, frame: R },
  // Finale: the amulet opens and the multiverse of hands unfolds.
  { s: 7.0, char: [0, 0.15, -267], cam: [0, 2.0, -258.6], look: [0, 1.7, -268], face: "camera", action: "finale", stop: true, frame: [0.2, 0] },
];

export interface Sample {
  char: Vec3;
  cam: Vec3;
  look: Vec3;
  action: Action;
  face: Face;
  frame: [number, number];
  side: 1 | -1;
}

const same = (a: Vec3, b: Vec3) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-4;

function splineVec(k: Key[], i: number, field: "char" | "cam" | "look", u: number, out: Vec3) {
  const p1 = k[i][field];
  const p2 = k[Math.min(k.length - 1, i + 1)][field];
  if (same(p1, p2)) {
    out[0] = p1[0];
    out[1] = p1[1];
    out[2] = p1[2];
    return;
  }
  const p0 = k[Math.max(0, i - 1)][field];
  const p3 = k[Math.min(k.length - 1, i + 2)][field];
  for (let c = 0; c < 3; c++) out[c] = catmull(p0[c], p1[c], p2[c], p3[c], u);
}

const sample: Sample = {
  char: [0, 0, 0],
  cam: [0, 0, 0],
  look: [0, 0, 0],
  action: "idle",
  face: "camera",
  frame: [0, 0],
  side: 1,
};

/** Returns a shared (mutable) sample for story time s — copy values you need to keep. */
export function sampleStory(s: number): Sample {
  const k = KEYS;
  let i = 0;
  while (i < k.length - 2 && s > k[i + 1].s) i++;
  const a = k[i];
  const b = k[Math.min(k.length - 1, i + 1)];
  const span = Math.max(1e-6, b.s - a.s);
  const raw = Math.min(1, Math.max(0, (s - a.s) / span));
  let u = raw;
  if (a.stop && b.stop) u = easeInOutCubic(raw);
  else if (a.stop) u = raw * raw;
  else if (b.stop) u = 1 - (1 - raw) * (1 - raw);

  splineVec(k, i, "char", u, sample.char);
  splineVec(k, i, "cam", u, sample.cam);
  splineVec(k, i, "look", u, sample.look);
  const near = raw < 0.5 ? a : b;
  sample.action = near.action ?? "idle";
  sample.face = near.face ?? "path";
  sample.side = near.side ?? 1;
  const fa = a.frame ?? [0, 0];
  const fb = b.frame ?? [0, 0];
  sample.frame[0] = lerp(fa[0], fb[0], u);
  sample.frame[1] = lerp(fa[1], fb[1], u);
  return sample;
}
