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
  Rings start where Figma puts them (246:561, 246:570, 246:580, 246:590), asked for:
  - each one drifts slowly through a few points and back (ease in and out, 34 to 46s), so it glides across the grid;
    it moves with left and top, not transform, because a transform would unpin the dots from the grid
  - it fades in and out smoothly on its own loop and picks primary-400 or secondary-400 at random each time it returns
*/
type Circle = { size: number; path: [number, number][]; drift: number; duration: number; delay: number };
const CIRCLES: Circle[] = [
  { size: 250, path: [[165, 175], [330, 110], [420, 260], [250, 330]], drift: 38, duration: 12, delay: 0 },
  { size: 280, path: [[1235, 495], [1120, 600], [1300, 680], [1360, 540]], drift: 44, duration: 14, delay: 3 },
  { size: 230, path: [[225, 625], [80, 560], [140, 720], [330, 700]], drift: 34, duration: 11, delay: 6 },
  { size: 250, path: [[1220, 125], [1340, 60], [1400, 230], [1100, 200]], drift: 46, duration: 13, delay: 8.5 },
];
const COLORS = ["var(--primary-400)", "var(--secondary-400)"] as const;
const pick = () => COLORS[Math.random() < 0.5 ? 0 : 1];

/* the frame is 1684 x 986, positions are kept as a share of it so they scale with the window */
const FRAME_W = 1684;
const FRAME_H = 986;
const pct = ([x, y]: [number, number]) => `left:${((x / FRAME_W) * 100).toFixed(2)}%;top:${((y / FRAME_H) * 100).toFixed(2)}%`;

/* fade: in over 25% of the loop, hold, out over 25%, then rest unseen | drift: through the points, then back the same way */
const keyframes =
  "@keyframes dot-circle-fade{0%{opacity:0}25%{opacity:.9}45%{opacity:.9}70%{opacity:0}100%{opacity:0}}" +
  CIRCLES.map((c, i) => `@keyframes dot-circle-drift-${i}{${c.path.map((pt, j) => `${Math.round((j / (c.path.length - 1)) * 100)}%{${pct(pt)}}`).join("")}}`).join("") +
  "@media (prefers-reduced-motion: reduce){.dot-circle{animation:none!important;opacity:.6!important}}";

/* both grids are pinned to the viewport, so the blue dots land exactly on the grey ones */
const dots = (color: string): CSSProperties => ({
  backgroundImage: `radial-gradient(circle at center, ${color} 0.9px, transparent 1.3px)`,
  backgroundSize: `${GRID}px ${GRID}px`,
  backgroundAttachment: "fixed",
});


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
        <Ring key={i} circle={c} index={i} />
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}

/* one ring | a new random colour each time it fades back in (on every loop of its animation) */
function Ring({ circle: c, index }: { circle: Circle; index: number }) {
  const [color, setColor] = useState(pick);
  return (
    <div
      aria-hidden
      className="dot-circle pointer-events-none absolute mix-blend-screen"
      // only the fade loop picks a new colour, the drift loop is left alone
      onAnimationIteration={(e) => e.animationName === "dot-circle-fade" && setColor(pick())}
      style={{
        left: `${(c.path[0][0] / FRAME_W) * 100}%`,
        top: `${(c.path[0][1] / FRAME_H) * 100}%`,
        width: c.size,
        height: c.size,
        ...dots(color),
        maskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(circle closest-side, transparent 52%, black 64%, black 86%, transparent 100%)",
        opacity: 0,
        animation: `dot-circle-fade ${c.duration}s ease-in-out ${c.delay}s infinite, dot-circle-drift-${index} ${c.drift}s ease-in-out 0s infinite alternate`,
      }}
    />
  );
}
