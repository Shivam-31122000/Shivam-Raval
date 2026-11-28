import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { charState, envState, stageLight } from "../envState";
import { SCENES } from "@/config/scenes";

const WHITE = new THREE.Color("#ffffff");
const TMP = new THREE.Vector3();

/** Fog, background and the character-following light rig. */
export default function Atmosphere({ shadows }: { shadows: boolean }) {
  const scene = useThree((s) => s.scene);
  const fog = useMemo(() => new THREE.FogExp2("#04060c", 0.05), []);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stage = useRef<THREE.PointLight>(null);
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
    if (stage.current) {
      const idx = Math.min(SCENES.length - 1, Math.round(envState.sceneFloat));
      if (idx !== 4) stageLight.color.lerp(envState.accent, 0.05);
      stage.current.color.copy(stageLight.color);
      stage.current.position.lerp(TMP.set(0.5, 4.5, SCENES[idx].z + 3), 0.06);
    }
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
      {/* The one stage light — replaces per-stage lights so shaders never recompile. */}
      <pointLight ref={stage} intensity={22} distance={24} decay={1.4} position={[0.5, 4.5, 3]} />
    </>
  );
}
