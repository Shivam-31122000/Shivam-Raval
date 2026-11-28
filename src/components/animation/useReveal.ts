import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll-triggered entrance for every `[data-reveal]` element inside `ref`.
 * `data-reveal="left|right|up|scale"` picks the direction. Skipped entirely
 * for reduced motion so content is always immediately readable.
 */
export function useReveal(ref: RefObject<HTMLElement>, deps: unknown[] = []) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        const kind = el.dataset.reveal;
        const from: gsap.TweenVars = { opacity: 0, y: 40 };
        if (kind === "left") Object.assign(from, { x: -60, y: 0 });
        if (kind === "right") Object.assign(from, { x: 60, y: 0 });
        if (kind === "scale") Object.assign(from, { scale: 0.92, y: 20 });
        gsap.from(el, {
          ...from,
          duration: 1.1,
          ease: "power3.out",
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
        });
      });
    }, root);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
