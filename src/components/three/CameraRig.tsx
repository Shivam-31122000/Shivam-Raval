import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sampleStory } from "./choreography";
import { live } from "@/store/experience";
import { damp, easeInOutCubic, smoothstep } from "./utils/math";
import { charState, updateEnv } from "./envState";
import { PORTALS_Z } from "@/config/scenes";
import { audio } from "@/audio/audioEngine";

const INTRO_CAM = new THREE.Vector3(0.6, 3.4, 16);
const INTRO_LOOK = new THREE.Vector3(0, 1.6, -4);
const TMP = new THREE.Vector3();
const OFFSET = new THREE.Vector3();
const SPHERE = new THREE.Spherical();

/**
 * Visitor-driven camera play: drag to look around (rubber-banded, springs
 * back), pinch or ctrl/⌘-scroll to zoom. Vertical touch moves stay native
 * scrolling, so the story is never blocked.
 */
export const gesture = { yaw: 0, pitch: 0, zoom: 1, tYaw: 0, tPitch: 0, tZoom: 1, lastInput: -10, used: false };

const rubber = (v: number, limit: number) => limit * Math.tanh(v / limit);

function useCameraGestures(el: HTMLElement) {
  useEffect(() => {
    const pts = new Map<number, { x: number; y: number }>();
    let rawYaw = 0;
    let rawPitch = 0;
    let pinchStart = 0;
    let zoomStart = 1;
    let dragging = false;
    const now = () => performance.now() / 1000;
    const mark = () => {
      gesture.lastInput = now();
      if (!gesture.used) {
        gesture.used = true;
        window.dispatchEvent(new Event("portfolio:gesture"));
      }
    };
    const onDown = (e: PointerEvent) => {
      document.documentElement.classList.add("is-dragging");
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragging = pts.size === 1;
      rawYaw = gesture.tYaw;
      rawPitch = gesture.tPitch;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
        zoomStart = gesture.tZoom;
      }
    };
    const onMove = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchStart > 0) gesture.tZoom = THREE.MathUtils.clamp(zoomStart * (pinchStart / d), 0.55, 1.6);
        mark();
        return;
      }
      if (!dragging) return;
      const touch = e.pointerType !== "mouse";
      if (touch && Math.abs(dy) > Math.abs(dx)) return; // leave vertical swipes to scrolling
      if (!touch && e.buttons === 0) return;
      rawYaw -= dx * 0.0055;
      if (!touch) rawPitch += dy * 0.004;
      // Stretchy limits: the further you pull, the harder it gets.
      gesture.tYaw = rubber(rawYaw, 0.9);
      gesture.tPitch = rubber(rawPitch, 0.35);
      if (Math.abs(dx) + Math.abs(dy) > 1) mark();
    };
    const onUp = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinchStart = 0;
      if (pts.size === 0) {
        dragging = false;
        document.documentElement.classList.remove("is-dragging");
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return; // trackpad pinch arrives as ctrl+wheel
      e.preventDefault();
      gesture.tZoom = THREE.MathUtils.clamp(gesture.tZoom * Math.exp(e.deltaY * 0.01), 0.55, 1.6);
      mark();
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [el]);
}

/**
 * Cinematic camera: follows the choreography with damping, adds a subtle
 * hand-held drift and cursor parallax, and applies an off-axis lens shift so
 * the character can sit beside the HTML text panel without perspective
 * distortion. Portrait screens frame the character in the upper half.
 */
