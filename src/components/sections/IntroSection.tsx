import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ArrowDown } from "lucide-react";
import { profile } from "@/data/portfolio";
import { useUi } from "@/store/experience";
import { goTo } from "@/lib/navigation";
import profilePhoto from "@/assets/profile-photo-720.jpg";

export default function IntroSection({ immersive }: { immersive: boolean }) {
  const entered = useUi((s) => s.entered);
  const reduced = useUi((s) => s.reducedMotion);
  const title = useRef<HTMLHeadingElement>(null);
  const rest = useRef<HTMLDivElement>(null);

  // Cinematic title reveal once the visitor enters.
  useEffect(() => {
    if (!entered || !title.current || !rest.current) return;
    if (reduced) return;
    const chars = title.current.querySelectorAll("[data-char]");
    const tl = gsap.timeline({ delay: immersive ? 1.6 : 0.4 });
    tl.fromTo(
      chars,
      { yPercent: 110, rotateX: -80, opacity: 0 },
      { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.035 },
    ).fromTo(rest.current.children, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.12 }, "-=0.7");
    return () => {
      tl.kill();
    };
  }, [entered, reduced, immersive]);

  // As the character leaves, the title gently recedes instead of sliding under the nav.
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!immersive || reduced || !content.current) return;
    const tween = gsap.to(content.current, {
      opacity: 0,
      y: -60,
      ease: "none",
      scrollTrigger: { trigger: "#intro", start: "top top", end: "45% top", scrub: true },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [immersive, reduced]);

  const words = profile.name.toUpperCase().split(" ");

  return (
    <section id="intro" aria-labelledby="intro-title" className={`relative ${immersive ? "min-h-[150vh] lg:min-h-[175vh]" : "min-h-screen"}`}>
      <div className={`${immersive ? "sticky top-0" : ""} flex h-[100svh] flex-col justify-end px-5 pb-24 sm:px-10 lg:justify-center lg:pb-0 lg:pl-[7vw]`}>
        <div ref={content} className={`flex w-full items-center gap-12 ${immersive ? "" : "lg:justify-between lg:pr-[7vw]"}`}>
          <div className="pointer-events-auto max-w-2xl">
            <p className="eyebrow mb-5 flex items-center gap-3">
              <span className="h-px w-8 accent-bg" /> 01 — Introduction
            </p>
            <h1 id="intro-title" ref={title} className="text-[12vw] font-bold leading-[0.88] tracking-[-0.04em] text-white sm:text-7xl lg:text-[7.5rem]" style={{ perspective: "800px" }}>
              {words.map((w, wi) => (
                <span key={w} className="block overflow-hidden pb-1">
                  {w.split("").map((c, i) => (
                    <span key={i} data-char className="inline-block" style={{ transformOrigin: "50% 100%", opacity: entered || reduced ? undefined : 0 }}>
                      {c}
                    </span>
                  ))}
                  {wi === 0 && <span className="sr-only"> </span>}
                </span>
              ))}
            </h1>
            <div ref={rest}>
              <p className="mt-4 text-xl font-light text-white/85 sm:mt-6 sm:text-2xl">
                <span className="accent-text font-medium">{profile.title}</span>
              </p>
              <p className="mt-4 hidden max-w-lg text-base leading-relaxed text-white/60 sm:block sm:text-lg">
                Scalable, high-performance Android applications with a strong foundation in Kotlin, Java and modern architectural patterns.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
                <button type="button" className="btn-primary" onClick={() => goTo("about")}>
                  Let&apos;s see my journey
                </button>
                <button type="button" className="btn-ghost" onClick={() => goTo("projects")}>
                  View live projects
                </button>
              </div>
            </div>
          </div>
          {!immersive && (
            <img
              src={profilePhoto}
              alt={`Portrait of ${profile.name}`}
              className="hidden aspect-[3/4] w-[340px] shrink-0 rounded-3xl object-cover object-top shadow-2xl lg:block"
              loading="eager"
            />
          )}
        </div>

        <div className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 lg:flex" aria-hidden>
          <span className="mono text-[10px] uppercase tracking-[0.35em] text-white/50">Scroll to explore</span>
          <span className="relative block h-12 w-px overflow-hidden bg-white/15">
            <span className="absolute inset-x-0 top-0 h-1/2 accent-bg" style={{ animation: "scroll-cue 1.8s ease-in-out infinite" }} />
          </span>
        </div>
        <ArrowDown className="absolute bottom-8 right-6 text-white/40 lg:hidden" size={18} aria-hidden />
      </div>
    </section>
  );
}
