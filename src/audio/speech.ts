// Thin wrapper around the browser's speech synthesis for the character's
// spoken lines. Prefers an Indian-English male voice when the device has one.

const FEMALE = /heera|neerja|veena|lekha|isha|kalpana|zira|susan|samantha|victoria|karen|moira|tessa|fiona|female|google us english|aria|jenny|sonia|libby|natasha/i;
const PREFERRED = [/prabhat/i, /ravi/i, /rishi/i, /hemant/i];
const FALLBACK_MALE = [/google uk english male/i, /daniel/i, /guy/i, /ryan/i, /christopher/i, /aaron/i, /alex/i, /\bmale\b/i, /david/i, /mark/i];

let cached: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined) return cached;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const byPattern = (list: RegExp[], pool: SpeechSynthesisVoice[]) => {
    for (const re of list) {
      const v = pool.find((x) => re.test(x.name));
      if (v) return v;
    }
    return undefined;
  };
  cached =
    byPattern(PREFERRED, en) ??
    en.find((v) => v.lang.toLowerCase() === "en-in" && !FEMALE.test(v.name)) ??
    byPattern(FALLBACK_MALE, en.filter((v) => !FEMALE.test(v.name))) ??
    en.find((v) => !FEMALE.test(v.name)) ??
    en[0] ??
    null;
  return cached;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    cached = undefined;
  });
}

const stripEmoji = (s: string) => s.replace(/\p{Extended_Pictographic}|️/gu, "").trim();

/** Call from a user gesture so iOS allows speech later. */
export function primeSpeech() {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function cancelSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/**
 * Speak a line. Resolves when finished (or after a safety timeout, since some
 * browsers never fire `end`). `onStart` fires when audio actually begins.
 */
export function speak(text: string, opts: { volume: number; onStart?: () => void; onWord?: () => void }): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(stripEmoji(text));
    const voice = pickVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else u.lang = "en-IN";
    u.rate = 1.02;
    u.pitch = 0.95;
    u.volume = Math.max(0.15, Math.min(1, opts.volume * 1.2));
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 1500 + text.length * 110);
    u.onstart = () => opts.onStart?.();
    u.onboundary = () => opts.onWord?.();
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  });
}
