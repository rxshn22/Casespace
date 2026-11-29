/*
  SAMPLE DATA | for the /components showcase and tests only
  App screens, the store and aiService never import this file: in the app every project, file, decision,
  teammate and answer comes from what the user types, uploads, connects and decides (Guidelines.md section 6)

  Content is copied from the Figma frames (Hifi Designs, node 133:2586) so the components can be checked against them
  Sources: Projects 508:4358 | Home 289:3757 | Project timeline 610:6684 | Contribution 664:6926
           Decision log 879:8366 | Review – Suggestions 1156:12744 | Community 1204:12827 | Connections 1357:17009
  Anything marked PLACEHOLDER was not readable in the frames
*/
import type { StageState } from "../components/ui/Progress";

/* ---------- types ---------- */

export type User = { id: string; name: string; fullName: string; plan: "Free" | "Pro"; avatarSrc?: string };

export type ProjectId = "student-commute-app" | "cookie-consent-study" | "hackathon-bulk-ordering" | (string & {});

export type Project = {
  id: ProjectId;
  title: string;
  tags: string[];
  kind: "Team" | "Solo";
  status: string;
  stages: { label: "Import" | "Decisions" | "Write" | "Publish"; state: StageState }[];
  published: boolean;
  /** line under the project in Home "Continue where you left off" */
  recentMeta: string;
  siteUrl?: string;
  coverSrc?: string;
};

export type TimelineColumnId = "research" | "ideas" | "design" | "final";
export type ProjectFile = { id: string; name: string; meta: string; column: TimelineColumnId; thumbSrc?: string };

export type DecisionStatus = "Confirmed" | "AI accepted" | "Needs evidence";
export type Decision = {
  id: string;
  number: number;
  screen: string;
  decision: string;
  title?: string;
  reason: string;
  evidence: string;
  status: DecisionStatus;
  quoteSource?: string;
  quote?: string;
  saved?: string;
  usedIn?: string;
  aiSuggested?: boolean;
};

/** an AI suggested reason waiting for Accept, Edit or Reject */
export type ReasonSuggestion = { id: string; decisionId: string; screen: string; reason: string };

export type Ownership = "Mine" | "Shared" | "Teammate’s";
export type ContributionPart = { part: string; owner: Ownership; teammate?: string };
export type Teammate = { name: string; work?: string; email?: string };

export type ReviewSuggestion = { id: string; category: "Structure" | "Reasoning" | "Impact" | "Role"; title: string; body: string };
export type ReviewScore = { label: string; value: number };
export type ReadLevel = "Weak" | "Okay" | "Strong";

export type CommunityTemplate = { id: string; name: string; author: string; category: string };

export type ConnectionId = "figma" | "framer" | "sketch" | "google-drive" | "notion" | "dropbox";
export type Connection = {
  id: ConnectionId;
  name: string;
  description: string;
  group: "Design tools" | "Files and notes";
  connected: boolean;
  permissions?: { label: string; on: boolean }[];
};

/* ---------- user ---------- */

export const USER: User = { id: "aaron", name: "Aaron", fullName: "Aaron Lee", plan: "Free" };

/* ---------- projects (Projects 508:4358) ---------- */

export const PROJECTS: Project[] = [
  {
    id: "student-commute-app",
    title: "Student commute app",
    tags: ["Team", "Fall 2025"],
    kind: "Team",
    status: "Needs reasons for 4 screens",
    stages: [
      { label: "Import", state: "Done" },
      { label: "Decisions", state: "Current" },
      { label: "Write", state: "To do" },
      { label: "Publish", state: "To do" },
    ],
    published: false,
    recentMeta: "6 decisions to recover",
    siteUrl: "casespace.site/aaron/commute-app",
  },
  {
    id: "cookie-consent-study",
    title: "Cookie consent study",
    tags: ["Solo", "Spring 2025"],
    kind: "Solo",
    status: "Ready to publish",
    stages: [
      { label: "Import", state: "Done" },
      { label: "Decisions", state: "Done" },
      { label: "Write", state: "Done" },
      { label: "Publish", state: "Current" },
    ],
    published: false,
    recentMeta: "Ready to publish",
  },
  {
    id: "hackathon-bulk-ordering",
    title: "Hackathon: bulk ordering",
    tags: ["Team", "Hackathon"],
    kind: "Team",
    status: "Draft, 2 gaps to fix",
    stages: [
      { label: "Import", state: "Done" },
      { label: "Decisions", state: "Done" },
      { label: "Write", state: "Current" },
      { label: "Publish", state: "To do" },
    ],
    published: false,
    recentMeta: "Draft, 2 gaps to fix",
  },
];

