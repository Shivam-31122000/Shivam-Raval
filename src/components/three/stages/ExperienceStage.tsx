import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "@/data/portfolio";
import { makeLabelTexture } from "../utils/textTexture";
import { milestoneZ } from "../choreography";
import { charState } from "../envState";

const BLUE = "#60a5fa";

function Milestone({ index }: { index: number }) {
  const exp = journey[index];
  const z = milestoneZ(index);
  const arch = useRef<THREE.MeshBasicMaterial>(null);
  const card = useRef<THREE.Mesh>(null);
  const tex = useMemo(
    () =>
      makeLabelTexture({
        width: 900,
        height: 520,
        background: "rgba(6,12,28,0.78)",
        border: "rgba(96,165,250,0.85)",
        glow: "rgba(96,165,250,0.6)",
        padding: 56,
        lines: [
          { text: exp.period, size: 34, weight: 500, color: "#93c5fd", font: "mono", gap: 22 },
          { text: exp.company, size: 72, weight: 700, color: "#ffffff", gap: 18 },
          { text: exp.role, size: 40, weight: 500, color: "#dbeafe", gap: 14 },
          { text: exp.location, size: 30, weight: 400, color: "#94a3b8" },
        ],
      }),
    [exp],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const base = useMemo(() => new THREE.Color(BLUE), []);

  useFrame((state) => {
    const near = 1 - THREE.MathUtils.smoothstep(Math.abs(charState.position.z - (z - 0.4)), 1.5, 6);
    if (arch.current) arch.current.color.copy(base).multiplyScalar(0.6 + near * 2.4);
    if (card.current) {
      const s = 0.85 + near * 0.15;
      card.current.scale.setScalar(s);
      card.current.position.y = 1.75 + Math.sin(state.clock.elapsedTime * 0.9 + index) * 0.05;
      (card.current.material as THREE.MeshBasicMaterial).opacity = 0.45 + near * 0.55;
    }
  });

  return (
    <group>
      <mesh position={[0, 0, z]}>
        <torusGeometry args={[2.3, 0.045, 10, 64, Math.PI]} />
        <meshBasicMaterial ref={arch} color={BLUE} toneMapped={false} />
      </mesh>
      <mesh ref={card} position={[-2.4, 1.75, z - 2.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.6, 1.5]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* year beacon on the floor */}
      <mesh position={[0, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.42, 48]} />
        <meshBasicMaterial color={new THREE.Color(BLUE).multiplyScalar(2)} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Career timeline: a lit path with an arch for every role. */
export default function ExperienceStage() {
  const pulse = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (pulse.current) {
      const k = (state.clock.elapsedTime * 0.25) % 1;
      pulse.current.position.z = -110 - k * 46;
    }
  });
  return (
    <group>
      <mesh position={[0, 0.015, -133]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.07, 46]} />
        <meshBasicMaterial color={new THREE.Color(BLUE).multiplyScalar(2)} toneMapped={false} />
      </mesh>
      <mesh ref={pulse} position={[0, 0.02, -110]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.18, 1.6]} />
        <meshBasicMaterial color={new THREE.Color("#ffffff").multiplyScalar(2)} toneMapped={false} transparent opacity={0.8} />
      </mesh>
      {journey.map((_, i) => (
        <Milestone key={i} index={i} />
      ))}
      <pointLight position={[2, 4, -130]} color={BLUE} intensity={10} distance={30} decay={1.2} />
    </group>
  );
}
