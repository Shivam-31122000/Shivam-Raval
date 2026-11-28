import { Component, Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from "react";
import CustomCursor from "@/components/CustomCursor";
import ScrollController from "@/components/animation/ScrollController";
import LoadingGate from "@/components/experience/LoadingGate";
import SpeechBubble from "@/components/experience/SpeechBubble";
import GestureHint from "@/components/experience/GestureHint";
import ScreenSmash from "@/components/experience/ScreenSmash";
import FinaleOverlay from "@/components/experience/FinaleOverlay";
import TopNav from "@/components/navigation/TopNav";
import SceneRail from "@/components/navigation/SceneRail";
import AudioDock from "@/components/audio/AudioDock";
import IntroSection from "@/components/sections/IntroSection";
import AboutSection from "@/components/sections/AboutSection";
import SkillsSection from "@/components/sections/SkillsSection";
import ExperienceSection from "@/components/sections/ExperienceSection";
import ProjectsSection from "@/components/sections/ProjectsSection";
import AchievementsSection from "@/components/sections/AchievementsSection";
import ContactSection from "@/components/sections/ContactSection";
import { detectQuality, hasWebGL, loadQuality, prefersReducedMotion } from "@/config/quality";
import { getUi, setUi, useUi } from "@/store/experience";

const loadExperience = () => import("@/components/three/Experience");
const Experience = lazy(loadExperience);

/** If WebGL fails at runtime the portfolio falls back to the classic layout. */
class WebGLBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function initialSettings() {
  const webgl = hasWebGL();
  const reducedMotion = prefersReducedMotion();
  const saved = loadQuality();
  let quality = saved ?? (reducedMotion ? "off" : detectQuality());
  if (!webgl) quality = "off";
  return { webgl, reducedMotion, quality };
}

const Index = () => {
  const initial = useMemo(initialSettings, []);
  const quality = useUi((s) => s.quality);
  const reducedMotion = useUi((s) => s.reducedMotion);
  const [ready, setReady] = useState(false);
  const [showGate] = useState(() => !getUi().entered);
  const immersive = quality !== "off";
  const smooth = useMemo(() => !initial.reducedMotion && window.matchMedia("(pointer: fine)").matches, [initial]);

  useEffect(() => {
    if (!getUi().entered) setUi(initial);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, [initial]);

  // Load the 3D bundle before the visitor enters.
  useEffect(() => {
    if (initial.quality === "off") {
      setReady(true);
      return;
    }
    let alive = true;
    loadExperience()
      .then(() => alive && setReady(true))
      .catch(() => {
        if (!alive) return;
        setUi({ quality: "off" });
        setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [initial]);

  return (
    <div className={`relative ${smooth ? "has-custom-cursor" : ""}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-black"
      >
        Skip to content
      </a>

      <div className="fixed inset-0 z-0" aria-hidden>
        {immersive ? (
          <WebGLBoundary onError={() => setUi({ quality: "off" })}>
            <Suspense fallback={<div className="classic-bg absolute inset-0" />}>
              <Experience key={quality} quality={quality as Exclude<typeof quality, "off">} reducedMotion={reducedMotion} />
            </Suspense>
          </WebGLBoundary>
        ) : (
          <div className="classic-bg absolute inset-0" />
        )}
      </div>

      <ScrollController smooth={smooth} />
      <TopNav />
      <SceneRail />
      <AudioDock />
      <SpeechBubble enabled={immersive} />
      <GestureHint enabled={immersive} />
      <ScreenSmash />
      <FinaleOverlay enabled={immersive} />

      <main
        id="main"
        className={`relative z-10 ${
          immersive
            ? "pointer-events-none"
            : "[&>section:not(#intro)]:mx-auto [&>section:not(#intro)]:max-w-[720px] [&>section:not(#intro)]:!px-4 [&_article]:!max-w-none [&_header.glass]:!max-w-none"
        }`}
      >
        <IntroSection immersive={immersive} />
        <AboutSection immersive={immersive} />
        <SkillsSection immersive={immersive} />
        <ExperienceSection immersive={immersive} />
        <ProjectsSection immersive={immersive} />
        <AchievementsSection immersive={immersive} />
        <ContactSection immersive={immersive} />
      </main>

      {showGate && <LoadingGate ready={ready} />}
      <CustomCursor />
    </div>
  );
};

export default Index;
