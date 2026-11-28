import { SCENES } from "@/config/scenes";
import { useUi } from "@/store/experience";
import { goTo } from "@/lib/navigation";

/** Vertical chapter indicator on the right edge (desktop). */
export default function SceneRail() {
  const scene = useUi((s) => s.scene);
  return (
    <nav aria-label="Chapters" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-4 md:flex">
      {SCENES.map((s, i) => {
        const active = i === scene;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(s.id)}
            className="group flex items-center gap-3"
            aria-label={`Go to ${s.label}`}
            aria-current={active ? "step" : undefined}
          >
            <span
              className={`mono text-[10px] uppercase tracking-[0.25em] transition-all duration-300 ${
                active ? "text-white opacity-100" : "translate-x-2 text-white/60 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              }`}
            >
              {s.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-500 ${active ? "h-8 w-1.5 accent-bg" : "h-1.5 w-1.5 bg-white/35 group-hover:bg-white"}`}
            />
          </button>
        );
      })}
    </nav>
  );
}
