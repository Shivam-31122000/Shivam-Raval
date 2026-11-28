// Interaction sound library — every sound is synthesised, with slight random
// variation so repeated interactions never feel mechanical.

import type { AudioGraph } from "./audioEngine";

export type SfxName =
  | "click"
  | "hover"
  | "holo"
  | "select"
  | "open"
  | "close"
  | "portal"
  | "transition"
  | "poke"
  | "toggle"
  | "enter"
  | "highfive"
  | "type"
  | "smash"
  | "spark"
  | "mystic";

const vary = (v: number, amount = 0.04) => v * (1 + (Math.random() * 2 - 1) * amount);

function tone(
  g: AudioGraph,
  opts: {
    type?: OscillatorType;
    from: number;
    to?: number;
    start?: number;
    dur: number;
    gain: number;
    attack?: number;
    reverb?: number;
  },
) {
  const { ctx, sfxBus, reverb } = g;
  const t = ctx.currentTime + (opts.start ?? 0);
  const osc = ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.from, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + opts.dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(opts.gain, t + (opts.attack ?? 0.004));
  env.gain.exponentialRampToValueAtTime(0.0005, t + opts.dur);
  osc.connect(env).connect(sfxBus);
  if (opts.reverb) {
    const s = ctx.createGain();
    s.gain.value = opts.reverb;
    env.connect(s).connect(reverb);
  }
  osc.start(t);
  osc.stop(t + opts.dur + 0.05);
}

