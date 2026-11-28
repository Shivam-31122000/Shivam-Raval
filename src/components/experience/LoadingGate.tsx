import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Volume2, VolumeX } from "lucide-react";
import { audio } from "@/audio/audioEngine";
import { live, setUi, useUi } from "@/store/experience";
import { lockScroll } from "@/lib/scroll";
import { profile } from "@/data/portfolio";

/**
 * Opening screen. Its buttons are the user gesture browsers require before
 * any audio can play, so music never starts without consent.
 */
export default function LoadingGate({ ready }: { ready: boolean }) {
  const entered = useUi((s) => s.entered);
  const reduced = useUi((s) => s.reducedMotion);
  const [progress, setProgress] = useState(0);
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lockScroll(true);
    return () => lockScroll(false);
  }, []);

  // Smooth progress that completes once the 3D bundle is ready.
  useEffect(() => {
    let raf = 0;
    const step = () => {
      setProgress((p) => {
        const target = ready ? 100 : 88;
        const next = ready ? Math.min(100, p + Math.max(2.5, (100 - p) * 0.15)) : p + (target - p) * 0.025;
        return Math.abs(target - next) < 0.5 ? target : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  useEffect(() => {
    if (progress >= 100) primary.current?.focus({ preventScroll: true });
  }, [progress]);

  const enter = (withSound: boolean) => {
    audio.start(withSound);
    audio.play("enter");
    setUi({ entered: true });
    lockScroll(false);
    gsap.to(live, { intro: 1, duration: reduced ? 0.01 : 3.4, ease: "power2.inOut", delay: reduced ? 0 : 0.35 });
    if (root.current) {
      gsap.to(root.current, {
        opacity: 0,
        duration: reduced ? 0.01 : 1.1,
        ease: "power2.inOut",
        onComplete: () => setGone(true),
      });
    } else setGone(true);
  };

  if (gone) return null;
  const done = progress >= 100;

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal={!entered}
      aria-labelledby="gate-title"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#04060c] px-6 text-center"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.18),transparent_65%)] blur-2xl" />
      </div>

      <div className="relative flex flex-col items-center">
        <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-full border border-white/15">
          <span className="text-2xl font-bold tracking-tight text-white">SR</span>
        </div>
        <p className="eyebrow mb-4">Interactive portfolio</p>
        <h1 id="gate-title" className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
          {profile.name}
        </h1>
        <p className="mt-3 text-lg text-white/60 sm:text-xl">{profile.title}</p>

        <div className="mt-12 w-64 sm:w-80" aria-live="polite">
          <div className="h-px w-full overflow-hidden bg-white/10">
            <div className="h-full accent-bg transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
          <p className="mono mt-3 text-xs tracking-[0.3em] text-white/40">
            {done ? "WORLD READY" : `BUILDING WORLD · ${Math.round(progress)}%`}
          </p>
        </div>

        <div className={`mt-10 flex flex-col gap-3 transition-opacity duration-700 sm:flex-row ${done ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          <button ref={primary} type="button" className="btn-primary" onClick={() => enter(true)} disabled={!done}>
            <Volume2 size={16} aria-hidden /> Enter with sound
          </button>
          <button type="button" className="btn-ghost" onClick={() => enter(false)} disabled={!done}>
            <VolumeX size={16} aria-hidden /> Enter silently
          </button>
        </div>
        <p className={`mt-6 max-w-sm text-xs text-white/40 transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
          Best with headphones. Music and effects can be changed at any time.
        </p>
      </div>
    </div>
  );
}
