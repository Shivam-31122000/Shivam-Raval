// Procedural stand-in avatar, styled after Shivam's photo: white formal
// shirt, dark trousers, short dark hair with a side quiff, full short beard,
// silver aviator glasses and a wrist watch.
//
// It is built from primitives with a proper joint hierarchy so every
// animation is controlled in code. When a scanned / sculpted GLB avatar is
// ready it can replace this (see docs/CHARACTER.md).

import * as THREE from "three";
import type { Joint } from "./poses";

export const HIP_HEIGHT = 0.98;

export interface CharacterRig {
  root: THREE.Group;
  joints: Record<Joint, THREE.Object3D>;
  eyes: THREE.Object3D[];
  irises: THREE.Object3D[];
  dispose: () => void;
}

export function buildCharacter(): CharacterRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const g = <T extends THREE.BufferGeometry>(geo: T) => (geometries.push(geo), geo);
  const m = <T extends THREE.Material>(mat: T) => (materials.push(mat), mat);

  const skin = m(new THREE.MeshStandardMaterial({ color: "#b27b5c", roughness: 0.58 }));
  const hair = m(new THREE.MeshStandardMaterial({ color: "#15100c", roughness: 0.78 }));
  const beard = m(new THREE.MeshStandardMaterial({ color: "#1b130e", roughness: 0.92, side: THREE.DoubleSide }));
  const shirt = m(new THREE.MeshStandardMaterial({ color: "#eef0f3", roughness: 0.72 }));
  const shirtShade = m(new THREE.MeshStandardMaterial({ color: "#dfe2e7", roughness: 0.8 }));
  const trousers = m(new THREE.MeshStandardMaterial({ color: "#1c2230", roughness: 0.82 }));
  const shoes = m(new THREE.MeshStandardMaterial({ color: "#24180f", roughness: 0.45 }));
  const belt = m(new THREE.MeshStandardMaterial({ color: "#0f0f10", roughness: 0.5 }));
  const metal = m(new THREE.MeshStandardMaterial({ color: "#d4d7dc", metalness: 1, roughness: 0.22 }));
  const lens = m(
    new THREE.MeshPhysicalMaterial({ color: "#a9c0d4", transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1 }),
  );
  const eyeWhite = m(new THREE.MeshStandardMaterial({ color: "#f3efe8", roughness: 0.3 }));
  const iris = m(new THREE.MeshStandardMaterial({ color: "#1e130b", roughness: 0.2 }));
  const lips = m(new THREE.MeshStandardMaterial({ color: "#6d4033", roughness: 0.6 }));
  const watchFace = m(new THREE.MeshStandardMaterial({ color: "#1d2b3c", roughness: 0.2, metalness: 0.4 }));
  const band = m(new THREE.MeshStandardMaterial({ color: "#0c0c0c", roughness: 0.6 }));
  const button = m(new THREE.MeshStandardMaterial({ color: "#f8f8f8", roughness: 0.3 }));

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, pos?: [number, number, number], scale?: [number, number, number], rot?: [number, number, number]) => {
    const me = new THREE.Mesh(geo, mat);
    if (pos) me.position.set(...pos);
    if (scale) me.scale.set(...scale);
    if (rot) me.rotation.set(...rot);
    me.castShadow = true;
    me.receiveShadow = false;
    parent.add(me);
    return me;
  };
  const joint = (parent: THREE.Object3D, pos: [number, number, number]) => {
    const o = new THREE.Group();
    o.position.set(...pos);
    parent.add(o);
    return o;
  };
  const capsule = (r: number, len: number) => g(new THREE.CapsuleGeometry(r, len, 6, 14));
  const sphere = (r: number, ws = 24, hs = 18, phiStart?: number, phiLength?: number, thetaStart?: number, thetaLength?: number) =>
    g(new THREE.SphereGeometry(r, ws, hs, phiStart, phiLength, thetaStart, thetaLength));

  const root = new THREE.Group();
  root.name = "character";

  // ---------------------------------------------------------------- pelvis & legs
  const hips = joint(root, [0, HIP_HEIGHT, 0]);
  mesh(sphere(0.16), trousers, hips, [0, -0.03, 0], [1.05, 0.72, 0.82]);
  mesh(g(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 24)), belt, hips, [0, 0.075, 0], [1, 1, 0.82]);
  mesh(g(new THREE.BoxGeometry(0.035, 0.025, 0.01)), metal, hips, [0, 0.075, 0.125]);

  const leg = (side: 1 | -1) => {
    const hip = joint(hips, [0.092 * side, -0.05, 0]);
    mesh(capsule(0.074, 0.3), trousers, hip, [0, -0.22, 0]);
    const knee = joint(hip, [0, -0.44, 0]);
    mesh(capsule(0.062, 0.32), trousers, knee, [0, -0.21, 0]);
    const ankle = joint(knee, [0, -0.44, 0]);
    mesh(capsule(0.05, 0.15), shoes, ankle, [0, -0.032, 0.05], [1, 1, 0.72], [Math.PI / 2, 0, 0]);
    return { hip, knee, ankle };
  };
  const L = leg(1);
  const R = leg(-1);

  // ---------------------------------------------------------------- torso
  const spine = joint(hips, [0, 0.1, 0]);
  mesh(capsule(0.135, 0.1), shirt, spine, [0, 0.08, 0], [1.18, 1, 0.8]);
  const chest = joint(spine, [0, 0.2, 0]);
  mesh(capsule(0.15, 0.2), shirt, chest, [0, 0.08, 0], [1.28, 1, 0.78]);
  // placket, buttons, pocket
  mesh(g(new THREE.BoxGeometry(0.02, 0.36, 0.004)), shirtShade, chest, [0, -0.02, 0.118]);
  const btnGeo = sphere(0.005, 8, 6);
  [0.12, 0.04, -0.04, -0.12, -0.2].forEach((y) => mesh(btnGeo, button, chest, [0, y, 0.122]));
  mesh(g(new THREE.BoxGeometry(0.075, 0.085, 0.004)), shirtShade, chest, [0.075, 0.1, 0.113], undefined, [0.12, 0.22, 0]);
  // collar
  mesh(g(new THREE.TorusGeometry(0.068, 0.016, 8, 24)), shirt, chest, [0, 0.245, 0], [1, 1, 0.9], [Math.PI / 2 + 0.25, 0, 0]);
  mesh(g(new THREE.BoxGeometry(0.06, 0.05, 0.008)), shirt, chest, [0.035, 0.225, 0.085], undefined, [-0.5, 0.3, -0.5]);
  mesh(g(new THREE.BoxGeometry(0.06, 0.05, 0.008)), shirt, chest, [-0.035, 0.225, 0.085], undefined, [-0.5, -0.3, 0.5]);

  // ---------------------------------------------------------------- head
  const neck = joint(chest, [0, 0.25, 0]);
  mesh(g(new THREE.CylinderGeometry(0.05, 0.056, 0.13, 16)), skin, neck, [0, 0.03, 0]);
  const head = joint(neck, [0, 0.09, 0]);
  const HS: [number, number, number] = [0.9, 1.08, 1.0];
  mesh(sphere(0.115, 32, 24), skin, head, [0, 0.1, 0], HS);
  // beard: lower-front shell of the skull + moustache
  mesh(sphere(0.119, 32, 18, -0.2, Math.PI + 0.4, Math.PI * 0.55, Math.PI * 0.45), beard, head, [0, 0.1, 0.004], HS);
  mesh(capsule(0.007, 0.04), beard, head, [0, 0.053, 0.112], undefined, [0, 0, Math.PI / 2]);
  mesh(g(new THREE.BoxGeometry(0.034, 0.007, 0.01)), lips, head, [0, 0.036, 0.116]);
  // hair: crown, sides/back, quiff
  mesh(sphere(0.122, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.34), hair, head, [0, 0.106, -0.004], [0.95, 1.06, 1.03]);
  mesh(sphere(0.121, 32, 16, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.6), hair, head, [0, 0.1, -0.004], [0.95, 1.08, 1.03]);
  mesh(sphere(0.06, 20, 12), hair, head, [-0.012, 0.212, 0.045], [1.55, 0.62, 1.15], [-0.35, 0, 0.18]);
  // ears, nose
  const earGeo = sphere(0.025, 12, 10);
  mesh(earGeo, skin, head, [0.104, 0.1, -0.005], [0.45, 1, 0.8]);
  mesh(earGeo, skin, head, [-0.104, 0.1, -0.005], [0.45, 1, 0.8]);
  mesh(sphere(0.019, 12, 10), skin, head, [0, 0.078, 0.117], [0.75, 1, 1]);
  // eyes & brows
  const eyes: THREE.Object3D[] = [];
  const irises: THREE.Object3D[] = [];
  const eyeGeo = sphere(0.0155, 14, 10);
  const irisGeo = sphere(0.0085, 12, 8);
  const browGeo = g(new THREE.BoxGeometry(0.034, 0.007, 0.008));
  [1, -1].forEach((side) => {
    const eye = joint(head, [0.039 * side, 0.112, 0.097]);
    mesh(eyeGeo, eyeWhite, eye);
    const ir = mesh(irisGeo, iris, eye, [0, 0, 0.011], [1, 1, 0.5]);
    eyes.push(eye);
    irises.push(ir);
    mesh(browGeo, hair, head, [0.04 * side, 0.142, 0.106], undefined, [0, 0, -0.08 * side]);
  });
  // aviator glasses
  const glasses = joint(head, [0, 0.108, 0.121]);
  const rimGeo = g(new THREE.TorusGeometry(0.033, 0.0028, 6, 28));
  const lensGeo = g(new THREE.CircleGeometry(0.032, 24));
  [1, -1].forEach((side) => {
    mesh(rimGeo, metal, glasses, [0.042 * side, 0, 0], [1.05, 0.86, 1], [0, 0, 0.12 * side]);
    const l = mesh(lensGeo, lens, glasses, [0.042 * side, 0, -0.001], [1.05, 0.86, 1], [0, 0, 0.12 * side]);
    l.castShadow = false;
    mesh(g(new THREE.BoxGeometry(0.003, 0.003, 0.125)), metal, head, [0.091 * side, 0.118, 0.062], undefined, [0, 0.05 * side, 0]);
  });
  mesh(g(new THREE.CylinderGeometry(0.0018, 0.0018, 0.05, 6)), metal, glasses, [0, 0.026, 0], undefined, [0, 0, Math.PI / 2]);
  mesh(g(new THREE.CylinderGeometry(0.0018, 0.0018, 0.02, 6)), metal, glasses, [0, 0.008, 0], undefined, [0, 0, Math.PI / 2]);

  // ---------------------------------------------------------------- arms
  const arm = (side: 1 | -1) => {
    const shoulder = joint(chest, [0.21 * side, 0.19, 0]);
    mesh(sphere(0.066, 16, 12), shirt, shoulder, [0, -0.01, 0]);
    mesh(capsule(0.058, 0.19), shirt, shoulder, [0, -0.14, 0]);
    const elbow = joint(shoulder, [0, -0.29, 0]);
    mesh(capsule(0.05, 0.18), shirt, elbow, [0, -0.12, 0]);
    mesh(g(new THREE.CylinderGeometry(0.047, 0.045, 0.045, 16)), shirtShade, elbow, [0, -0.235, 0]);
    const wrist = joint(elbow, [0, -0.27, 0]);
    mesh(capsule(0.03, 0.045), skin, wrist, [0, -0.06, 0.004], [1.25, 1, 0.62]);
    mesh(capsule(0.011, 0.03), skin, wrist, [0.026 * -side * -1, -0.04, 0.02], undefined, [0.3, 0, 0.5 * side]);
    if (side === 1) {
      mesh(g(new THREE.TorusGeometry(0.039, 0.008, 8, 20)), metal, elbow, [0, -0.205, 0], undefined, [Math.PI / 2, 0, 0]);
      mesh(g(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 20)), watchFace, elbow, [0.045, -0.205, 0], undefined, [0, 0, Math.PI / 2]);
    } else {
      mesh(g(new THREE.TorusGeometry(0.038, 0.005, 6, 20)), band, elbow, [0, -0.215, 0], undefined, [Math.PI / 2, 0, 0]);
    }
    return { shoulder, elbow, wrist };
  };
  const LA = arm(1);
  const RA = arm(-1);

  const joints: Record<Joint, THREE.Object3D> = {
    hips,
    spine,
    chest,
    neck,
    head,
    lShoulder: LA.shoulder,
    lElbow: LA.elbow,
    lWrist: LA.wrist,
    rShoulder: RA.shoulder,
    rElbow: RA.elbow,
    rWrist: RA.wrist,
    lHip: L.hip,
    lKnee: L.knee,
    lAnkle: L.ankle,
    rHip: R.hip,
    rKnee: R.knee,
    rAnkle: R.ankle,
  };

  return {
    root,
    joints,
    eyes,
    irises,
    dispose: () => {
      geometries.forEach((x) => x.dispose());
      materials.forEach((x) => x.dispose());
    },
  };
}
