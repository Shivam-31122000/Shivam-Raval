import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { envState } from "../envState";

const vertex = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vRand;
  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.3 + aRand * 40.0) * 0.6;
    p.x += cos(uTime * 0.2 + aRand * 25.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = mix(1.5, 4.5, aRand);
    gl_PointSize = size * uPixelRatio * (22.0 / -mv.z);
    float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aRand * 2.0) + aRand * 60.0);
    vAlpha = tw * smoothstep(90.0, 10.0, -mv.z) * smoothstep(0.5, 3.0, -mv.z);
    vRand = aRand;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uAccent;
  varying float vAlpha;
  varying float vRand;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(1.0), uAccent, step(0.45, vRand));
    gl_FragColor = vec4(col, a * vAlpha * 0.85);
  }
`;

/** Atmospheric dust and stars along the whole journey. */
export default function Particles({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const rand = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.pow(Math.random(), 0.7) * 38;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.abs(Math.sin(a)) * r * 0.7 + Math.random() * 2;
      pos[i * 3 + 2] = 25 - Math.random() * 320;
      rand[i] = Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uAccent: { value: new THREE.Color() },
      },
    });
    return { geometry: geo, material: mat };
  }, [count]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uAccent.value.copy(envState.accent);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
