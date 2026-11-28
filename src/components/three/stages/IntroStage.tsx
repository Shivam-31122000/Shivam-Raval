import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const rayVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const rayFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    float flicker = 0.85 + 0.15 * sin(uTime * 1.3 + uSeed * 10.0);
    float a = pow(vUv.y, 1.6) * pow(vFacing, 2.5) * 0.22 * flicker;
    gl_FragColor = vec4(uColor, a);
  }
`;

function LightRay({ position, rotation, color, seed }: { position: [number, number, number]; rotation: [number, number, number]; color: string; seed: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: rayVertex,
        fragmentShader: rayFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uSeed: { value: seed } },
      }),
    [color, seed],
  );
  useFrame((s) => (mat.uniforms.uTime.value = s.clock.elapsedTime));
  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <coneGeometry args={[2.4, 11, 32, 1, true]} />
    </mesh>
  );
}

/** Dark opening stage: light platform, volumetric rays and drifting shards. */
export default function IntroStage({ detail }: { detail: boolean }) {
  const shards = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const shardData = useMemo(
    () =>
      Array.from({ length: detail ? 16 : 6 }, (_, i) => ({
        angle: (i / (detail ? 16 : 6)) * Math.PI * 2,
        r: 3.5 + Math.random() * 3,
        y: 0.8 + Math.random() * 3.5,
        s: 0.04 + Math.random() * 0.1,
        speed: 0.2 + Math.random() * 0.4,
      })),
    [detail],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (shards.current) {
      shards.current.children.forEach((m, i) => {
        const d = shardData[i];
        const a = d.angle + t * 0.05;
        m.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * d.speed + i) * 0.3, Math.sin(a) * d.r - 1);
        m.rotation.x = t * d.speed;
        m.rotation.y = t * d.speed * 0.7;
      });
    }
    if (ring.current) ring.current.rotation.z = t * 0.15;
  });

  return (
    <group>
      {/* Light platform */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[2.3, 2.4, 0.06, 64]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.18, 2.28, 96]} />
        <meshBasicMaterial color={new THREE.Color("#7dd3fc").multiplyScalar(2.5)} toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0.071, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.2, 1.24, 6, 1]} />
        <meshBasicMaterial color={new THREE.Color("#7dd3fc").multiplyScalar(1.5)} toneMapped={false} transparent opacity={0.6} />
      </mesh>

      {/* Volumetric light from above */}
      <LightRay position={[0, 5.6, 0]} rotation={[0, 0, 0]} color="#9bdcff" seed={1} />
      {detail && <LightRay position={[-2.6, 5.4, -2]} rotation={[0, 0, 0.32]} color="#6c8cff" seed={2} />}
      {detail && <LightRay position={[2.8, 5.4, -2.4]} rotation={[0, 0, -0.3]} color="#7dd3fc" seed={3} />}
      <spotLight position={[0, 8, 0.5]} angle={0.42} penumbra={0.8} intensity={60} distance={14} color="#bfe6ff" />

      {/* Holographic halo behind the character */}
      <mesh position={[0, 2.2, -3.2]}>
        <torusGeometry args={[2.6, 0.012, 6, 128]} />
        <meshBasicMaterial color={new THREE.Color("#7dd3fc").multiplyScalar(1.8)} toneMapped={false} transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 2.2, -3.25]}>
        <torusGeometry args={[3.1, 0.006, 6, 128]} />
        <meshBasicMaterial color="#5b7fbf" toneMapped={false} transparent opacity={0.5} />
      </mesh>

      <group ref={shards}>
        {shardData.map((d, i) => (
          <mesh key={i} scale={d.s}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#1a2436" emissive="#7dd3fc" emissiveIntensity={0.6} metalness={0.9} roughness={0.2} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}
