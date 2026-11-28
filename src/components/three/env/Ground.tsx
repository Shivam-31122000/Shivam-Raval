import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { charState, envState } from "../envState";

const vertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uAccent;
  uniform vec3 uFog;
  uniform float uDensity;
  uniform float uTime;
  uniform vec3 uChar;
  varying vec3 vWorld;

  float grid(vec2 p, float scale) {
    vec2 q = p / scale;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }

  void main() {
    vec2 p = vWorld.xz;
    float minor = grid(p, 2.0) * 0.18;
    float major = grid(p, 10.0) * 0.45;

    // The path the character travels along.
    float path = exp(-pow(p.x / 1.6, 2.0));
    float pulse = pow(0.5 + 0.5 * sin(p.y * 0.35 + uTime * 2.2), 8.0);

    // Light pool under the character.
    float pool = exp(-pow(distance(p, uChar.xz) / 2.2, 2.0)) * (1.0 - clamp(uChar.y / 4.0, 0.0, 1.0));

    vec3 base = vec3(0.012, 0.014, 0.02);
    vec3 col = base;
    col += uAccent * (minor + major) * (0.35 + path * 0.65);
    col += uAccent * path * (0.05 + pulse * 0.25);
    col += uAccent * pool * 0.35;

    float d = distance(cameraPosition, vWorld);
    float f = 1.0 - exp(-uDensity * uDensity * d * d);
    gl_FragColor = vec4(mix(col, uFog, clamp(f, 0.0, 1.0)), 1.0);
  }
`;

export default function Ground() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uAccent: { value: new THREE.Color() },
          uFog: { value: new THREE.Color() },
          uDensity: { value: 0.04 },
          uTime: { value: 0 },
          uChar: { value: new THREE.Vector3() },
        },
      }),
    [],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uAccent.value.copy(envState.accent);
    u.uFog.value.copy(envState.fog);
    u.uDensity.value = envState.density;
    u.uTime.value = state.clock.elapsedTime;
    u.uChar.value.copy(charState.position);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -135]} material={material} receiveShadow>
      <planeGeometry args={[160, 360, 1, 1]} />
    </mesh>
  );
}
