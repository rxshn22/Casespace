import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Dot Background (244:1049) | Login
  A 10px grid of grey dots on grey-975, darker patches that fade the grid, and four rings where the
  existing dots light up in primary-400, blinking on a 12s loop (Dotted circle 1 to 4, timings from Figma motion data)
  The Figma PNG and SVG masks are rebuilt with CSS gradients | the rings stay still with reduced motion
*/

const GRID = 10;

/* times and opacities copied from Figma motion data (246:561, 246:570, 246:580, 246:590) */
const CIRCLES: { left: number; top: number; size: number; times: number[]; values: number[] }[] = [
  {
    left: 165, top: 175, size: 250,
    times: [0, 0.0416, 0.0417, 0.2082, 0.2083, 0.2499, 0.25, 0.3332, 0.3333, 0.3749, 0.375, 0.5416, 0.5417, 0.5832, 0.5833, 0.6666, 0.6667, 0.7082, 0.7083, 0.9998, 0.9999, 1],
    values: [0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9],
  },
  {
    left: 1235, top: 495, size: 280,
    times: [0, 0.0832, 0.0833, 0.1249, 0.125, 0.2916, 0.2917, 0.3332, 0.3333, 0.4582, 0.4583, 0.4999, 0.5, 0.5832, 0.5833, 0.6249, 0.625, 0.7916, 0.7917, 0.8332, 0.8333, 0.8749, 0.875, 0.9166, 0.9167, 1],
    values: [0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0],
  },
  {
    left: 225, top: 625, size: 230,
    times: [0, 0.0416, 0.0417, 0.0832, 0.0833, 0.1666, 0.1667, 0.2082, 0.2083, 0.4166, 0.4167, 0.4582, 0.4583, 0.6249, 0.625, 0.6666, 0.6667, 0.7082, 0.7083, 0.7499, 0.75, 0.8332, 0.8333, 0.8749, 0.875, 0.9582, 0.9583, 0.9998, 0.9999, 1],
    values: [0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0],
  },
  {
    left: 1220, top: 125, size: 250,
    times: [0, 0.1249, 0.125, 0.1666, 0.1667, 0.2499, 0.25, 0.2916, 0.2917, 0.3749, 0.375, 0.4166, 0.4167, 0.4999, 0.5, 0.5416, 0.5417, 0.7499, 0.75, 0.7916, 0.7917, 0.9166, 0.9167, 0.9582, 0.9583, 1],
    values: [0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0, 0.9, 0.9, 0, 0],
  },
];

const keyframes = CIRCLES.map(
  (c, i) =>
    `@keyframes dot-circle-${i + 1}{${c.times.map((t, j) => `${+(t * 100).toFixed(2)}%{opacity:${c.values[j]}}`).join("")}}`,
).join("") + "@media (prefers-reduced-motion: reduce){.dot-circle{animation:none!important}}";

/* both grids are pinned to the viewport, so the blue dots land exactly on the grey ones */
const dots = (color: string): CSSProperties => ({
  backgroundImage: `radial-gradient(circle at center, ${color} 0.9px, transparent 1.3px)`,
  backgroundSize: `${GRID}px ${GRID}px`,
  backgroundAttachment: "fixed",
});

/* the frame is 1684 x 986, ring positions are kept as a share of it so they scale with the window */
const FRAME_W = 1684;
const FRAME_H = 986;

export function DotBackground({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-grey-975", className)} style={dots("var(--grey-800)")}>
      <style>{keyframes}</style>
      {/* Fade Patches: soft darker areas so the grid is not even everywhere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 24% 42% at 50% 47%, var(--grey-975) 55%, transparent 100%), radial-gradient(ellipse 30% 35% at 8% 92%, var(--grey-975) 0%, transparent 100%), radial-gradient(ellipse 26% 30% at 95% 6%, var(--grey-975) 0%, transparent 100%)",
        }}
      />
      {/* Dotted circles: the same grid in primary-400, masked to a ring */}
      {CIRCLES.map((c, i) => (
        <div
          key={i}
          aria-hidden
          className="dot-circle pointer-events-none absolute mix-blend-screen"
          style={{
            left: `${(c.left / FRAME_W) * 100}%`,
            top: `${(c.top / FRAME_H) * 100}%`,
            width: c.size,
            height: c.size,
            ...dots("var(--primary-400)"),
            maskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
            opacity: c.values[0],
            animation: `dot-circle-${i + 1} 12s linear infinite`,
          }}
        />
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}
