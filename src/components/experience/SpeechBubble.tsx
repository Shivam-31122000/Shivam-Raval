import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Hand } from "lucide-react";
import { live, useUi } from "@/store/experience";
import { goTo } from "@/lib/navigation";
import { audio } from "@/audio/audioEngine";
import { startGreeting, stopGreeting } from "./greeting";
import profilePhoto from "@/assets/profile-photo-720.jpg";

/** Shows the "follow me" stance once he has walked in and faces the visitor. */
function useGreetingDirector(enabled: boolean) {
  const entered = useUi((s) => s.entered);
  const reduced = useUi((s) => s.reducedMotion);
  useEffect(() => {
    if (!entered || !enabled) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const ready = live.arrived || Date.now() - started > 9000;
      if (!ready || Date.now() - started < (reduced ? 200 : 900)) return;
      clearInterval(timer);
      if (live.story < 0.04) startGreeting();
    }, 150);
    return () => {
      clearInterval(timer);
      stopGreeting();
    };
  }, [entered, enabled, reduced]);
}

/** Speech bubble that follows the character's head on screen. Text only. */
export default function SpeechBubble({ enabled }: { enabled: boolean }) {
  useGreetingDirector(enabled);
  const bubble = useUi((s) => s.bubble);
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [touchTips] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    if (!bubble) return;
    setTyped("");
    const chars = Array.from(bubble.text);
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setTyped(chars.slice(0, i).join(""));
      if (i % 3 === 0) audio.play("type");
      if (i >= chars.length) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [bubble]);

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
        const top = Math.max(64 + h, y - 4);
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
            className="relative mb-3 w-max max-w-[min(74vw,330px)] rounded-2xl border border-white/15 bg-white px-3.5 py-2.5 text-[14px] sm:px-4 sm:py-3 sm:text-[15px] font-medium leading-snug text-[#0b0e14] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.7)]"
            role="status"
            aria-live="polite"
          >
            {bubble.intro ? (
              <span className="flex items-center gap-3">
                <motion.img
                  src={profilePhoto}
                  alt="Shivam Raval"
                  initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover object-top shadow-md ring-2 ring-[#3ddc84]"
                />
                <span>
                  <span aria-hidden>{typed}</span>
                  <span className="sr-only">{bubble.text}</span>
                </span>
              </span>
            ) : (
              <>
                <span aria-hidden>{typed}</span>
                <span className="sr-only">{bubble.text}</span>
              </>
            )}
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
              </span>
            )}
            {bubble.cta && !bubble.intro && (
              <span className="mt-2 flex items-center gap-1.5 text-[11px] text-black/55">
                <Hand size={12} aria-hidden /> {touchTips ? "Tap me · swipe sideways · pinch to zoom" : "Tap me ✋"}
              </span>
            )}
            <span data-tail className="absolute -bottom-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-white/15 bg-white" aria-hidden />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