export const PROJECT_FILTERS = ["All", "Team", "Solo", "In progress", "Published"] as const;

/* ---------- Home (289:3757) ---------- */

export const HOME_ACTIONS = [
  { id: "figma", title: "Start from Figma", description: "Pull your frames and notes into a new project", to: "/start-from-figma" },
  { id: "recover", title: "Recover decisions", description: "Guided questions from your files to recover why you made each choice", to: "/recover" },
  { id: "review", title: "Review a case study", description: "Paste a link or a doc and get suggestions on it", to: "/review" },
  { id: "short", title: "Share a quick version", description: "Turn a case study into a LinkedIn post, résumé bullets or a portfolio blurb", to: "/short-version" },
] as const;

/* ---------- Project timeline (610:6684) | Student commute app ---------- */

export const TIMELINE_COLUMNS: { id: TimelineColumnId; title: string; count: number }[] = [
  { id: "research", title: "Research", count: 14 },
  { id: "ideas", title: "Ideas", count: 9 },
  { id: "design", title: "Design", count: 18 },
  { id: "final", title: "Final", count: 6 },
];

export const FILES: Record<string, ProjectFile[]> = {
  "student-commute-app": [
    { id: "f1", name: "Interview transcripts.docx", meta: "Drive: 6 interviews", column: "research" },
    { id: "f2", name: "Survey results.csv", meta: "Drive: 142 responses", column: "research" },
    { id: "f3", name: "Competitor audit.pdf", meta: "Upload: 9 pages", column: "research" },
    { id: "f4", name: "Sketches.jpg", meta: "Upload: 12 sketches", column: "ideas" },
    { id: "f5", name: "Crazy 8s board", meta: "FigJam: 1 board", column: "ideas" },
    { id: "f6", name: "Home – map view", meta: "Figma: v3", column: "design" },
    { id: "f7", name: "Home – list view", meta: "Figma: v4", column: "design" },
    { id: "f8", name: "Final report.pdf", meta: "Drive: 30 pages", column: "final" },
    { id: "f9", name: "Prototype", meta: "Figma: 18 screens", column: "final" },
  ],
};

export const GAPS: Record<string, string[]> = {
  "student-commute-app": ["5 screens have no research linked to them", "No notes from usability testing", "No final screen for “Driver match”"],
};

/* ---------- Decisions (Decision log 879:8366, Decision Table 851:8317) ---------- */

export const DECISIONS: Record<string, Decision[]> = {
  "student-commute-app": [
    {
      id: "d7",
      number: 7,
      screen: "Verification",
      decision: "Show who else is in the car",
      title: "Show who else is in the car before pickup",
      reason: "Riders, especially women, wanted to know who else would be in the car before pickup",
      evidence: "Interviews page 4",
      status: "Confirmed",
      quoteSource: "Interview notes.pdf, page 4",
      quote: "“I’d feel safer if I knew who else was getting in the car”",
      saved: "Oct 21",
      usedIn: "Student commute app, Key decisions",
      aiSuggested: true,
    },
    {
      id: "d3",
      number: 3,
      screen: "Ride request",
      decision: "Default to shared rides",
      reason: "Most students ride with classmates",
      evidence: "Survey Q8",
      status: "Confirmed",
    },
    {
      id: "d9",
      number: 9,
      screen: "Winter mode",
      decision: "Add indoor pickup points",
      reason: "Waiting outside in winter was a top complaint",
      evidence: "Interviews page 9",
      status: "AI accepted",
      aiSuggested: true,
    },
    {
      id: "d11",
      number: 11,
      screen: "Driver match",
      decision: "Match by class schedule",
      reason: "No reason recorded yet",
      evidence: "None",
      status: "Needs evidence",
    },
    {
      id: "d12",
      number: 12,
      screen: "Payments",
      decision: "Split cost automatically",
      reason: "Splitting cash caused friction",
      evidence: "Survey Q12",
      status: "Confirmed",
    },
  ],
};

/** Suggestion Card (600:6297) copy | PLACEHOLDER: which screen it belongs to comes from the Recover decisions frame */
export const REASON_SUGGESTIONS: Record<string, ReasonSuggestion[]> = {
  "student-commute-app": [{ id: "s1", decisionId: "d11", screen: "Driver match", reason: "Riders felt safer knowing who they would ride with" }],
};

/* ---------- Contribution (664:6926) ---------- */

export const CONTRIBUTIONS: Record<string, ContributionPart[]> = {
  "student-commute-app": [
    { part: "Research plan", owner: "Shared" },
    { part: "User interviews", owner: "Mine" },
    { part: "Affinity mapping", owner: "Shared" },
    { part: "Wireframes", owner: "Mine" },
    { part: "Visual design", owner: "Teammate’s", teammate: "Teammate A" },
    { part: "Prototype", owner: "Shared" },
    { part: "Usability testing", owner: "Teammate’s", teammate: "Teammate B" },
  ],
};

