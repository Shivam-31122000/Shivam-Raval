// Procedural animation library for the character rig.
//
// Every animation is a pure function returning joint rotations (Euler XYZ,
// radians) plus optional hip offsets. The controller blends them with
// weights that are themselves damped, giving smooth transitions between any
// two states. Conventions (character facing +Z):
//   shoulder/hip .x < 0  → limb swings forward
//   elbow .x < 0         → forearm bends forward / up
//   knee .x > 0          → shin bends back
//   spine/chest .x > 0   → lean forward;  head .y > 0 → turn to own left
//   left shoulder .z > 0 / right shoulder .z < 0 → arm raises sideways

export const JOINTS = [
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  "lShoulder",
  "lElbow",
  "lWrist",
  "rShoulder",
  "rElbow",
  "rWrist",
  "lHip",
  "lKnee",
  "lAnkle",
  "rHip",
  "rKnee",
  "rAnkle",
] as const;

export type Joint = (typeof JOINTS)[number];
export type Rot = [number, number, number];

/** Finger curl per hand: [thumb, index, middle, ring, pinky], 0 = straight, 1 = fist. */
export type Curl = [number, number, number, number, number];

export interface Pose {
  rot: Partial<Record<Joint, Rot>>;
  /** Vertical hip offset (metres). */
  lift?: number;
  curl?: { l?: Curl; r?: Curl };
  /** Smile 0..1 requested by this gesture. */
  smile?: number;
}

export const RELAXED: Curl = [0.25, 0.3, 0.38, 0.45, 0.52];
export const OPEN: Curl = [0, 0, 0, 0, 0];

export interface PoseContext {
  t: number;
  /** Locomotion phase in radians (one cycle = two steps). */
  phase: number;
  /** 1 = gesture with the character's left hand, -1 = right hand. */
  side: 1 | -1;
  /** Seconds since this gesture was triggered (for one-shot gestures). */
  gt: number;
}

const s = Math.sin;
const c = Math.cos;

export const REST: Record<Joint, Rot> = {
  hips: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
  neck: [0, 0, 0],
  head: [0, 0, 0],
  lShoulder: [0, 0, 0.1],
  lElbow: [-0.15, 0, 0],
  lWrist: [0, 0, 0],
  rShoulder: [0, 0, -0.1],
  rElbow: [-0.15, 0, 0],
  rWrist: [0, 0, 0],
  lHip: [0, 0, 0],
  lKnee: [0.04, 0, 0],
  lAnkle: [0, 0, 0],
  rHip: [0, 0, 0],
  rKnee: [0.04, 0, 0],
  rAnkle: [0, 0, 0],
};

// ---------------------------------------------------------------- locomotion

export function idle({ t }: PoseContext): Pose {
  const breath = s(t * 1.7);
  const sway = s(t * 0.55);
  // Look around: two slow incommensurate sines read as natural curiosity.
  const look = s(t * 0.31) * 0.28 + s(t * 0.73 + 1.3) * 0.12;
  return {
    lift: breath * 0.004,
    rot: {
      hips: [0, sway * 0.03, sway * 0.025],
      spine: [0.02 + breath * 0.012, 0, -sway * 0.02],
      chest: [breath * 0.018, -sway * 0.03, 0],
      head: [s(t * 0.4) * 0.05, look, s(t * 0.27) * 0.03],
      lShoulder: [0.04 + breath * 0.02, 0, 0.1 + breath * 0.01],
      rShoulder: [0.04 - breath * 0.02, 0, -0.1 - breath * 0.01],
      lElbow: [-0.2, 0, 0],
      rElbow: [-0.2, 0, 0],
      lHip: [0, 0, -sway * 0.03],
      rHip: [0, 0, -sway * 0.03],
      lKnee: [0.05 + Math.max(0, sway) * 0.06, 0, 0],
      rKnee: [0.05 + Math.max(0, -sway) * 0.06, 0, 0],
    },
  };
}

