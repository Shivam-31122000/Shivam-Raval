import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeLabelTexture } from "../utils/textTexture";
import { profile, stats } from "@/data/portfolio";

const Z = -40;
const WARM = "#ffb86b";

function useCodeTexture() {
  return useMemo(() => {
    const lines = [
      { text: "// Shivam Raval — Sr. Android Developer", size: 22, color: "#7c8798", font: "mono" as const, gap: 14 },
      { text: "val stack = listOf(", size: 24, color: "#e6edf3", font: "mono" as const, gap: 6 },
      { text: '  "Kotlin", "Java", "Jetpack Compose",', size: 24, color: "#a5e3b4", font: "mono" as const, gap: 6 },
      { text: '  "MVVM", "Clean Architecture", "Hilt"', size: 24, color: "#a5e3b4", font: "mono" as const, gap: 6 },
      { text: ")", size: 24, color: "#e6edf3", font: "mono" as const, gap: 14 },
      { text: "fun build() = scalable + crashFree", size: 24, color: "#ffcf91", font: "mono" as const },
    ];
    return makeLabelTexture({ width: 768, height: 480, lines, background: "#0b1220", padding: 36, radius: 8, valign: "top" });
  }, []);
}

function HoloPanel({ position, title, value, delay }: { position: [number, number, number]; title: string; value: string; delay: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useMemo(
    () =>
      makeLabelTexture({
        width: 640,
        height: 300,
        background: "rgba(30,18,8,0.55)",
        border: "rgba(255,184,107,0.7)",
        glow: "rgba(255,184,107,0.5)",
        lines: [
          { text: title.toUpperCase(), size: 26, weight: 600, color: "#ffcf91", letterSpacing: 4, gap: 16 },
          { text: value, size: 58, weight: 700, color: "#ffffff" },
        ],
      }),
    [title, value],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((s) => {
    const m = ref.current;
    if (!m) return;
    m.position.y = position[1] + Math.sin(s.clock.elapsedTime * 0.8 + delay) * 0.08;
    // Billboard around Y so the text always reads correctly.
    m.rotation.set(0, Math.atan2(s.camera.position.x - m.position.x, s.camera.position.z - m.position.z), 0);
  });
  return (
    <mesh ref={ref} position={position}>
      <planeGeometry args={[1.9, 0.89]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Warm developer studio: desk, laptop, chair and floating fact panels. */
export default function AboutStage({ detail }: { detail: boolean }) {
  const code = useCodeTexture();
  useEffect(() => () => code.dispose(), [code]);
  const years = stats.find((s) => s.label === "Years Experience")?.value ?? "";

  return (
    <group>
      {/* floor glow */}
      <mesh position={[0.8, 0.02, Z + 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.5, 64]} />
        <meshBasicMaterial color={WARM} transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <mesh position={[0.8, 0.025, Z + 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.4, 4.48, 96]} />
        <meshBasicMaterial color={new THREE.Color(WARM).multiplyScalar(2)} toneMapped={false} />
      </mesh>

      {/* desk */}
      <group position={[1.45, 0, Z - 0.2]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.04, 1.5]} />
          <meshStandardMaterial color="#2a1f17" roughness={0.45} metalness={0.2} />
        </mesh>
        {[
          [-0.3, -0.68],
          [0.3, -0.68],
          [-0.3, 0.68],
          [0.3, 0.68],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.37, z]}>
            <boxGeometry args={[0.04, 0.74, 0.04]} />
            <meshStandardMaterial color="#111" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {/* laptop: base + screen facing the chair (+x) */}
        <mesh position={[0.1, 0.77, 0]}>
          <boxGeometry args={[0.3, 0.015, 0.42]} />
          <meshStandardMaterial color="#9aa1aa" metalness={0.9} roughness={0.25} />
        </mesh>
        <group position={[-0.05, 0.77, 0]} rotation={[0, 0, -0.25]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.012, 0.28, 0.42]} />
            <meshStandardMaterial color="#9aa1aa" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0.007, 0.14, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.4, 0.25]} />
            <meshBasicMaterial map={code} toneMapped={false} />
          </mesh>
        </group>
        {/* monitor glow on the character */}
        <pointLight position={[0.3, 1.0, 0]} color="#9cc8ff" intensity={2.5} distance={2.2} />
        {/* mug */}
        <mesh position={[0.05, 0.81, 0.48]}>
          <cylinderGeometry args={[0.04, 0.035, 0.1, 16]} />
          <meshStandardMaterial color="#e8e1d6" roughness={0.4} />
        </mesh>
        {/* lamp */}
        <mesh position={[-0.2, 1.05, -0.6]}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshBasicMaterial color={new THREE.Color(WARM).multiplyScalar(3)} toneMapped={false} />
        </mesh>
        <mesh position={[-0.2, 0.9, -0.6]}>
          <cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <pointLight position={[-0.2, 1.1, -0.6]} color={WARM} intensity={6} distance={4} decay={1.8} />
      </group>

      {/* chair: seat under the character, backrest behind (+x) */}
      <group position={[2.15, 0, Z - 0.2]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[0.46, 0.06, 0.46]} />
          <meshStandardMaterial color="#15171c" roughness={0.6} />
        </mesh>
        <mesh position={[0.24, 0.8, 0]} rotation={[0, 0, -0.08]} castShadow>
          <boxGeometry args={[0.05, 0.56, 0.44]} />
          <meshStandardMaterial color="#15171c" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.46, 10]} />
          <meshStandardMaterial color="#666" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.03, 5]} />
          <meshStandardMaterial color="#222" metalness={0.6} />
        </mesh>
      </group>

      {/* floating facts — face the camera, which looks back toward +z */}
      <HoloPanel position={[-2.4, 2.3, Z + 4]} title="Role" value={profile.shortTitle} delay={0} />
      <HoloPanel position={[2.6, 2.6, Z + 5]} title="Based in" value={profile.location} delay={1.2} />
      {detail && <HoloPanel position={[-3.0, 1.2, Z + 1]} title="Experience" value={`${years} years`} delay={2.1} />}
      {detail && <HoloPanel position={[3.4, 1.4, Z + 2]} title="Core" value="Kotlin · Java" delay={3.3} />}
    </group>
  );
}