export default function CameraRig({ drift = true }: { drift?: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const domEl = useThree((s) => s.gl.domElement);
  useCameraGestures(domEl);
  const isFine = useMemo(() => window.matchMedia("(pointer: fine)").matches, []);
  const st = useRef({
    pos: new THREE.Vector3().copy(INTRO_CAM),
    look: new THREE.Vector3().copy(INTRO_LOOK),
    tPos: new THREE.Vector3(),
    tLook: new THREE.Vector3(),
    shiftX: 0,
    shiftY: 0,
    prevZ: INTRO_CAM.z,
    speed: 0,
    lastIntensityAt: 0,
    init: false,
  });

  useFrame((state, rawDt) => {
    const dt = Math.max(1e-4, Math.min(rawDt, 1 / 20));
    const s = st.current;
    const t = state.clock.elapsedTime;
    const sample = sampleStory(live.story);
    const aspect = size.width / size.height;
    const portrait = aspect < 0.9;

    s.tPos.set(sample.cam[0], sample.cam[1], sample.cam[2]);
    s.tLook.set(sample.look[0], sample.look[1], sample.look[2]);

    // Portrait: pull back a little so the character and objects fit.
    if (portrait) {
      const dir = TMP.copy(s.tPos).sub(s.tLook);
      dir.multiplyScalar(1.32 + (0.9 - aspect) * 0.7);
      s.tPos.copy(s.tLook).add(dir);
    }

    if (live.intro < 1) {
      const k = easeInOutCubic(live.intro);
      s.tPos.lerpVectors(INTRO_CAM, s.tPos, k);
      s.tLook.lerpVectors(INTRO_LOOK, s.tLook, k);
    }

    if (isFine) {
      s.tPos.x += live.pointer.x * 0.22;
      s.tPos.y += live.pointer.y * 0.12;
    }
    if (drift) {
      s.tPos.x += Math.sin(t * 0.37) * 0.05;
      s.tPos.y += Math.sin(t * 0.53 + 1.1) * 0.04;
    }

    const snap = import.meta.env.DEV && (window as unknown as { __snap?: boolean }).__snap;
    if (!s.init || snap || s.pos.distanceTo(s.tPos) > 80) {
      s.pos.copy(s.tPos);
      s.look.copy(s.tLook);
      s.init = true;
    }
    const lambda = 3.6;
    s.pos.x = damp(s.pos.x, s.tPos.x, lambda, dt);
    s.pos.y = damp(s.pos.y, s.tPos.y, lambda, dt);
    s.pos.z = damp(s.pos.z, s.tPos.z, lambda, dt);
    s.look.x = damp(s.look.x, s.tLook.x, lambda * 1.2, dt);
    s.look.y = damp(s.look.y, s.tLook.y, lambda * 1.2, dt);
    s.look.z = damp(s.look.z, s.tLook.z, lambda * 1.2, dt);

    camera.position.copy(s.pos);

    // Visitor gestures: spring back to the director's framing after a pause.
    const idle = performance.now() / 1000 - gesture.lastInput > 2.2;
    if (idle) {
      gesture.tYaw = damp(gesture.tYaw, 0, 2.2, dt);
      gesture.tPitch = damp(gesture.tPitch, 0, 2.2, dt);
      gesture.tZoom = damp(gesture.tZoom, 1, 1.6, dt);
    }
    gesture.yaw = damp(gesture.yaw, gesture.tYaw, 7, dt);
    gesture.pitch = damp(gesture.pitch, gesture.tPitch, 7, dt);
    gesture.zoom = damp(gesture.zoom, gesture.tZoom, 6, dt);
    if (Math.abs(gesture.yaw) + Math.abs(gesture.pitch) + Math.abs(gesture.zoom - 1) > 1e-4) {
      OFFSET.copy(camera.position).sub(s.look);
      SPHERE.setFromVector3(OFFSET);
      SPHERE.theta += gesture.yaw;
      SPHERE.phi = THREE.MathUtils.clamp(SPHERE.phi + gesture.pitch, 0.35, Math.PI / 2 + 0.05);
      SPHERE.radius *= gesture.zoom;
      camera.position.copy(s.look).add(OFFSET.setFromSpherical(SPHERE));
    }
    // Dev-only: close-up portrait camera for inspecting the face (window.__closeup = distance).
    const closeup = import.meta.env.DEV ? (window as unknown as { __closeup?: number }).__closeup : undefined;
    if (closeup) {
      const c = charState.position;
      camera.position.set(c.x + Math.sin(charState.yaw) * closeup, c.y + 1.62, c.z + Math.cos(charState.yaw) * closeup);
      s.look.set(c.x, c.y + (closeup > 1.5 ? 1.2 : 1.6), c.z);
    }
    // Short impact shake (high five).
    const shake = t - live.shakeAt;
    if (shake >= 0 && shake < 0.3) {
      const k = (1 - shake / 0.3) * 0.035;
      camera.position.x += (Math.random() - 0.5) * k;
      camera.position.y += (Math.random() - 0.5) * k;
    }
    camera.lookAt(s.look);

    const fov = portrait ? 52 : aspect > 2.1 ? 34 : 40;
    if (Math.abs(camera.fov - fov) > 0.01) camera.fov = fov;
    camera.updateProjectionMatrix();

    // Off-axis lens shift (NDC). Desktop: beside the panel; portrait: above it.
    const wide = aspect >= 0.9;
    const fx = wide ? sample.frame[0] * smoothstep(0.9, 1.3, aspect) : 0;
    const fy = wide ? sample.frame[1] : 0.3;
    s.shiftX = damp(s.shiftX, fx, 3, dt);
    s.shiftY = damp(s.shiftY, fy, 3, dt);
    const pm = camera.projectionMatrix.elements;
    pm[8] = -s.shiftX;
    pm[9] = -s.shiftY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    // Environment, portal sound and music intensity follow the camera.
    updateEnv(s.pos.z);
    for (const pz of PORTALS_Z) {
      if ((s.prevZ - pz) * (s.pos.z - pz) < 0) audio.play("portal");
    }
    const speed = Math.abs(s.pos.z - s.prevZ) / dt;
    s.speed = damp(s.speed, speed, 2, dt);
    s.prevZ = s.pos.z;
    if (t - s.lastIntensityAt > 0.25) {
      s.lastIntensityAt = t;
      audio.setIntensity(smoothstep(1.5, 14, s.speed));
    }
  }, -2);

  return null;
}
