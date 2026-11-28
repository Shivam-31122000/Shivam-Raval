import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { skillGroups } from "@/data/portfolio";
import { setUi, useUi } from "@/store/experience";
import { audio } from "@/audio/audioEngine";
import { useReveal } from "@/components/animation/useReveal";

export default function SkillsSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const selected = useUi((s) => s.selectedSkill);
  const group = skillGroups.find((g) => g.skills.some((s) => s.name === selected));
  const skill = group?.skills.find((s) => s.name === selected);

  return (
    <section
      id="skills"
      ref={ref}
      aria-labelledby="skills-title"
      className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "min-h-[200vh] pt-[50vh] lg:min-h-[260vh] lg:pt-0" : "py-24"}`}
    >
      <div className={`${immersive ? "lg:sticky lg:top-[max(5rem,calc(50vh-21rem))]" : ""} max-w-[min(620px,100%)]`}>
        <div className="glass pointer-events-auto rounded-3xl p-6 sm:p-8" data-reveal="left">
          <p className="eyebrow mb-5 flex items-center gap-3">
            <span className="h-px w-8 accent-bg" /> 03 — Technical Arsenal
          </p>
          <h2 id="skills-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Technology universe
          </h2>
          <p className="mt-3 text-sm text-white/55 sm:text-base">
            Select any technology{immersive ? " — here or in the orbit" : ""} to see where it shows up in my work.
          </p>

          <div className="mt-6 space-y-4">
            {skillGroups.map((g) => (
              <div key={g.id}>
                <h3 className="mb-2 flex items-baseline gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-white/85">
                  <span className="mono text-xs" style={{ color: g.color }}>
                    {g.num}
                  </span>
                  {g.title}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {g.skills.map((s) => {
                    const on = s.name === selected;
                    return (
                      <li key={s.name}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            audio.play("holo");
                            setUi({ selectedSkill: on ? null : s.name });
                          }}
                          onMouseEnter={() => audio.play("hover")}
                          className="chip !px-3 !py-1 text-[13px] text-white/85 hover:text-white"
                          style={on ? { borderColor: g.color, background: `${g.color}22`, color: "#fff", boxShadow: `0 0 24px -6px ${g.color}` } : undefined}
                        >
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: g.color }} aria-hidden />
                          {s.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-5 min-h-[104px]" aria-live="polite">
            <AnimatePresence mode="wait">
              {skill && group ? (
                <motion.div
                  key={skill.name}
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                  transition={{ duration: 0.35 }}
                  className="rounded-2xl border p-4"
                  style={{ borderColor: `${group.color}66`, background: `linear-gradient(135deg, ${group.color}14, transparent)` }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-xl font-semibold text-white">{skill.name}</h4>
                    <span className="mono text-[10px] uppercase tracking-[0.2em]" style={{ color: group.color }}>
                      {group.title}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-white/55">{skill.what}</p>
                  <p className="mt-2 text-sm text-white/90">{skill.usage}</p>
                </motion.div>
              ) : (
                <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-white/45">
                  No technology selected yet.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
