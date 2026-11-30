import type { AiMode } from "../app/paths";
import type { AppState } from "../store/AppStore";
import { streamMessages, systemPrompt, type AiResult, type Msg } from "./aiService";
import { buildContext } from "./context";

/*
  AI conversation (/ai/:mode) | the model writes a short answer for the student, then a JSON block the screen
  turns into Gap List, Evidence Card, the suggestion card, follow-up chips, the right rail counts and where to go next
  Every quote is checked against the student's own text before it is shown, a quote that is not there is dropped
*/

export type Attachment = {
  id: string;
  name: string;
  source: "upload" | "figma" | "drive";
  /** extracted text, null while reading or when it could not be read */
  text: string | null;
  status: "reading" | "ready" | "unreadable";
  pages?: number;
  frames?: string[];
  url?: string;
  /** why it could not be read, and what fixes it */
  problem?: { message: string; fix?: "figma-token" };
  /** screens or uploaded images as data URIs, sent to models that can see (Gemini through the Worker) */
  images?: { name: string; uri: string }[];
  /** the upload itself, kept so it can be saved into a project */
  file?: File;
};

export type Quote = { source: string; quote: string };

export type ReplyCard =
  | { type: "reason"; screen: string; decision: string; text: string }
  | { type: "draft"; title: string; text: string }
  | { type: "next"; text: string };

export type Reply = {
  /** the sentences the student reads, streamed in */
  prose: string;
  mode?: AiMode;
  title?: string;
  gaps: string[];
  gapsIntro?: string;
  evidenceIntro?: string;
  evidence?: Quote;
  strongestIntro?: string;
  strongest?: Quote;
  card?: ReplyCard;
  followups: string[];
  /** file names by stage, for "Found in your files" */
  sort?: Record<"Research" | "Ideas" | "Design" | "Final", string[]>;
  decisions?: number;
  images?: number;
};

export type Turn =
  | { id: string; role: "user"; text: string; attachmentIds: string[] }
  | {
      id: string;
      role: "assistant";
      status: "loading" | "streaming" | "done" | "error";
      reply: Reply;
      error?: string;
      errorMessage?: string;
      /** what it is doing, in order: reading files, opening Figma, looking at screens */
      steps?: { label: string; done: boolean; /** a step of the answer itself (sending, waiting, writing), redone on Try again */ live?: boolean }[];
      /** the model's own thought summary, streamed (Gemini) */
      thinking?: string;
      startedAt?: number;
      /** how long it thought before the answer started */
      thoughtMs?: number;
    };

export const SEPARATOR = "###";

const MODE_HINT: Record<AiMode, string> = {
  files:
    "Right now the student is asking about their project, their files, their design or a decision they made | Answer exactly that | When files are attached, also sort them into Research, Ideas, Design or Final | If they ask why something was decided, find the evidence and suggest the reason",
  review:
    "Right now the student wants feedback on a case study, the way a design hiring manager would read it | Name the most important problems as gaps | Point to the strongest result or decision they show",
  short:
    "Right now the student wants a short version of their project | Write it only from facts in their context, credit teammates",
};

/* who the AI is in the conversation | facts come from the student, judgement is the AI's own and says so */
const MENTOR = `YOU ARE a senior product designer mentoring a design student on their own project
You can answer anything about their design: why a decision was made, whether it holds up, trade-offs and alternatives,
layout, visual hierarchy, typography, color and contrast, accessibility (WCAG 2.2, contrast 4.5:1 for body text),
interaction patterns, flows, information architecture, usability results and what they mean, and how to tell it in a case study
FACTS vs JUDGEMENT: facts about their project (what they did, tested, found, decided, and the numbers) come ONLY from STUDENT CONTEXT and the screen images
Your design knowledge and judgement are welcome: give a clear opinion, name the principle behind it, and say "my take" when it is your view, not their evidence
When they ask why they decided something: find the reason in their files or decisions, and if it is not there, say so, offer the most likely reasons as questions for them to confirm, and never present a guess as their reason
When they ask about a screen: look at the screen images, name the screen and the exact element, say what works and what to change
Push back when a decision does not hold up, the way a good mentor would, and say what evidence would settle it
Remember the whole conversation: follow-ups like "why" or "what about the other one" refer to what was just discussed`;

