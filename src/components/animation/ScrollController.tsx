import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SCENES } from "@/config/scenes";
import { getUi, live, setUi, subscribeUi } from "@/store/experience";
import { setLenis } from "@/lib/scroll";
import { audio } from "@/audio/audioEngine";

gsap.registerPlugin(ScrollTrigger);

/**
 * Converts the page scroll position into continuous "story time":
 * each scene section owns one unit, measured at the viewport centre, so the
 * 3D choreography, music and navigation all stay in sync with the HTML.
 */
export default function ScrollController({ smooth }: { smooth: boolean }) {
  useEffect(() => {
    let lenis: Lenis | null = null;
    if (smooth) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      setLenis(lenis);
      if (!getUi().entered) lenis.stop();
    }
    // Whatever happens on the entry screen, scrolling must work once inside.
    const unsub = subscribeUi(() => {
      if (getUi().entered && lenis?.isStopped) {
        document.documentElement.style.overflow = "";
        lenis.start();
        lenis.resize();
      }
    });
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    let anchors: number[] = [];
    const measure = () => {
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const a: number[] = [0];
      for (let i = 1; i < SCENES.length; i++) {
        const el = document.getElementById(SCENES[i].id);
        const top = el ? el.getBoundingClientRect().top + window.scrollY : max;
        a.push(Math.max(a[i - 1] + 1, top - vh * 0.5));
      }
      a.push(Math.max(a[a.length - 1] + 1, max));
      anchors = a;
    };
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      ScrollTrigger.refresh();
    });
    ro.observe(document.body);
    window.addEventListener("resize", measure);

    let lastStory = 0;
    let lastTime = performance.now();
    let lastScene = getUi().scene;
    const tick = () => {
      const y = lenis ? lenis.animatedScroll : window.scrollY;
      let i = 0;
      while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
      const span = anchors[i + 1] - anchors[i];
      const s = Math.min(SCENES.length, Math.max(0, i + (y - anchors[i]) / span));
      live.story = s;

      const now = performance.now();
      const dt = Math.max(1, now - lastTime) / 1000;
      live.velocity += ((s - lastStory) / dt - live.velocity) * 0.15;
      lastStory = s;
      lastTime = now;

      const scene = Math.min(SCENES.length - 1, Math.floor(s));
      if (scene !== lastScene) {
        lastScene = scene;
        setUi({ scene });
        audio.setScene(scene);
        if (getUi().entered) audio.play("transition");
        document.documentElement.style.setProperty("--scene-accent", SCENES[scene].accent);
      }
    };
    gsap.ticker.add(tick);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      live.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      gsap.ticker.remove(raf);
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointer);
      unsub();
      lenis?.destroy();
      setLenis(null);
    };
  }, [smooth]);

  return null;
}
