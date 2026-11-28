// Procedural avatar, styled after Shivam's photo: white formal shirt, dark
// trousers, short dark hair with a side quiff, full short beard, silver
// aviator glasses and a wrist watch.
//
// It is built from sculpted primitives with a full joint hierarchy plus a
// face rig (jaw, lips, lids, brows) and five-finger hands, so every
// animation and expression is driven in code. A scanned GLB avatar can
// replace the body (see docs/CHARACTER.md and config/avatar.ts).

import * as THREE from "three";
import type { Joint } from "./poses";

export const HIP_HEIGHT = 0.98;

export interface Hand {
  /** [thumb, index, middle, ring, pinky] — each with base + mid joints. */
  fingers: { base: THREE.Object3D; mid: THREE.Object3D }[];
  side: 1 | -1;
}

export interface Face {
  jaw: THREE.Object3D;
  corners: THREE.Object3D[];
  brows: THREE.Object3D[];
  lids: THREE.Object3D[];
  lowerLids: THREE.Object3D[];
  cheeks: THREE.Object3D[];
}

export interface Amulet {
  lidTop: THREE.Object3D;
  lidBottom: THREE.Object3D;
  gem: THREE.MeshStandardMaterial;
  halo: THREE.Mesh;
}

export interface CharacterRig {
  root: THREE.Group;
  amulet: Amulet;
  joints: Record<Joint, THREE.Object3D>;
  eyes: THREE.Object3D[];
  irises: THREE.Object3D[];
  face: Face;
  hands: { l: Hand; r: Hand };
  dispose: () => void;
}

// ------------------------------------------------------------------ sculpting

const gauss = (d: number, w: number) => Math.exp(-(d * d) / (w * w));

/** Shapes a sphere into a head: tapered jaw, chin, cheekbones, brow, sockets. */
function sculptHead(geo: THREE.BufferGeometry, r: number) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ny = v.y / r;
    const nz = v.z / r;
    // width / depth proportions
    v.x *= 0.9;
    v.y *= 1.1;
    // jaw taper toward the chin
    if (ny < 0.1) {
      const k = THREE.MathUtils.smoothstep(0.1, -1, ny);
      v.x *= 1 - 0.24 * k;
      if (nz < 0) v.z *= 1 - 0.12 * k;
    }
    // chin and jaw line forward
    if (ny < -0.45 && nz > 0.2) v.z += r * 0.07 * gauss(ny + 0.78, 0.22) * gauss(v.x / r, 0.5);
    // cheekbones
    v.x += Math.sign(v.x) * r * 0.035 * gauss(ny + 0.05, 0.22) * gauss(nz - 0.55, 0.3);
    // brow ridge
    v.z += r * 0.04 * gauss(ny - 0.2, 0.1) * Math.max(0, nz) * gauss(v.x / r, 0.7);
    // eye sockets
    for (const sx of [-1, 1]) v.z -= r * 0.05 * gauss(v.x / r - sx * 0.36, 0.17) * gauss(ny - 0.08, 0.12) * Math.max(0, nz);
    // flatter back, fuller crown
    if (nz < -0.5) v.z *= 0.96;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Subtle clumping so hair and beard don't look like plastic. */
function noisify(geo: THREE.BufferGeometry, amp: number, freq = 90) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  const n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = (Math.sin(x * freq) * Math.cos(y * freq * 1.3) + Math.sin(z * freq * 0.8 + y * 40)) * 0.5 * amp;
    p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Alpha mask for a sphere shell: fully opaque below `fadeEnd`, speckled
 * stubble between `fadeStart` and `fadeEnd`, empty above (theta, 0..PI).
 */