export function walk({ phase }: PoseContext): Pose {
  const p = phase;
  const sp = s(p);
  return {
    lift: 0.035 * (1 - Math.abs(sp)) - 0.02,
    rot: {
      hips: [0, 0.12 * sp, 0.03 * c(p)],
      spine: [0.06, 0, 0],
      chest: [0.02, -0.16 * sp, 0],
      head: [-0.04, 0.06 * sp, 0],
      lHip: [-0.5 * sp, 0, 0],
      rHip: [0.5 * sp, 0, 0],
      lKnee: [0.1 + 0.75 * Math.max(0, c(p)), 0, 0],
      rKnee: [0.1 + 0.75 * Math.max(0, -c(p)), 0, 0],
      lAnkle: [0.2 * sp, 0, 0],
      rAnkle: [-0.2 * sp, 0, 0],
      lShoulder: [0.45 * sp, 0, 0.12],
      rShoulder: [-0.45 * sp, 0, -0.12],
      lElbow: [-0.35 - 0.2 * Math.max(0, -sp), 0, 0],
      rElbow: [-0.35 - 0.2 * Math.max(0, sp), 0, 0],
    },
  };
}

export function run({ phase }: PoseContext): Pose {
  const p = phase;
  const sp = s(p);
  return {
    lift: 0.09 * Math.abs(c(p)) - 0.05,
    rot: {
      hips: [0.08, 0.18 * sp, 0],
      spine: [0.2, 0, 0],
      chest: [0.06, -0.25 * sp, 0],
      head: [-0.18, 0.08 * sp, 0],
      lHip: [-0.95 * sp - 0.15, 0, 0],
      rHip: [0.95 * sp - 0.15, 0, 0],
      lKnee: [0.35 + 1.4 * Math.max(0, c(p)), 0, 0],
      rKnee: [0.35 + 1.4 * Math.max(0, -c(p)), 0, 0],
      lAnkle: [0.35 * sp, 0, 0],
      rAnkle: [-0.35 * sp, 0, 0],
      lShoulder: [0.95 * sp, 0, 0.18],
      rShoulder: [-0.95 * sp, 0, -0.18],
      lElbow: [-1.35, 0, 0],
      rElbow: [-1.35, 0, 0],
    },
  };
}

/** Super-hero flight between worlds. */
export function fly({ t }: PoseContext): Pose {
  const f = s(t * 6) * 0.05;
  return {
    rot: {
      hips: [1.2, 0, s(t * 1.3) * 0.08],
      spine: [0.05, 0, 0],
      head: [-1.0, 0, 0],
      rShoulder: [-2.85, 0, -0.1],
      rElbow: [-0.1, 0, 0],
      lShoulder: [0.25, 0, 0.35],
      lElbow: [-0.3, 0, 0],
      lHip: [0.05 + f, 0, 0.05],
      rHip: [-0.1 - f, 0, -0.05],
      lKnee: [0.15, 0, 0],
      rKnee: [0.55, 0, 0],
      lAnkle: [0.5, 0, 0],
      rAnkle: [0.5, 0, 0],
    },
  };
}

/** Weightless hover in the technology universe. */
export function float({ t }: PoseContext): Pose {
  const b = s(t * 1.2);
  return {
    lift: b * 0.06,
    rot: {
      hips: [0.05, s(t * 0.4) * 0.1, 0],
      spine: [-0.04, 0, 0],
      head: [-0.05 + s(t * 0.5) * 0.06, s(t * 0.33) * 0.3, 0],
      lShoulder: [-0.1, 0, 0.55 + b * 0.08],
      rShoulder: [-0.1, 0, -0.55 - b * 0.08],
      lElbow: [-0.45, 0, 0],
      rElbow: [-0.45, 0, 0],
      lHip: [-0.18 + b * 0.05, 0, 0.06],
      rHip: [0.05 - b * 0.05, 0, -0.06],
      lKnee: [0.45, 0, 0],
      rKnee: [0.75, 0, 0],
      lAnkle: [0.45, 0, 0],
      rAnkle: [0.45, 0, 0],
    },
  };
}

/** Tucked jump / take-off and the landing crouch share this shape. */
export function crouch(): Pose {
  return {
    lift: -0.16,
    rot: {
      hips: [0.25, 0, 0],
      spine: [0.2, 0, 0],
      head: [-0.25, 0, 0],
      lHip: [-0.75, 0, 0.05],
      rHip: [-0.75, 0, -0.05],
      lKnee: [1.25, 0, 0],
      rKnee: [1.25, 0, 0],
      lAnkle: [-0.4, 0, 0],
      rAnkle: [-0.4, 0, 0],
      lShoulder: [0.5, 0, 0.35],
      rShoulder: [0.5, 0, -0.35],
      lElbow: [-0.6, 0, 0],
      rElbow: [-0.6, 0, 0],
    },
  };
}

// ---------------------------------------------------------------- gestures

