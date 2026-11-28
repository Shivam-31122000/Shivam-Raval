import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float a = atan(p.y, p.x);
    float swirl = a + r * 4.0 - uTime * 0.9;
    // Periodic in angle — no seam at ±PI.
    vec2 q = vec2(cos(swirl), sin(swirl)) * (0.6 + r * 2.2);
    float n = noise(q * 2.0 + vec2(0.0, -uTime * 0.6));
    float n2 = noise(q * 4.5 + vec2(3.0 + uTime * 0.4, 1.0));
    float bands = smoothstep(0.35, 0.95, n * 0.7 + n2 * 0.4);
    float rim = smoothstep(0.6, 1.0, r) * smoothstep(1.02, 0.96, r);
    float core = smoothstep(0.55, 0.0, r);
    float alpha = (bands * 0.55 + rim * 0.9 + core * 0.25) * smoothstep(1.0, 0.9, r);
    vec3 col = mix(uColor, vec3(1.0), core * 0.6 + rim * 0.2);
    gl_FragColor = vec4(col, alpha * uOpacity);
  }
`;

interface Props {
  position: [number, number, number];
  radius?: number;
  color: string;
  /** Fade the swirl when the camera gets close so it never blocks the view. */
  fadeNear?: number;
  intensity?: number;
}

/** A gateway between two worlds: glowing ring + animated energy surface. */
export default function Portal({ position, radius = 3.2, color, fadeNear = 7, intensity = 1 }: Props) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: 1 },
        },
      }),
    [color],
  );
  const ringColor = useMemo(() => new THREE.Color(color).multiplyScalar(2.2 * intensity), [color, intensity]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const dz = Math.abs(state.camera.position.z - position[2]);
    const near = THREE.MathUtils.smoothstep(dz, fadeNear * 0.35, fadeNear);
    const far = fadeNear < 0.01 ? 1 : THREE.MathUtils.lerp(1, 0.22, THREE.MathUtils.smoothstep(dz, 10, 26));
    material.uniforms.uOpacity.value = near * far * 0.9 * intensity;
    if (spin.current) spin.current.rotation.z = state.clock.elapsedTime * 0.25;
  });

  return (
    <group ref={group} position={position}>
      <mesh>
        <torusGeometry args={[radius, 0.06, 12, 96]} />
        <meshBasicMaterial color={ringColor} toneMapped={false} />
      </mesh>
      <mesh ref={spin}>
        <torusGeometry args={[radius * 1.08, 0.015, 4, 48]} />
        <meshBasicMaterial color={ringColor} toneMapped={false} wireframe transparent opacity={0.5} />
      </mesh>
      <mesh material={material}>
        <circleGeometry args={[radius * 0.99, 64]} />
      </mesh>
      <pointLight color={color} intensity={6 * intensity} distance={14} decay={1.6} />
    </group>
  );
}
