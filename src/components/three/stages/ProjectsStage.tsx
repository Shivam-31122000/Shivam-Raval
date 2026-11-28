import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { projects, playImage } from "@/data/projects";
import { getUi, useUi } from "@/store/experience";
import { coverTexture, getRoundedMask, loadTexture } from "../utils/textures";
import { audio } from "@/audio/audioEngine";

const PHONE = new THREE.Vector3(1.1, 2.15, -186.8);
const SCREEN_W = 1.42;
const SCREEN_H = 3.02;
const SLIDE_SECONDS = 2.8;

/**
 * Giant holographic phone that shows the real Google Play screenshots of the
 * active project, cycling through them like a live demo.
 */
function Phone() {
  const group = useRef<THREE.Group>(null);
  const front = useRef<THREE.MeshBasicMaterial>(null);
  const back = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const active = useUi((s) => s.activeProject);
  const st = useRef({ slide: 0, lastSwap: 0, fade: 1, pending: null as THREE.Texture | null, project: -1 });
  const accent = useMemo(() => new THREE.Color(), []);

  // Preload the first screenshot of every project in the background.
  useEffect(() => {
    projects.forEach((p) => p.screenshots[0] && loadTexture(playImage(p.screenshots[0], 540)).catch(() => {}));
  }, []);

  const show = (url: string) => {
    loadTexture(url)
      .then((tex) => {
        coverTexture(tex, SCREEN_W / SCREEN_H);
        st.current.pending = tex;
      })
      .catch(() => {});
  };

  useEffect(() => {
    const p = projects[active];
    st.current.project = active;
    st.current.slide = 0;
    st.current.lastSwap = performance.now() / 1000;
    if (p?.screenshots[0]) show(playImage(p.screenshots[0], 540));
  }, [active]);

  useFrame((state, dt) => {
    const s = st.current;
    const t = state.clock.elapsedTime;
    const now = performance.now() / 1000;
    const p = projects[s.project];

    // Cycle screenshots while this project is active.
    if (p && p.screenshots.length > 1 && now - s.lastSwap > SLIDE_SECONDS) {
      s.lastSwap = now;
      s.slide = (s.slide + 1) % p.screenshots.length;
      show(playImage(p.screenshots[s.slide], 540));
    }

    // Crossfade: the pending texture fades in on the front plane.
    if (s.pending && front.current && back.current) {
      back.current.map = front.current.map;
      back.current.needsUpdate = true;
      front.current.map = s.pending;
      front.current.needsUpdate = true;
      s.pending = null;
      s.fade = 0;
    }
    s.fade = Math.min(1, s.fade + dt * 2.5);
    if (front.current) front.current.opacity = s.fade;
    if (back.current) back.current.opacity = back.current.map ? 1 : 0;

    if (group.current) {
      group.current.position.y = PHONE.y + Math.sin(t * 0.8) * 0.06;
      group.current.rotation.y = -0.22 + Math.sin(t * 0.35) * 0.06;
      group.current.rotation.x = Math.sin(t * 0.5) * 0.02;
    }
    if (light.current && p) {
      accent.set(p.accent);
      light.current.color.lerp(accent, 0.08);
    }
  });

  return (
    <group ref={group} position={PHONE}>
      <RoundedBox args={[1.56, 3.2, 0.12]} radius={0.12} smoothness={4} castShadow>
        <meshStandardMaterial color="#0b0d12" metalness={0.85} roughness={0.25} />
      </RoundedBox>
      <mesh position={[0, 0, 0.0615]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial ref={back} color="#ffffff" toneMapped={false} transparent />
      </mesh>
      <mesh position={[0, 0, 0.062]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial ref={front} color="#ffffff" toneMapped={false} transparent opacity={0} />
      </mesh>
      {/* punch-hole camera */}
      <mesh position={[0, 1.42, 0.064]}>
        <circleGeometry args={[0.03, 20]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      {/* holographic frame */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[1.9, 3.55]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.06} toneMapped={false} depthWrite={false} />
      </mesh>
      <pointLight ref={light} position={[0, 0, 1.2]} intensity={6} distance={6} color="#a78bfa" />
    </group>
  );
}

function AppIcon({ index, count }: { index: number; count: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const p = projects[index];

  useEffect(() => {
    let alive = true;
    loadTexture(playImage(p.image, 128))
      .then((tex) => {
        if (alive && mat.current) {
          mat.current.map = tex;
          mat.current.needsUpdate = true;
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [p.image]);

  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    const a = (index / count) * Math.PI * 2 + t * 0.12;
    const activeIdx = getUi().activeProject;
    const isActive = activeIdx === index;
    m.position.set(PHONE.x + Math.cos(a) * 2.5, PHONE.y + Math.sin(a * 2 + index) * 0.35 + Math.sin(a) * 1.1, PHONE.z + Math.sin(a) * 1.4 - 0.6);
    m.quaternion.copy(state.camera.quaternion);
    const target = isActive ? 1.45 : 1;
    m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, target, 0.1));
    if (mat.current) mat.current.opacity = isActive ? 1 : 0.7;
  });

  return (
    <mesh
      ref={ref}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        audio.play("select");
        window.dispatchEvent(new CustomEvent("portfolio:goto-project", { detail: index }));
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        if (window.matchMedia("(hover: hover)").matches) audio.play("hover");
      }}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <planeGeometry args={[0.42, 0.42]} />
      <meshBasicMaterial ref={mat} color="#ffffff" alphaMap={getRoundedMask()} transparent toneMapped={false} />
    </mesh>
  );
}

/** Project lab: holographic phone on a pedestal with orbiting app icons. */
export default function ProjectsStage({ detail }: { detail: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ring.current) ring.current.rotation.z = s.clock.elapsedTime * 0.3;
  });
  return (
    <group>
      <Phone />
      <mesh position={[PHONE.x, 0.03, PHONE.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.18, 64]} />
        <meshBasicMaterial color={new THREE.Color("#a78bfa").multiplyScalar(2.2)} toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[PHONE.x, 0.035, PHONE.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.43, 8, 1]} />
        <meshBasicMaterial color="#c4b5fd" toneMapped={false} transparent opacity={0.6} />
      </mesh>
      {/* projection beam from pedestal to phone */}
      <mesh position={[PHONE.x, 0.9, PHONE.z]}>
        <cylinderGeometry args={[0.9, 1.1, 1.8, 32, 1, true]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {(detail ? projects : projects.slice(0, 6)).map((_, i, arr) => (
        <AppIcon key={i} index={i} count={arr.length} />
      ))}
      <pointLight position={[-2, 4, -183]} color="#a78bfa" intensity={10} distance={14} />
    </group>
  );
}