function noiseSweep(
  g: AudioGraph,
  opts: { from: number; to: number; dur: number; gain: number; q?: number; start?: number; reverb?: number },
) {
  const { ctx, sfxBus, reverb, noise } = g;
  const t = ctx.currentTime + (opts.start ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = opts.q ?? 1.2;
  bp.frequency.setValueAtTime(opts.from, t);
  bp.frequency.exponentialRampToValueAtTime(opts.to, t + opts.dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(opts.gain, t + opts.dur * 0.35);
  env.gain.exponentialRampToValueAtTime(0.0005, t + opts.dur);
  src.connect(bp).connect(env).connect(sfxBus);
  if (opts.reverb) {
    const s = ctx.createGain();
    s.gain.value = opts.reverb;
    env.connect(s).connect(reverb);
  }
  src.start(t, Math.random());
  src.stop(t + opts.dur + 0.05);
}

export function playSfx(g: AudioGraph, name: SfxName) {
  switch (name) {
    case "click":
      tone(g, { from: vary(1800), to: vary(900), dur: 0.06, gain: 0.18 });
      tone(g, { type: "triangle", from: vary(420), dur: 0.05, gain: 0.08 });
      break;
    case "hover":
      tone(g, { from: vary(2600, 0.08), dur: 0.035, gain: 0.035 });
      break;
    case "toggle":
      tone(g, { type: "triangle", from: vary(660), to: vary(990), dur: 0.09, gain: 0.12 });
      break;
    case "holo": {
      // Holographic activation: rising FM chirp with a glassy tail.
      const base = vary(520, 0.1);
      tone(g, { type: "sine", from: base, to: base * 2.4, dur: 0.22, gain: 0.14, reverb: 0.4 });
      tone(g, { type: "triangle", from: base * 3, to: base * 4, dur: 0.35, gain: 0.05, start: 0.05, reverb: 0.6 });
      noiseSweep(g, { from: 2000, to: 9000, dur: 0.25, gain: 0.05, q: 4 });
      break;
    }
    case "select": {
      const root = vary(660, 0.02);
      tone(g, { type: "triangle", from: root, dur: 0.22, gain: 0.14, reverb: 0.3 });
      tone(g, { type: "triangle", from: root * 1.5, dur: 0.32, gain: 0.12, start: 0.07, reverb: 0.4 });
      break;
    }
    case "open":
      noiseSweep(g, { from: 400, to: 4000, dur: 0.32, gain: 0.1, q: 2 });
      tone(g, { from: vary(330), to: vary(660), dur: 0.28, gain: 0.08, start: 0.05, reverb: 0.3 });
      break;
    case "close":
      noiseSweep(g, { from: 3000, to: 400, dur: 0.25, gain: 0.07, q: 2 });
      break;
    case "transition":
      noiseSweep(g, { from: 300, to: 2400, dur: 1.1, gain: 0.07, q: 0.8, reverb: 0.5 });
      break;
    case "portal":
      noiseSweep(g, { from: 180, to: 3200, dur: 1.6, gain: 0.12, q: 0.9, reverb: 0.7 });
      tone(g, { from: 110, to: 38, dur: 1.4, gain: 0.25, attack: 0.3 });
      tone(g, { type: "triangle", from: vary(880), to: vary(1760), dur: 1.2, gain: 0.04, start: 0.3, reverb: 0.8 });
      break;
    case "poke":
      tone(g, { type: "sine", from: vary(380, 0.1), to: vary(760, 0.1), dur: 0.12, gain: 0.16 });
      tone(g, { type: "sine", from: vary(620, 0.1), to: vary(940, 0.1), dur: 0.14, gain: 0.12, start: 0.1 });
      break;
    case "highfive": {
      // Hand slap: bright noise crack, a body thump and a little sparkle.
      noiseSweep(g, { from: 2600, to: 1800, dur: 0.09, gain: 0.5, q: 0.6 });
      noiseSweep(g, { from: 6000, to: 9000, dur: 0.05, gain: 0.25, q: 1.5 });
      tone(g, { from: 180, to: 70, dur: 0.16, gain: 0.35 });
      [0.06, 0.12, 0.18].forEach((s, i) =>
        tone(g, { type: "triangle", from: [1319, 1568, 2093][i], dur: 0.4, gain: 0.06, start: s, reverb: 0.6 }),
      );
      break;
    }
    case "smash": {
      // Glass breaking: sharp crack, a low hit, then a scatter of tinkles.
      noiseSweep(g, { from: 5200, to: 2400, dur: 0.12, gain: 0.55, q: 0.7 });
      tone(g, { from: 120, to: 45, dur: 0.25, gain: 0.45 });
      for (let i = 0; i < 9; i++) {
        tone(g, { type: "sine", from: 2200 + Math.random() * 4200, dur: 0.18 + Math.random() * 0.25, gain: 0.05, start: 0.04 + Math.random() * 0.45, reverb: 0.5 });
      }
      break;
    }
    case "spark":
      // Portal ignition: crackling sparks with a rising hum.
      for (let i = 0; i < 6; i++) noiseSweep(g, { from: 3000 + i * 600, to: 7000, dur: 0.06, gain: 0.12, q: 3, start: i * 0.05 });
      tone(g, { type: "sawtooth", from: 90, to: 220, dur: 0.9, gain: 0.05, attack: 0.2, reverb: 0.6 });
      break;
    case "mystic":
      // Finale: shimmering chord swelling into reverb.
      [293.66, 440, 587.33, 880, 1174.66].forEach((f, i) => tone(g, { type: "triangle", from: f, dur: 2.6, gain: 0.05, start: i * 0.09, attack: 0.4, reverb: 0.9 }));
      noiseSweep(g, { from: 200, to: 6000, dur: 2.2, gain: 0.06, q: 0.6, reverb: 0.8 });
      break;
    case "type":
      tone(g, { type: "square", from: vary(1200, 0.15), dur: 0.015, gain: 0.025 });
      break;
    case "enter":
      noiseSweep(g, { from: 200, to: 5000, dur: 1.8, gain: 0.1, q: 0.7, reverb: 0.8 });
      [0, 0.12, 0.24].forEach((s, i) =>
        tone(g, { type: "triangle", from: [587, 880, 1175][i], dur: 1.6, gain: 0.07, start: s, reverb: 0.8 }),
      );
      break;
  }
}
