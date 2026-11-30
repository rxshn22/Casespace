import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Dot Background (244:1049) | Login, the Onboarding bento tile
  A 10px grid of grey-800 dots on grey-975, with darker patches that fade the grid
  Four dotted rings (Dotted circle 1 to 4, sizes and start points from Figma) light up the dots they pass over
  Asked for, beyond Figma's on/off rings:
    the rings drift slowly across the grid on their own smooth paths, fading in and out
    each ring's colour glides between primary-400 and secondary-400
    the dots refract as a ring passes (pushed out from its edge) and keep glowing for a moment, leaving a trail
  Drawn on a canvas so every dot can move | reduced motion draws one still frame
*/

const GRID = 10;
const FRAME_W = 1684;
const FRAME_H = 986;

/* start point and size from Figma (246:561, 246:570, 246:580, 246:590) | path: how far and how slowly each ring drifts */
const RINGS = [
  { x: 165, y: 175, size: 250, ax: 0.16, ay: 0.12, sx: 1 / 47, sy: 1 / 61, phase: 0 },
  { x: 1235, y: 495, size: 280, ax: 0.14, ay: 0.16, sx: 1 / 53, sy: 1 / 43, phase: 1.7 },
  { x: 225, y: 625, size: 230, ax: 0.18, ay: 0.1, sx: 1 / 59, sy: 1 / 51, phase: 3.1 },
  { x: 1220, y: 125, size: 250, ax: 0.12, ay: 0.14, sx: 1 / 41, sy: 1 / 57, phase: 4.6 },
];

const TRAIL = 1.4; // seconds for a lit dot to fade back to grey
const PUSH = 3.2; // px a dot moves at the middle of a ring's edge
const BAND = 0.17; // ring edge thickness, as a share of its radius

type Rgb = [number, number, number];
const hex = (v: string, fallback: Rgb): Rgb => {
  const m = v.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function DotBackground({ children, className }: { children?: ReactNode; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    const css = getComputedStyle(document.documentElement);
    const base = hex(css.getPropertyValue("--grey-800"), [35, 35, 39]);
    const blue = hex(css.getPropertyValue("--primary-400"), [91, 124, 250]);
    const pink = hex(css.getPropertyValue("--secondary-400"), [234, 77, 117]);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let glow = new Float32Array(0); // how lit each dot is, 0 to 1
    let tint = new Float32Array(0); // 0 blue to 1 pink, the colour it was lit with

    const resize = () => {
      const r = el.getBoundingClientRect();
      w = r.width;
      h = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GRID) + 1;
      rows = Math.ceil(h / GRID) + 1;
      glow = new Float32Array(cols * rows);
      tint = new Float32Array(cols * rows);
    };

    /* ring sizes follow the space they are in, so a small tile gets small rings */
    const scale = () => Math.max(0.35, Math.min(1, Math.min(w / FRAME_W, h / FRAME_H) * 1.25));

    const ringsAt = (t: number) =>
      RINGS.map((r) => {
        const cx = (r.x + r.size / 2) / FRAME_W + r.ax * Math.sin(t * Math.PI * 2 * r.sx + r.phase);
        const cy = (r.y + r.size / 2) / FRAME_H + r.ay * Math.sin(t * Math.PI * 2 * r.sy + r.phase * 1.3);
        // fades in and out over about 14s, never fully gone for long
        const fade = 0.5 - 0.5 * Math.cos(t * ((Math.PI * 2) / 14) + r.phase);
        return {
          x: cx * w,
          y: cy * h,
          radius: (r.size / 2) * 0.75 * scale(),
          strength: 0.15 + 0.85 * fade * fade * (3 - 2 * fade),
          mix: 0.5 - 0.5 * Math.cos(t * ((Math.PI * 2) / 18) + r.phase * 2), // blue to pink and back
        };
      });

    let last = performance.now();
    let frame = 0;
    const start = last;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rings = ringsAt((now - start) / 1000 + 20);
      const decay = Math.exp(-dt / (TRAIL / 3));

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      ctx.beginPath();
      const lit: { x: number; y: number; g: number; m: number }[] = [];

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          let x = i * GRID + GRID / 2;
          let y = j * GRID + GRID / 2;
          let dx = 0;
          let dy = 0;
          let g = glow[k] * (still ? 0 : decay);
          let m = tint[k];

          for (const r of rings) {
            const ox = x - r.x;
            const oy = y - r.y;
            const d = Math.hypot(ox, oy);
            const off = (d - r.radius) / (r.radius * BAND);
            if (off < -2.5 || off > 2.5 || d === 0) continue;
            const band = Math.exp(-off * off) * r.strength;
            // refraction: dots on either side of the edge are pushed away from it, like light through a lens
            const push = PUSH * band * Math.tanh(off * 1.4);
            dx += (ox / d) * push;
            dy += (oy / d) * push;
            if (band > g) {
              m = g > 0.05 ? m + (r.mix - m) * 0.35 : r.mix;
              g = band;
            }
          }
          glow[k] = g;
          tint[k] = m;
          x += dx;
          y += dy;
          if (g > 0.04) lit.push({ x, y, g, m });
          else ctx.rect(x - 0.9, y - 0.9, 1.8, 1.8);
        }
      }
      ctx.fill();

      for (const d of lit) {
        const c = [0, 1, 2].map((n) => Math.round(blue[n] + (pink[n] - blue[n]) * d.m));
        // a lit dot starts from grey so the trail fades back into the grid, not into black
        const a = Math.min(1, d.g * 1.35);
        const r = Math.round(base[0] + (c[0] - base[0]) * a);
        const gg = Math.round(base[1] + (c[1] - base[1]) * a);
        const b = Math.round(base[2] + (c[2] - base[2]) * a);
        ctx.fillStyle = `rgb(${r},${gg},${b})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 0.9 + 0.45 * d.g, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!still) frame = requestAnimationFrame(draw);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(performance.now());
    });
    ro.observe(el);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={host} className={cn("relative overflow-hidden bg-grey-975", className)}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0" />
      {/* Fade Patches: soft darker areas so the grid is not even everywhere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 24% 42% at 50% 47%, var(--grey-975) 55%, transparent 100%), radial-gradient(ellipse 30% 35% at 8% 92%, var(--grey-975) 0%, transparent 100%), radial-gradient(ellipse 26% 30% at 95% 6%, var(--grey-975) 0%, transparent 100%)",
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
