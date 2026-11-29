import type { OnboardingAnswers } from "./types";

/*
  Onboarding product config (Figma Onboarding section 244:1259) | the options Casespace offers and the rules
  that turn a user's own answers into what the bento shows | no answers live here, they come from the user
*/

/* three sections share the 3-bar Progress system: steps 1 to 3 fill one bar, step 4 two, step 5 three */
export const SECTIONS = [
  {
    bars: 1,
    title: "Tell us about you!",
    text: ["We use this to suggest projects", "and templates that fit your field"],
  },
  {
    bars: 2,
    title: "Create a space for\nyour portfolio",
    text: ["All information regarding your projects", "and portfolio will be stored in one place"],
  },
  {
    bars: 3,
    title: "Tools you use for\nyour creative work",
    text: ["This helps us to connect our AI agents", "to the tools you usually use, so that it can", "help with understanding your project", "context and make changes"],
  },
] as const;

export const STEP_SECTION: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 };

export const QUESTIONS: Record<number, string> = {
  1: "What best describes your\nwork in design?",
  2: "What do you study?",
  3: "Do you have a\nportfolio website?",
  4: "Name your workspace",
  5: "Select the tools you use",
};

/** Onboarding Prompt (259:1825) options, in Figma order */
export const WORK_FIELDS = ["User research", "UI", "UX", "Graphics", "Motion Design", "Ethnography"];

/** Onboarding Prompt 5 (289:2711) and the Bento Doodle Strip slots, in Figma order */
export const TOOLS = [
  { id: "figma", label: "Figma" },
  { id: "canva", label: "Canva" },
  { id: "sketch", label: "Sketch" },
  { id: "photoshop", label: "Adobe Photoshop" },
  { id: "illustrator", label: "Illustrator" },
  { id: "gdocs", label: "Google docs" },
  { id: "framer", label: "Framer" },
] as const;
export type ToolId = (typeof TOOLS)[number]["id"];

/* how a work field reads in "We'll suggest ... case study templates" (custom fields read as typed, lowercased) */
const FIELD_PHRASE: Record<string, string> = {
  "user research": "research led",
  ui: "interface",
  ux: "interaction",
  graphics: "visual design",
  "motion design": "motion",
  ethnography: "field research",
};

export function fieldsNote(fields: string[]) {
  const phrases = [...new Set(fields.map((f) => FIELD_PHRASE[f.toLowerCase()] ?? f.toLowerCase()))].slice(0, 2);
  if (phrases.length === 0) return "";
  return `We’ll suggest ${phrases.join(" and ")} case study templates`;
}

/* case study templates Casespace has, matched to what the user said they study and do */
const FIELD_TEMPLATE: Record<string, string> = {
  "user research": "Research study",
  ui: "App redesign",
  ux: "UX case study",
  graphics: "Visual identity",
  "motion design": "Motion piece",
  ethnography: "Field study",
};
const STUDY_TEMPLATE: [RegExp, string][] = [
  [/\b(mfa|ma|ms|msc|mdes|phd|master|masters|thesis|graduate)\b/i, "Thesis process"],
  [/graphic|visual|brand|illustrat|typograph/i, "Visual identity"],
  [/hci|interaction|ux|human.computer|product/i, "UX case study"],
  [/motion|animation|film/i, "Motion piece"],
  [/industrial|product design|architecture|interior/i, "Product process"],
];
export const DEFAULT_TEMPLATES = ["Studio project", "Thesis process", "Visual identity"];

export function suggestTemplates(fields: string[], study: string) {
  const picks = ["Studio project"];
  for (const [re, name] of STUDY_TEMPLATE) if (re.test(study)) picks.push(name);
  for (const f of fields) {
    const name = FIELD_TEMPLATE[f.toLowerCase()];
    if (name) picks.push(name);
  }
  return [...new Set(picks)].slice(0, 3);
}

/** first name from the account, used for "Sam's Design" and sam.casespace.site */
export const firstName = (full: string | null | undefined) => (full ?? "").trim().split(/\s+/)[0] ?? "";

export const workspaceSuggestion = (first: string) => (first ? `${first}’s Design` : "My Design Hub");

export const siteSlug = (first: string) => (first ? first.toLowerCase().replace(/[^a-z0-9]/g, "") : "") || "you";

/** host part of a pasted link, for the browser bar ("https://samdesigns.co/work" → "samdesigns.co") */
export function hostOf(url: string) {
  const raw = url.trim();
  if (!raw) return "";
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).host.replace(/^www\./, "");
  } catch {
    return raw;
  }
}

export const isComplete = (a: OnboardingAnswers) => a.workspace !== undefined;