function stubbleMask(fadeStart: number, fadeEnd: number) {
  const W = 256;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const theta = (y / H) * Math.PI; // canvas top = v 1 = theta 0
    const k = Math.min(1, Math.max(0, (theta - fadeStart) / (fadeEnd - fadeStart)));
    for (let x = 0; x < W; x++) {
      const n = Math.random();
      const a = k >= 1 ? 255 : n < k * k * 1.15 ? 255 : 0;
      const i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = a;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function lathe(points: [number, number][], segments = 32) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

// ------------------------------------------------------------------ build

export function buildCharacter(): CharacterRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const disposables: THREE.Texture[] = [];
  const g = <T extends THREE.BufferGeometry>(geo: T) => (geometries.push(geo), geo);
  const m = <T extends THREE.Material>(mat: T) => (materials.push(mat), mat);

  const skin = m(new THREE.MeshStandardMaterial({ color: "#b37a5a", roughness: 0.55 }));
  const skinDark = m(new THREE.MeshStandardMaterial({ color: "#8f5a40", roughness: 0.6 }));
  const hair = m(new THREE.MeshStandardMaterial({ color: "#16100c", roughness: 0.6 }));
  const beard = m(new THREE.MeshStandardMaterial({ color: "#241810", roughness: 0.95, side: THREE.DoubleSide }));
  const shirt = m(new THREE.MeshStandardMaterial({ color: "#f1f2f5", roughness: 0.78 }));
  const shirtShade = m(new THREE.MeshStandardMaterial({ color: "#dde1e8", roughness: 0.85 }));
  const trousers = m(new THREE.MeshStandardMaterial({ color: "#1b2130", roughness: 0.85 }));
  const shoes = m(new THREE.MeshStandardMaterial({ color: "#22160e", roughness: 0.35 }));
  const belt = m(new THREE.MeshStandardMaterial({ color: "#0f0f10", roughness: 0.45 }));
  const metal = m(new THREE.MeshStandardMaterial({ color: "#d6d9de", metalness: 1, roughness: 0.2 }));
  const lens = m(new THREE.MeshStandardMaterial({ color: "#b4c8da", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1 }));
  const eyeWhite = m(new THREE.MeshStandardMaterial({ color: "#f2ede6", roughness: 0.25 }));
  const iris = m(new THREE.MeshStandardMaterial({ color: "#3a2414", roughness: 0.3 }));
  const pupil = m(new THREE.MeshBasicMaterial({ color: "#050403" }));
  const glint = m(new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  const lips = m(new THREE.MeshStandardMaterial({ color: "#7a4536", roughness: 0.45 }));
  const mouthIn = m(new THREE.MeshBasicMaterial({ color: "#2a0f0c" }));
  const teeth = m(new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.3 }));
  const watchFace = m(new THREE.MeshStandardMaterial({ color: "#1d2b3c", roughness: 0.2, metalness: 0.4 }));
  const band = m(new THREE.MeshStandardMaterial({ color: "#0c0c0c", roughness: 0.6 }));
  const button = m(new THREE.MeshStandardMaterial({ color: "#fafafa", roughness: 0.3 }));
  const gold = m(new THREE.MeshStandardMaterial({ color: "#d6a24a", metalness: 1, roughness: 0.28 }));
  const gemMat = m(new THREE.MeshStandardMaterial({ color: "#0e5a33", emissive: "#2bff8f", emissiveIntensity: 0.15, roughness: 0.15, metalness: 0.2 }));

  type V3 = [number, number, number];
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, pos?: V3, scale?: V3, rot?: V3) => {
    const me = new THREE.Mesh(geo, mat);
    if (pos) me.position.set(...pos);
    if (scale) me.scale.set(...scale);
    if (rot) me.rotation.set(...rot);
    
    parent.add(me);
    return me;
  };
  const joint = (parent: THREE.Object3D, pos: V3) => {
    const o = new THREE.Group();
    o.position.set(...pos);
    parent.add(o);
    return o;
  };
  const capsule = (r: number, len: number, cs = 8, rs = 18) => g(new THREE.CapsuleGeometry(r, len, cs, rs));
  const sphere = (r: number, ws = 28, hs = 20, phiStart?: number, phiLength?: number, thetaStart?: number, thetaLength?: number) =>
    g(new THREE.SphereGeometry(r, ws, hs, phiStart, phiLength, thetaStart, thetaLength));

  const root = new THREE.Group();
  root.name = "character";

  // ---------------------------------------------------------------- pelvis & legs
  const hips = joint(root, [0, HIP_HEIGHT, 0]);
  mesh(g(lathe([[0.0, -0.11], [0.12, -0.1], [0.155, -0.04], [0.158, 0.04], [0.15, 0.09], [0.0, 0.09]])), trousers, hips, [0, -0.02, 0], [1.05, 1, 0.8]);
  mesh(g(new THREE.CylinderGeometry(0.153, 0.153, 0.035, 32)), belt, hips, [0, 0.075, 0], [1.05, 1, 0.8]);
  mesh(g(new THREE.BoxGeometry(0.04, 0.026, 0.01)), metal, hips, [0, 0.075, 0.124]);

  const leg = (side: 1 | -1) => {
    const hip = joint(hips, [0.09 * side, -0.05, 0]);
    mesh(g(lathe([[0.0, -0.44], [0.062, -0.43], [0.066, -0.3], [0.076, -0.12], [0.08, -0.02], [0.0, 0.02]])), trousers, hip);
    const knee = joint(hip, [0, -0.44, 0]);
    mesh(g(lathe([[0.0, -0.44], [0.05, -0.43], [0.054, -0.3], [0.062, -0.1], [0.064, 0.02], [0.0, 0.04]])), trousers, knee);
    const ankle = joint(knee, [0, -0.44, 0]);
    mesh(capsule(0.048, 0.15), shoes, ankle, [0, -0.034, 0.055], [1.05, 0.72, 1], [Math.PI / 2, 0, 0]);
    mesh(g(new THREE.BoxGeometry(0.1, 0.012, 0.25)), belt, ankle, [0, -0.064, 0.05]);
    return { hip, knee, ankle };
  };
  const L = leg(1);
  const R = leg(-1);

  // ---------------------------------------------------------------- torso
  const spine = joint(hips, [0, 0.1, 0]);
  mesh(g(lathe([[0.0, -0.02], [0.142, -0.01], [0.138, 0.08], [0.142, 0.2], [0.0, 0.21]])), shirt, spine, [0, 0, 0], [1.12, 1, 0.78]);
  const chest = joint(spine, [0, 0.2, 0]);
  mesh(
    g(lathe([[0.0, -0.02], [0.143, -0.01], [0.155, 0.08], [0.168, 0.17], [0.17, 0.22], [0.15, 0.27], [0.09, 0.3], [0.0, 0.305]], 40)),
    shirt,
    chest,
    [0, 0, 0],
    [1.22, 1, 0.74],
  );
  mesh(g(new THREE.BoxGeometry(0.02, 0.4, 0.004)), shirtShade, chest, [0, 0.0, 0.124]);
  const btnGeo = sphere(0.0048, 8, 6);
  [0.15, 0.07, -0.01, -0.09, -0.17].forEach((y) => mesh(btnGeo, button, chest, [0, y, 0.127]));
  mesh(g(new THREE.BoxGeometry(0.075, 0.085, 0.004)), shirtShade, chest, [0.08, 0.11, 0.121], undefined, [0.08, 0.18, 0]);
  // Amulet: a green gem behind two gold lids that open for the finale.
  const amuletRoot = joint(chest, [0, 0.185, 0.132]);
  mesh(g(new THREE.TorusGeometry(0.026, 0.0045, 8, 28)), gold, amuletRoot);
  mesh(g(new THREE.CylinderGeometry(0.026, 0.026, 0.005, 28)), gold, amuletRoot, [0, 0, -0.004], undefined, [Math.PI / 2, 0, 0]);
  mesh(sphere(0.0125, 18, 14), gemMat, amuletRoot, [0, 0, 0.002]);
  const lidGeoA = sphere(0.0145, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const lidTop = joint(amuletRoot, [0, 0, 0.002]);
  mesh(lidGeoA, gold, lidTop);
  const lidBottom = joint(amuletRoot, [0, 0, 0.002]);
  mesh(lidGeoA, gold, lidBottom, undefined, undefined, [Math.PI, 0, 0]);
  // Lids sit closed over the gem's front: rotate the caps forward.
  lidTop.rotation.x = 1.35;
  lidBottom.rotation.x = -1.35;
  const haloTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(120,255,180,1)");
    gr.addColorStop(0.3, "rgba(40,255,140,0.5)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    disposables.push(t);
    return t;
  })();
  const haloMat = m(new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const halo = mesh(g(new THREE.PlaneGeometry(0.5, 0.5)), haloMat, amuletRoot, [0, 0, 0.01]);

  // collar + open neck
  mesh(g(new THREE.TorusGeometry(0.066, 0.015, 8, 28)), shirt, chest, [0, 0.27, -0.005], [1.05, 1, 0.92], [Math.PI / 2 + 0.3, 0, 0]);
  mesh(g(new THREE.BoxGeometry(0.065, 0.055, 0.008)), shirt, chest, [0.038, 0.252, 0.075], undefined, [-0.45, 0.35, -0.55]);
  mesh(g(new THREE.BoxGeometry(0.065, 0.055, 0.008)), shirt, chest, [-0.038, 0.252, 0.075], undefined, [-0.45, -0.35, 0.55]);
  mesh(g(new THREE.CircleGeometry(0.03, 3)), skin, chest, [0, 0.262, 0.081], [1, 1.3, 1], [-0.35, 0, Math.PI]);

  // ---------------------------------------------------------------- head
  const neck = joint(chest, [0, 0.27, 0]);
  mesh(g(new THREE.CylinderGeometry(0.047, 0.055, 0.12, 20)), skin, neck, [0, 0.02, 0.005]);
  const head = joint(neck, [0, 0.08, 0]);
  const R0 = 0.112;
  const skull = mesh(g(sculptHead(new THREE.SphereGeometry(R0, 48, 36), R0)), skin, head, [0, 0.105, 0]);
  skull.name = "skull";

  // beard: lower shell (cheeks/sideburns) on the head, chin part on the jaw
  const beardShell = (thetaStart: number, thetaLen: number) =>
    g(noisify(sculptHead(new THREE.SphereGeometry(R0 * 1.035, 40, 24, -0.25, Math.PI + 0.5, thetaStart, thetaLen), R0 * 1.035), 0.0016, 140));
  // Cheek beard with a speckled, hair-like upper edge instead of a hard line.
  const cheekMask = stubbleMask(Math.PI * 0.55, Math.PI * 0.63);
  const beardSoft = m(new THREE.MeshStandardMaterial({ color: "#241810", roughness: 0.95, side: THREE.DoubleSide, alphaMap: cheekMask, alphaTest: 0.5 }));
  disposables.push(cheekMask);
  mesh(beardShell(Math.PI * 0.54, Math.PI * 0.2), beardSoft, head, [0, 0.105, 0.002]);
  const jaw = joint(head, [0, 0.085, -0.01]);
  const jawShell = mesh(beardShell(Math.PI * 0.72, Math.PI * 0.28), beard, jaw, [0, 0.02, 0.012]);
  jawShell.name = "beardJaw";
  // moustache
  mesh(g(noisify(new THREE.CapsuleGeometry(0.0055, 0.034, 6, 12), 0.0006, 300)), beard, head, [0, 0.06, 0.113], [1, 1, 0.7], [0, 0, Math.PI / 2]);
  // mouth: interior, teeth, lips
  mesh(g(new THREE.CircleGeometry(0.018, 20)), mouthIn, head, [0, 0.046, 0.103], [1.2, 0.55, 1]);
  mesh(g(new THREE.BoxGeometry(0.026, 0.006, 0.004)), teeth, head, [0, 0.049, 0.106]);
  mesh(capsule(0.0055, 0.028, 4, 12), lips, head, [0, 0.051, 0.111], undefined, [0, 0, Math.PI / 2]);
  mesh(capsule(0.0062, 0.026, 4, 12), lips, jaw, [0, -0.044, 0.122], undefined, [0, 0, Math.PI / 2]);
  const corners = [1, -1].map((s) => {
    // Rig point only (drives the smile) — no visible mesh.
    return joint(head, [0.017 * s, 0.048, 0.108]);
  });
  // cheeks lift with a smile
  const cheeks = [1, -1].map((s) => {
    return joint(head, [0.045 * s, 0.078, 0.092]);
  });

  // hair: crown, sides/back, quiff
  mesh(g(noisify(new THREE.SphereGeometry(R0 * 1.06, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.31), 0.0018, 110)), hair, head, [0, 0.11, -0.004], [0.93, 1.04, 1.02]);
  mesh(g(noisify(new THREE.SphereGeometry(R0 * 1.07, 48, 24, Math.PI * 0.9, Math.PI * 1.2, 0, Math.PI * 0.52), 0.0016, 120)), hair, head, [0, 0.106, -0.008], [0.94, 1.08, 1.04]);
  mesh(g(noisify(new THREE.SphereGeometry(0.05, 28, 16), 0.0015, 120)), hair, head, [-0.008, 0.212, 0.05], [1.45, 0.48, 1.1], [-0.35, 0, 0.14]);
  mesh(g(noisify(new THREE.SphereGeometry(0.032, 20, 12), 0.0012, 120)), hair, head, [0.03, 0.208, 0.062], [1.25, 0.42, 0.95], [-0.5, 0.2, -0.3]);

  // ears
  const earGeo = sphere(0.021, 16, 12);
  [1, -1].forEach((s) => {
    mesh(earGeo, skin, head, [0.096 * s, 0.1, -0.008], [0.38, 1, 0.75]);
    mesh(g(new THREE.TorusGeometry(0.012, 0.0035, 6, 14, Math.PI * 1.4)), skinDark, head, [0.099 * s, 0.101, -0.006], [0.5, 1.15, 1], [0, (Math.PI / 2) * s, 0.6]);
  });

  // nose
  mesh(capsule(0.0088, 0.028, 6, 12), skin, head, [0, 0.096, 0.112], undefined, [-0.28, 0, 0]);
  mesh(sphere(0.0125, 16, 12), skin, head, [0, 0.077, 0.122], [1, 0.85, 0.92]);
  [1, -1].forEach((s) => mesh(sphere(0.0075, 12, 10), skin, head, [0.0115 * s, 0.073, 0.115], [1, 0.8, 0.9]));

  // eyes, lids, brows
  const eyes: THREE.Object3D[] = [];
  const irises: THREE.Object3D[] = [];
  const lids: THREE.Object3D[] = [];
  const lowerLids: THREE.Object3D[] = [];
  const brows: THREE.Object3D[] = [];
  const eyeGeo = sphere(0.0128, 20, 14);
  const irisGeo = g(new THREE.CircleGeometry(0.0072, 20));
  const pupilGeo = g(new THREE.CircleGeometry(0.0034, 14));
  const lidGeo = sphere(0.0141, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const browGeo = g(noisify(new THREE.CapsuleGeometry(0.0042, 0.028, 4, 10), 0.0006, 300));
  [1, -1].forEach((side) => {
    const eye = joint(head, [0.035 * side, 0.112, 0.097]);
    mesh(eyeGeo, eyeWhite, eye);
    const ir = joint(eye, [0, 0, 0.0127]);
    mesh(irisGeo, iris, ir);
    mesh(pupilGeo, pupil, ir, [0, 0, 0.0002]);
    mesh(sphere(0.0013, 6, 4), glint, ir, [0.002, 0.0025, 0.0006]);
    eyes.push(eye);
    irises.push(ir);
    const lid = joint(eye, [0, 0, 0]);
    mesh(lidGeo, skin, lid);
    lid.rotation.x = -0.95;
    lids.push(lid);
    const lower = joint(eye, [0, 0, 0]);
    mesh(lidGeo, skin, lower, undefined, [1, 1, 1], [Math.PI, 0, 0]);
    lower.rotation.x = 1.1;
    lowerLids.push(lower);
    const brow = joint(head, [0.038 * side, 0.141, 0.11]);
    mesh(browGeo, hair, brow, undefined, undefined, [0, 0, Math.PI / 2 - 0.12 * side]);
    brows.push(brow);
  });

  // aviator glasses
  const glasses = joint(head, [0, 0.11, 0.124]);
  const rimGeo = g(new THREE.TorusGeometry(0.032, 0.0026, 6, 32));
  const lensGeo = g(new THREE.CircleGeometry(0.031, 28));
  [1, -1].forEach((side) => {
    mesh(rimGeo, metal, glasses, [0.041 * side, 0, 0], [1.06, 0.86, 1], [0, 0, 0.12 * side]);
    const l = mesh(lensGeo, lens, glasses, [0.041 * side, 0, -0.001], [1.06, 0.86, 1], [0, 0, 0.12 * side]);
    l.castShadow = false;
    mesh(g(new THREE.BoxGeometry(0.0028, 0.0028, 0.13)), metal, head, [0.089 * side, 0.12, 0.063], undefined, [0, 0.06 * side, 0]);
  });
  mesh(g(new THREE.CylinderGeometry(0.0017, 0.0017, 0.05, 6)), metal, glasses, [0, 0.025, 0], undefined, [0, 0, Math.PI / 2]);
  mesh(g(new THREE.CylinderGeometry(0.0017, 0.0017, 0.018, 6)), metal, glasses, [0, 0.007, 0.002], undefined, [0, 0, Math.PI / 2]);

  // ---------------------------------------------------------------- arms & hands
  const fingerSeg = capsule(0.0078, 0.024, 4, 10);
  const fingerTip = capsule(0.0072, 0.018, 4, 10);
  const makeHand = (wrist: THREE.Object3D, side: 1 | -1): Hand => {
    // palm faces the body (−x for the left hand, +x for the right)
    mesh(g(new THREE.CapsuleGeometry(0.03, 0.04, 6, 14)), skin, wrist, [0, -0.045, 0], [0.62, 1, 1.32]);
    const fingers: Hand["fingers"] = [];
    // thumb
    const tb = joint(wrist, [-0.012 * side, -0.03, 0.03]);
    tb.rotation.set(0.4, 0, -0.5 * side);
    mesh(fingerSeg, skin, tb, [0, -0.016, 0], [1.15, 1, 1.15]);
    const tm = joint(tb, [0, -0.032, 0]);
    mesh(fingerTip, skin, tm, [0, -0.012, 0], [1.1, 1, 1.1]);
    fingers.push({ base: tb, mid: tm });
    [0.024, 0.008, -0.008, -0.023].forEach((z, i) => {
      const len = [1, 1.08, 1, 0.82][i];
      const b = joint(wrist, [0, -0.083, z]);
      mesh(fingerSeg, skin, b, [0, -0.018 * len, 0], [1, len, 1]);
      const mid = joint(b, [0, -0.036 * len, 0]);
      mesh(fingerTip, skin, mid, [0, -0.013 * len, 0], [1, len, 1]);
      fingers.push({ base: b, mid });
    });
    // Two gold rings on the left hand (index + middle) for spell-casting.
    if (side === 1) {
      [1, 2].forEach((fi) => {
        const ring = mesh(g(new THREE.TorusGeometry(0.0092, 0.0022, 6, 18)), gold, fingers[fi].base, [0, -0.01, 0], undefined, [Math.PI / 2, 0, 0]);
        ring.name = "ring";
      });
    }
    return { fingers, side };
  };

  const arm = (side: 1 | -1) => {
    const shoulder = joint(chest, [0.205 * side, 0.215, 0]);
    mesh(sphere(0.064, 18, 14), shirt, shoulder, [0, -0.012, 0]);
    mesh(g(lathe([[0.0, -0.3], [0.05, -0.29], [0.054, -0.2], [0.06, -0.06], [0.062, 0.0], [0.0, 0.02]])), shirt, shoulder);
    const elbow = joint(shoulder, [0, -0.29, 0]);
    mesh(g(lathe([[0.0, -0.25], [0.043, -0.245], [0.044, -0.16], [0.05, -0.04], [0.052, 0.0], [0.0, 0.02]])), shirt, elbow);
    mesh(g(new THREE.CylinderGeometry(0.046, 0.044, 0.045, 18)), shirtShade, elbow, [0, -0.235, 0]);
    const wrist = joint(elbow, [0, -0.272, 0]);
    mesh(g(new THREE.CylinderGeometry(0.026, 0.03, 0.03, 14)), skin, wrist, [0, -0.002, 0], [0.8, 1, 1.1]);
    const hand = makeHand(wrist, side);
    if (side === 1) {
      mesh(g(new THREE.TorusGeometry(0.038, 0.008, 8, 22)), metal, elbow, [0, -0.205, 0], undefined, [Math.PI / 2, 0, 0]);
      mesh(g(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 22)), watchFace, elbow, [0.044, -0.205, 0], undefined, [0, 0, Math.PI / 2]);
    } else {
      mesh(g(new THREE.TorusGeometry(0.037, 0.005, 6, 22)), band, elbow, [0, -0.215, 0], undefined, [Math.PI / 2, 0, 0]);
    }
    return { shoulder, elbow, wrist, hand };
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
    amulet: { lidTop, lidBottom, gem: gemMat, halo },
    joints,
    eyes,
    irises,
    face: { jaw, corners, brows, lids, lowerLids, cheeks },
    hands: { l: LA.hand, r: RA.hand },
    dispose: () => {
      geometries.forEach((x) => x.dispose());
      materials.forEach((x) => x.dispose());
      disposables.forEach((x) => x.dispose());
    },
  };
}