export function wave({ t }: PoseContext, big = false): Pose {
  const w = s(t * 8.5);
  return {
    smile: 1,
    curl: { r: [0, 0.05, 0.05, 0.08, 0.1] },
    rot: {
      chest: [-0.03, 0.12, 0.06],
      head: [-0.05, 0.12, 0.08],
      rShoulder: [-0.25, 0, -2.45],
      rElbow: [-0.2, 0, -0.35 + w * (big ? 0.6 : 0.45)],
      rWrist: [0, 0, w * 0.2],
    },
  };
}

export function goodbye(ctx: PoseContext): Pose {
  const base = wave(ctx, true);
  return {
    smile: 0.8,
    curl: base.curl,
    rot: {
      ...base.rot,
      lShoulder: [-0.55, 0, 0.25],
      lElbow: [-1.9, 0.4, 0],
      lWrist: [0, 0, 0],
      head: [0.05 + s(ctx.t * 2) * 0.04, 0.05, 0.1],
    },
  };
}

export function point({ t, side }: PoseContext): Pose {
  // Point across the body toward the text panel on screen.
  const L = side === 1;
  const tremble = s(t * 2.3) * 0.03;
  const arm: Rot = [-1.45 + tremble, 0, L ? 0.55 : -0.55];
  const pointing: Curl = [0.7, 0, 0.95, 1, 1];
  return {
    smile: 0.4,
    curl: L ? { l: pointing } : { r: pointing },
    rot: {
      chest: [0, L ? 0.25 : -0.25, 0],
      head: [-0.05, L ? 0.45 : -0.45, 0],
      ...(L
        ? { lShoulder: arm, lElbow: [-0.05, 0, 0] as Rot, lWrist: [0, 0, 0.1] as Rot }
        : { rShoulder: arm, rElbow: [-0.05, 0, 0] as Rot, rWrist: [0, 0, -0.1] as Rot }),
    },
  };
}

export function welcome({ t }: PoseContext): Pose {
  const breathe = s(t * 1.4) * 0.05;
  return {
    smile: 0.9,
    curl: { l: [0.05, 0.08, 0.1, 0.12, 0.15], r: [0.05, 0.08, 0.1, 0.12, 0.15] },
    rot: {
      spine: [-0.03, 0, 0],
      chest: [-0.06, 0, 0],
      head: [-0.06 + s(t * 1.8) * 0.04, 0, 0],
      lShoulder: [-0.45, 0, 0.95 + breathe],
      rShoulder: [-0.45, 0, -0.95 - breathe],
      lElbow: [-0.45, 0.6, 0],
      rElbow: [-0.45, -0.6, 0],
      lWrist: [0, 0, -0.3],
      rWrist: [0, 0, 0.3],
    },
  };
}

export function present({ t, side }: PoseContext): Pose {
  // One arm opens toward the showcased object, the other rests on the hip.
  const L = side === 1;
  const sway = s(t * 1.2) * 0.06;
  const open: Rot = [-0.75 + sway, 0, L ? 1.15 : -1.15];
  const hip: Rot = [0.25, 0, L ? -0.45 : 0.45];
  return {
    rot: {
      chest: [0, L ? 0.18 : -0.18, 0],
      head: [-0.04, L ? 0.55 : -0.55, 0],
      lShoulder: L ? open : hip,
      rShoulder: L ? hip : open,
      lElbow: L ? [-0.35, 0, 0] : [-1.7, -0.5, 0],
      rElbow: L ? [-1.7, 0.5, 0] : [-0.35, 0, 0],
      lWrist: L ? [0, 0, -0.3] : [0, 0, 0],
      rWrist: L ? [0, 0, 0] : [0, 0, 0.3],
    },
  };
}

/** Manipulating holographic interfaces in mid-air. */
export function holo({ t }: PoseContext): Pose {
  const swipe = s(t * 1.6);
  const tap = Math.max(0, s(t * 5)) * 0.15;
  return {
    rot: {
      spine: [-0.03, 0, 0],
      chest: [0, swipe * 0.12, 0],
      head: [-0.18, swipe * 0.2, 0],
      rShoulder: [-1.65 + swipe * 0.25, 0, -0.35 - swipe * 0.4],
      rElbow: [-0.55, 0, 0],
      rWrist: [0.2, 0, 0],
      lShoulder: [-1.0, 0, 0.3],
      lElbow: [-0.9 - tap, 0, 0],
      lWrist: [0.3, 0, 0],
    },
  };
}

