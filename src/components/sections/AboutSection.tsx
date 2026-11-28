import { useRef } from "react";
import { profile, stats } from "@/data/portfolio";
import { projects } from "@/data/projects";
import { useReveal } from "@/components/animation/useReveal";
import profilePhoto from "@/assets/profile-photo-720.jpg";

function Highlighted({ text, phrases }: { text: string; phrases: string[] }) {
  const parts: (string | JSX.Element)[] = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    let best = -1;
    let phrase = "";
    for (const p of phrases) {
      const i = rest.indexOf(p);
      if (i !== -1 && (best === -1 || i < best)) {
        best = i;
        phrase = p;
      }
    }
    if (best === -1) {
      parts.push(rest);
      break;
    }
    if (best > 0) parts.push(rest.slice(0, best));
    parts.push(
      <strong key={key++} className="font-medium text-white">
        {phrase}
      </strong>,
    );
    rest = rest.slice(best + phrase.length);
  }
  return <>{parts}</>;
}

export default function AboutSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const years = stats.find((s) => s.label === "Years Experience")?.value;
  const facts = [
    { k: "Role", v: profile.shortTitle },
    { k: "Based in", v: profile.location },
    { k: "Experience", v: `${years} years` },
    { k: "Live apps", v: `${projects.length} on Google Play` },
  ];

  return (
    <section
      id="about"
      ref={ref}
      aria-labelledby="about-title"
      className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "min-h-[190vh] pt-[52vh] lg:min-h-[240vh] lg:pt-0" : "py-24"}`}
    >
      <div className={`${immersive ? "lg:sticky lg:top-[max(5.5rem,calc(50vh-22rem))]" : ""} max-w-[min(600px,100%)]`}>
        <article className="glass pointer-events-auto rounded-3xl p-6 sm:p-8" data-reveal="left">
          <p className="eyebrow mb-5 flex items-center gap-3">
            <span className="h-px w-8 accent-bg" /> 02 — About
          </p>
          <div className="flex items-start gap-5">
            <img
              src={profilePhoto}
              alt={`${profile.name}`}
              loading="lazy"
              className="h-20 w-20 shrink-0 rounded-2xl object-cover object-top grayscale transition duration-700 hover:grayscale-0 sm:h-24 sm:w-24"
            />
            <h2 id="about-title" className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              The developer behind the apps.
            </h2>
          </div>
          <p className="mt-5 text-base font-light leading-relaxed text-white/70">
            <Highlighted text={profile.intro} phrases={profile.introHighlights} />
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3">
            {facts.map((f) => (
              <div key={f.k} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="mono text-[10px] uppercase tracking-[0.25em] text-white/45">{f.k}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-white sm:text-base">{f.v}</dd>
              </div>
            ))}
          </dl>
        </article>

      </div>
    </section>
  );
}
