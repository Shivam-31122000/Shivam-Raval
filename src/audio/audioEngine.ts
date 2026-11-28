// Centralised audio manager.
//
// All sound is synthesised in real time with the Web Audio API, so every
// asset is original and nothing has to be downloaded. The engine owns:
//   - the AudioContext lifecycle (created only after a user gesture),
//   - independent music and effects buses with their own mute switches,
//   - a shared reverb send for a cinematic sense of space,
//   - the adaptive music generator and the SFX library,
//   - persisted visitor preferences.

import { MusicGenerator } from "./music";
import { playSfx, type SfxName } from "./sfx";

export interface AudioPrefs {
  music: boolean;
  sfx: boolean;
  /** The character's spoken greeting (browser speech synthesis). */
  voice: boolean;
  volume: number;
}

const PREFS_KEY = "sr.audio";
const DEFAULT_PREFS: AudioPrefs = { music: true, sfx: true, voice: true, volume: 0.7 };

function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const p = JSON.parse(raw);
    return {
      music: typeof p.music === "boolean" ? p.music : DEFAULT_PREFS.music,
      sfx: typeof p.sfx === "boolean" ? p.sfx : DEFAULT_PREFS.sfx,
      voice: typeof p.voice === "boolean" ? p.voice : DEFAULT_PREFS.voice,
      volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : DEFAULT_PREFS.volume,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function makeImpulse(ctx: AudioContext, seconds: number, decay: number) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}

export interface AudioGraph {
  ctx: AudioContext;
  master: GainNode;
  musicBus: GainNode;
  sfxBus: GainNode;
  reverb: ConvolverNode;
  noise: AudioBuffer;
}

type Listener = () => void;

class AudioEngine {
  private graph: AudioGraph | null = null;
  private music: MusicGenerator | null = null;
  private prefs: AudioPrefs = typeof window !== "undefined" ? loadPrefs() : { ...DEFAULT_PREFS };
  private listeners = new Set<Listener>();
  private started = false;
  private scene = 0;
  private lastPlayed = new Map<SfxName, number>();

  /** Whether the visitor has activated audio in this session. */
  get isStarted() {
    return this.started;
  }

  getPrefs = () => this.prefs;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  private emit() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
    } catch {
      /* ignore */
    }
    this.prefs = { ...this.prefs };
    this.listeners.forEach((l) => l());
  }

  /** Must be called from a user gesture (click / key press). */
  start(withSound: boolean) {
    if (!withSound) {
      this.prefs.music = false;
      this.prefs.sfx = false;
      this.prefs.voice = false;
      this.emit();
      return;
    }
    if (!this.prefs.music && !this.prefs.sfx && !this.prefs.voice) {
      this.prefs.music = true;
      this.prefs.sfx = true;
      this.prefs.voice = true;
    }
    this.ensureGraph();
    this.started = true;
    this.applyLevels();
    if (this.prefs.music) this.music?.start();
    this.emit();
  }

  private ensureGraph() {
    if (this.graph) {
      if (this.graph.ctx.state === "suspended") void this.graph.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor({ latencyHint: "interactive" });

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(compressor);

    const reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx, 3.2, 2.6);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.5;
    reverb.connect(reverbReturn).connect(master);

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);

    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0;
    sfxBus.connect(master);

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    this.graph = { ctx, master, musicBus, sfxBus, reverb, noise };
    this.music = new MusicGenerator(this.graph);
    this.music.setScene(this.scene, true);

    document.addEventListener("visibilitychange", () => {
      if (!this.graph) return;
      if (document.hidden) void this.graph.ctx.suspend();
      else if (this.started) void this.graph.ctx.resume();
    });
  }

  private applyLevels() {
    const g = this.graph;
    if (!g) return;
    const t = g.ctx.currentTime;
    // Perceptual volume curve.
    const vol = Math.pow(this.prefs.volume, 1.6);
    g.master.gain.setTargetAtTime(vol, t, 0.08);
    g.musicBus.gain.setTargetAtTime(this.prefs.music ? 0.55 : 0, t, this.prefs.music ? 1.2 : 0.35);
    g.sfxBus.gain.setTargetAtTime(this.prefs.sfx ? 0.9 : 0, t, 0.05);
  }

  setMusicEnabled(on: boolean) {
    this.prefs.music = on;
    if (on) {
      this.ensureGraph();
      this.started = true;
      this.music?.start();
    } else {
      this.music?.stopSoon();
    }
    this.applyLevels();
    this.emit();
  }

  setSfxEnabled(on: boolean) {
    this.prefs.sfx = on;
    if (on) {
      this.ensureGraph();
      this.started = true;
    }
    this.applyLevels();
    this.emit();
    if (on) this.play("toggle");
  }

  setVoiceEnabled(on: boolean) {
    this.prefs.voice = on;
    if (on) {
      this.ensureGraph();
      this.started = true;
    }
    this.emit();
  }

  /** True when the character may speak out loud. */
  get canSpeak() {
    return this.started && this.prefs.voice && typeof window !== "undefined" && "speechSynthesis" in window;
  }

  get volume() {
    return this.prefs.volume;
  }

  setVolume(v: number) {
    this.prefs.volume = Math.min(1, Math.max(0, v));
    this.applyLevels();
    this.emit();
  }

  setScene(index: number) {
    if (index === this.scene) return;
    this.scene = index;
    this.music?.setScene(index);
  }

  /** 0..1 — rises during fast scroll and portal travel. */
  setIntensity(v: number) {
    this.music?.setIntensity(v);
  }

  play(name: SfxName) {
    const g = this.graph;
    if (!g || !this.prefs.sfx || !this.started || g.ctx.state !== "running") return;
    // Throttle identical sounds so rapid interactions never stack up.
    const now = performance.now();
    const minGap = name === "hover" ? 70 : name === "type" ? 30 : name === "transition" || name === "portal" ? 900 : 40;
    if (now - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, now);
    playSfx(g, name);
  }
}

export const audio = new AudioEngine();
export type { SfxName };
