import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { AVATAR_HEIGHT, CLIP_ALIASES } from "@/config/avatar";
import { charState } from "../envState";
import { live } from "@/store/experience";
import { damp } from "../utils/math";

// Morph target names used by common avatar generators for lip-sync / expressions.
const JAW = ["jawOpen", "mouthOpen", "viseme_aa", "viseme_O"];
const SMILE = ["mouthSmile", "mouthSmileLeft", "mouthSmileRight"];
const BLINK = ["eyesClosed", "eyeBlinkLeft", "eyeBlinkRight", "eyeBlink_L", "eyeBlink_R"];
const BROW = ["browInnerUp", "browOuterUpLeft", "browOuterUpRight"];

/**
 * Renders a GLB avatar that follows the procedural character's decisions:
 * position, facing, locomotion and gesture (cross-faded animation clips),
 * plus morph-target lip sync, smile, blink and brows when the model has them.
 */
export default function AvatarModel({ url }: { url: string }) {
  const gltf = useGLTF(url, true);
  const group = useRef<THREE.Group>(null);

  const { model, mixer, actions, morphMeshes } = useMemo(() => {
    const model = cloneSkinned(gltf.scene) as THREE.Group;
    // Normalise height and put the feet on the ground.
    const box = new THREE.Box3().setFromObject(model);
    const height = Math.max(0.01, box.max.y - box.min.y);
    const s = AVATAR_HEIGHT / height;
    model.scale.setScalar(s);
    model.position.y = -box.min.y * s;
    const morphMeshes: THREE.Mesh[] = [];
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.frustumCulled = false;
        if (m.morphTargetDictionary) morphMeshes.push(m);
      }
    });
    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map<string, THREE.AnimationAction>();
    const lower = gltf.animations.map((c) => ({ clip: c, name: c.name.toLowerCase() }));
    for (const [state, aliases] of Object.entries(CLIP_ALIASES)) {
      const hit = aliases.map((a) => lower.find((c) => c.name.includes(a))).find(Boolean);
      if (hit) actions.set(state, mixer.clipAction(hit.clip));
    }
    return { model, mixer, actions, morphMeshes };
  }, [gltf]);

  const current = useRef<THREE.AnimationAction | null>(null);
  const face = useRef({ jaw: 0, smile: 0, blink: 0, brow: 0 });

  useEffect(() => () => {
    mixer.stopAllAction();
  }, [mixer]);

  const setMorph = (names: string[], value: number) => {
    for (const m of morphMeshes) {
      const dict = m.morphTargetDictionary!;
      for (const n of names) {
        const i = dict[n];
        if (i !== undefined && m.morphTargetInfluences) m.morphTargetInfluences[i] = value;
      }
    }
  };

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.position.copy(charState.position);
    g.rotation.y = charState.yaw;

    const want = (charState.gesture && actions.get(charState.gesture)) || actions.get(charState.loco) || actions.get("idle") || null;
    if (want && want !== current.current) {
      want.reset().setEffectiveWeight(1).fadeIn(0.35).play();
      current.current?.fadeOut(0.35);
      current.current = want;
    }
    if (current.current === actions.get("walk") || current.current === actions.get("run")) {
      current.current.timeScale = THREE.MathUtils.clamp(charState.speed / (current.current === actions.get("run") ? 4.5 : 1.4), 0.5, 1.8);
    }
    mixer.update(dt);

    const f = face.current;
    f.jaw = damp(f.jaw, charState.jaw * 3.5, 18, dt);
    f.smile = damp(f.smile, charState.smile, 6, dt);
    f.blink = charState.blink;
    f.brow = damp(f.brow, live.talk.brow, 6, dt);
    setMorph(JAW, Math.min(1, f.jaw));
    setMorph(SMILE, f.smile * 0.8);
    setMorph(BLINK, f.blink);
    setMorph(BROW, f.brow * 0.6);
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
