# The 3D guide character

## What ships today

`src/components/three/character/` contains a **procedural stand-in avatar**. It is built from
primitives in code and styled after the profile photo: white formal shirt, dark trousers, short
dark hair with a side quiff, full short beard, silver aviator glasses, and a watch.
It is stylised, not a photoreal likeness, and is presented as such.

| File | Role |
| --- | --- |
| `buildCharacter.ts` | Mesh + joint hierarchy (hips → spine → chest → neck → head, shoulders → elbows → wrists, hips → knees → ankles). |
| `poses.ts` | Animation library as pure functions: idle (breathing, look-around), walk, run, fly, float, crouch (take-off / landing), wave, goodbye, point, welcome, present, holo-interact, typing, seated typing, celebrate, poke reaction. Blinking and cursor-tracking head/eyes live in the controller. |
| `Character.tsx` | State machine + blender. It reads the scroll choreography, damps position and facing (no teleports), picks locomotion from real speed (idle → walk → run, float ↔ fly when airborne, landing crouch on touchdown), turns in place with steps, and cross-fades gestures. |
| `../choreography.ts` | Keyframes that place the character and camera for every scene. Edit these to change the story. |

## Why it isn't a photoreal scan yet

The only photo in the repository is a front-facing, waist-up shot with crossed arms and glasses.
That's enough for a reference likeness, but not for an accurate photoreal 3D head and body: there's
no side profile, no full-body view, and the glasses and crossed arms hide key shapes.

### Photos needed for a realistic avatar

Use even, diffuse light (overcast daylight or a softbox), a plain background, and a neutral expression.

1. **Face, front**: eyes level with the camera, glasses **off**, hair visible.
2. **Face, left and right profile**: 90° side views, glasses off.
3. **Face, 3/4 left and 3/4 right** (45°).
4. **Full body, front, A-pose**: arms about 45° away from the body, feet shoulder-width apart, in the outfit the avatar should wear.
5. **Full body, side and back** in the same A-pose.
6. Optional: one photo **with the aviator glasses on** so they can be modelled to match.

### Suggested pipeline

1. Generate a head/body from the references with an image-to-3D or avatar tool (for example Avaturn, Ready Player Me-style generators, or a photogrammetry app). Pick a tool whose licence allows commercial web use.
2. Refine in Blender: likeness, hair cards, beard, glasses, clothing, and a total of about 30k triangles.
3. Rig with a standard humanoid skeleton (Mixamo naming works well).
4. Add animation clips named `idle`, `walk`, `run`, `fly`, `float`, `wave`, `point`, `welcome`, `present`, `holo`, `type`, `sit_type`, `celebrate`, `goodbye`, `land`.
5. Export a **GLB** with Draco geometry compression, and use KTX2 textures if they're large. Aim for under 6 MB.

### Swapping it in (already wired)

1. Put the file at `public/models/avatar.glb`.
2. In `src/config/avatar.ts`, set `AVATAR_MODEL = "models/avatar.glb"`.
3. That's it. `AvatarModel.tsx` scales the model to 1.8 m and follows the procedural character's
   decisions: position, facing, walk/run/fly, and gestures, cross-fading animation clips matched by
   name (see `CLIP_ALIASES`). If the model has the usual morph targets (`jawOpen`/`mouthOpen`,
   `mouthSmile`, `eyeBlink*`, `browInnerUp`), it also lip-syncs, smiles, blinks and raises its
   brows. If the file fails to load, the procedural character is shown instead.

## Interactions

- **Arrival:** after walking in, the character stands in a "Follow me — let's go!" stance (text only, no voice).
- **First tap or click:** he introduces himself with a hand on his chest, and a card shows the profile photo with "Hi! I'm Shivam Raval — Sr. Android Developer."
- **Every tap:** the screen cracks like glass at the tap point (with flying shards), the page shakes, and a glass-smash sound plays.
- **More taps:** a high five with a clap sound and sparks.
- **Gateways:** as he approaches each world, he conjures a spinning spark-ring gateway (left hand raised with two gold rings, right hand circling). It opens, he steps through, and it closes behind him.
- **Finale:** he waves goodbye, then floats with arms spread. The green gem amulet on his chest opens and glows, a mandala of glowing ghost arms turns around him, and the screen fills with green energy rings.
- **Drag** (or swipe sideways on touch) to look around. The view resists at the edges and springs back after a moment.
- **Pinch** (or Ctrl/⌘ + scroll, or a trackpad pinch) to zoom.
- **Scroll** to travel through the story. Scrolling on the entry screen skips straight in.
