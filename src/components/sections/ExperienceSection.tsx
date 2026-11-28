import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { journey } from "@/data/portfolio";
import { setUi, useUi } from "@/store/experience";
import { useReveal } from "@/components/animation/useReveal";

export default function ExperienceSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const active = useUi((s) => s.activeMilestone);

  useEffect(() => {
    const items = ref.current?.querySelectorAll<HTMLElement>("[data-milestone]");
    if (!items) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setUi({ activeMilestone: Number((e.target as HTMLElement).dataset.milestone) });
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);

  return (
    <section id="experience" ref={ref} aria-labelledby="experience-title" className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "" : "py-24"}`}>
      <ol className="relative">
        {journey.map((exp, i) => {
          const latest = i === journey.length - 1;
          return (
            <li
              key={exp.company}
              data-milestone={i}
              className={`flex ${immersive ? "min-h-[110vh] items-end pb-[8vh] lg:min-h-[100vh] lg:items-center lg:pb-0" : "py-6"}`}
            >
              <article
                className={`glass pointer-events-auto w-full max-w-[min(600px,100%)] rounded-3xl p-6 transition-[border-color,box-shadow] duration-500 sm:p-9 ${active === i ? "accent-border" : ""}`}
                data-reveal="left"
              >
                {i === 0 && (
                  <header className="mb-8 border-b border-white/10 pb-7">
                    <p className="eyebrow mb-5 flex items-center gap-3">
                      <span className="h-px w-8 accent-bg" /> 04 — Career Journey
                    </p>
                    <h2 id="experience-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      From PHP intern to Senior Engineer.
                    </h2>
                    <p className="mt-3 text-sm text-white/55">Five roles, in the order they happened.</p>
                  </header>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="mono text-xs tracking-[0.15em] accent-text">{exp.period}</span>
                  {latest && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white">Most recent</span>}
                  <span className="mono ml-auto text-xs text-white/35">
                    {String(i + 1).padStart(2, "0")} / {String(journey.length).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{exp.role}</h3>
                <p className="mt-1.5 text-white/70">
                  <a href={exp.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-white hover:underline">
                    {exp.company}
                    <ArrowUpRight size={15} aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <span className="text-white/40"> · {exp.location}</span>
                </p>
                {exp.summary && <p className="mt-5 text-sm font-light leading-relaxed text-white/75 sm:text-base">{exp.summary}</p>}
                {exp.points.length > 0 && (
                  <ul className="mt-5 space-y-2.5">
                    {exp.points.map((p) => (
                      <li key={p} className="flex gap-3 text-sm leading-relaxed text-white/75">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full accent-bg" aria-hidden />
                        {p}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
