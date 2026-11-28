import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, HIP_HEIGHT } from "./buildCharacter";
import {
  GESTURES,
  JOINTS,
  LOCOMOTION,
  REST,
  type GestureName,
  type Joint,
  type LocoName,
  type PoseContext,
} from "./poses";
import { sampleStory, type Action } from "../choreography";
import { live } from "@/store/experience";
import { angleDelta, clamp, damp, dampAngle, easeInOutCubic, smoothstep } from "../utils/math";
import { audio } from "@/audio/audioEngine";
import { charState } from "../envState";

const ACTION_TO_GESTURE: Partial<Record<Action, GestureName>> = {
  wave: "wave",
  point: "point",
  welcome: "welcome",
  present: "present",
  type: "type",
  holo: "holo",
  celebrate: "celebrate",
  goodbye: "goodbye",
  sitType: "sitType",
};

const ENTRY = new THREE.Vector3(-3.4, 0, -7.5);
const HEAD = new THREE.Vector3();
const LOCOS = Object.keys(LOCOMOTION) as LocoName[];
const GESTURE_NAMES = Object.keys(GESTURES) as GestureName[];

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.75)");
  grd.addColorStop(0.5, "rgba(0,0,0,0.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Character({ interactive = true }: { interactive?: boolean }) {
  const rig = useMemo(() => buildCharacter(), []);
  const shadowTex = useMemo(() => makeShadowTexture(), []);
  const shadowRef = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const isFine = useMemo(() => window.matchMedia("(pointer: fine)").matches, []);

  const st = useRef({
    pos: new THREE.Vector3().copy(ENTRY),
    prev: new THREE.Vector3().copy(ENTRY),
    prevTarget: new THREE.Vector3(),
    target: new THREE.Vector3(),
    travelYaw: 0,
    yaw: 0.6,
    speed: 0,
    phase: 0,
    airborne: false,
    landAt: -10,
    introDoneAt: -1,
    nextBlink: 2,
    blinkAt: -1,
    headX: 0,
    headY: 0,
    loco: { idle: 1, walk: 0, run: 0, fly: 0, float: 0 } as Record<LocoName, number>,
    gest: Object.fromEntries(GESTURE_NAMES.map((n) => [n, 0])) as Record<GestureName, number>,
    acc: Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as Record<Joint, number[]>,
    gacc: Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as Record<Joint, number[]>,
    gw: Object.fromEntries(JOINTS.map((j) => [j, 0])) as Record<Joint, number>,
  });

  useEffect(() => () => {
    rig.dispose();
    shadowTex.dispose();
  }, [rig, shadowTex]);

  useFrame((state, rawDt) => {
    const dt = Math.max(1e-4, Math.min(rawDt, 1 / 20));
    const t = state.clock.elapsedTime;
    const s = st.current;
    const sample = sampleStory(live.story);

    // ------------------------------------------------------------ target position
    s.target.set(sample.char[0], sample.char[1], sample.char[2]);
    if (live.intro < 1) {
      const k = easeInOutCubic(live.intro);
      s.target.lerpVectors(ENTRY, s.target, k);
    } else if (s.introDoneAt < 0) {
      s.introDoneAt = t;
    }

    // Large jumps (e.g. menu navigation) are hidden by portal travel.
    if (s.pos.distanceTo(s.target) > 70) s.pos.copy(s.target);

    s.prev.copy(s.pos);
    if (import.meta.env.DEV && (window as unknown as { __snap?: boolean }).__snap) s.pos.copy(s.target);
    s.pos.x = damp(s.pos.x, s.target.x, 4.5, dt);
    s.pos.z = damp(s.pos.z, s.target.z, 4.5, dt);
    s.pos.y = damp(s.pos.y, s.target.y, 3.2, dt);

    const vx = (s.pos.x - s.prev.x) / dt;
    const vz = (s.pos.z - s.prev.z) / dt;
    const hSpeed = Math.hypot(vx, vz);
    s.speed = damp(s.speed, hSpeed, 8, dt);

    // Direction of travel: from actual motion, or from the target path.
    const tdx = s.target.x - s.prevTarget.x;
    const tdz = s.target.z - s.prevTarget.z;
    if (hSpeed > 0.25) s.travelYaw = Math.atan2(vx, vz);
    else if (Math.hypot(tdx, tdz) > 0.002) s.travelYaw = Math.atan2(tdx, tdz);
    s.prevTarget.copy(s.target);

    // ------------------------------------------------------------ facing
    let yawTarget = s.travelYaw;
    const toCam = Math.atan2(camera.position.x - s.pos.x, camera.position.z - s.pos.z);
    if (s.speed < 0.9) {
      if (sample.face === "camera") yawTarget = toCam;
      else if (typeof sample.face === "number") yawTarget = sample.face;
    }
    if (live.intro < 1 && live.intro > 0) yawTarget = s.travelYaw;
    const yawErr = Math.abs(angleDelta(s.yaw, yawTarget));
    s.yaw = dampAngle(s.yaw, yawTarget, s.speed > 2 ? 9 : 5.5, dt);

    // ------------------------------------------------------------ locomotion state
    const airborne = s.pos.y > 0.22;
    if (s.airborne && !airborne) s.landAt = t;
    s.airborne = airborne;

    const lt: Record<LocoName, number> = { idle: 0, walk: 0, run: 0, fly: 0, float: 0 };
    if (airborne) {
      const fast = smoothstep(2.2, 4, s.speed);
      lt.fly = fast;
      lt.float = 1 - fast;
    } else {
      const run = smoothstep(3.0, 4.6, s.speed);
      let walk = smoothstep(0.1, 0.5, s.speed) * (1 - run);
      const sitting = sample.action === "sitType" && s.speed < 0.5;
      if (yawErr > 0.35 && !sitting) walk = Math.max(walk, 0.4 * (1 - run)); // step while turning
      lt.run = run;
      lt.walk = walk;
      lt.idle = Math.max(0, 1 - run - walk);
    }
    for (const n of LOCOS) s.loco[n] = damp(s.loco[n], lt[n], 7, dt);

    if (!airborne) {
      const stride = s.loco.run > 0.5 ? 2.3 : 1.4;
      const effSpeed = Math.max(s.speed, yawErr > 0.35 ? 0.7 : 0);
      s.phase += (effSpeed / stride) * Math.PI * 2 * dt;
    }

    // ------------------------------------------------------------ gestures
    let active: GestureName | null = null;
    const g = ACTION_TO_GESTURE[sample.action];
    if (g && s.speed < (g === "sitType" ? 0.45 : 1.0) && !airborne) active = g;
    if (g === "holo" && airborne && s.speed < 1.2) active = "holo";
    if (g === "point" && airborne && s.speed < 1.2) active = "point";
    if (s.introDoneAt > 0 && t - s.introDoneAt < 2.8 && live.story < 0.3) active = "wave";
    if (t - live.pokedAt < 1.8) active = "poke";
    const landing = t - s.landAt < 0.4;

    for (const n of GESTURE_NAMES) {
      let target = n === active ? 1 : 0;
      if (n === "land") target = landing ? Math.sin(((t - s.landAt) / 0.4) * Math.PI) * 0.8 : 0;
      const lambda = n === "sitType" ? 3.2 : n === "land" ? 20 : 5;
      s.gest[n] = damp(s.gest[n], target, lambda, dt);
    }

    // ------------------------------------------------------------ blend poses
    const ctx: PoseContext = { t, phase: s.phase, side: sample.side };
    const { acc, gacc, gw } = s;
    for (const j of JOINTS) {
      acc[j][0] = acc[j][1] = acc[j][2] = 0;
      gacc[j][0] = gacc[j][1] = gacc[j][2] = 0;
      gw[j] = 0;
    }
    let lift = 0;
    let total = 0;
    for (const n of LOCOS) {
      const w = s.loco[n];
      if (w < 0.002) continue;
      total += w;
      const p = LOCOMOTION[n](ctx);
      lift += (p.lift ?? 0) * w;
      for (const j of JOINTS) {
        const r = p.rot[j] ?? REST[j];
        acc[j][0] += r[0] * w;
        acc[j][1] += r[1] * w;
        acc[j][2] += r[2] * w;
      }
    }
    if (total > 0) {
      lift /= total;
      for (const j of JOINTS) {
        acc[j][0] /= total;
        acc[j][1] /= total;
        acc[j][2] /= total;
      }
    }
    let gLift = 0;
    let gLiftW = 0;
    for (const n of GESTURE_NAMES) {
      const w = s.gest[n];
      if (w < 0.002) continue;
      const p = GESTURES[n](ctx);
      if (p.lift !== undefined) {
        gLift += p.lift * w;
        gLiftW += w;
      }
      for (const key in p.rot) {
        const j = key as Joint;
        const r = p.rot[j]!;
        gacc[j][0] += r[0] * w;
        gacc[j][1] += r[1] * w;
        gacc[j][2] += r[2] * w;
        gw[j] += w;
      }
    }
    const liftW = Math.min(1, gLiftW);
    const finalLift = lift * (1 - liftW) + (gLiftW > 1 ? gLift / gLiftW : gLift);

    // Cursor-responsive head on desktop, when facing the visitor.
    const facingCam = 1 - smoothstep(0.5, 1.1, Math.abs(angleDelta(s.yaw, toCam)));
    const lookK = isFine ? facingCam * (1 - Math.min(1, s.gest.sitType + s.gest.poke)) : 0;
    s.headY = damp(s.headY, live.pointer.x * 0.5 * lookK, 4, dt);
    s.headX = damp(s.headX, -live.pointer.y * 0.25 * lookK, 4, dt);

    for (const j of JOINTS) {
      const w = gw[j];
      const keep = 1 - Math.min(1, w);
      const div = w > 1 ? w : 1;
      let x = acc[j][0] * keep + gacc[j][0] / div;
      let y = acc[j][1] * keep + gacc[j][1] / div;
      const z = acc[j][2] * keep + gacc[j][2] / div;
      if (j === "head") {
        x += s.headX;
        y += s.headY;
      }
      rig.joints[j].rotation.set(x, y, z);
    }
    rig.joints.hips.position.y = HIP_HEIGHT + finalLift;

    // Eyes: blink and follow the cursor.
    if (t > s.nextBlink) {
      s.blinkAt = t;
      s.nextBlink = t + 2.2 + Math.random() * 3.5;
    }
    const bt = (t - s.blinkAt) / 0.14;
    const lid = bt >= 0 && bt <= 1 ? 1 - Math.sin(bt * Math.PI) * 0.92 : 1;
    rig.eyes.forEach((e) => (e.scale.y = lid));
    rig.irises.forEach((ir) => {
      ir.position.x = clamp(live.pointer.x * lookK, -1, 1) * 0.004;
      ir.position.y = clamp(live.pointer.y * lookK, -1, 1) * 0.003;
    });

    rig.root.position.copy(s.pos);
    rig.root.rotation.y = s.yaw;
    // Never let the lens pass through the body during fast camera moves.
    HEAD.set(s.pos.x, s.pos.y + 1.1, s.pos.z);
    rig.root.visible = camera.position.distanceTo(HEAD) > 1.0;

    if (shadowRef.current) {
      shadowRef.current.position.set(s.pos.x, 0.012, s.pos.z);
      const fade = 1 - clamp(s.pos.y / 3.5);
      (shadowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      const sc = 1.1 + s.pos.y * 0.25;
      shadowRef.current.scale.set(sc, sc, sc);
    }

    charState.position.copy(s.pos);
    charState.speed = s.speed;
  });

  const onPoke = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    live.pokedAt = clock.elapsedTime;
  };

  return (
    <>
      <primitive
        object={rig.root}
        onPointerDown={onPoke}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!interactive) return;
          e.stopPropagation();
          audio.play("poke");
        }}
        onPointerOver={() => interactive && (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[1.3, 1.3]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
      </mesh>
    </>
  );
}
