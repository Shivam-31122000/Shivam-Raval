import { scrollToTarget } from "./scroll";
import { audio } from "@/audio/audioEngine";

/** Navigate to a scene section with a click sound. */
export function goTo(id: string) {
  audio.play("click");
  scrollToTarget(id, { offset: id === "intro" ? 0 : 2 });
}
