import * as THREE from "three";

const loader = new THREE.TextureLoader();
loader.setCrossOrigin("anonymous");
const cache = new Map<string, Promise<THREE.Texture>>();

/** Cached, CORS-enabled texture loading that never throws into render. */
export function loadTexture(url: string): Promise<THREE.Texture> {
  let p = cache.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      loader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        (err) => {
          cache.delete(url);
          reject(err);
        },
      );
    });
    cache.set(url, p);
  }
  return p;
}

/** Make a texture behave like CSS `object-fit: cover` on a plane of the given aspect. */
export function coverTexture(tex: THREE.Texture, planeAspect: number) {
  const img = tex.image as { width: number; height: number } | undefined;
  if (!img?.width) return;
  const imgAspect = img.width / img.height;
  tex.matrixAutoUpdate = true;
  if (imgAspect > planeAspect) {
    tex.repeat.set(planeAspect / imgAspect, 1);
    tex.offset.set((1 - tex.repeat.x) / 2, 0);
  } else {
    tex.repeat.set(1, imgAspect / planeAspect);
    tex.offset.set(0, (1 - tex.repeat.y) / 2);
  }
  tex.needsUpdate = true;
}

let roundedMask: THREE.CanvasTexture | null = null;
/** Alpha mask for app-icon style rounded squares. */
export function getRoundedMask() {
  if (roundedMask) return roundedMask;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  const r = 30;
  ctx.moveTo(r, 0);
  ctx.arcTo(128, 0, 128, 128, r);
  ctx.arcTo(128, 128, 0, 128, r);
  ctx.arcTo(0, 128, 0, 0, r);
  ctx.arcTo(0, 0, 128, 0, r);
  ctx.fill();
  roundedMask = new THREE.CanvasTexture(c);
  return roundedMask;
}
