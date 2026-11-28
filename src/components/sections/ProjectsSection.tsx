import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Star } from "lucide-react";
import { projects, playImage } from "@/data/projects";
import { getUi, setUi, useUi } from "@/store/experience";
import { scrollToTarget } from "@/lib/scroll";
import { audio } from "@/audio/audioEngine";
import { useReveal } from "@/components/animation/useReveal";

const anchorId = (i: number) => `project-${i + 1}`;

export default function ProjectsSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const active = useUi((s) => s.activeProject);

  useEffect(() => {
    const items = ref.current?.querySelectorAll<HTMLElement>("[data-project]");
    if (!items) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const idx = Number((e.target as HTMLElement).dataset.project);
          if (idx !== getUi().activeProject) {
            setUi({ activeProject: idx });
            if (getUi().scene === 4) audio.play("open");
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((i) => io.observe(i));
    const onGoto = (e: Event) => scrollToTarget(anchorId((e as CustomEvent<number>).detail), { offset: -window.innerHeight * 0.15 });
    window.addEventListener("portfolio:goto-project", onGoto);
    return () => {
      io.disconnect();
      window.removeEventListener("portfolio:goto-project", onGoto);
    };
  }, []);

  return (
    <section id="projects" ref={ref} aria-labelledby="projects-title" className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "pt-[40vh] lg:pt-[20vh]" : "py-24"}`}>
      <header className="glass pointer-events-auto max-w-[min(600px,100%)] rounded-3xl p-6 sm:p-9" data-reveal="left">
        <p className="eyebrow mb-5 flex items-center gap-3">
          <span className="h-px w-8 accent-bg" /> 05 — Play Store Projects
        </p>
        <h2 id="projects-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {projects.length} live apps on Google Play.
        </h2>
        <p className="mt-3 text-sm text-white/55 sm:text-base">Real screenshots from each store listing. Jump straight to any app:</p>
        <nav aria-label="Jump to project" className="mt-5 flex flex-wrap gap-2">
          {projects.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                audio.play("select");
                scrollToTarget(anchorId(i), { offset: -window.innerHeight * 0.15 });
              }}
              title={p.title}
              aria-label={p.title}
              className={`h-10 w-10 overflow-hidden rounded-xl border transition-all duration-300 ${active === i ? "scale-110 border-white" : "border-white/10 opacity-70 hover:opacity-100"}`}
            >
              <img src={playImage(p.image, 96)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </nav>
      </header>

      <ol className="mt-[10vh]">
        {projects.map((p, i) => (
          <li
            key={p.id}
            id={anchorId(i)}
            data-project={i}
            className={`flex ${immersive ? "min-h-[95vh] items-end pb-[6vh] lg:min-h-[90vh] lg:items-center lg:pb-0" : "py-6"}`}
          >
            <article
              className="glass pointer-events-auto w-full max-w-[min(600px,100%)] rounded-3xl p-6 transition-[box-shadow] duration-500 sm:p-8"
              style={active === i ? { boxShadow: `0 30px 80px -30px rgba(0,0,0,.8), 0 0 0 1px ${p.accent}66` } : undefined}
              data-reveal="left"
            >
              <div className="flex items-start gap-4">
                <img src={playImage(p.image, 160)} alt={`${p.title} app icon`} loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl shadow-lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono text-xs text-white/40">
                      {String(i + 1).padStart(2, "0")} / {projects.length}
                    </span>
                    {p.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ background: `${p.accent}22`, color: p.accent }}>
                        <Star size={10} aria-hidden /> Star project
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-2xl font-bold leading-tight text-white">{p.title}</h3>
                  <p className="mt-1 text-sm text-white/55">{p.subtitle}</p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-white/80 sm:text-base">{p.description}</p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/70">
                    {t}
                  </li>
                ))}
              </ul>
              <div className={`mt-5 flex gap-2 overflow-x-auto pb-1 ${immersive ? "lg:hidden" : ""}`}>
                {p.screenshots.slice(0, 4).map((s, k) => (
                  <img key={s} src={playImage(s, 240)} alt={`${p.title} screenshot ${k + 1}`} loading="lazy" className="h-40 w-auto shrink-0 rounded-xl border border-white/10" />
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to={`/project/${p.id}`} className="btn-primary !px-5 !py-2.5 !text-xs" onClick={() => audio.play("select")}>
                  Case study
                </Link>
                <a href={p.storeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-5 !py-2.5 !text-xs" onClick={() => audio.play("click")}>
                  Google Play <ArrowUpRight size={14} aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
