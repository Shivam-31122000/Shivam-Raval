import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, HIP_HEIGHT, type Hand } from "./buildCharacter";
import {
  GESTURES,
  JOINTS,
  LOCOMOTION,
  RELAXED,
  REST,
  type Curl,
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
import { reactToTap } from "@/components/experience/greeting";
import { smashScreen } from "@/components/experience/ScreenSmash";
import { PORTALS_Z } from "@/config/scenes";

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
  finale: "finale",
};

const DIRECTOR_GESTURES = new Set<string>(["wave", "chest", "beckon", "talk", "welcome", "point", "celebrate"]);
const HIGH_FIVE_DURATION = 1.25;
const HIGH_FIVE_CONTACT = 0.36;

const ENTRY = new THREE.Vector3(-3.4, 0, -7.5);
const HEAD = new THREE.Vector3();
const PROJ = new THREE.Vector3();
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

function applyCurl(hand: Hand, curl: number[]) {
  const s = hand.side;
  hand.fingers.forEach((f, i) => {
    const c = curl[i];
    if (i === 0) {
      f.base.rotation.set(0.4 + c * 0.5, c * 0.6 * s, -0.5 * s - c * 0.5 * s);
      f.mid.rotation.set(0, 0, -c * 0.9 * s);
    } else {
      // Curl toward the palm (palm faces −x for the left hand, +x for the right).
      f.base.rotation.set(0, 0, -s * c * 1.35);
      f.mid.rotation.set(0, 0, -s * c * 1.5);
    }
  });
}

/** Spark ring released at the moment of the high five. */
const burst = { t: -10, origin: new THREE.Vector3() };

