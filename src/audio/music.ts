// Adaptive soundtrack.
//
// One continuous generative score in D minor / F major at a fixed tempo.
// Five layers (pad, bass, arp, pulse, shimmer) run all the time; each scene
// only changes the target level of every layer, the filter brightness and
// the chord progression. Because nothing ever restarts, scrolling forwards,
// backwards, slowly or fast simply morphs the mix with smooth crossfades.

import type { AudioGraph } from "./audioEngine";

type LayerName = "pad" | "bass" | "arp" | "pulse" | "shimmer";

interface Profile {
  chords: number[][];
  barsPerChord: number;
  layers: Record<LayerName, number>;
  cutoff: number;
  /** Arp note length in 16th steps: 1 = 16ths (energetic), 2 = 8ths. */
  arpRate: 1 | 2;
  /** Kick on every beat (true) or on beats 1 and 3 only. */
  fourOnFloor: boolean;
}

// MIDI voicings
const Dm9 = [50, 53, 57, 60, 64];
const Dm7 = [50, 53, 57, 60];
const Bbmaj7 = [46, 53, 57, 62];
const Fmaj7 = [53, 57, 60, 64];
const Cadd9 = [48, 55, 62, 64];
const Gm7 = [43, 53, 58, 62];

// Order matches SCENES: intro, about, skills, experience, projects, achievements, contact
const PROFILES: Profile[] = [
  { chords: [Dm9, Bbmaj7], barsPerChord: 2, layers: { pad: 0.55, bass: 0, arp: 0, pulse: 0, shimmer: 0.35 }, cutoff: 900, arpRate: 2, fourOnFloor: false },
  { chords: [Fmaj7, Cadd9, Dm7, Bbmaj7], barsPerChord: 1, layers: { pad: 0.5, bass: 0.3, arp: 0.14, pulse: 0, shimmer: 0.2 }, cutoff: 1600, arpRate: 2, fourOnFloor: false },
  { chords: [Dm7, Bbmaj7, Fmaj7, Cadd9], barsPerChord: 1, layers: { pad: 0.32, bass: 0.42, arp: 0.5, pulse: 0.32, shimmer: 0.15 }, cutoff: 3200, arpRate: 1, fourOnFloor: false },
  { chords: [Fmaj7, Cadd9, Dm7, Bbmaj7], barsPerChord: 1, layers: { pad: 0.5, bass: 0.38, arp: 0.28, pulse: 0.18, shimmer: 0.28 }, cutoff: 2200, arpRate: 2, fourOnFloor: false },
  { chords: [Dm7, Cadd9, Bbmaj7, Cadd9], barsPerChord: 1, layers: { pad: 0.34, bass: 0.55, arp: 0.55, pulse: 0.55, shimmer: 0.12 }, cutoff: 4500, arpRate: 1, fourOnFloor: true },
  { chords: [Bbmaj7, Fmaj7, Cadd9, Fmaj7], barsPerChord: 1, layers: { pad: 0.5, bass: 0.42, arp: 0.35, pulse: 0.3, shimmer: 0.42 }, cutoff: 3000, arpRate: 2, fourOnFloor: true },
  { chords: [Bbmaj7, Fmaj7, Gm7, Dm9], barsPerChord: 2, layers: { pad: 0.6, bass: 0.28, arp: 0.14, pulse: 0, shimmer: 0.5 }, cutoff: 1400, arpRate: 2, fourOnFloor: false },
];

