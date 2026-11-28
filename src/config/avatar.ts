// Realistic avatar (optional).
//
// Set `AVATAR_MODEL` to a GLB inside `public/` (for example "models/avatar.glb")
// to replace the procedural character with a scanned / generated likeness.
// The procedural character keeps running invisibly as the "brain": it decides
// where to walk, which way to face and which gesture to play, and the model
// follows. See docs/CHARACTER.md for producing the file.

export const AVATAR_MODEL: string | null = null;

/** Height the model is scaled to, in metres (the world is built for ~1.8 m). */
export const AVATAR_HEIGHT = 1.8;

/**
 * Animation clips are matched by name (case-insensitive substring), so most
 * Mixamo / Avaturn exports work without renaming. First match wins.
 */
export const CLIP_ALIASES: Record<string, string[]> = {
  idle: ["idle", "breath", "stand"],
  walk: ["walk"],
  run: ["run", "jog", "sprint"],
  fly: ["fly", "flying", "superhero"],
  float: ["float", "hover", "swim", "idle"],
  wave: ["wave", "waving", "hello", "greet"],
  goodbye: ["wave", "bye", "waving"],
  highFive: ["high five", "highfive", "high_five", "clap", "wave"],
  chest: ["talk", "explain", "idle"],
  talk: ["talk", "explain", "speak", "convers"],
  beckon: ["beckon", "come", "gesture", "wave"],
  welcome: ["welcome", "greet", "open"],
  point: ["point"],
  present: ["present", "explain", "talk"],
  holo: ["typing", "interact", "touch", "talk"],
  type: ["typing", "type"],
  sitType: ["sit", "typing"],
  celebrate: ["celebrat", "victory", "cheer", "dance", "jump"],
  land: ["land", "jump"],
};