const FORMAT = `HOW TO ANSWER
Think first: what exactly did the student ask, what in their files answers it, and what would a design mentor tell them next
Answer the question they asked, not a template | If they ask what something showed, give the actual findings with the numbers from their files
Be specific to their project: name the screens, tasks, participants, numbers and decisions you found | Never generic advice that fits any project

ANSWER FORMAT | always two parts
PART 1 | the answer, plain text, no markdown, no bullet symbols | 2 to 5 sentences for a simple question, up to 3 short paragraphs (blank line between) for a critique or a why question
Lead with the direct answer, then what it means for their case study | Put a colon at the end only when what follows is the gaps list
Then a line with exactly ${SEPARATOR}
PART 2 | one JSON object and nothing after it, no code fence:
{"mode":"files|review|short","title":"project name, under 5 words","gaps":[],"gapsIntro":"","evidence":null,"strongest":null,"card":null,"followups":[],"sort":{"Research":[],"Ideas":[],"Design":[],"Final":[]},"decisions":0,"images":0}

FIELDS | every field is optional, leave it null or [] unless it truly adds something the answer does not already say
mode | files, review or short | short ONLY when the student asked for a short version, summary, blurb, post or bullets | review ONLY when they asked for feedback on a case study | otherwise files
gaps | 0 to 4 things missing or weak that block a strong case study, each an action under 9 words, for example "Add quotes from the 4 testers" | never repeat what PART 1 says
gapsIntro | one short sentence before the gaps when PART 1 does not already lead into them, for example "To make this section stronger:"
evidence | {"intro":"what this quote proves, one sentence","source":"file name, page or screen","quote":"copied word for word"} | ONLY a finding, result, user quote or stated reason that backs up your answer | never a heading, a label, a chart title, an instruction or a question from a test script
strongest | review mode only | {"intro":"why it works, one sentence","source":"file name, page or screen","quote":"copied word for word"} | a full sentence that shows a result or decision, never a title
card | one of
  {"type":"reason","screen":"screen or feature","decision":"what was decided","text":"the reason, under 20 words"} | ONLY when the student asks why something was decided and a file supports the reason
  {"type":"draft","title":"project name | N words","text":"the short version"} | ONLY in short mode
  {"type":"next","text":"what a full review would give them, under 18 words"} | ONLY in review mode
followups | 3 next questions the student would really ask about THIS project, under 6 words each, phrased as the student
sort | only real file names from STUDENT CONTEXT | decisions | design decisions the case study states | images | images or screens it shows
Quotes must be copied word for word from STUDENT CONTEXT, quotes that are not there are thrown away`;

