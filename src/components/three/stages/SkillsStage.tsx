import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { skillGroups } from "@/data/portfolio";
import { makeLabelTexture } from "../utils/textTexture";
import { setUi, useUi } from "@/store/experience";
import { audio } from "@/audio/audioEngine";

const CORE = new THREE.Vector3(2.6, 3.7, -91);

interface Chip {
  name: string;
  color: string;
  ring: number;
  angle: number;
}

function SkillChip({ chip, tilt, radius, speed }: { chip: Chip; tilt: THREE.Euler; radius: number; speed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const selected = useUi((s) => s.selectedSkill === chip.name);
  const tex = useMemo(
    () =>
      makeLabelTexture({
        width: 512,
        height: 160,
        align: "center",
        background: "rgba(6,14,12,0.78)",
        border: chip.color,
        glow: chip.color,
        radius: 80,
        lines: [{ text: chip.name, size: 50, weight: 600, color: "#ffffff" }],
      }),
    [chip],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const local = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const a = chip.angle + state.clock.elapsedTime * speed;
    local.set(Math.cos(a) * radius, 0, Math.sin(a) * radius).applyEuler(tilt).add(CORE);
    m.position.copy(local);
    m.quaternion.copy(state.camera.quaternion);
    const target = selected ? 1.35 : hovered ? 1.18 : 1;
    const sc = THREE.MathUtils.lerp(m.scale.x, target, 0.15);
    m.scale.setScalar(sc);
  });

  return (
    <mesh
      ref={ref}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        if (window.matchMedia("(hover: hover)").matches) audio.play("hover");
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        setUi({ selectedSkill: chip.name });
        audio.play("holo");
      }}
    >
      <planeGeometry args={[1.5, 0.47]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} opacity={selected ? 1 : 0.92} />
    </mesh>
  );
}

/** Technology universe: a glowing core with each skill group on its own orbit. */
export default function SkillsStage({ detail }: { detail: boolean }) {
  const core = useRef<THREE.Group>(null);
  const rings = useMemo(
    () => [
      { radius: 3.0, tilt: new THREE.Euler(0.35, 0, 0.12), speed: 0.12 },
      { radius: 4.3, tilt: new THREE.Euler(-0.25, 0, -0.3), speed: -0.085 },
      { radius: 5.6, tilt: new THREE.Euler(0.18, 0, 0.42), speed: 0.06 },
    ],
    [],
  );
  const chips = useMemo(
    () =>
      skillGroups.flatMap((g, ring) =>
        g.skills.map((s, i) => ({ name: s.name, color: g.color, ring, angle: (i / g.skills.length) * Math.PI * 2 + ring })),
      ),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (core.current) {
      core.current.rotation.y = t * 0.2;
      core.current.rotation.x = Math.sin(t * 0.3) * 0.2;
    }
  });

  return (
    <group>
      <group ref={core} position={CORE}>
        <mesh>
          <icosahedronGeometry args={[1.5, 1]} />
          <meshBasicMaterial color={new THREE.Color("#3ddc84").multiplyScalar(1.6)} wireframe toneMapped={false} transparent opacity={0.55} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.6, 3]} />
          <meshStandardMaterial color="#0d2a1c" emissive="#3ddc84" emissiveIntensity={0.55} roughness={0.25} metalness={0.6} />
        </mesh>
        {detail && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.1, 0.01, 6, 120]} />
            <meshBasicMaterial color="#9ff5c4" toneMapped={false} />
          </mesh>
        )}
      </group>
      <pointLight position={CORE} color="#3ddc84" intensity={20} distance={16} decay={1.5} />

      {rings.map((r, i) => (
        <group key={i} position={CORE} rotation={r.tilt}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r.radius, 0.008, 4, 160]} />
            <meshBasicMaterial color={skillGroups[i].color} toneMapped={false} transparent opacity={0.35} />
          </mesh>
        </group>
      ))}

      {chips.map((c) => (
        <SkillChip key={c.name} chip={c} tilt={rings[c.ring].tilt} radius={rings[c.ring].radius} speed={rings[c.ring].speed} />
      ))}
    </group>
  );
}
