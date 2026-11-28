import type Lenis from "lenis";

// Shared handle to the smooth-scroll instance so any component can navigate.

let lenis: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  lenis = l;
  if (import.meta.env.DEV) (window as unknown as { __lenis?: Lenis | null }).__lenis = l;
};

export const getLenis = () => lenis;

export function scrollToTarget(target: string | HTMLElement | number, opts: { offset?: number; immediate?: boolean } = {}) {
  const el = typeof target === "string" ? document.getElementById(target) : target;
  if (el === null) return;
  if (lenis) {
    lenis.scrollTo(el as HTMLElement | number, {
      offset: opts.offset ?? 0,
      immediate: opts.immediate,
      duration: 2.2,
      easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    });
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top =
    typeof el === "number" ? el : (el as HTMLElement).getBoundingClientRect().top + window.scrollY + (opts.offset ?? 0);
  window.scrollTo({ top, behavior: opts.immediate || reduced ? "auto" : "smooth" });
}

export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
}
