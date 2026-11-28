# Shivam Raval — Cinematic 3D Portfolio

Interactive portfolio for **Shivam Raval, Senior Android Developer**. A 3D guide character walks
visitors through seven connected worlds (Intro → About → Skills → Experience → Projects →
Achievements → Contact). The scroll position drives the character, the camera and an adaptive
soundtrack. All professional content is also plain, accessible HTML.

## Run

```sh
npm install
npm run dev        # http://localhost:8080/Shivam-Raval/
npm run build      # production build in dist/ (+ 404.html for deep links on GitHub Pages)
npm run preview
```

Deployment is unchanged: `.github/workflows/static.yml` builds and publishes `dist/` to GitHub Pages on every push to `main`.

## Architecture

```
src/
  data/            portfolio.ts, projects.ts — single source of truth for all content
  config/          scenes.ts (7 scenes: colours, fog, world positions), quality.ts (tiers + detection)
  store/           experience.ts — per-frame `live` values + subscribable UI state
  audio/           audioEngine.ts (buses, prefs, lifecycle), music.ts (adaptive score), sfx.ts
  components/
    three/         lazy-loaded WebGL world
      Experience.tsx       Canvas, quality, post-processing, stage culling
      CameraRig.tsx        damped cinematic camera, lens shift, portrait framing
      choreography.ts      scroll keyframes for character + camera
      character/           procedural rigged avatar, pose library, state machine
      stages/              one component per world
      env/                 ground grid, particles, portals, fog + lights
    animation/     ScrollController (Lenis + GSAP → story time), useReveal
    sections/      semantic HTML for each scene
    navigation/    TopNav, SceneRail
    audio/         AudioDock (music / effects / volume / visual quality)
    experience/    LoadingGate (the user gesture that unlocks audio)
```

**Story time.** `ScrollController` maps the scroll position to a continuous value from 0 to 7, one
unit per section, measured at the centre of the viewport. Every system reads this one value.

**Quality.** High, Balanced, Performance, and 3D off. The tier is auto-detected from the device and
can be changed in the settings menu. `prefers-reduced-motion` and missing WebGL default to the
classic (3D off) layout. The frame rate adapts the pixel ratio at runtime.

**Audio.** Everything is synthesised with the Web Audio API, so all audio is original and nothing is
downloaded. Nothing plays until the visitor picks "Enter with sound". Music and effects mute
independently, the volume persists, and the score cross-fades per scene without ever restarting.

## The character

See [docs/CHARACTER.md](docs/CHARACTER.md) for what the stand-in avatar is, which photos a realistic
avatar needs, and how to swap in a GLB model.
