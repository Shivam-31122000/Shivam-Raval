import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Award, Star, StarHalf } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { certificates, milestones, reviews, stats } from "@/data/portfolio";
import { useReveal } from "@/components/animation/useReveal";
import { audio } from "@/audio/audioEngine";

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / 1800);
        setN(Math.round(value * (1 - Math.pow(1 - k, 4))));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return (
    <span ref={ref} aria-label={`${value.toLocaleString("en-US")}${suffix}`}>
      {n.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

function Rating({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const half = rating % 1 !== 0;
  return (
    <div className="mb-4 flex gap-1" aria-label={`${rating} out of 5`}>
      {Array.from({ length: full }, (_, i) => (
        <Star key={i} className="h-4 w-4 fill-yellow-500 text-yellow-500" aria-hidden />
      ))}
      {half && <StarHalf className="h-4 w-4 fill-yellow-500 text-yellow-500" aria-hidden />}
      {Array.from({ length: 5 - Math.ceil(rating) }, (_, i) => (
        <Star key={`e${i}`} className="h-4 w-4 text-yellow-500/30" aria-hidden />
      ))}
    </div>
  );
}

export default function AchievementsSection({ immersive }: { immersive: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  return (
    <section id="achievements" ref={ref} aria-labelledby="achievements-title" className={`relative px-4 sm:px-10 lg:pl-[7vw] ${immersive ? "pb-[30vh] pt-[45vh] lg:pt-[25vh]" : "py-24"}`}>
      <div className="max-w-[min(640px,100%)] space-y-5">
        <div className="glass pointer-events-auto rounded-3xl p-6 sm:p-9" data-reveal="left">
          <p className="eyebrow mb-5 flex items-center gap-3">
            <span className="h-px w-8 accent-bg" /> 06 — Milestones
          </p>
          <h2 id="achievements-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Proof in numbers.
          </h2>
          <dl className="mt-8 grid grid-cols-2 gap-3">
            {milestones.map((m) => (
              <div key={m.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                <dd className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  <Counter value={m.value} suffix={m.suffix} />
                </dd>
                <dt className="mt-2 text-sm font-medium text-white/85">{m.label}</dt>
                <p className="mt-1 text-xs text-white/45">{m.note}</p>
              </div>
            ))}
          </dl>
        </div>

        <div className="glass pointer-events-auto rounded-3xl p-6 sm:p-9" data-reveal="left">
          <h3 className="flex items-center gap-3 text-xl font-semibold text-white">
            <Award size={20} className="accent-text" aria-hidden /> Professional certifications
          </h3>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {certificates.map((c) => (
              <li key={c.id}>
                <a
                  href={c.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => audio.play("select")}
                  onMouseEnter={() => audio.play("hover")}
                  className="group flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-white/30"
                >
                  <span className="flex items-center justify-between">
                    <span className="mono text-xs text-white/40">{c.id}</span>
                    <ArrowUpRight size={15} className="text-white/40 transition-colors group-hover:text-white" aria-hidden />
                  </span>
                  <span className="mt-2 text-sm font-semibold leading-snug text-white">{c.title}</span>
                  {c.issuer && <span className="mt-1 text-xs text-white/50">{c.issuer}</span>}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <ul className="pointer-events-auto grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Career stats">
          {stats.map((s) => (
            <li key={s.label} className="glass rounded-2xl p-4" data-reveal="up">
              <span className="block text-xl font-bold text-white">{s.value}</span>
              <span className="mt-1 block text-[11px] leading-tight text-white/50">{s.label}</span>
            </li>
          ))}
        </ul>

        <div className="glass pointer-events-auto rounded-3xl p-6 sm:p-9" data-reveal="left">
          <h3 className="text-xl font-semibold text-white">Client reviews</h3>
          <Carousel opts={{ align: "start", loop: true }} className="mt-6">
            <CarouselContent>
              {reviews.map((r) => (
                <CarouselItem key={r.name}>
                  <figure className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <Rating rating={r.rating} />
                    <blockquote className="text-sm italic leading-relaxed text-white/75">“{r.content}”</blockquote>
                    <figcaption className="mt-4">
                      <span className="block font-semibold text-white">{r.name}</span>
                      <span className="block text-xs text-white/50">{r.role}</span>
                    </figcaption>
                  </figure>
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="mt-4 flex justify-end gap-2">
              <CarouselPrevious className="static translate-y-0 border-white/15 bg-white/5 text-white hover:bg-white/10" />
              <CarouselNext className="static translate-y-0 border-white/15 bg-white/5 text-white hover:bg-white/10" />
            </div>
          </Carousel>
        </div>
      </div>
    </section>
  );
}
