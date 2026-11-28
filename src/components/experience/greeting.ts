// The character's opening behaviour (text only — no voice).
//
// 1. After walking in he stands in a "follow me" stance with a short prompt.
// 2. The first tap: high five + a card with Shivam's photo and introduction.
// 3. Further taps: playful high-five lines.
// Scrolling hides the bubble and the story takes over.

import { getUi, live, setUi } from "@/store/experience";

const FOLLOW_ME = "Follow me — let's go! 👉";
const HIGH_FIVES = ["High five! ✋", "Nice one! 🙌", "You're awesome!", "Let's build something great!", "Up top! ✋"];

let bubbleId = 1;
let hfIndex = 0;
let introduced = false;
let watcher: number | null = null;
let restoreTimer: number | null = null;
let skipped = false;
let typingTimer: number | null = null;

function showBubble(text: string, opts: { cta?: boolean; intro?: boolean } = {}) {
  setUi({ bubble: { id: bubbleId++, text, cta: opts.cta, intro: opts.intro } });
  // Mouth moves while the text types out, then he smiles.
  live.talk.speaking = true;
  live.talk.level = 0.7;
  if (typingTimer) clearTimeout(typingTimer);
  typingTimer = window.setTimeout(() => (live.talk.speaking = false), text.length * 32 + 250);
}

/** Visitor chose to skip the introduction (scroll or Skip button). */
export function skipGreeting() {
  skipped = true;
  stopGreeting();
  setUi({ bubble: null, greetingDone: true });
}

/** Called once the character has walked in: show the "follow me" stance. */
export function startGreeting(force = false) {
  if (skipped && !force) return;
  skipped = false;
  stopGreeting();
  live.gesture = "beckon";
  live.talk.smile = 1;
  live.talk.brow = 0.4;
  showBubble(FOLLOW_ME, { cta: true });
  watchScroll();
  // After a few beckons relax into a friendly idle, still inviting.
  window.setTimeout(() => {
    if (live.gesture === "beckon") live.gesture = "welcome";
  }, 5200);
  window.setTimeout(() => {
    if (live.gesture === "welcome") live.gesture = null;
    live.talk.brow = 0;
  }, 8000);
  setUi({ greetingDone: true });
}

export function stopGreeting() {
  live.talk.speaking = false;
  live.talk.brow = 0;
  live.talk.smile = 0;
  live.gesture = null;
  if (watcher) clearInterval(watcher);
  watcher = null;
}

/** Hide the bubble as soon as the visitor scrolls into the story. */
function watchScroll() {
  if (watcher) clearInterval(watcher);
  let away = false;
  watcher = window.setInterval(() => {
    if (live.story > 0.04 && !away) {
      away = true;
      live.gesture = null;
      live.talk.speaking = false;
      setUi({ bubble: null });
    } else if (away && live.story < 0.02) {
      away = false;
      live.gesture = "beckon";
      showBubble(introduced ? "Welcome back! Ready to continue? 👉" : FOLLOW_ME, { cta: true });
      window.setTimeout(() => {
        if (live.gesture === "beckon") live.gesture = null;
      }, 3500);
    }
  }, 200);
}

/**
 * Called by the 3D character when the visitor taps it. The first tap is an
 * introduction (hand on chest + photo card); later taps are high fives.
 */
export function reactToTap(): "intro" | "highFive" {
  if (!introduced) {
    introduced = true;
    live.gesture = "chest";
    live.talk.smile = 1;
    showBubble("Hi! I'm Shivam Raval — Sr. Android Developer.", { cta: true, intro: true });
    if (restoreTimer) clearTimeout(restoreTimer);
    window.setTimeout(() => {
      if (live.gesture === "chest") live.gesture = null;
    }, 2800);
    return "intro";
  }
  const line = HIGH_FIVES[hfIndex++ % HIGH_FIVES.length];
  showBubble(line);
  if (restoreTimer) clearTimeout(restoreTimer);
  restoreTimer = window.setTimeout(() => {
    if (live.story < 0.04 && getUi().greetingDone) showBubble("Let's see my journey together 👉", { cta: true });
    else setUi({ bubble: null });
  }, 2600);
  return "highFive";
}
