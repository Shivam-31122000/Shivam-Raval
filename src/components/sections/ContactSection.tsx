import { useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Github, Linkedin, Mail, MapPin } from "lucide-react";
import { profile, socials } from "@/data/portfolio";
import { useReveal } from "@/components/animation/useReveal";
import { audio } from "@/audio/audioEngine";
import { goTo } from "@/lib/navigation";

const ICONS: Record<string, typeof Mail> = { Email: Mail, LinkedIn: Linkedin, GitHub: Github };

export default function ContactSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      audio.play("select");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id="contact" ref={ref} aria-labelledby="contact-title" className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "min-h-[170vh] pt-[48vh] lg:min-h-[180vh] lg:pt-0" : "py-24"}`}>
      <div className={`${immersive ? "lg:sticky lg:top-[max(5rem,calc(50vh-20rem))]" : ""} max-w-[min(640px,100%)]`}>
        <div className="glass pointer-events-auto rounded-3xl p-6 sm:p-10" data-reveal="left">
          <p className="eyebrow mb-5 flex items-center gap-3">
            <span className="h-px w-8 accent-bg" /> 07 — Contact
          </p>
          <h2 id="contact-title" className="text-4xl font-bold leading-[1.02] tracking-tight text-white sm:text-5xl">
            Let&apos;s build something <span className="accent-text">amazing</span> together.
          </h2>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={`mailto:${profile.email}`} className="btn-primary" onClick={() => audio.play("click")}>
              <Mail size={16} aria-hidden /> Email me
            </a>
            <button type="button" onClick={copy} className="btn-ghost" aria-live="polite">
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              {copied ? "Copied" : "Copy email"}
            </button>
          </div>
          <p className="mono mt-4 break-all text-sm text-white/60">{profile.email}</p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {socials
              .filter((s) => s.label !== "Email")
              .map((s) => {
                const Icon = ICONS[s.label] ?? ArrowUpRight;
                return (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => audio.play("click")}
                      onMouseEnter={() => audio.play("hover")}
                      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-white/30"
                    >
                      <Icon size={20} className="text-white/80" aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">{s.label}</span>
                        <span className="block truncate text-xs text-white/50">{s.handle}</span>
                      </span>
                      <ArrowUpRight size={16} className="ml-auto text-white/40 group-hover:text-white" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                );
              })}
          </ul>
          <p className="mt-6 flex items-center gap-2 text-sm text-white/55">
            <MapPin size={15} aria-hidden /> {profile.location}
          </p>
        </div>

        <footer className="pointer-events-auto mt-4 flex items-center justify-between gap-4 px-2 pb-24 text-xs text-white/45 lg:pb-4">
          <span>
            © {new Date().getFullYear()} {profile.name}. Sound and visuals generated in your browser.
          </span>
          <button type="button" onClick={() => goTo("intro")} className="inline-flex items-center gap-1.5 hover:text-white">
            <ArrowUp size={14} aria-hidden /> Back to start
          </button>
        </footer>
      </div>
      {/* Room for the finale to play out in the open. */}
      {immersive && (
        <div className="flex h-[95vh] items-end justify-center pb-28 lg:h-[45vh] lg:pb-10" aria-hidden>
          <p className="mono text-center text-[11px] uppercase tracking-[0.35em] text-[#7dffb8]/70">✦ Thanks for travelling with me ✦</p>
        </div>
      )}
    </section>
  );
}