export function typing({ t }: PoseContext): Pose {
  const a = s(t * 15) * 0.12;
  const b = s(t * 13 + 1.7) * 0.12;
  return {
    rot: {
      spine: [0.12, 0, 0],
      chest: [0.05, 0, 0],
      head: [0.32 + s(t * 0.6) * 0.04, s(t * 0.35) * 0.1, 0],
      lShoulder: [-0.7, 0, 0.12],
      rShoulder: [-0.7, 0, -0.12],
      lElbow: [-1.05, 0, 0],
      rElbow: [-1.05, 0, 0],
      lWrist: [0.3 + a, 0, 0],
      rWrist: [0.3 + b, 0, 0],
    },
  };
}

/** Seated at the desk, typing. */
export function sitType(ctx: PoseContext): Pose {
  const top = typing(ctx);
  return {
    lift: -0.43,
    rot: {
      ...top.rot,
      spine: [0.08, 0, 0],
      lHip: [-1.5, 0, 0.06],
      rHip: [-1.5, 0, -0.06],
      lKnee: [1.45 + s(ctx.t * 0.9) * 0.05, 0, 0],
      rKnee: [1.5, 0, 0],
      lAnkle: [0.05, 0, 0],
      rAnkle: [0.05, 0, 0],
    },
  };
}

export function celebrate({ t }: PoseContext): Pose {
  const hop = Math.max(0, s(t * 5.5));
  const pump = s(t * 5.5) * 0.25;
  return {
    smile: 1,
    curl: { l: [0.9, 1, 1, 1, 1], r: [0.9, 1, 1, 1, 1] },
    lift: hop * 0.16,
    rot: {
      spine: [-0.08, 0, 0],
      chest: [-0.1, 0, 0],
      head: [-0.25, 0, 0],
      lShoulder: [-0.2, 0, 2.6 + pump],
      rShoulder: [-0.2, 0, -2.6 - pump],
      lElbow: [-0.35, 0, 0],
      rElbow: [-0.35, 0, 0],
      lHip: [-0.35 * (1 - hop), 0, 0.05],
      rHip: [-0.35 * (1 - hop), 0, -0.05],
      lKnee: [0.7 * (1 - hop), 0, 0],
      rKnee: [0.7 * (1 - hop), 0, 0],
      lAnkle: [-0.3 * (1 - hop) + hop * 0.4, 0, 0],
      rAnkle: [-0.3 * (1 - hop) + hop * 0.4, 0, 0],
    },
  };
}

/** Surprised reaction when the visitor clicks the character. */
export function poke(ctx: PoseContext): Pose {
  const w = wave(ctx, true);
  return {
    lift: Math.max(0, s(ctx.t * 7)) * 0.05,
    rot: {
      ...w.rot,
      head: [-0.15, 0.15, 0.15],
      lShoulder: [-0.3, 0, 0.7],
      lElbow: [-0.6, 0, 0],
    },
  };
}

const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Tap reaction: raise an open palm to the visitor and push forward. */
export function highFive({ gt }: PoseContext): Pose {
  const up = ss(0, 0.28, gt) * (1 - ss(0.85, 1.15, gt));
  const push = ss(0.26, 0.38, gt) * (1 - ss(0.45, 0.75, gt));
  return {
    lift: push * 0.03,
    smile: 1,
    rot: {
      spine: [0.04 + push * 0.12, 0, 0],
      chest: [push * 0.08, 0.12 * up, 0],
      head: [-0.06, 0.08, 0.06 * up],
      rShoulder: [-2.3 * up - 0.1 * push, 0, -0.32 * up],
      rElbow: [-(0.95 - 0.7 * push) * up, 0, 0],
      rWrist: [-0.25 * up, (Math.PI / 2) * up, 0],
      lShoulder: [0.1, 0, 0.18],
      lElbow: [-0.35, 0, 0],
    },
    curl: { r: [0, 0, 0, 0, 0], l: RELAXED },
  };
}

/** "I'm Shivam" — hand on the chest. */
export function chest({ t }: PoseContext): Pose {
  return {
    smile: 0.7,
    rot: {
      chest: [-0.03, -0.06, 0],
      head: [0.06 + Math.sin(t * 3) * 0.03, 0.04, 0.03],
      rShoulder: [-0.62, 0, 0.32],
      rElbow: [-2.05, -0.3, 0],
      rWrist: [0.1, 0.3, 0],
      lShoulder: [0.05, 0, 0.12],
      lElbow: [-0.25, 0, 0],
    },
    curl: { r: [0.15, 0.08, 0.1, 0.14, 0.2] },
  };
}

