import { Component, Suspense, lazy, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { QUALITY, type Quality } from "@/config/quality";
import { PORTALS_Z, SCENES } from "@/config/scenes";
import CameraRig from "./CameraRig";
import Character from "./character/Character";
import Atmosphere from "./env/Atmosphere";
import Ground from "./env/Ground";
import Particles from "./env/Particles";
import Portal from "./env/Portal";
import IntroStage from "./stages/IntroStage";
import AboutStage from "./stages/AboutStage";
import SkillsStage from "./stages/SkillsStage";
import ExperienceStage from "./stages/ExperienceStage";
import ProjectsStage from "./stages/ProjectsStage";
import AchievementsStage from "./stages/AchievementsStage";
import ContactStage from "./stages/ContactStage";
import { AVATAR_MODEL } from "@/config/avatar";

const AvatarModel = lazy(() => import("./character/AvatarModel"));

/** Falls back to the procedural character if the GLB avatar fails to load. */
class AvatarBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Guide() {
  if (!AVATAR_MODEL) return <Character />;
  const url = import.meta.env.BASE_URL + AVATAR_MODEL.replace(/^\//, "");
  return (
    <AvatarBoundary fallback={<Character />}>
      <Suspense fallback={<Character />}>
        <Character showBody={false} />
        <AvatarModel url={url} />
      </Suspense>
    </AvatarBoundary>
  );
}

/** Only draw a stage while the camera is near it. */
function StageGate({ z, range = 75, children }: { z: number; range?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.visible = Math.abs(camera.position.z - z) < range;
  });
  return <group ref={ref}>{children}</group>;
}

export default function Experience({ quality, reducedMotion }: { quality: Exclude<Quality, "off">; reducedMotion: boolean }) {
  const q = QUALITY[quality];
  const [dpr, setDpr] = useState(q.dpr[1]);

  return (
    <Canvas
      dpr={dpr}
      shadows={q.shadows}
      gl={{ antialias: q.antialias, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 40, near: 0.1, far: 220, position: [0.6, 3.4, 16] }}
      style={{ touchAction: "pan-y" }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        bounds={(fps) => [Math.min(45, fps * 0.75), Math.min(58, fps * 0.95)]}
        onDecline={() => setDpr((d) => Math.max(q.dpr[0], +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(q.dpr[1], +(d + 0.25).toFixed(2)))}
        flipflops={4}
      />
      <Atmosphere shadows={q.shadows} />
      <CameraRig drift={!reducedMotion} />
      <Ground />
      <Particles count={reducedMotion ? Math.min(400, q.particles) : q.particles} />

      {PORTALS_Z.map((z, i) => (
        <StageGate key={z} z={z} range={60}>
          <Portal position={[0, 2.6, z]} color={SCENES[i + 1].accent} />
        </StageGate>
      ))}

      <Suspense fallback={null}>
        <StageGate z={SCENES[0].z}>
          <IntroStage detail={q.detail} />
        </StageGate>
        <StageGate z={SCENES[1].z}>
          <AboutStage detail={q.detail} />
        </StageGate>
        <StageGate z={SCENES[2].z}>
          <SkillsStage detail={q.detail} />
        </StageGate>
        <StageGate z={SCENES[3].z} range={85}>
          <ExperienceStage />
        </StageGate>
        <StageGate z={SCENES[4].z}>
          <ProjectsStage detail={q.detail} />
        </StageGate>
        <StageGate z={SCENES[5].z}>
          <AchievementsStage detail={q.detail} />
        </StageGate>
        <StageGate z={SCENES[6].z} range={90}>
          <ContactStage detail={q.detail} />
        </StageGate>
        <Guide />
      </Suspense>

      {q.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={quality === "high" ? 0.9 : 0.7} luminanceThreshold={0.62} luminanceSmoothing={0.2} />
          <Vignette eskil={false} offset={0.22} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
