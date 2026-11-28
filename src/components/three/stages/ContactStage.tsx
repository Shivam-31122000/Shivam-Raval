import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Portal from "../env/Portal";

const PORTAL = new THREE.Vector3(0, 4.9, -277);

/** Particles spiralling into the final portal. */
function Stream({ count }: { count: number }) {
  const { geo, mat, seeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const s = Array.from({ length: count }, () => ({ a: Math.random() * Math.PI * 2, k: Math.random(), speed: 0.08 + Math.random() * 0.12 }));
    const m = new THREE.PointsMaterial({ color: new THREE.Color("#b6ffd6").multiplyScalar(1.6), size: 0.05, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    return { geo: g, mat: m, seeds: s };
  }, [count]);

  useFrame((_, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      s.k += dt * s.speed;
      if (s.k > 1) s.k = 0;
      const r = (1 - s.k) * 9 + 0.2;
      const ang = s.a + s.k * 6;
      a.setXYZ(i, PORTAL.x + Math.cos(ang) * r, PORTAL.y + Math.sin(ang) * r * 0.6, PORTAL.z + (1 - s.k) * 14);
    }
    a.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/** Final scene: a vast portal that brightens the world. */
export default function ContactStage({ detail }: { detail: boolean }) {
  return (
    <group>
      <Portal position={[PORTAL.x, PORTAL.y, PORTAL.z]} radius={4.6} color="#3ddc84" fadeNear={0.001} intensity={1.4} />
      <mesh position={[PORTAL.x, PORTAL.y, PORTAL.z - 0.2]}>
        <circleGeometry args={[4.4, 64]} />
        <meshBasicMaterial color="#d9ffe9" transparent opacity={0.12} toneMapped={false} depthWrite={false} />
      </mesh>
      <Stream count={detail ? 700 : 260} />
      <mesh position={[0, 0.02, -267]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 0.96, 64]} />
        <meshBasicMaterial color={new THREE.Color("#3ddc84").multiplyScalar(2.2)} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 3, -272]} color="#9fffc8" intensity={30} distance={22} decay={1.3} />
    </group>
  );
}