/** "Join me" — palm up, fingers curling toward himself. */
export function beckon({ t }: PoseContext): Pose {
  const c = 0.15 + 0.75 * Math.max(0, Math.sin(t * 6.5));
  return {
    smile: 0.9,
    rot: {
      spine: [-0.04, 0, 0],
      chest: [-0.04, -0.12, 0],
      head: [-0.04, -0.08, 0.08],
      rShoulder: [-0.95, 0, -0.3],
      rElbow: [-1.05, 0, 0],
      rWrist: [0.25, -Math.PI / 2, 0],
      lShoulder: [0.05, 0, 0.15],
      lElbow: [-0.3, 0, 0],
    },
    curl: { r: [0.1, c, c, c, c] },
  };
}

/** Conversational hand movement while speaking. */
export function talk({ t }: PoseContext): Pose {
  return {
    smile: 0.45,
    rot: {
      chest: [0, Math.sin(t * 1.3) * 0.06, 0],
      head: [Math.sin(t * 2.2) * 0.04, Math.sin(t * 0.9) * 0.08, Math.sin(t * 1.7) * 0.03],
      lShoulder: [-0.35 + Math.sin(t * 2.1) * 0.1, 0, 0.22],
      lElbow: [-1.15 + Math.sin(t * 2.9) * 0.22, 0, 0],
      lWrist: [0, 0.7, 0],
      rShoulder: [-0.4 + Math.sin(t * 2.4 + 1) * 0.12, 0, -0.22],
      rElbow: [-1.05 + Math.sin(t * 2.6 + 2) * 0.25, 0, 0],
      rWrist: [0, -0.7, 0],
    },
    curl: { l: [0.1, 0.15, 0.2, 0.25, 0.3], r: [0.1, 0.15, 0.2, 0.25, 0.3] },
  };
}

/**
 * Conjuring a gateway: the left hand holds two fingers up (rings), the right
 * hand sweeps fast circles in front of it. Upper body only, so it blends
 * over walking or running.
 */
export function conjure({ t }: PoseContext): Pose {
  const c = Math.cos(t * 9);
  const sn = Math.sin(t * 9);
  return {
    smile: 0.2,
    rot: {
      chest: [0.02, 0.15, 0],
      head: [-0.05, 0.1, 0],
      lShoulder: [-1.25, 0, 0.18],
      lElbow: [-0.55, 0, 0],
      lWrist: [0.2, 0.4, 0],
      rShoulder: [-1.2 + sn * 0.22, 0, -0.32 + c * 0.22],
      rElbow: [-0.75 + c * 0.15, 0, 0],
      rWrist: [0.1, -0.3, sn * 0.3],
    },
    curl: { l: [0.7, 0, 0, 1, 1], r: [0.15, 0.2, 0.25, 0.3, 0.35] },
  };
}

/** Finale: arms spread wide, palms out, channelling energy. */
export function finale({ t }: PoseContext): Pose {
  const pulse = Math.sin(t * 2.2) * 0.06;
  return {
    smile: 0.6,
    lift: 0.02 + Math.sin(t * 1.6) * 0.015,
    rot: {
      spine: [-0.08, 0, 0],
      chest: [-0.12, 0, 0],
      head: [-0.18, 0, 0],
      lShoulder: [-0.9, 0, 1.15 + pulse],
      rShoulder: [-0.9, 0, -1.15 - pulse],
      lElbow: [-0.25, 0, 0],
      rElbow: [-0.25, 0, 0],
      lWrist: [-0.5, 0.4, 0],
      rWrist: [-0.5, -0.4, 0],
    },
    curl: { l: [0, 0, 0, 0, 0], r: [0, 0, 0, 0, 0] },
  };
}

export type GestureName =
  | "wave"
  | "goodbye"
  | "point"
  | "welcome"
  | "present"
  | "holo"
  | "type"
  | "sitType"
  | "celebrate"
  | "poke"
  | "land"
  | "highFive"
  | "chest"
  | "beckon"
  | "talk"
  | "conjure"
  | "finale";

export const GESTURES: Record<GestureName, (ctx: PoseContext) => Pose> = {
  wave: (ctx) => wave(ctx),
  goodbye,
  point,
  welcome,
  present,
  holo,
  type: typing,
  sitType,
  celebrate,
  poke,
  land: crouch,
  highFive,
  chest,
  beckon,
  talk,
  conjure,
  finale,
};

export type LocoName = "idle" | "walk" | "run" | "fly" | "float";

export const LOCOMOTION: Record<LocoName, (ctx: PoseContext) => Pose> = {
  idle,
  walk,
  run,
  fly,
  float,
};
