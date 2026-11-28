import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

/** Bloom + vignette — only loaded for the High quality tier. */
export default function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.2} />
      <Vignette eskil={false} offset={0.22} darkness={0.75} />
    </EffectComposer>
  );
}