export const TEAMMATES: Record<string, Teammate[]> = {
  "student-commute-app": [{ name: "Teammate A" }, { name: "Teammate B" }],
};

export const ROLE_LINES: Record<string, string> = {
  "student-commute-app": "Team of 3 | I led the user interviews and wireframes, and shared research synthesis and prototyping",
};

/* ---------- Review a case study (1156:12744, 1224:13370) ---------- */

export const REVIEW = {
  id: "commute-final",
  fileName: "Commute app – final.pdf",
  subtitle: "Commute app – final.pdf, 6 suggestions to make the story land faster",
  scores: [
    { label: "Clarity", value: 7 },
    { label: "Story", value: 6 },
    { label: "Visuals", value: 8 },
  ] as ReviewScore[],
  /* the frame says 6 suggestions, 3 are readable | PLACEHOLDER: the other 3 */
  suggestions: [
    { id: "r1", category: "Structure", title: "Lead with the problem, not the process", body: "Your first section jumps into wireframes, open with who rides the bus and what kept going wrong" },
    { id: "r2", category: "Reasoning", title: "Explain why the list beat the map", body: "You show both views but never say why the list won, Casespace found 3 decisions like this" },
    { id: "r3", category: "Impact", title: "Show the result in numbers", body: "You mention fewer missed stops, add the before and after from your usability test" },
  ] as ReviewSuggestion[],
  howItReads: [
    { label: "Your role", level: "Weak" },
    { label: "Reasoning behind decisions", level: "Weak" },
    { label: "Process", level: "Okay" },
    { label: "Visuals", level: "Strong" },
    { label: "Results", level: "Weak" },
  ] as { label: string; level: ReadLevel }[],
};

/* ---------- Community (1204:12827) ---------- */

export const COMMUNITY = {
  featured: { id: "research-first", name: "Research-first case study", description: "Interview questions and thematic analysis" },
  tabs: [
    { label: "Templates", count: 248 },
    { label: "Layouts", count: 96 },
    { label: "Case studies", count: 41 },
    { label: "Saved" },
  ],
  categories: ["UX research", "Product", "Graphic", "UI"],
  templates: [
    { id: "quiet-catalogue", name: "Quiet catalogue", author: "Rivia K", category: "UX research" },
    { id: "research-first", name: "Research-first", author: "Maya R", category: "UX research" },
    { id: "process-diary", name: "Process diary", author: "Jon P", category: "UX research" },
    { id: "bold-grid", name: "Bold grid", author: "Ana L", category: "UX research" },
    { id: "field-notes", name: "Field notes", author: "Sam T", category: "UX research" },
  ] as CommunityTemplate[],
};

/* ---------- Connections (1357:17009) ---------- */

export const CONNECTIONS: Connection[] = [
  {
    id: "figma",
    name: "Figma",
    description: "Frames, version history",
    group: "Design tools",
    connected: true,
    permissions: [
      { label: "Read files you choose", on: true },
      { label: "Read version history", on: true },
      { label: "Write mockups back to Figma", on: false },
    ],
  },
  /* PLACEHOLDER: the Framer line is cut off in the frame after "Publish case studies as p" */
  { id: "framer", name: "Framer", description: "Publish case studies as pages", group: "Design tools", connected: false },
  { id: "sketch", name: "Sketch", description: "Artboards and symbols", group: "Design tools", connected: false },
  { id: "google-drive", name: "Google Drive", description: "Docs, PDFs, slides", group: "Files and notes", connected: true },
  { id: "notion", name: "Notion", description: "Research notes and wikis", group: "Files and notes", connected: false },
  { id: "dropbox", name: "Dropbox", description: "Images and exports", group: "Files and notes", connected: false },
];

/* ---------- Portfolio and publish ---------- */

export const SITE_TEMPLATES = [{ id: "catalogue", name: "Catalogue", description: "Grid of projects, visual first" }];

export const PREVIEW = {
  title: "Getting students to their stop on time",
  body: "A semester-long redesign of the campus transit app, from interviews to a list view that cut missed stops by 80%",
};

/* Onboarding showcase (Figma Onboarding step 4b 279:2469) | /components only */
export const ONBOARDING_SAMPLE = {
  first: "Sam",
  fields: ["User research", "UI", "UX", "Motion design"],
  study: "MFA Graphic Design Student",
  site: "samdesigns.co",
  workspace: "Sam’s Design Hub",
  tools: ["figma", "canva", "sketch", "gdocs", "framer"],
};
