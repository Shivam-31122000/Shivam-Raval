import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { Volume2, VolumeX } from "lucide-react";
import { audio } from "@/audio/audioEngine";
import { primeSpeech } from "@/audio/speech";
import { skipGreeting } from "./greeting";
import { live, setUi, useUi } from "@/store/experience";
import { lockScroll } from "@/lib/scroll";
import { profile, milestones, journey } from "@/data/portfolio";
import { projects } from "@/data/projects";

/** A Gradle-style build log — each line appears when progress passes its threshold. */
const LOG: { at: number; text: string }[] = [
  { at: 0, text: "$ ./gradlew :portfolio:assembleRelease" },
  { at: 7, text: "> Configure project :portfolio" },
  { at: 16, text: "> Task :compileKotlin   (Kotlin · Java · Compose)" },
  { at: 28, text: "> Task :wireArchitecture   (MVVM · Clean · Hilt)" },
  { at: 40, text: `> Task :packageApps   (${projects.length} Google Play apps)` },
  { at: 54, text: "> Task :rigCharacter   (17 joints · face rig · 25 gestures)" },
  { at: 68, text: "> Task :composeSoundtrack   (7 adaptive scenes)" },
  { at: 80, text: "> Task :lightWorlds" },
  { at: 92, text: "> Task :warmUpShaders" },
];

