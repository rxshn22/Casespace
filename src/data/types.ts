/*
  Domain types | shared by the app store, aiService and the screens
  The app's content always comes from the user (what they type, upload, connect and decide)
  Sample content for the /components showcase lives in sample.ts and is never read by app screens
*/
import type { StageState } from "../components/ui/Progress";

export type User = { id: string; name: string; fullName?: string; email?: string; plan: "Free" | "Pro"; avatarSrc?: string; workspace?: string };

/** one onboarding answer: what the user gave, or that they skipped it */
export type Answer<T> = { skipped: true } | { skipped: false; value: T };

/** what the user told onboarding (Figma Onboarding 244:1259) | undefined = not reached yet */
export type OnboardingAnswers = {
  fields?: Answer<string[]>;
  study?: Answer<string>;
  website?: Answer<{ has: boolean; url?: string }>;
  workspace?: string;
  tools?: Answer<string[]>;
};

export type ProjectStage = "Import" | "Decisions" | "Write" | "Publish";

export type Project = {
  id: string;
  title: string;
  kind: "Team" | "Solo";
  /** e.g. "Fall 2025", "Hackathon" | shown as Tags with the kind */
  term?: string;
  /** what the user said the project is about | goes into every AI prompt for this project */
  summary?: string;
  stages: { label: ProjectStage; state: StageState }[];
  published: boolean;
  siteUrl?: string;
  coverFileId?: string;
  /** the Community template applied to this project: its sections and what each should cover */
  template?: { id: string; name: string; sections: { name: string; prompt: string }[] };
  /** how the case study reads in Preview and on the site */
  layout?: "Text first" | "Visual first" | "Side by side";
  createdAt: string;
  updatedAt: string;
};

export type TimelineColumnId = "research" | "ideas" | "design" | "final";
export type FileSource = "upload" | "figma" | "google-drive" | "notion" | "dropbox";

/** extracted text lives in IndexedDB (services/fileStore), this is the metadata kept in the store */
export type ProjectFile = {
  id: string;
  projectId: string;
  name: string;
  mime: string;
  size: number;
  source: FileSource;
  column?: TimelineColumnId;
  /** "ready" once the text is extracted for AI context, "unsupported" for images and other binaries */
  text: "pending" | "ready" | "unsupported" | "failed";
  /** short line for File Cards, e.g. "Upload | 9 pages" */
  meta?: string;
  addedAt: string;
};

export type DecisionStatus = "Confirmed" | "AI accepted" | "Needs evidence";
export type Decision = {
  id: string;
  projectId: string;
  number: number;
  screen: string;
  decision: string;
  title?: string;
  reason: string;
  evidence: string;
  status: DecisionStatus;
  /** linked evidence: file and the quote the user or the AI found in it */
  evidenceFileId?: string;
  quoteSource?: string;
  quote?: string;
  saved?: string;
  usedIn?: string;
  aiSuggested?: boolean;
  /** the six part rationale from Recover a decision, when it came from there */
  rationale?: RationalePart[];
};

/** an AI suggested reason waiting for Accept, Edit or Reject */
export type ReasonSuggestion = { id: string; projectId: string; decisionId: string; screen: string; reason: string };

export type Ownership = "Mine" | "Shared" | "Teammate’s";
export type ContributionPart = { part: string; owner: Ownership; teammate?: string };
export type Teammate = { name: string; work?: string; email?: string };

export type ReviewSuggestion = {
  id: string;
  category: "Structure" | "Reasoning" | "Impact" | "Role" | "Visuals";
  title: string;
  body: string;
  /** a short phrase copied from the case study, verified, so the preview can mark where the fix goes */
  where?: string;
  /** version 2: what changed, when this suggestion was fixed in the new upload */
  fixedNote?: string;
};
/** a paragraph, heading or image of the case study as an editable doc (services/caseDoc) */
export type DocBlock = { id: string; kind: "title" | "heading" | "text" | "image"; text: string; imageId?: string; ratio?: number };
/** one AI change to the doc, kept so it can be undone | before: the block as it was, ids: the blocks it wrote */
export type DocChange = { id: string; why: string; ids: string[]; before: DocBlock[]; undone?: boolean };
/** version B chat | focus: the text the student highlighted */
export type ReviewChatTurn = { id: string; role: "user" | "assistant"; text: string; focus?: string; changes?: DocChange[]; failed?: boolean };

export type ReviewScore = { label: string; value: number; /** why it got this score and what would raise it */ why?: string };
export type ReadLevel = "Weak" | "Okay" | "Strong";

export type Review = {
  id: string;
  /** the uploaded case study being reviewed */
  fileId: string;
  fileName: string;
  createdAt: string;
  scores?: ReviewScore[];
  suggestions?: ReviewSuggestion[];
  howItReads?: { label: string; level: ReadLevel; /** why it got that rating */ why?: string }[];
  feedback: Record<string, "applied" | "dismissed">;
  /** the case study text that was reviewed | a pasted link keeps the text read from the page */
  text?: string;
  /** the text with applied suggestions, what Download new version saves */
  revised?: string;
  link?: string;
  status?: "reading" | "ready" | "failed";
  error?: string;
  /** 1 for the first upload, 2+ after Upload new version */
  version?: number;
  /** the version before this one, kept to show 7 → 8/10 and what got fixed */
  previous?: { fileName: string; scores: ReviewScore[]; suggestions: ReviewSuggestion[] };
  /** user test | A: suggestions you accept one by one | B: the AI fixes it in one go and you chat about it */
  mode?: "A" | "B";
  /** the case study as an editable doc, what Export PDF saves */
  doc?: DocBlock[];
  /** version A: the first scores, so the tiles can show 4 → 6/10 as fixes go in */
  baseScores?: ReviewScore[];
  /** version A: the change each applied suggestion made, so it can be undone */
  appliedChanges?: Record<string, DocChange>;
  /** version B: the conversation, its first answer holds the one go fix */
  chat?: ReviewChatTurn[];
};

