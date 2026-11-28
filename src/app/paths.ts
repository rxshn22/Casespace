import type { MainNavKey, ProjectNavKey } from "../components/layout";

/*
  Route paths (Guidelines.md section 5) | HashRouter, so every URL is /#/...
  Use these helpers instead of writing paths by hand
*/

export const MAIN_NAV_PATHS: Record<MainNavKey, string> = {
  home: "/",
  projects: "/projects",
  community: "/community",
  connections: "/connections",
  portfolio: "/portfolio",
  review: "/review",
  "decision-log": "/decision-log",
  "style-kit": "/style-kit",
};

/*
  Which main nav item is highlighted (Guidelines 3a highlight rules)
  Home: Home, AI conversation, Start from Figma, Recover a decision flow, Make a short version
  Projects: Projects and New project
*/
export function activeMainNav(pathname: string): MainNavKey {
  const first = pathname.split("/")[1] ?? "";
  switch (first) {
    case "projects":
      return "projects";
    case "community":
      return "community";
    case "connections":
      return "connections";
    case "portfolio":
      return "portfolio";
    case "review":
      return "review";
    case "decision-log":
      return "decision-log";
    case "style-kit":
      return "style-kit";
    default:
      return "home";
  }
}

export const projectPath = (id: string, section: ProjectNavKey | "preview" = "timeline") => `/projects/${encodeURIComponent(id)}/${section}`;

export const AI_MODES = ["files", "review", "short"] as const;
export type AiMode = (typeof AI_MODES)[number];

export const ONBOARDING_STEPS = 5;
export const RECOVER_QUESTIONS = 6;

/** whole number from a route param inside 1..max, or null */
export function stepParam(value: string | undefined, max: number) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null;
}