export default function LoadingGate({ ready }: { ready: boolean }) {
  const entered = useUi((s) => s.entered);
  const reduced = useUi((s) => s.reducedMotion);
  const [progress, setProgress] = useState(0);
  const [gone, setGone] = useState(false);
  const [factIndex, setFactIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const startedAt = useRef(performance.now());
  const [buildTime, setBuildTime] = useState<string | null>(null);

  const facts = useMemo(
    () => [
      `${milestones[0].value.toLocaleString("en-US")}+ downloads on Fancall under my technical lead.`,
      "Crash-free users at Fancall: 55% → 99%.",
      `${projects.length} live apps on Google Play — automotive, social and more.`,
      `${journey.length} roles from ${journey[0].period.split(" ")[0]} to today.`,
      "Built Agora-based 1:1 video and voice calls with in-app payments.",
    ],
    [],
  );

  useEffect(() => {
    lockScroll(true);
    return () => lockScroll(false);
  }, []);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      setProgress((p) => {
        const next = ready ? Math.min(100, p + Math.max(1.6, (100 - p) * 0.12)) : p + (88 - p) * 0.02;
        return Math.abs((ready ? 100 : 88) - next) < 0.4 ? (ready ? 100 : 88) : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  useEffect(() => {
    const id = window.setInterval(() => setFactIndex((i) => (i + 1) % facts.length), 2600);
    return () => clearInterval(id);
  }, [facts.length]);

  const done = progress >= 100;
  useEffect(() => {
    if (!done) return;
    setBuildTime(((performance.now() - startedAt.current) / 1000).toFixed(1));
    primary.current?.focus({ preventScroll: true });
  }, [done]);

  const leaving = useRef(false);
  /**
   * withSound: true = start audio, false = visitor chose silence (saved),
   * null = skipped by scrolling — enter quietly without changing preferences.
   */
  const enter = (withSound: boolean | null) => {
    if (leaving.current) return;
    leaving.current = true;
    if (withSound) primeSpeech();
    if (withSound !== null) audio.start(withSound);
    audio.play("enter");
    setUi({ entered: true });
    lockScroll(false);
    gsap.to(live, { intro: 1, duration: reduced ? 0.01 : 3.4, ease: "power2.inOut", delay: reduced ? 0 : 0.35 });
    if (root.current) {
      gsap.to(root.current, { opacity: 0, scale: 1.04, duration: reduced ? 0.01 : 1.0, ease: "power2.inOut", onComplete: () => setGone(true) });
    } else setGone(true);
  };

  // Scrolling, swiping or paging down skips straight into the site.
  const enterRef = useRef(enter);
  enterRef.current = enter;
  useEffect(() => {
    const skip = () => {
      skipGreeting();
      enterRef.current(null);
    };
    const onWheel = (e: WheelEvent) => e.deltaY > 8 && skip();
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => (startY = e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => startY - e.touches[0].clientY > 30 && skip();
    const onKey = (e: KeyboardEvent) => ["ArrowDown", "PageDown", " ", "End"].includes(e.key) && (e.target as HTMLElement)?.tagName !== "BUTTON" && skip();
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (gone) return null;

  // Phone outline draws itself as the world loads.
  const dash = 1000 - (progress / 100) * 1000;
  const shown = LOG.filter((l) => progress >= l.at);

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal={!entered}
      aria-labelledby="gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#04060c] px-5"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(61,220,132,0.14),transparent_65%)] blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.06)_1px,transparent_0)] [background-size:32px_32px]" />
      </div>

      <div className="relative grid w-full max-w-4xl items-center gap-8 md:grid-cols-[220px_1fr] md:gap-14">
        {/* Phone that assembles itself */}
        <div className="mx-auto hidden md:block" aria-hidden>
          <svg viewBox="0 0 200 400" className="h-[340px] w-auto">
            <rect x="8" y="8" width="184" height="384" rx="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
            <rect
              x="8"
              y="8"
              width="184"
              height="384"
              rx="34"
              fill="none"
              stroke="#3ddc84"
              strokeWidth="3"
              pathLength={1000}
              strokeDasharray="1000"
              strokeDashoffset={dash}
              style={{ filter: "drop-shadow(0 0 8px rgba(61,220,132,.6))" }}
            />
            <circle cx="100" cy="32" r="5" fill={progress > 10 ? "#3ddc84" : "rgba(255,255,255,.1)"} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x="30"
                y={70 + i * 46}
                width={i % 2 ? 110 : 140}
                height="22"
                rx="11"
                fill={progress > 14 + i * 13 ? "rgba(61,220,132,0.22)" : "rgba(255,255,255,0.05)"}
                style={{ transition: "fill .5s" }}
              />
            ))}
            <text x="100" y="365" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700" fontFamily="Space Grotesk, sans-serif">
              SR
            </text>
          </svg>
        </div>

        <div>
          <p className="eyebrow mb-3">Interactive portfolio</p>
          <h1 id="gate-title" className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
            {profile.name}
          </h1>
          <p className="mt-2 text-lg text-white/60 sm:text-xl">{profile.title}</p>

          <div className="mono mt-7 h-[178px] overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-4 text-[11.5px] leading-[1.7] text-white/70 sm:text-xs" aria-hidden>
            {shown.slice(-7).map((l, i, arr) => (
              <div key={l.text} className={i === arr.length - 1 && !done ? "text-white" : ""}>
                <span className={l.text.startsWith("$") ? "text-[#3ddc84]" : ""}>{l.text}</span>
                {i === arr.length - 1 && !done && <span className="ml-1 inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-white/80" />}
              </div>
            ))}
            {done && <div className="font-semibold text-[#3ddc84]">BUILD SUCCESSFUL in {buildTime}s ✓</div>}
          </div>

          <div className="mt-4 flex items-center gap-3" aria-live="polite">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-[#3ddc84] transition-[width] duration-200" style={{ width: `${progress}%` }} />
            </div>
            <span className="mono w-10 text-right text-xs text-white/50">{Math.round(progress)}%</span>
          </div>

          <p className="mt-4 min-h-[40px] text-sm text-white/55">
            <span className="mono mr-2 text-[10px] uppercase tracking-[0.25em] text-[#3ddc84]">Did you know</span>
            <span key={factIndex} className="inline-block animate-in fade-in slide-in-from-bottom-1 duration-500">
              {facts[factIndex]}
            </span>
          </p>

          <div className={`mt-5 flex flex-col gap-3 transition-all duration-700 sm:flex-row ${done ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}>
            <button ref={primary} type="button" className="btn-primary !bg-[#3ddc84] ![box-shadow:0_0_40px_-8px_#3ddc84]" onClick={() => enter(true)} disabled={!done}>
              <Volume2 size={16} aria-hidden /> Meet me — with sound
            </button>
            <button type="button" className="btn-ghost" onClick={() => enter(false)} disabled={!done}>
              <VolumeX size={16} aria-hidden /> Enter silently
            </button>
          </div>
          <p className={`mt-3 text-xs text-white/40 transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
            I&apos;ll say hello. Music, effects and voice can be changed any time.
          </p>
          <button
            type="button"
            onClick={() => {
              skipGreeting();
              enter(null);
            }}
            className="mono mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-white/45 underline-offset-4 hover:text-white hover:underline"
          >
            Skip intro — or just scroll ↓
          </button>
        </div>
      </div>
    </div>
  );
}
