import { useEffect, useRef } from "react";
import { live } from "@/store/experience";

/**
 * Final "multiverse" moment: a green energy vignette and rotating mystic
 * rings that intensify over the last stretch of the page.
 */
export default function FinaleOverlay({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const k = Math.min(1, Math.max(0, (live.story - 6.8) / 0.17));
        const f = k * k * (3 - 2 * k);
        el.style.opacity = String(f);
        el.style.visibility = f > 0.001 ? "visible" : "hidden";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={ref} className="pointer-events-none fixed inset-0 z-[5] overflow-hidden opacity-0" style={{ visibility: "hidden" }} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(20,255,140,0.18)_70%,rgba(4,40,20,0.65)_100%)]" />
      <div className="finale-rings absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute inset-0 m-auto rounded-full border border-[#5cffb0]/30"
            style={{ width: `${40 + i * 22}%`, height: `${40 + i * 22}%`, animation: `spin-${i % 2 ? "rev" : "fwd"} ${18 + i * 7}s linear infinite`, borderStyle: i === 1 ? "dashed" : "solid" }}
          />
        ))}
      </div>
    </div>
  );
}