/** the student's context plus every attachment's text, within a character budget */
export async function conversationContext(state: AppState, projectId: string | undefined, attachments: Attachment[], budget = 26_000) {
  const parts: string[] = [];
  const project = projectId ? await buildContext(state, { projectId, budget: Math.floor(budget / 2) }) : null;
  if (project?.text) parts.push(project.text);
  else if (state.user) parts.push(`STUDENT | ${state.user.fullName ?? state.user.name}`);

  // the student's other work, so questions about any project or past decision can be answered
  const others = state.projects.filter((p) => p.id !== projectId);
  if (others.length)
    parts.push("OTHER PROJECTS\n" + others.map((p) => [p.title, p.kind, p.term, p.summary].filter(Boolean).join(" | ")).join("\n"));
  const otherDecisions = state.decisions.filter((d) => d.projectId !== projectId).slice(0, 40);
  if (otherDecisions.length) {
    const titles = new Map(state.projects.map((p) => [p.id, p.title]));
    parts.push(
      "DECISIONS IN OTHER PROJECTS\n" +
        otherDecisions.map((d) => `${titles.get(d.projectId) ?? "project"} | ${d.screen} | ${d.decision} | reason: ${d.reason || "none yet"} | evidence: ${d.evidence || "none"}`).join("\n"),
    );
  }

  const ready = attachments.filter((a) => a.status === "ready" && a.text);
  const seen = attachments.filter((a) => a.images?.length);
  const unread = attachments.filter((a) => a.status !== "ready");
  if (attachments.length) {
    parts.push(
      "ATTACHED\n" +
        attachments
          .map((a) => {
            const words = a.text ? a.text.split(/\s+/).filter(Boolean).length : 0;
            const facts = [label(a), a.pages ? `${a.pages} pages` : "", a.frames?.length ? `${a.frames.length} screens` : "", words ? `${words} words` : "", a.status === "ready" ? "" : "could not be read"];
            return facts.filter(Boolean).join(" | ");
          })
          .join("\n"),
    );
  }
  let left = budget - parts.join("\n\n").length;
  for (const a of ready) {
    const share = Math.max(2000, Math.floor(left / Math.max(1, ready.length)));
    const text = a.text!.length > share ? `${a.text!.slice(0, share)}\n[cut, ${a.text!.length - share} more characters]` : a.text!;
    parts.push(`FILE TEXT | ${label(a)}\n${text}`);
    left -= text.length;
  }
  if (seen.length)
    parts.push(
      `SCREEN IMAGES | attached to the latest message, in this order: ${seen.flatMap((a) => a.images!.map((i) => `${label(a)} | ${i.name}`)).join(" ; ")} | look at them for layout, hierarchy and visual decisions, name the screen you mean`,
    );
  if (unread.length) parts.push(`NOT READ | ${unread.map(label).join(" | ")} | tell the student what to do so you can read them`);
  return parts.join("\n\n");
}

export const label = (a: Attachment) => (a.source === "figma" ? `Figma: ${a.name}` : a.name);

/** sends the conversation and streams the reply, prose first */
export async function converse(
  history: { role: "user" | "assistant"; content: string }[],
  context: string,
  mode: AiMode,
  onReply: (r: Reply) => void,
  signal?: AbortSignal,
  images: string[] = [],
  onThought?: (soFar: string) => void,
): Promise<AiResult<Reply>> {
  // images ride on the newest user message, so every follow-up still sees the screens
  const lastUser = history.map((m) => m.role).lastIndexOf("user");
  const messages: Msg[] = [
    { role: "system", content: systemPrompt(context, `${MENTOR}\n\n${MODE_HINT[mode]}\n\n${FORMAT}`) },
    ...history.map((m, i) => (i === lastUser && images.length ? { ...m, images } : m)),
  ];
  const r = await streamMessages(messages, (soFar) => onReply(parseReply(soFar, context, true)), { maxTokens: 1500, signal, onThought });
  if (!r.ok) return r;
  const reply = parseReply(r.text, context, false);
  if (!reply.prose) return { ok: false, error: "bad-response", message: "The AI answer came back empty | Try again" };
  return { ok: true, text: reply.prose, data: reply };
}

/* ---------- parsing ---------- */

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[“”"‘’'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** true when the quote really is in the student's text */
export function quoteIsReal(quote: string, context: string) {
  const q = norm(quote);
  return q.length >= 8 && norm(context).includes(q);
}

const str = (v: unknown, max = 400) => (typeof v === "string" ? clean(v).slice(0, max) : "");
const clean = (s: string) => s.replace(/\s*(\.\.\.|…|\.)\s*$/u, "").replace(/\s+/g, " ").trim();
const list = (v: unknown, n: number, max = 80) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);