export type ConnectionId = "figma" | "framer" | "sketch" | "google-drive" | "notion" | "dropbox";
export type Connection = {
  id: ConnectionId;
  name: string;
  description: string;
  group: "Design tools" | "Files and notes";
  connected: boolean;
  permissions?: { label: string; on: boolean }[];
  connectedAt?: string;
};

/** the student's style kit (Style kit 1040:9999) | applied to Preview and the portfolio site */
export type StyleKit = {
  headingFont: string;
  bodyFont: string;
  accent: string;
  corners: "Sharp" | "Soft" | "Round";
  /** the logo or monogram, kept in this browser's file store */
  logoFileId?: string;
  savedAt?: string;
};

export type ChatTurn = { id: string; role: "user" | "assistant"; content: string; fileIds?: string[]; createdAt: string };
export type Conversation = { id: string; projectId?: string; title: string; turns: ChatTurn[]; createdAt: string };

/* ---------- case study (Editor 763:7936) ---------- */

/** where one sentence came from: a file and the words in it, or a decision in the log */
export type CaseStudySource = { label: string; excerpt: string };
export type CaseStudySentence = { id: string; text: string; sources: CaseStudySource[] };
export type CaseStudyVisual = { name: string; caption?: string };
export type CaseStudySection = { name: string; sentences: CaseStudySentence[]; visuals: CaseStudyVisual[] };
export type CaseStudyVersion = { title: string; subtitle: string; sections: CaseStudySection[]; writtenAt: string };
/** the Short and Long versions the writer made, kept per project */
export type CaseStudy = { Short?: CaseStudyVersion; Long?: CaseStudyVersion };

/* ---------- visuals (Visuals 1364:31877) ---------- */

export type MockupStyle = "Laptop and phone" | "Laptop only" | "Phone only";
export type ExportSize = "Web | 1600 px" | "Web | 2x" | "PDF | A4";
/** a caption for one screen, with the file it came from when the AI found one */
export type VisualCaption = { text: string; source?: string };
export type ProjectVisuals = {
  /** screen names picked for mockups */
  picked: string[];
  style: MockupStyle;
  /** set once Generate mockups ran | the images are drawn again from the screens on each visit */
  generated: boolean;
  exportSize: ExportSize;
  captions: Record<string, VisualCaption>;
};

/* ---------- portfolio site (Publish 1364:29722, templates 1451:21383, site 1482:21681) ---------- */

export type SiteTemplate = "Catalogue" | "Story" | "Index";
export type SiteSettings = {
  /** casespace.site/<slug> */
  slug: string;
  template: SiteTemplate;
  /** the big line at the top of the site, the student's own words */
  headline: string;
  /** projects on the site, in the order of the Include on site list */
  include: Record<string, boolean>;
  /** which version of each case study the site shows */
  lengths: Record<string, "Short" | "Long">;
  domain?: { name: string; verified: boolean };
  publishedAt?: string;
};

/* ---------- Recover a decision (1540:27276 to 1653:29147) ---------- */

export type RecoverQuote = { source: string; quote: string };
/** what the AI found in the student's files to pre-fill the six questions | every field comes from their files */
export type RecoverDraft = {
  /** the decision in a few words, for example Map to list view */
  decision: string;
  q1: { question: string; hint: string; quotes: RecoverQuote[]; chips: string[] };
  q2: { question: string; hint: string; before?: string; after?: string; chips: string[]; placeholder: string };
  q3: { question: string; hint: string; options: { name: string; detail: string }[]; placeholder: string };
  q4: { question: string; hint: string; evidence: { name: string; detail: string; strong: boolean }[] };
  q5: { question: string; hint: string; gained: string[]; gaveUp: string[] };
  q6: { question: string; hint: string; metrics: { label: string; before: string; after: string; source: string }[] };
};
export type RecoverMetric = { label: string; before: string; after: string; source?: string };
export type RecoverAnswer = {
  text: string;
  /** picked explorations (Q3), evidence (Q4) | kept trade-offs (Q5) as "+ item" and "- item" */
  picks: string[];
  metrics?: RecoverMetric[];
  skipped?: boolean;
};
export type RationalePart = { label: string; body: string; source?: string };
export type RecoverSession = {
  projectId: string;
  draft: RecoverDraft;
  answers: Record<number, RecoverAnswer>;
  rationale?: RationalePart[];
  startedAt: string;
};

/** a short version the student saved to a project (Make a short version 479:3954) */
export type ShortVersion = { id: string; projectId: string; format: string; words: number; tone: string; text: string; savedAt: string };
