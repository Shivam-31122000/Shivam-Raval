import { useEffect, useRef } from "react";

const CURSOR_TEXT = "SHIVAM RAVAL • SR. ANDROID DEVELOPER • ";
const INTERACTIVE = "a, button, [role='button'], [role='radio'], input, label, summary";

/** Signature rotating-text cursor; grows over anything clickable, including 3D objects. */
const CustomCursor = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const mouse = { x: -100, y: -100 };
    const circle = { x: -100, y: -100 };

    if (textRef.current) {
      textRef.current.innerHTML = "";
      CURSOR_TEXT.split("").forEach((char, i) => {
        const span = document.createElement("span");
        span.innerText = char;
        span.style.transform = `rotate(${(i * 360) / CURSOR_TEXT.length}deg)`;
        textRef.current!.appendChild(span);
      });
    }

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      const t = e.target as Element | null;
      const active = !!t?.closest?.(INTERACTIVE) || document.body.style.cursor === "pointer";
      document.documentElement.classList.toggle("cursor-active", active);
    };

    let raf = 0;
    const animate = () => {
      circle.x += (mouse.x - circle.x) * 0.15;
      circle.y += (mouse.y - circle.y) * 0.15;
      if (dotRef.current) dotRef.current.style.transform = `translate(${mouse.x}px, ${mouse.y}px) translate(-50%, -50%)`;
      if (circleRef.current) circleRef.current.style.transform = `translate(${circle.x}px, ${circle.y}px) translate(-50%, -50%)`;
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("cursor-active");
    };
  }, []);

  return (
    <div aria-hidden>
      <div ref={dotRef} className="cursor-dot" />
      <div ref={circleRef} className="cursor-circle">
        <div ref={textRef} className="circular-text" />
      </div>
    </div>
  );
};

export default CustomCursor;