function HighFiveBurst() {
  const COUNT = 48;
  const { geo, mat, dirs } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    const d = Array.from({ length: COUNT }, () => new THREE.Vector3().randomDirection().multiplyScalar(0.4 + Math.random() * 0.6));
    const m = new THREE.PointsMaterial({
      color: new THREE.Color("#ffe8a3").multiplyScalar(2.2),
      size: 0.05,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geo: g, mat: m, dirs: d };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state) => {
    const age = state.clock.elapsedTime - burst.t;
    const a = geo.attributes.position as THREE.BufferAttribute;
    if (age > 0.9 || age < 0) {
      mat.opacity = 0;
      return;
    }
    const k = 1 - Math.pow(1 - age / 0.9, 3);
    for (let i = 0; i < COUNT; i++) {
      const d = dirs[i];
      a.setXYZ(i, burst.origin.x + d.x * k, burst.origin.y + d.y * k - age * age * 0.4, burst.origin.z + d.z * k);
    }
    a.needsUpdate = true;
    mat.opacity = 1 - age / 0.9;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/** Finale: a slowly turning mandala of glowing ghost arms behind the character. */
const ARM_COUNT = 18;
const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const SC = new THREE.Vector3();
const ZAXIS = new THREE.Vector3(0, 0, 1);

function GhostArms() {
  const group = useRef<THREE.Group>(null);
  const upper = useRef<THREE.InstancedMesh>(null);
  const fore = useRef<THREE.InstancedMesh>(null);
  const palm = useRef<THREE.InstancedMesh>(null);
  const { segGeo, palmGeo, mat } = useMemo(
    () => ({
      segGeo: new THREE.CapsuleGeometry(0.035, 0.22, 4, 8),
      palmGeo: new THREE.SphereGeometry(0.05, 10, 8),
      mat: new THREE.MeshBasicMaterial({ color: "#46ffa0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => {
      segGeo.dispose();
      palmGeo.dispose();
      mat.dispose();
    },
    [segGeo, palmGeo, mat],
  );

  const place = (mesh: THREE.InstancedMesh, i: number, x1: number, y1: number, x2: number, y2: number, scale: number) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    Q.setFromAxisAngle(ZAXIS, Math.atan2(dy, dx) - Math.PI / 2);
    V.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    SC.set(scale, len / 0.29, scale);
    M4.compose(V, Q, SC);
    mesh.setMatrixAt(i, M4);
  };

  useFrame((state) => {
    const k = THREE.MathUtils.smoothstep(live.story, 6.8, 6.97);
    mat.opacity = k * 0.42;
    const g = group.current;
    if (!g || !upper.current || !fore.current || !palm.current) return;
    g.visible = k > 0.01;
    if (!g.visible) return;
    g.position.set(charState.position.x, charState.position.y + 1.25, charState.position.z);
    g.quaternion.copy(state.camera.quaternion);
    const t = state.clock.elapsedTime;
    const grow = 0.4 + k * 0.8;
    for (let i = 0; i < ARM_COUNT; i++) {
      const outer = i % 2;
      const a = (i / ARM_COUNT) * Math.PI * 2 + t * (outer ? -0.22 : 0.3);
      const r0 = (0.35 + outer * 0.35) * grow;
      const bend = Math.sin(t * 1.7 + i * 1.3) * 0.9;
      const x0 = Math.cos(a) * r0;
      const y0 = Math.sin(a) * r0;
      const l1 = (0.32 + outer * 0.08) * grow;
      const x1 = x0 + Math.cos(a) * l1;
      const y1 = y0 + Math.sin(a) * l1;
      const a2 = a + bend;
      const x2 = x1 + Math.cos(a2) * l1 * 0.9;
      const y2 = y1 + Math.sin(a2) * l1 * 0.9;
      place(upper.current, i, x0, y0, x1, y1, grow);
      place(fore.current, i, x1, y1, x2, y2, grow * 0.9);
      M4.compose(V.set(x2 + Math.cos(a2) * 0.04, y2 + Math.sin(a2) * 0.04, 0), Q.setFromAxisAngle(ZAXIS, a2), SC.set(grow * 1.1, grow * 0.7, grow * 0.4));
      palm.current.setMatrixAt(i, M4);
    }
    upper.current.instanceMatrix.needsUpdate = true;
    fore.current.instanceMatrix.needsUpdate = true;
    palm.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} visible={false}>
      <group position={[0, 0, -0.35]}>
        <instancedMesh ref={upper} args={[segGeo, mat, ARM_COUNT]} frustumCulled={false} />
        <instancedMesh ref={fore} args={[segGeo, mat, ARM_COUNT]} frustumCulled={false} />
        <instancedMesh ref={palm} args={[palmGeo, mat, ARM_COUNT]} frustumCulled={false} />
      </group>
    </group>
  );
}

function HitBox({ onTap }: { onTap: (e: ThreeEvent<MouseEvent>) => void }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (ref.current) ref.current.position.set(charState.position.x, charState.position.y + 0.95, charState.position.z);
  });
  return (
    <mesh
      ref={ref}
      onClick={onTap}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <capsuleGeometry args={[0.38, 1.1, 4, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

/**
 * The guide: reads the scroll choreography, decides locomotion and gestures,
 * blends poses, drives the face (talking jaw, smile, brows, lids) and fingers,
 * and handles the tap-to-high-five interaction. With `showBody={false}` it
 * still runs as the "brain" for an external GLB avatar (see AvatarModel).
 */
export default function Character({ interactive = true, showBody = true }: { interactive?: boolean; showBody?: boolean }) {
  const rig = useMemo(() => buildCharacter(), []);
  const shadowTex = useMemo(() => makeShadowTexture(), []);
  const shadowRef = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const size = useThree((s) => s.size);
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
    nextBlink: 2,
    blinkAt: -1,
    headX: 0,
    headY: 0,
    jaw: 0,
    smile: 0,
    brow: 0,
    contactDone: true,
    finaleSounded: false,
    loco: { idle: 1, walk: 0, run: 0, fly: 0, float: 0 } as Record<LocoName, number>,
    gest: Object.fromEntries(GESTURE_NAMES.map((n) => [n, 0])) as Record<GestureName, number>,
    acc: Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as Record<Joint, number[]>,
    gacc: Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as Record<Joint, number[]>,
    gw: Object.fromEntries(JOINTS.map((j) => [j, 0])) as Record<Joint, number>,
    curl: { l: [...RELAXED], r: [...RELAXED] },
  });

  useEffect(
    () => () => {
      rig.dispose();
      shadowTex.dispose();
    },
    [rig, shadowTex],
  );

  useFrame((state, rawDt) => {
    const dt = Math.max(1e-4, Math.min(rawDt, 1 / 20));
    const t = state.clock.elapsedTime;
    const s = st.current;
    const sample = sampleStory(live.story);

    // ------------------------------------------------------------ target position
    s.target.set(sample.char[0], sample.char[1], sample.char[2]);
    if (live.intro < 1) s.target.lerpVectors(ENTRY, s.target, easeInOutCubic(live.intro));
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

    const tdx = s.target.x - s.prevTarget.x;
    const tdz = s.target.z - s.prevTarget.z;
    if (hSpeed > 0.25) s.travelYaw = Math.atan2(vx, vz);
    else if (Math.hypot(tdx, tdz) > 0.002) s.travelYaw = Math.atan2(tdx, tdz);
    s.prevTarget.copy(s.target);

    // ------------------------------------------------------------ which gesture?
    const hfAge = t - live.highFiveAt;
    const highFiving = hfAge < HIGH_FIVE_DURATION;
    const director = live.gesture && DIRECTOR_GESTURES.has(live.gesture) && live.story < 0.3 ? (live.gesture as GestureName) : null;
    const airborne = s.pos.y > 0.22;

    let active: GestureName | null = null;
    const g = ACTION_TO_GESTURE[sample.action];
    if (g && s.speed < (g === "sitType" ? 0.45 : 1.0) && !airborne) active = g;
    if ((g === "holo" || g === "point") && airborne && s.speed < 1.2) active = g;
    if (director && s.speed < 1.0) active = director;
    // Approaching a gateway: conjure it open (upper body, works while running).
    for (const pz of PORTALS_Z) {
      const dz = s.pos.z - pz;
      if (dz > 1.2 && dz < 9) {
        active = "conjure";
        break;
      }
    }
    if (highFiving) active = active === "sitType" ? "wave" : "highFive";

    // ------------------------------------------------------------ facing
    let yawTarget = s.travelYaw;
    const toCam = Math.atan2(camera.position.x - s.pos.x, camera.position.z - s.pos.z);
    if (s.speed < 0.9) {
      if (sample.face === "camera") yawTarget = toCam;
      else if (typeof sample.face === "number") yawTarget = sample.face;
    }
    if ((highFiving && active === "highFive") || (director && s.speed < 1)) yawTarget = toCam;
    if (live.intro < 1 && live.intro > 0) yawTarget = s.travelYaw;
    const yawErr = Math.abs(angleDelta(s.yaw, yawTarget));
    s.yaw = dampAngle(s.yaw, yawTarget, s.speed > 2 ? 9 : highFiving ? 10 : 5.5, dt);

    // ------------------------------------------------------------ locomotion state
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
      if (yawErr > 0.35 && !sitting) walk = Math.max(walk, 0.4 * (1 - run));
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

    const landing = t - s.landAt < 0.4;
    for (const n of GESTURE_NAMES) {
      let target = n === active ? 1 : 0;
      if (n === "land") target = landing ? Math.sin(((t - s.landAt) / 0.4) * Math.PI) * 0.8 : 0;
      const lambda = n === "sitType" ? 3.2 : n === "land" ? 20 : n === "highFive" ? 14 : 5;
      s.gest[n] = damp(s.gest[n], target, lambda, dt);
    }

    // ------------------------------------------------------------ blend poses
    const ctx: PoseContext = { t, phase: s.phase, side: sample.side, gt: t };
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
    let smileTarget = live.talk.smile;
    const curlL = [0, 0, 0, 0, 0];
    const curlR = [0, 0, 0, 0, 0];
    let curlWL = 0;
    let curlWR = 0;
    const addCurl = (dst: number[], src: Curl, w: number) => {
      for (let i = 0; i < 5; i++) dst[i] += src[i] * w;
    };
    for (const n of GESTURE_NAMES) {
      const w = s.gest[n];
      if (w < 0.002) continue;
      const p = GESTURES[n](n === "highFive" ? { ...ctx, gt: hfAge } : ctx);
      if (p.lift !== undefined) {
        gLift += p.lift * w;
        gLiftW += w;
      }
      if (p.smile !== undefined) smileTarget = Math.max(smileTarget, p.smile * w);
      if (p.curl?.l) {
        addCurl(curlL, p.curl.l, w);
        curlWL += w;
      }
      if (p.curl?.r) {
        addCurl(curlR, p.curl.r, w);
        curlWR += w;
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
    const lookK = isFine ? facingCam * (1 - Math.min(1, s.gest.sitType + s.gest.highFive)) : 0;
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

    // Fingers: relaxed by default, blended toward gesture curls.
    for (let i = 0; i < 5; i++) {
      const tl = curlWL > 0 ? RELAXED[i] * (1 - Math.min(1, curlWL)) + curlL[i] / Math.max(1, curlWL) : RELAXED[i];
      const tr = curlWR > 0 ? RELAXED[i] * (1 - Math.min(1, curlWR)) + curlR[i] / Math.max(1, curlWR) : RELAXED[i];
      s.curl.l[i] = damp(s.curl.l[i], tl, 12, dt);
      s.curl.r[i] = damp(s.curl.r[i], tr, 12, dt);
    }
    applyCurl(rig.hands.l, s.curl.l);
    applyCurl(rig.hands.r, s.curl.r);

    // ------------------------------------------------------------ face
    const talking = live.talk.speaking;
    const syll = Math.abs(Math.sin(t * 13.7) * 0.6 + Math.sin(t * 7.3 + 1.1) * 0.4);
    const jawTarget = talking
      ? (0.05 + 0.2 * syll) * (0.6 + 0.4 * live.talk.level)
      : highFiving && hfAge > 0.3 && hfAge < 0.8
        ? 0.12
        : 0;
    s.jaw = damp(s.jaw, jawTarget, 18, dt);
    s.smile = damp(s.smile, Math.min(1, smileTarget), 6, dt);
    s.brow = damp(s.brow, Math.max(live.talk.brow, highFiving ? 0.8 : 0), 8, dt);
    const { face } = rig;
    face.jaw.rotation.x = s.jaw;
    face.corners.forEach((c, i) => {
      const side = i === 0 ? 1 : -1;
      c.position.set((0.017 + 0.004 * s.smile) * side, 0.048 + 0.005 * s.smile - s.jaw * 0.02, 0.108 - 0.002 * s.smile);
    });
    face.cheeks.forEach((c, i) => {
      c.position.set((0.045 + 0.002 * s.smile) * (i === 0 ? 1 : -1), 0.078 + 0.005 * s.smile, 0.092);
      c.scale.setScalar(1 + 0.12 * s.smile);
    });
    face.brows.forEach((b, i) => {
      b.position.y = 0.141 + 0.006 * s.brow;
      b.position.z = 0.11;
      b.rotation.z = (i === 0 ? 1 : -1) * 0.12 * s.brow;
    });

    // Blink with real lids; eyes narrow slightly when smiling.
    if (t > s.nextBlink) {
      s.blinkAt = t;
      s.nextBlink = t + 2.2 + Math.random() * 3.5;
    }
    const bt = (t - s.blinkAt) / 0.15;
    const blink = bt >= 0 && bt <= 1 ? Math.sin(bt * Math.PI) : 0;
    const squint = s.smile * 0.25;
    face.lids.forEach((l) => (l.rotation.x = -0.95 + (blink + squint * 0.5) * 2.3));
    face.lowerLids.forEach((l) => (l.rotation.x = 1.1 - squint * 0.8));
    rig.irises.forEach((ir) => {
      ir.position.x = clamp(live.pointer.x * lookK, -1, 1) * 0.0035;
      ir.position.y = clamp(live.pointer.y * lookK, -1, 1) * 0.0028;
    });

    // ------------------------------------------------------------ finale amulet
    const fin = smoothstep(6.8, 6.97, live.story);
    if (fin > 0.5 && !s.finaleSounded) {
      s.finaleSounded = true;
      audio.play("mystic");
    } else if (fin < 0.1) s.finaleSounded = false;
    const am = rig.amulet;
    am.lidTop.rotation.x = 1.35 - fin * 2.0;
    am.lidBottom.rotation.x = -1.35 + fin * 2.0;
    am.gem.emissiveIntensity = 0.15 + fin * (3.2 + Math.sin(t * 4) * 0.6);
    (am.halo.material as THREE.MeshBasicMaterial).opacity = fin * 0.95;
    am.halo.scale.setScalar(1 + fin * (1.2 + Math.sin(t * 3) * 0.15));

    // ------------------------------------------------------------ high-five impact
    if (highFiving && hfAge >= HIGH_FIVE_CONTACT && !s.contactDone) {
      s.contactDone = true;
      rig.joints.rWrist.updateWorldMatrix(true, false);
      rig.joints.rWrist.getWorldPosition(burst.origin);
      burst.origin.y += 0.06;
      burst.t = t;
      live.shakeAt = t;
      audio.play("highfive");
    }

    rig.root.position.copy(s.pos);
    rig.root.rotation.y = s.yaw;
    HEAD.set(s.pos.x, s.pos.y + 1.1, s.pos.z);
    const nearLens = camera.position.distanceTo(HEAD) <= 1.0;
    rig.root.visible = showBody && !nearLens;

    // Head position on screen, for the speech bubble.
    rig.root.updateMatrixWorld();
    rig.joints.head.getWorldPosition(PROJ);
    PROJ.y += 0.3;
    PROJ.project(camera);
    live.headScreen.x = (PROJ.x * 0.5 + 0.5) * size.width;
    live.headScreen.y = (-PROJ.y * 0.5 + 0.5) * size.height;
    live.headScreen.visible = PROJ.z < 1 && Math.abs(PROJ.x) < 1.1 && !nearLens;

    if (shadowRef.current) {
      shadowRef.current.position.set(s.pos.x, 0.012, s.pos.z);
      const fade = 1 - clamp(s.pos.y / 3.5);
      (shadowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      const sc = 1.1 + s.pos.y * 0.25;
      shadowRef.current.scale.set(sc, sc, sc);
    }

    let dom: LocoName = "idle";
    for (const n of LOCOS) if (s.loco[n] > s.loco[dom]) dom = n;
    live.arrived = live.intro >= 1 && s.speed < 0.25 && yawErr < 0.4;
    charState.position.copy(s.pos);
    charState.speed = s.speed;
    charState.yaw = s.yaw;
    charState.loco = dom;
    charState.gesture = active;
    charState.jaw = s.jaw;
    charState.smile = s.smile;
    charState.blink = blink;
  });

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || e.delta > 8) return;
    e.stopPropagation();
    const t = clock.elapsedTime;
    if (t - live.highFiveAt < HIGH_FIVE_DURATION * 0.8) return;
    audio.play("smash");
    smashScreen(e.nativeEvent.clientX, e.nativeEvent.clientY);
    live.shakeAt = t;
    if (reactToTap() === "highFive") {
      live.highFiveAt = t;
      st.current.contactDone = false;
    }
  };

  return (
    <>
      <primitive object={rig.root} />
      <HitBox onTap={onTap} />
      <HighFiveBurst />
      <GhostArms />
      {showBody && (
        <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[1.3, 1.3]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
        </mesh>
      )}
    </>
  );
}
