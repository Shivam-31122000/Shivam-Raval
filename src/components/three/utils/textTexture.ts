import * as THREE from "three";

// Canvas-drawn label textures. They use the page's own web fonts, so no font
// files need to be shipped for 3D text.

export interface TextLine {
  text: string;
  size: number;
  weight?: number;
  color?: string;
  font?: "sans" | "mono";
  letterSpacing?: number;
  gap?: number;
}

export interface LabelOptions {
  width: number;
  height: number;
  lines: TextLine[];
  align?: "left" | "center";
  padding?: number;
  background?: string;
  border?: string;
  radius?: number;
  glow?: string;
  /** Vertical centring of the text block. */
  valign?: "top" | "middle";
}

const FONTS = {
  sans: "'Space Grotesk', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function makeLabelTexture(opts: LabelOptions): THREE.CanvasTexture {
  const { width, height, lines, align = "left", padding = 40, radius = 28, valign = "middle" } = opts;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  if (opts.background) {
    roundRect(ctx, 3, 3, width - 6, height - 6, radius);
    if (opts.glow) {
      ctx.shadowColor = opts.glow;
      ctx.shadowBlur = 24;
    }
    ctx.fillStyle = opts.background;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (opts.border) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = opts.border;
      ctx.stroke();
    }
  }

  const maxW = width - padding * 2;
  const laid: { text: string; line: TextLine }[] = [];
  let blockH = 0;
  for (const line of lines) {
    ctx.font = `${line.weight ?? 500} ${line.size}px ${FONTS[line.font ?? "sans"]}`;
    const parts = wrap(ctx, line.text, maxW);
    parts.forEach((p, i) => {
      laid.push({ text: p, line: { ...line, gap: i === parts.length - 1 ? line.gap : 4 } });
      blockH += line.size * 1.18 + (i === parts.length - 1 ? line.gap ?? 10 : 4);
    });
  }

  let y = valign === "middle" ? (height - blockH) / 2 : padding;
  ctx.textBaseline = "top";
  for (const { text, line } of laid) {
    ctx.font = `${line.weight ?? 500} ${line.size}px ${FONTS[line.font ?? "sans"]}`;
    ctx.fillStyle = line.color ?? "#ffffff";
    if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${line.letterSpacing ?? 0}px`;
    ctx.textAlign = align;
    ctx.fillText(text, align === "center" ? width / 2 : padding, y);
    y += line.size * 1.18 + (line.gap ?? 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
