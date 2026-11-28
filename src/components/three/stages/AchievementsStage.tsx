import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { certificates, milestones } from "@/data/portfolio";
import { makeLabelTexture } from "../utils/textTexture";
import { audio } from "@/audio/audioEngine";

const CENTER = new THREE.Vector3(1.2, 3.0, -233.5);
const GOLD = "#fbbf24";

function Medallion({ index, count }: { index: number; count: number }) {
  const cert = certificates[index];
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const angle = THREE.MathUtils.lerp(-1.25, 1.25, index / (count - 1));
  const pos = useMemo(
    () => new THREE.Vector3(CENTER.x + Math.sin(angle) * 3.6, CENTER.y + (index % 2 ? 0.7 : -0.25), CENTER.z - Math.cos(angle) * 1.2),
    [angle, index],
  );
  const tex = useMemo(
    () =>
      makeLabelTexture({
        width: 512,
        height: 512,
        align: "center",
        padding: 70,
        lines: [
          { text: cert.id, size: 40, weight: 600, color: "#fde68a", font: "mono", gap: 18 },
          { text: cert.title, size: 40, weight: 700, color: "#ffffff", gap: 16 },
          ...(cert.issuer ? [{ text: cert.issuer, size: 28, weight: 500, color: "#fcd34d" }] : []),
        ],
      }),
    [cert],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.set(pos.x, pos.y + Math.sin(t * 0.9 + index) * 0.12, pos.z);
    g.rotation.y = -angle * 0.6 + Math.sin(t * 0.6 + index) * 0.12;
    const s = THREE.MathUtils.lerp(g.scale.x, hover ? 1.12 : 1, 0.12);
    g.scale.setScalar(s);
  });

  return (
    <group
      ref={ref}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        audio.play("select");
        window.open(cert.link, "_blank", "noopener,noreferrer");
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
        if (window.matchMedia("(hover: hover)").matches) audio.play("hover");
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 0.07, 48]} />
        <meshStandardMaterial color="#3a2a0a" metalness={0.9} roughness={0.3} emissive="#7a5410" emissiveIntensity={0.25} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.78, 0.035, 10, 64]} />
        <meshBasicMaterial color={new THREE.Color(GOLD).multiplyScalar(hover ? 2.6 : 1.6)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <circleGeometry args={[0.72, 48]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function Pillar({ x, z, label, value }: { x: number; z: number; label: string; value: string }) {
  const tex = useMemo(
    () =>
      makeLabelTexture({
        width: 512,
        height: 256,
        align: "center",
        lines: [
          { text: value, size: 92, weight: 700, color: "#ffffff", gap: 8 },
          { text: label.toUpperCase(), size: 26, weight: 600, color: "#fcd34d", letterSpacing: 3 },
        ],
      }),
    [label, value],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 4, 8]} />
        <meshBasicMaterial color={new THREE.Color(GOLD).multiplyScalar(1.8)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 4.6, 0.1]}>
        <planeGeometry args={[2, 1]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Confetti({ count }: { count: number }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 14;
      p[i * 3 + 1] = Math.random() * 8;
      p[i * 3 + 2] = CENTER.z + (Math.random() - 0.5) * 10;
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ color: new THREE.Color(GOLD).multiplyScalar(1.5), size: 0.06, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    return { geo: g, mat: m };
  }, [count]);
  useFrame((_, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) - dt * (0.4 + (i % 7) * 0.08);
      if (y < 0) y = 8;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(y * 2 + i) * dt * 0.1);
    }
    a.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} />;
}

/** Hall of milestones: certificate medallions and headline numbers. */
export default function AchievementsStage({ detail }: { detail: boolean }) {
  return (
    <group>
      {certificates.map((_, i) => (
        <Medallion key={i} index={i} count={certificates.length} />
      ))}
      {milestones.map((m, i) => (
        <Pillar
          key={m.label}
          x={-2.4 + i * 2.6}
          z={-243}
          label={m.label}
          value={`${m.value >= 1000 ? `${Math.round(m.value / 1000)}K` : m.value}${m.suffix}`}
        />
      ))}
      {detail && <Confetti count={220} />}
      <pointLight position={[0, 5, -229]} color={GOLD} intensity={14} distance={16} />
      <mesh position={[0, 0.02, -227]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.06, 64]} />
        <meshBasicMaterial color={new THREE.Color(GOLD).multiplyScalar(2)} toneMapped={false} />
      </mesh>
    </group>
  );
}
