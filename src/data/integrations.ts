import type { Connection } from "./types";

/*
  Integrations Casespace offers (Connections 1357:17009)
  Product config, not user data: every one starts disconnected until the user connects it
*/
export const INTEGRATIONS: Connection[] = [
  {
    id: "figma",
    name: "Figma",
    description: "Frames, version history",
    group: "Design tools",
    connected: false,
    permissions: [
      { label: "Read files you choose", on: true },
      { label: "Read version history", on: true },
      { label: "Write mockups back to Figma", on: false },
    ],
  },
  /* the Framer line is cut off in the frame after "Publish case studies as p" | confirm the copy */
  {
    id: "framer",
    name: "Framer",
    description: "Publish case studies as pages",
    group: "Design tools",
    connected: false,
    permissions: [
      { label: "Publish case studies you choose", on: true },
      { label: "Update pages you published", on: true },
    ],
  },
  {
    id: "sketch",
    name: "Sketch",
    description: "Artboards and symbols",
    group: "Design tools",
    connected: false,
    permissions: [
      { label: "Read documents you choose", on: true },
      { label: "Read symbols", on: false },
    ],
  },
  /* Drive is not read (the student uploads PDFs instead), so Connections hides it | kept for the Source pill type */
  { id: "google-drive", name: "Google Drive", description: "Docs, PDFs, slides", group: "Files and notes", connected: false },
  {
    id: "notion",
    name: "Notion",
    description: "Research notes and wikis",
    group: "Files and notes",
    connected: false,
    permissions: [
      { label: "Read pages you share with Casespace", on: true },
      { label: "Read page history", on: false },
      { label: "Write case study drafts to Notion", on: false },
    ],
  },
  {
    id: "dropbox",
    name: "Dropbox",
    description: "Images and exports",
    group: "Files and notes",
    connected: false,
    permissions: [
      { label: "Read folders you choose", on: true },
      { label: "Save exports to Dropbox", on: false },
    ],
  },
];

/** Project timeline columns (610:6684) */
export const TIMELINE_COLUMNS = [
  { id: "research", title: "Research" },
  { id: "ideas", title: "Ideas" },
  { id: "design", title: "Design" },
  { id: "final", title: "Final" },
] as const;

export const NEW_PROJECT_STAGES = [
  { label: "Import", state: "Current" },
  { label: "Decisions", state: "To do" },
  { label: "Write", state: "To do" },
  { label: "Publish", state: "To do" },
] as const;

/** the usual parts of a design project, the starting list on Contribution | the user adds their own */
export const DEFAULT_CONTRIBUTION_PARTS = ["Research plan", "User interviews", "Affinity mapping", "Wireframes", "Visual design", "Prototype", "Usability testing"] as const;
