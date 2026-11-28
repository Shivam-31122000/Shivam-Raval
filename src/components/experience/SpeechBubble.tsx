import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Hand, RotateCcw, X } from "lucide-react";
import { live, useUi } from "@/store/experience";
import { goTo } from "@/lib/navigation";
import { audio } from "@/audio/audioEngine";
import { skipGreeting, startGreeting, stopGreeting } from "./greeting";

/** Starts the character's greeting once the visitor has entered and the walk-in is done. */
function useGreetingDirector(enabled: boolean) {
  const entered = useUi((s) => s.entered);
  const reduced = useUi((s) => s.reducedMotion);
  useEffect(() => {
    if (!entered || !enabled) return;
    // Wait until he has walked in and turned to the visitor (max ~9 s).
    const started = Date.now();
    const timer = window.setInterval(() => {
      const ready = live.arrived || Date.now() - started > 9000;
      if (!ready || Date.now() - started < (reduced ? 200 : 1500)) return;
      clearInterval(timer);
      if (live.story < 0.3) void startGreeting();
    }, 150);
    return () => {
      clearInterval(timer);
      stopGreeting();
    };
  }, [entered, enabled, reduced]);
}

/** Comic-style speech bubble that follows the character's head on screen. */
export default function SpeechBubble({ enabled }: { enabled: boolean }) {
  useGreetingDirector(enabled);
  const bubble = useUi((s) => s.bubble);
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");

  // Typewriter reveal.
  useEffect(() => {
    if (!bubble) return;
    setTyped("");
    const chars = Array.from(bubble.text);
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setTyped(chars.slice(0, i).join(""));
      if (!audio.canSpeak && i % 3 === 0) audio.play("type");
      if (i >= chars.length) clearInterval(id);
    }, 32);
    return () => clearInterval(id);
  }, [bubble]);

  // Follow the head; keep fully on screen.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const { x, y, visible } = live.headScreen;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const vw = window.innerWidth;
        const left = Math.min(vw - 12 - w / 2, Math.max(12 + w / 2, x));
        const top = Math.max(76 + h, y - 6);
        el.style.transform = `translate3d(${left}px, ${top}px, 0) translate(-50%, -100%)`;
        el.style.opacity = visible ? "1" : "0";
        const tail = el.querySelector<HTMLElement>("[data-tail]");
        if (tail) tail.style.left = `${Math.min(w - 24, Math.max(24, x - left + w / 2))}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!enabled) return null;

  return (
    <div ref={ref} className="pointer-events-none fixed left-0 top-0 z-40 transition-opacity duration-300" style={{ willChange: "transform" }}>
      <AnimatePresence mode="wait">
        {bubble && (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="relative mb-3 w-max max-w-[min(78vw,320px)] rounded-2xl border border-white/15 bg-white px-4 py-3 text-[15px] font-medium leading-snug text-[#0b0e14] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.7)]"
            role="status"
            aria-live="polite"
          >
            {!bubble.cta && (
              <button
                type="button"
                onClick={() => {
                  audio.play("close");
                  skipGreeting();
                }}
                className="pointer-events-auto absolute -right-2 -top-2 flex h-6 items-center gap-1 rounded-full bg-[#0b0e14] px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg hover:scale-105"
                aria-label="Skip the introduction"
              >
                Skip <X size={11} aria-hidden />
              </button>
            )}
            <span aria-hidden>{typed}</span>
            <span className="sr-only">{bubble.text}</span>
            {bubble.cta && (
              <span className="pointer-events-auto mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopGreeting();
                    goTo("about");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0b0e14] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:scale-105"
                >
                  Let&apos;s see my journey <ArrowRight size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.play("click");
                    void startGreeting(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3 py-2 text-xs font-semibold text-[#0b0e14] transition hover:bg-black/5"
                  aria-label="Replay the introduction"
                >
                  <RotateCcw size={13} aria-hidden /> Again
                </button>
              </span>
            )}
            {bubble.cta && (
              <span className="mt-2 flex items-center gap-1.5 text-[11px] text-black/50">
                <Hand size={12} aria-hidden /> Tap me for a high five
              </span>
            )}
            <span data-tail className="absolute -bottom-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-white/15 bg-white" aria-hidden />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
