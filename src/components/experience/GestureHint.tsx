import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Hand, MousePointerClick, ZoomIn, ArrowDown } from "lucide-react";
import { live, useUi } from "@/store/experience";

/** Teaches the three ways to play with the scene, then gets out of the way. */
export default function GestureHint({ enabled }: { enabled: boolean }) {
  const entered = useUi((s) => s.entered);
  const greeted = useUi((s) => s.greetingDone);
  const [show, setShow] = useState(false);
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    if (!enabled || !entered || !greeted || touch) return; // touch tips live in the speech bubble
    const appear = window.setTimeout(() => setShow(true), 1200);
    const hide = window.setTimeout(() => setShow(false), 12000);
    const off = () => setShow(false);
    const poll = window.setInterval(() => live.story > 0.08 && off(), 250);
    window.addEventListener("portfolio:gesture", off);
    return () => {
      clearTimeout(appear);
      clearTimeout(hide);
      clearInterval(poll);
      window.removeEventListener("portfolio:gesture", off);
    };
  }, [enabled, entered, greeted, touch]);

  const items = touch
    ? [
        { icon: Hand, text: "Swipe sideways to look around" },
        { icon: ZoomIn, text: "Pinch to zoom" },
        { icon: MousePointerClick, text: "Tap me" },
        { icon: ArrowDown, text: "Scroll to travel" },
      ]
    : [
        { icon: Hand, text: "Drag to look around" },
        { icon: ZoomIn, text: "Pinch or Ctrl + scroll to zoom" },
        { icon: MousePointerClick, text: "Click me" },
        { icon: ArrowDown, text: "Scroll to travel" },
      ];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 sm:bottom-8"
          role="note"
        >
          <ul className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-black/60 px-4 py-2.5 text-[12px] text-white/80 backdrop-blur-md">
            {items.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-center gap-1.5">
                <motion.span
                  animate={i === 0 ? { x: [0, 6, -6, 0] } : i === 1 ? { scale: [1, 1.18, 1] } : i === 3 ? { y: [0, 3, 0] } : { scale: [1, 0.88, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
                  className="inline-flex text-[#3ddc84]"
                >
                  <Icon size={14} aria-hidden />
                </motion.span>
                {text}
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
