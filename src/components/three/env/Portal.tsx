import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { charState } from "../envState";
import { audio } from "@/audio/audioEngine";

// Sorcerer-style spark gateway (original effect): a ring of molten sparks
// that spins open as the character conjures it, flinging embers outward,
// with a swirling window into the next world.

const swirlVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const swirlFragment = /* glsl */ `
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
    vec2 q = vec2(cos(swirl), sin(swirl)) * (0.6 + r * 2.2);
    float n = noise(q * 2.0 + vec2(0.0, -uTime * 0.6));
    float n2 = noise(q * 4.5 + vec2(3.0 + uTime * 0.4, 1.0));
    float bands = smoothstep(0.35, 0.95, n * 0.7 + n2 * 0.4);
    float core = smoothstep(0.6, 0.0, r);
    float alpha = (bands * 0.5 + core * 0.3) * smoothstep(1.0, 0.86, r);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.5), alpha * uOpacity);
  }
`;

const sparkVertex = /* glsl */ `
  attribute float aAngle;
  attribute float aSeed;
  uniform float uTime;
  uniform float uRadius;
  uniform float uOpen;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    // Each spark is born on the spinning rim and flies off tangentially.
    float life = fract(uTime * (0.55 + aSeed * 0.6) + aSeed * 7.0);
    float a = aAngle + uTime * 2.6;
    vec2 rim = vec2(cos(a), sin(a)) * uRadius * uOpen;
    vec2 tangent = vec2(-sin(a), cos(a));
    vec2 outward = vec2(cos(a), sin(a));
    vec2 pos = rim + tangent * life * (0.5 + aSeed * 0.9) * uOpen + outward * life * 0.25;
    pos.y -= life * life * (0.6 + aSeed * 0.8);
    vec4 mv = modelViewMatrix * vec4(pos, (aSeed - 0.5) * 0.15, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.0 - life) * (2.0 + aSeed * 3.5) * uPixelRatio * (20.0 / -mv.z);
    vAlpha = (1.0 - life) * uOpen;
  }
`;

const sparkFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.8), 0.35), a * vAlpha);
  }
`;

interface Props {
  position: [number, number, number];
  radius?: number;
  /** Colour of the world seen through the gateway. */
  color: string;
  /** Spark / rim colour. */
  sparkColor?: string;
  /** Always open (final portal) instead of opening as the character approaches. */
  alwaysOpen?: boolean;
  sparks?: number;
  intensity?: number;
}

const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export default function Portal({ position, radius = 3.2, color, sparkColor = "#ff9a2e", alwaysOpen = false, sparks = 420, intensity = 1 }: Props) {
  const group = useRef<THREE.Group>(null);
  const rim = useRef<THREE.Mesh>(null);
  const st = useRef({ open: alwaysOpen ? 1 : 0, wasOpen: false });

  const swirl = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: swirlVertex,
        fragmentShader: swirlFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } },
      }),
    [color],
  );

  const { sparkGeo, sparkMat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const angle = new Float32Array(sparks);
    const seed = new Float32Array(sparks);
    for (let i = 0; i < sparks; i++) {
      angle[i] = Math.random() * Math.PI * 2;
      seed[i] = Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sparks * 3), 3));
    geo.setAttribute("aAngle", new THREE.BufferAttribute(angle, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: sparkVertex,
      fragmentShader: sparkFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uRadius: { value: radius },
        uOpen: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uColor: { value: new THREE.Color(sparkColor) },
      },
    });
    return { sparkGeo: geo, sparkMat: mat };
  }, [sparks, radius, sparkColor]);

  const rimColor = useMemo(() => new THREE.Color(sparkColor).multiplyScalar(2.4 * intensity), [sparkColor, intensity]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const s = st.current;
    let target = 1;
    if (!alwaysOpen) {
      // Opens as the character arrives (he travels toward −z), closes behind him.
      const dz = charState.position.z - position[2];
      target = dz > 0 ? 1 - THREE.MathUtils.smoothstep(dz, 4, 11) : 1 - THREE.MathUtils.smoothstep(-dz, 14, 26);
      const cz = state.camera.position.z - position[2];
      if (cz > 0 && cz < 6) target = 1; // camera about to fly through
    }
    s.open = THREE.MathUtils.damp(s.open, target, target > s.open ? 3.2 : 2, dt);
    if (s.open > 0.6 && !s.wasOpen) {
      s.wasOpen = true;
      if (!alwaysOpen) audio.play("spark");
    } else if (s.open < 0.2) s.wasOpen = false;

    const k = Math.min(1, s.open);
    const scale = Math.max(0.0001, easeOutBack(k));
    if (group.current) group.current.visible = k > 0.01;
    if (rim.current) {
      rim.current.scale.setScalar(scale);
      rim.current.rotation.z = t * 2.2;
    }
    swirl.uniforms.uTime.value = t;
    const camNear = Math.abs(state.camera.position.z - position[2]);
    swirl.uniforms.uOpacity.value = k * THREE.MathUtils.smoothstep(camNear, 1.2, 4.5) * 0.85 * intensity;
    sparkMat.uniforms.uTime.value = t;
    sparkMat.uniforms.uOpen.value = scale;
  });

  return (
    <group ref={group} position={position}>
      <mesh ref={rim}>
        <torusGeometry args={[radius, 0.05, 8, 96]} />
        <meshBasicMaterial color={rimColor} toneMapped={false} />
      </mesh>
      <mesh material={swirl} scale={radius * 0.98}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      <points geometry={sparkGeo} material={sparkMat} frustumCulled={false} />
    </group>
  );
}