function quote(v: unknown, context: string): Quote | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const q = str(o.quote, 300).replace(/^[“"']+|[”"']+$/g, "");
  const source = str(o.source, 120);
  // a quote has to say something: no questions from a test script, no headings or chart titles
  const words = q.split(/\s+/).filter(Boolean).length;
  const looksLikeTitle = words < 7 || /\?\s*$/.test(q) || (!/[.!,;:]/.test(q) && words < 10);
  return q && source && !looksLikeTitle && quoteIsReal(q, context) ? { source, quote: q } : undefined;
}

export function parseReply(raw: string, context: string, partial: boolean): Reply {
  const cut = raw.indexOf(SEPARATOR);
  let prose = (cut === -1 ? raw : raw.slice(0, cut)).replace(/```[a-z]*\s*$/i, "");
  // while streaming, hide a separator that has only half arrived
  if (partial && cut === -1) prose = prose.replace(/#{1,2}\s*$/, "");
  prose = prose
    .split("\n")
    .map((l) => l.replace(/^#+\s*|\*\*/g, "").replace(/\s*\.$/, "").trimEnd())
    .join("\n")
    .replace(/^part 1\s*\|?\s*/i, "")
    .trim();

  const empty: Reply = { prose, gaps: [], followups: [] };
  if (cut === -1 || partial) return empty;

  const json = raw.slice(cut + SEPARATOR.length).replace(/```(json)?/gi, "");
  const start = json.indexOf("{");
  const end = json.lastIndexOf("}");
  if (start === -1 || end <= start) return empty;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(json.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return empty;
  }

  const modeValue = str(o.mode);
  const card = o.card && typeof o.card === "object" ? (o.card as Record<string, unknown>) : null;
  let parsedCard: ReplyCard | undefined;
  if (card?.type === "reason" && str(card.text)) parsedCard = { type: "reason", screen: str(card.screen, 80), decision: str(card.decision, 160), text: str(card.text, 240) };
  else if (card?.type === "draft" && str(card.text)) parsedCard = { type: "draft", title: str(card.title, 80), text: str(card.text, 2000) };
  else if (card?.type === "next" && str(card.text)) parsedCard = { type: "next", text: str(card.text, 200) };

  const sortIn = o.sort && typeof o.sort === "object" ? (o.sort as Record<string, unknown>) : null;
  const sort = sortIn
    ? {
        Research: list(sortIn.Research, 200, 200),
        Ideas: list(sortIn.Ideas, 200, 200),
        Design: list(sortIn.Design, 200, 200),
        Final: list(sortIn.Final, 200, 200),
      }
    : undefined;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : undefined);

  const intro = (v: unknown) => (v && typeof v === "object" ? str((v as Record<string, unknown>).intro, 200) || undefined : undefined);
  const mode = modeValue === "files" || modeValue === "review" || modeValue === "short" ? modeValue : undefined;
  const evidence = quote(o.evidence, context);
  // the strongest page only belongs to a case study review
  const strongest = mode === "review" ? quote(o.strongest, context) : undefined;
  const sameQuote = evidence && strongest && norm(evidence.quote) === norm(strongest.quote);
  // cards only where they belong: a draft in short mode, the next step in review mode
  const cardFits = parsedCard && (parsedCard.type === "reason" || (parsedCard.type === "draft" && mode === "short") || (parsedCard.type === "next" && mode === "review"));

  return {
    prose,
    mode,
    title: str(o.title, 60) || undefined,
    gaps: list(o.gaps, 4),
    gapsIntro: str(o.gapsIntro, 120) || undefined,
    evidenceIntro: evidence ? intro(o.evidence) || str(o.evidenceIntro, 160) || undefined : undefined,
    evidence,
    strongestIntro: sameQuote ? undefined : intro(o.strongest),
    strongest: sameQuote ? undefined : strongest,
    card: cardFits ? parsedCard : undefined,
    followups: list(o.followups, 3, 48),
    sort,
    decisions: num(o.decisions),
    images: num(o.images),
  };
}
