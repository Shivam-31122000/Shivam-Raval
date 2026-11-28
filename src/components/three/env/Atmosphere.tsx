import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { charState, envState } from "../envState";

const WHITE = new THREE.Color("#ffffff");

/** Fog, background and the character-following light rig. */
export default function Atmosphere({ shadows }: { shadows: boolean }) {
  const scene = useThree((s) => s.scene);
  const fog = useMemo(() => new THREE.FogExp2("#04060c", 0.05), []);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const bg = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    scene.fog = fog;
    scene.background = bg;
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [scene, fog, bg]);

  useFrame(() => {
    fog.color.copy(envState.fog);
    fog.density = envState.density;
    bg.copy(envState.fog);
    const p = charState.position;
    if (key.current) {
      key.current.position.set(p.x + 4, p.y + 7, p.z + 5);
      key.current.target.position.set(p.x, p.y + 1, p.z);
      key.current.target.updateMatrixWorld();
    }
    if (rim.current) {
      rim.current.position.set(p.x - 1.2, p.y + 2.4, p.z - 2.2);
      rim.current.color.copy(envState.accent);
    }
    if (fill.current) {
      fill.current.position.set(p.x + 2.5, p.y + 1.2, p.z + 3);
      fill.current.color.copy(envState.accent).lerp(WHITE, 0.6);
    }
    if (hemi.current) hemi.current.groundColor.copy(envState.accent).multiplyScalar(0.25);
  }, -1);

  return (
    <>
      <hemisphereLight ref={hemi} args={["#cfd9ff", "#101010", 0.55]} />
      <directionalLight
        ref={key}
        intensity={1.8}
        color="#fff4e6"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0005}
      />
      <pointLight ref={rim} intensity={18} distance={9} decay={1.8} />
      <pointLight ref={fill} intensity={3} distance={8} decay={2} />
    </>
  );
}