const BPM = 92;
const STEP = 60 / BPM / 4; // 16th note
const LOOKAHEAD = 0.15;
const TICK_MS = 30;

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class MusicGenerator {
  private g: AudioGraph;
  private layerGain: Record<LayerName, GainNode>;
  private padFilter: BiquadFilterNode;
  private arpFilter: BiquadFilterNode;
  private profile: Profile = PROFILES[0];
  private intensity = 0;
  private timer: number | null = null;
  private stopTimer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private bar = 0;
  private arpIndex = 0;

  constructor(graph: AudioGraph) {
    this.g = graph;
    const { ctx, musicBus, reverb } = graph;

    const mk = (): GainNode => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(musicBus);
      return gain;
    };
    this.layerGain = { pad: mk(), bass: mk(), arp: mk(), pulse: mk(), shimmer: mk() };

    // Reverb sends
    const send = (node: AudioNode, amount: number) => {
      const s = ctx.createGain();
      s.gain.value = amount;
      node.connect(s).connect(reverb);
    };
    send(this.layerGain.pad, 0.45);
    send(this.layerGain.arp, 0.35);
    send(this.layerGain.shimmer, 0.8);

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 900;
    this.padFilter.Q.value = 0.6;
    this.padFilter.connect(this.layerGain.pad);

    this.arpFilter = ctx.createBiquadFilter();
    this.arpFilter.type = "lowpass";
    this.arpFilter.frequency.value = 2000;
    this.arpFilter.Q.value = 4;
    // Dotted-eighth echo on the arp for width.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = STEP * 3;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.4;
    this.arpFilter.connect(this.layerGain.arp);
    this.arpFilter.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(delayOut).connect(this.layerGain.arp);
  }

  start() {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.timer !== null) return;
    this.nextTime = this.g.ctx.currentTime + 0.1;
    this.step = 0;
    this.applyMix(2.5);
    this.timer = window.setInterval(this.tick, TICK_MS);
  }

  /** Let the bus fade, then stop scheduling to free the CPU. */
  stopSoon() {
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = window.setTimeout(() => {
      if (this.timer !== null) clearInterval(this.timer);
      this.timer = null;
      this.stopTimer = null;
    }, 3000);
  }

  setScene(index: number, immediate = false) {
    this.profile = PROFILES[Math.max(0, Math.min(PROFILES.length - 1, index))];
    this.applyMix(immediate ? 0.05 : 2.2);
  }

  setIntensity(v: number) {
    const next = Math.max(0, Math.min(1, v));
    if (Math.abs(next - this.intensity) < 0.04) return;
    this.intensity = next;
    this.applyMix(0.6);
  }

  private applyMix(timeConstant: number) {
    const t = this.g.ctx.currentTime;
    const p = this.profile;
    const boost = this.intensity;
    (Object.keys(this.layerGain) as LayerName[]).forEach((name) => {
      let level = p.layers[name];
      if (name === "arp") level = Math.min(0.75, level + boost * 0.25);
      if (name === "pulse") level = Math.min(0.7, level + boost * 0.2);
      this.layerGain[name].gain.setTargetAtTime(level * 0.5, t, timeConstant);
    });
    this.padFilter.frequency.setTargetAtTime(p.cutoff * (1 + boost * 0.8), t, timeConstant);
    this.arpFilter.frequency.setTargetAtTime(Math.min(9000, p.cutoff * 1.4 * (1 + boost)), t, timeConstant);
  }

  private tick = () => {
    const ctx = this.g.ctx;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.schedule(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % 16;
      if (this.step === 0) this.bar++;
    }
  };

  private chord(): number[] {
    const p = this.profile;
    return p.chords[Math.floor(this.bar / p.barsPerChord) % p.chords.length];
  }

  private active(name: LayerName) {
    return this.layerGain[name].gain.value > 0.003 || this.profile.layers[name] > 0.01;
  }

  private schedule(step: number, time: number) {
    const chord = this.chord();
    if (step === 0) {
      if (this.active("pad")) this.pad(chord, time);
    }
    if (this.active("bass") && (step === 0 || step === 6 || step === 8 || step === 11)) {
      this.bass(chord[0] - 12, time, step === 0 ? 0.9 : 0.55);
    }
    if (this.active("arp") && step % this.profile.arpRate === 0) {
      const pattern = [0, 1, 2, 3, 2, 1];
      const tones = [...chord, ...chord.map((n) => n + 12)];
      const idx = pattern[this.arpIndex % pattern.length] + (Math.floor(this.arpIndex / 6) % 2) * 2;
      this.arpIndex++;
      this.arp(tones[Math.min(tones.length - 1, idx)] + 12, time);
    }
    if (this.active("pulse")) {
      const kickSteps = this.profile.fourOnFloor ? [0, 4, 8, 12] : [0, 8];
      if (kickSteps.includes(step)) this.kick(time);
      if (step % 4 === 2) this.hat(time, 0.5);
      else if (this.profile.fourOnFloor && step % 2 === 1) this.hat(time, 0.18);
    }
    if (this.active("shimmer") && (step === 0 || step === 10) && Math.random() < 0.55) {
      const n = chord[Math.floor(Math.random() * chord.length)] + 24;
      this.bell(n, time + Math.random() * 0.05);
    }
  }

  private pad(chord: number[], time: number) {
    const ctx = this.g.ctx;
    const dur = STEP * 16 * this.profile.barsPerChord;
    if (this.bar % this.profile.barsPerChord !== 0) return;
    chord.forEach((note, i) => {
      [-6, 6].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "triangle" : "sawtooth";
        osc.frequency.value = mtof(note);
        osc.detune.value = detune;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0, time);
        env.gain.linearRampToValueAtTime(0.06, time + 1.4);
        env.gain.setValueAtTime(0.06, time + dur);
        env.gain.linearRampToValueAtTime(0, time + dur + 1.8);
        osc.connect(env).connect(this.padFilter);
        osc.start(time);
        osc.stop(time + dur + 2);
      });
    });
  }

  private bass(note: number, time: number, vel: number) {
    const ctx = this.g.ctx;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = mtof(note);
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = mtof(note - 12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(0.4 * vel, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, time + STEP * 5);
    osc.connect(env);
    sub.connect(env);
    env.connect(this.layerGain.bass);
    osc.start(time);
    sub.start(time);
    osc.stop(time + STEP * 6);
    sub.stop(time + STEP * 6);
  }

  private arp(note: number, time: number) {
    const ctx = this.g.ctx;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = mtof(note);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(0.09, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, time + STEP * 1.6);
    osc.connect(env).connect(this.arpFilter);
    osc.start(time);
    osc.stop(time + STEP * 2);
  }

  private kick(time: number) {
    const ctx = this.g.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.18);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.75, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.42);
    osc.connect(env).connect(this.layerGain.pulse);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  private hat(time: number, vel: number) {
    const ctx = this.g.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.g.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7500;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.16 * vel, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    src.connect(hp).connect(env).connect(this.layerGain.pulse);
    src.start(time, Math.random());
    src.stop(time + 0.08);
  }

  private bell(note: number, time: number) {
    const ctx = this.g.ctx;
    const carrier = ctx.createOscillator();
    carrier.type = "sine";
    carrier.frequency.value = mtof(note);
    const mod = ctx.createOscillator();
    mod.frequency.value = mtof(note) * 3.5;
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(mtof(note) * 0.6, time);
    modGain.gain.exponentialRampToValueAtTime(1, time + 1.5);
    mod.connect(modGain).connect(carrier.frequency);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(0.07, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0008, time + 3);
    carrier.connect(env).connect(this.layerGain.shimmer);
    carrier.start(time);
    mod.start(time);
    carrier.stop(time + 3.1);
    mod.stop(time + 3.1);
  }
}
