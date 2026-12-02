import { useEffect, useRef } from "react";
import { cn } from "../../lib/cn";

/*
  RippleDots | the Login dot grid (10px, round dots) in grey-900, with soft ripples spreading out from the middle:
  each wave nudges the dots outward a little and lifts them lighter (up to grey-700) as it passes, then lets them settle
  Used to mark the onboarding slot that is waiting for the current answer | still grid with reduced motion
*/

const GRID = 10;
const WAVELENGTH = 90; // px between ripples
const SPEED = 40; // px a second the ripples travel
const PUSH = 1.6; // px a dot moves at a wave's crest

type Rgb = [number, number, number];
const hex = (v: string, fallback: Rgb): Rgb => {
  const m = v.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function RippleDots({ className, dimVar = "--grey-900", litVar = "--grey-700" }: { className?: string; dimVar?: string; litVar?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    const css = getComputedStyle(document.documentElement);
    const dim = hex(css.getPropertyValue(dimVar), [26, 26, 29]);
    const lit = hex(css.getPropertyValue(litVar), [43, 43, 48]);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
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
    };

    // 4 brightness steps between dim and lit, drawn as one path each
    const STEPS = 4;
    const shade = (k: number) => dim.map((c, i) => Math.round(c + (lit[i] - c) * (k / (STEPS - 1))));

    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = still ? 0 : (now - start) / 1000;
      const cx = w / 2;
      const cy = h / 2;
      const maxD = Math.hypot(cx, cy) || 1;
      ctx.clearRect(0, 0, w, h);
      const paths = Array.from({ length: STEPS }, () => new Path2D());
      for (let y = GRID / 2; y < h; y += GRID) {
        for (let x = GRID / 2; x < w; x += GRID) {
          const ox = x - cx;
          const oy = y - cy;
          const d = Math.hypot(ox, oy);
          const phase = ((d - t * SPEED) / WAVELENGTH) * Math.PI * 2;
          const fade = 1 - 0.6 * (d / maxD); // ripples soften toward the edges
          const wave = still ? 0 : Math.max(0, Math.cos(phase)) ** 3 * fade;
          const push = d ? (PUSH * wave) / d : 0;
          const k = Math.min(STEPS - 1, Math.round(wave * (STEPS - 1)));
          paths[k].moveTo(x + ox * push + 0.9, y + oy * push);
          paths[k].arc(x + ox * push, y + oy * push, 0.9, 0, Math.PI * 2);
        }
      }
      paths.forEach((p, k) => {
        const [r, g, b] = shade(k);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill(p);
      });
      if (!still) frame = requestAnimationFrame(draw);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(0);
    });
    ro.observe(el);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [dimVar, litVar]);

  return (
    <div ref={host} aria-hidden data-ripple className={cn("pointer-events-none overflow-hidden", className)}>
      <canvas ref={canvas} className="absolute inset-0" />
    </div>
  );
}
