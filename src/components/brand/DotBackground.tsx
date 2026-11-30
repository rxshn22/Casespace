import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Dot Background (244:1049) | Login
  A 10px grid of grey dots on grey-975, darker patches that fade the grid, and four rings where the
  existing dots light up in primary-400 or secondary-400 (random each time), fading in and out smoothly
  The Figma PNG and SVG masks are rebuilt with CSS gradients | the rings stay still with reduced motion
*/

const GRID = 10;

/*
  Ring positions and sizes from Figma (246:561, 246:570, 246:580, 246:590)
  Asked for: each ring fades in and out smoothly instead of Figma's on/off steps, and every time it comes back
  it picks primary-400 or secondary-400 at random | own length and start per ring so they never pulse together
*/
const CIRCLES: { left: number; top: number; size: number; duration: number; delay: number }[] = [
  { left: 165, top: 175, size: 250, duration: 6.5, delay: 0 },
  { left: 1235, top: 495, size: 280, duration: 7.5, delay: 1.6 },
  { left: 225, top: 625, size: 230, duration: 6, delay: 3.1 },
  { left: 1220, top: 125, size: 250, duration: 7, delay: 4.4 },
];
const COLORS = ["var(--primary-400)", "var(--secondary-400)"] as const;
const pick = () => COLORS[Math.random() < 0.5 ? 0 : 1];

/* in over 25% of the loop, hold, out over 25%, then rest unseen | ease in and out on every step */
const keyframes =
  "@keyframes dot-circle-fade{0%{opacity:0}25%{opacity:.9}45%{opacity:.9}70%{opacity:0}100%{opacity:0}}" +
  "@media (prefers-reduced-motion: reduce){.dot-circle{animation:none!important;opacity:.6!important}}";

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
      {/* Dotted circles: the same grid in primary or secondary, masked to a ring */}
      {CIRCLES.map((c, i) => (
        <Ring key={i} circle={c} />
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}

/* one ring | a new random colour each time it fades back in (on every loop of its animation) */
function Ring({ circle: c }: { circle: (typeof CIRCLES)[number] }) {
  const [color, setColor] = useState(pick);
  return (
    <div
      aria-hidden
      className="dot-circle pointer-events-none absolute mix-blend-screen"
      onAnimationIteration={() => setColor(pick())}
      style={{
        left: `${(c.left / FRAME_W) * 100}%`,
        top: `${(c.top / FRAME_H) * 100}%`,
        width: c.size,
        height: c.size,
        ...dots(color),
        maskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
        opacity: 0,
        animation: `dot-circle-fade ${c.duration}s ease-in-out ${c.delay}s infinite`,
      }}
    />
  );
}
