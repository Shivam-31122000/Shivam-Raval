// The character's opening performance: a short spoken introduction with
// matching gestures and expressions, ending in a "join me" invitation.
// Every line is factual (from the portfolio content).

import { audio } from "@/audio/audioEngine";
import { cancelSpeech, speak } from "@/audio/speech";
import { getUi, live, setUi } from "@/store/experience";
import { profile } from "@/data/portfolio";
import { projects } from "@/data/projects";

interface Line {
  text: string;
  /** What the voice says, if it should differ from the bubble text. */
  say?: string;
  gesture: string;
  brow?: number;
  smile?: number;
  cta?: boolean;
}

const firstName = profile.name.split(" ")[0];

const SCRIPT: Line[] = [
  { text: "Hi there! 👋", gesture: "wave", brow: 1, smile: 1 },
  { text: `I'm ${profile.name}.`, gesture: "chest", smile: 0.8 },
  { text: `${profile.title} from ${profile.location.split(",")[0]}.`, say: `A ${profile.title} from Ahmedabad, India.`, gesture: "talk", smile: 0.5 },
  { text: `I've shipped ${projects.length} apps to Google Play.`, say: `I've shipped ${projects.length} apps to Google Play.`, gesture: "welcome", brow: 0.6, smile: 0.7 },
  { text: "Come on — join me, let's explore my journey together!", gesture: "beckon", smile: 1, brow: 0.5, cta: true },
];

const HIGH_FIVES = ["High five! ✋", "Nice one! 🙌", "You're awesome!", "Let's build something great!", "Up top! ✋"];

let runId = 0;
let watcher: number | null = null;
let bubbleId = 1;
let hfIndex = 0;
let restoreTimer: number | null = null;
let skipped = false;

/** Visitor chose to skip the introduction (scroll or Skip button). */
export function skipGreeting() {
  skipped = true;
  stopGreeting();
  setUi({ bubble: null, greetingDone: true });
}

export const greetingSkipped = () => skipped;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function showBubble(text: string, cta = false) {
  setUi({ bubble: { id: bubbleId++, text, cta } });
}

function resetFace() {
  live.talk.speaking = false;
  live.talk.level = 0;
  live.talk.brow = 0;
  live.talk.smile = 0;
}

async function say(line: Line, id: number) {
  showBubble(line.text, line.cta);
  live.gesture = line.gesture;
  live.talk.brow = line.brow ?? 0;
  live.talk.smile = line.smile ?? 0.3;
  const typed = line.text.length * 32 + 300;

  if (audio.canSpeak) {
    const started = Date.now();
    await speak(line.say ?? line.text, {
      volume: audio.volume,
      onStart: () => {
        if (id === runId) live.talk.speaking = true;
      },
      onWord: () => {
        live.talk.level = 1;
      },
    });
    if (id !== runId) return;
    live.talk.speaking = false;
    const elapsed = Date.now() - started;
    if (elapsed < typed) await sleep(typed - elapsed);
    await sleep(350);
  } else {
    // No voice: mouth moves while the bubble types out.
    live.talk.speaking = true;
    live.talk.level = 0.7;
    await sleep(typed);
    live.talk.speaking = false;
    await sleep(700 + line.text.length * 18);
  }
}

/** Plays the introduction. Safe to call again (restarts). */
export async function startGreeting(force = false) {
  if (skipped && !force) return;
  skipped = false;
  stopGreeting();
  const id = ++runId;
  watchScroll(id);
  for (const line of SCRIPT) {
    if (id !== runId) return;
    await say(line, id);
  }
  if (id !== runId) return;
  setUi({ greetingDone: true });
  // Keep inviting for a while, then relax — the bubble stays until scrolling.
  await sleep(4500);
  if (id === runId) live.gesture = null;
  live.talk.smile = 0.4;
}

export function stopGreeting() {
  runId++;
  cancelSpeech();
  resetFace();
  live.gesture = null;
  if (watcher) clearInterval(watcher);
  watcher = null;
}

/** Hide the bubble once the visitor scrolls into the story; greet again when they return. */
function watchScroll(_id: number) {
  if (watcher) clearInterval(watcher);
  let away = false;
  let welcomedBack = false;
  watcher = window.setInterval(() => {
    if (live.story > 0.04 && !away) {
      away = true;
      cancelSpeech();
      resetFace();
      live.gesture = null;
      setUi({ bubble: null });
      runId++;
    } else if (away && live.story < 0.05 && !welcomedBack) {
      welcomedBack = true;
      away = false;
      showBubble(`Welcome back! Tap me for a high five ✋`, true);
      live.gesture = "wave";
      live.talk.smile = 1;
      setTimeout(() => {
        if (live.gesture === "wave") live.gesture = null;
      }, 2400);
    } else if (welcomedBack && live.story > 0.3 && getUi().bubble) {
      setUi({ bubble: null });
    }
  }, 200);
}

/** Called by the 3D character when the visitor taps it. */
export function reactToHighFive() {
  const line = HIGH_FIVES[hfIndex++ % HIGH_FIVES.length];
  const prev = getUi().bubble;
  if (live.story < 0.3 || !prev) showBubble(line);
  if (audio.canSpeak && live.gesture === null) {
    cancelSpeech();
    void speak(line, {
      volume: audio.volume,
      onStart: () => (live.talk.speaking = true),
    }).then(() => (live.talk.speaking = false));
  }
  if (restoreTimer) clearTimeout(restoreTimer);
  restoreTimer = window.setTimeout(() => {
    const ui = getUi();
    if (live.story < 0.3 && ui.greetingDone) showBubble("Come on — join me, let's explore my journey together!", true);
    else if (live.story >= 0.3) setUi({ bubble: null });
  }, 2600);
}

export const greetingName = firstName;
