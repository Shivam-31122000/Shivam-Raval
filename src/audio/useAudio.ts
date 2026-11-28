import { useCallback, useSyncExternalStore } from "react";
import { audio, type SfxName } from "./audioEngine";

export function useAudioPrefs() {
  return useSyncExternalStore(audio.subscribe, audio.getPrefs, audio.getPrefs);
}

/** Props that give any interactive element a hover tick and a click sound. */
export function useSoundProps(click: SfxName = "click", hover = true) {
  const onClickSound = useCallback(() => audio.play(click), [click]);
  const onHoverSound = useCallback(() => {
    if (hover && window.matchMedia("(hover: hover)").matches) audio.play("hover");
  }, [hover]);
  return { onClickSound, onHoverSound };
}

export { audio };
