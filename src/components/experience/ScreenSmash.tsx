import { useEffect, useState } from "react";
import { getUi } from "@/store/experience";

// Cracked-glass impact where the visitor taps the character, plus a screen
// shake. Purely decorative: pointer-events none, removed after ~1.4 s.

interface Smash {
  id: number;
  x: number;
  y: number;
  cracks: string[];
  rings: string[];
  shards: { pts: string; dx: number; dy: number; rot: number }[];
}

let nextId = 1;

function jaggedLine(x: number, y: number, angle: number, length: number) {
  let px = x;
  let py = y;
  const pts = [`M${px.toFixed(1)},${py.toFixed(1)}`];
  const steps = 5 + Math.floor(Math.random() * 4);
  for (let i = 0; i < steps; i++) {
    const a = angle + (Math.random() - 0.5) * 0.5;
    const seg = (length / steps) * (0.6 + Math.random() * 0.8);
    px += Math.cos(a) * seg;
    py += Math.sin(a) * seg;
    pts.push(`L${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(" ");
}

function makeSmash(x: number, y: number): Smash {
  const n = 13 + Math.floor(Math.random() * 5);
  const reach = Math.max(window.innerWidth, window.innerHeight) * 0.45;
  const angles = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35);
  const cracks = angles.map((a) => jaggedLine(x, y, a, reach * (0.55 + Math.random() * 0.6)));
  const rings = [0.12, 0.25, 0.42].map((r) => {
    const rr = reach * r;
    return (
      angles
        .map((a, i) => {
          const j = rr * (0.85 + Math.random() * 0.3);
          return `${i === 0 ? "M" : "L"}${(x + Math.cos(a) * j).toFixed(1)},${(y + Math.sin(a) * j).toFixed(1)}`;
        })
        .join(" ") + " Z"
    );
  });
  const shards = Array.from({ length: 12 }, () => {
    const a = Math.random() * Math.PI * 2;
    const r = 6 + Math.random() * 22;
    const s = 6 + Math.random() * 14;
    const cx = x + Math.cos(a) * r;
    const cy = y + Math.sin(a) * r;
    const pts = [0, 1, 2]
      .map((k) => {
        const b = a + (k * Math.PI * 2) / 3 + Math.random() * 0.8;
        return `${(cx + Math.cos(b) * s).toFixed(1)},${(cy + Math.sin(b) * s).toFixed(1)}`;
      })
      .join(" ");
    return { pts, dx: Math.cos(a) * (60 + Math.random() * 120), dy: Math.sin(a) * 60 + 160 + Math.random() * 160, rot: (Math.random() - 0.5) * 540 };
  });
  return { id: nextId++, x, y, cracks, rings, shards };
}

/** Trigger from anywhere: smash at screen point (x, y). */
export function smashScreen(x: number, y: number) {
  window.dispatchEvent(new CustomEvent("portfolio:smash", { detail: { x, y } }));
}

export default function ScreenSmash() {
  const [smashes, setSmashes] = useState<Smash[]>([]);

  useEffect(() => {
    const onSmash = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      const reduced = getUi().reducedMotion;
      const s = makeSmash(x, y);
      setSmashes((list) => [...list.slice(-2), s]);
      window.setTimeout(() => setSmashes((list) => list.filter((i) => i.id !== s.id)), 1500);
      if (!reduced) {
        const root = document.getElementById("root");
        root?.classList.remove("screen-shake");
        void root?.offsetWidth;
        root?.classList.add("screen-shake");
        window.setTimeout(() => root?.classList.remove("screen-shake"), 520);
      }
    };
    window.addEventListener("portfolio:smash", onSmash);
    return () => window.removeEventListener("portfolio:smash", onSmash);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
      {smashes.map((s) => (
        <svg key={s.id} className="smash absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id={`flash-${s.id}`} cx={s.x} cy={s.y} r="180" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="smash-flash" cx={s.x} cy={s.y} r="180" fill={`url(#flash-${s.id})`} />
          <g className="smash-cracks" style={{ transformOrigin: `${s.x}px ${s.y}px` }} fill="none" stroke="rgba(255,255,255,0.85)" strokeLinecap="round" strokeLinejoin="round">
            {s.cracks.map((d, i) => (
              <path key={i} d={d} strokeWidth={1.6} />
            ))}
            {s.rings.map((d, i) => (
              <path key={`r${i}`} d={d} strokeWidth={0.9} opacity={0.7} />
            ))}
          </g>
          {s.shards.map((sh, i) => (
            <polygon
              key={i}
              className="smash-shard"
              points={sh.pts}
              fill="rgba(220,240,255,0.55)"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth={0.6}
              style={{ "--dx": `${sh.dx}px`, "--dy": `${sh.dy}px`, "--rot": `${sh.rot}deg`, transformOrigin: `${s.x}px ${s.y}px` } as React.CSSProperties}
            />
          ))}
        </svg>
      ))}
    </div>
  );
}
