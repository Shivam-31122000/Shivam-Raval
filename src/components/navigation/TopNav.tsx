import { useState } from "react";
import { Menu, X } from "lucide-react";
import { SCENES } from "@/config/scenes";
import { useUi } from "@/store/experience";
import { goTo } from "@/lib/navigation";
import { audio } from "@/audio/audioEngine";
import { profile } from "@/data/portfolio";

const LINKS = SCENES.filter((s) => s.id !== "intro");

export default function TopNav() {
  const scene = useUi((s) => s.scene);
  const [open, setOpen] = useState(false);

  const nav = (id: string) => {
    setOpen(false);
    goTo(id);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="flex items-center justify-between px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => nav("intro")}
          onMouseEnter={() => audio.play("hover")}
          className="pointer-events-auto flex items-center gap-3 rounded-full"
          aria-label={`${profile.name} — back to start`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-sm font-bold text-white backdrop-blur">
            SR
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-semibold text-white">{profile.name}</span>
            <span className="mono block text-[10px] uppercase tracking-[0.25em] text-white/50">{profile.shortTitle}</span>
          </span>
        </button>

        <nav aria-label="Sections" className="pointer-events-auto hidden items-center gap-1 rounded-full border border-white/10 bg-black/35 p-1 backdrop-blur-md lg:flex">
          {LINKS.map((s) => {
            const i = SCENES.indexOf(s);
            const active = scene === i;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => nav(s.id)}
                onMouseEnter={() => audio.play("hover")}
                aria-current={active ? "true" : undefined}
                className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors duration-300 ${
                  active ? "bg-white text-black" : "text-white/70 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => {
            audio.play(open ? "close" : "open");
            setOpen(!open);
          }}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Sections" className="pointer-events-auto mx-4 rounded-3xl glass p-3 lg:hidden">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => nav(s.id)}
              className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-base ${scene === i ? "bg-white/10 text-white" : "text-white/75"}`}
            >
              <span>{s.label}</span>
              <span className="mono text-xs text-white/40">0{i + 1}</span>
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
