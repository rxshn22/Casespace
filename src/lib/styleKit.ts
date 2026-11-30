import type { CSSProperties } from "react";
import type { StyleKit } from "../data/types";

/*
  Style kit helpers | fonts load from Google Fonts on demand (Instrument Sans is self-hosted with the app)
  kitStyle sets CSS variables a page reads: --kit-heading, --kit-body, --kit-accent, --kit-on-accent, --kit-radius
*/

export const ACCENTS = ["#F5B83D", "#65D492", "#7798FF", "#FC766F", "#9BB6FF"] as const;
export const CORNERS = ["Sharp", "Soft", "Round"] as const;
export const DEFAULT_KIT: StyleKit = { headingFont: "Instrument Sans", bodyFont: "Instrument Sans", accent: ACCENTS[0], corners: "Soft" };

const RADIUS: Record<StyleKit["corners"], { card: number; image: number; button: number }> = {
  Sharp: { card: 0, image: 0, button: 0 },
  Soft: { card: 14, image: 10, button: 10 },
  Round: { card: 28, image: 20, button: 999 },
};
export const radiusFor = (c: StyleKit["corners"]) => RADIUS[c];

const loaded = new Set<string>(["Instrument Sans"]);
export function loadFont(family: string) {
  if (loaded.has(family) || typeof document === "undefined") return;
  loaded.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
  document.head.append(link);
}

export const isHex = (v: string) => /^#([0-9a-f]{6})$/i.test(v.trim());

/** black or white text on the accent, whichever reads better */
export function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#0F0F11" : "#FFFFFF";
}

const family = (f: string) => `"${f}", var(--family-sans, sans-serif)`;

export function kitStyle(kit: StyleKit | null | undefined): CSSProperties {
  const k = kit ?? DEFAULT_KIT;
  loadFont(k.headingFont);
  loadFont(k.bodyFont);
  const r = radiusFor(k.corners);
  return {
    fontFamily: family(k.bodyFont),
    ["--kit-heading" as string]: family(k.headingFont),
    ["--kit-body" as string]: family(k.bodyFont),
    ["--kit-accent" as string]: k.accent,
    ["--kit-on-accent" as string]: onColor(k.accent),
    ["--kit-radius" as string]: `${r.image}px`,
    ["--kit-card-radius" as string]: `${r.card}px`,
    ["--kit-button-radius" as string]: `${r.button}px`,
  };
}
