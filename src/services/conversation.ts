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
  evidenceIntro?: string;
  evidence?: Quote;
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
      steps?: { label: string; done: boolean }[];
      /** the model's own thought summary, streamed (Gemini) */
      thinking?: string;
      startedAt?: number;
      /** how long it thought before the answer started */
      thoughtMs?: number;
    };

export const SEPARATOR = "###";

const MODE_HINT: Record<AiMode, string> = {
  files:
    "The student shared files or a project | Sort every attached file into Research, Ideas, Design or Final | List what is missing for a case study | If they ask why something was decided, find the evidence in their files and suggest the reason",
  review:
    "The student wants their case study reviewed the way a design hiring manager would | Name the 3 most important problems as gaps | Quote their strongest page | The card is the next step, a full review",
  short:
    "The student wants a short version of their project | Write it only from facts in their context, credit teammates | The card is the draft itself with its word count",
};

const FORMAT = `ANSWER FORMAT | always two parts
PART 1 | one to three short sentences to the student, plain text, no markdown, no lists
The first sentence says what you read and found, for example "I read your case study, 12 pages | Three things stand out:"
End with a colon when the gaps list follows
Then a line with exactly ${SEPARATOR}
PART 2 | one JSON object and nothing after it, no code fence:
{"mode":"files|review|short","title":"project name, under 5 words","gaps":["what is missing or weak, under 9 words"],"evidenceIntro":"one sentence that leads into the quote","evidence":{"source":"file name, page N","quote":"words copied exactly from that file"},"strongest":{"source":"file name, page N","quote":"copied exactly"},"card":CARD,"followups":["3 next things the student could ask, under 6 words each"],"sort":{"Research":["file name"],"Ideas":[],"Design":[],"Final":[]},"decisions":0,"images":0}
CARD is one of
{"type":"reason","screen":"screen or feature","decision":"what was decided","text":"the reason, under 20 words"} | when the student asks why something was decided and a file supports it
{"type":"draft","title":"project name | N words","text":"the short version"} | in short mode
{"type":"next","text":"what a full review would give them, under 18 words"} | in review mode
or null
mode is what the student needs now: files to sort files or recover a decision, review for feedback on a case study, short for a short version
Use null or [] for anything the context does not support | gaps has 0 to 4 items | quotes must be copied word for word from STUDENT CONTEXT
sort lists only real file names from STUDENT CONTEXT | decisions counts design decisions the case study states | images counts images or screens it mentions`;

/** the student's context plus every attachment's text, within a character budget */
export async function conversationContext(state: AppState, projectId: string | undefined, attachments: Attachment[], budget = 26_000) {
  const parts: string[] = [];
  const project = projectId ? await buildContext(state, { projectId, budget: Math.floor(budget / 2) }) : null;
  if (project?.text) parts.push(project.text);
  else if (state.user) parts.push(`STUDENT | ${state.user.fullName ?? state.user.name}`);

  const others = state.projects.filter((p) => p.id !== projectId).map((p) => p.title);
  if (others.length) parts.push(`OTHER PROJECTS | ${others.join(" | ")}`);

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
    { role: "system", content: systemPrompt(context, `${MODE_HINT[mode]}\n\n${FORMAT}`) },
    ...history.map((m, i) => (i === lastUser && images.length ? { ...m, images } : m)),
  ];
  const r = await streamMessages(messages, (soFar) => onReply(parseReply(soFar, context, true)), { maxTokens: 1100, signal, onThought });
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
  return q && source && quoteIsReal(q, context) ? { source, quote: q } : undefined;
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

  return {
    prose,
    mode: modeValue === "files" || modeValue === "review" || modeValue === "short" ? modeValue : undefined,
    title: str(o.title, 60) || undefined,
    gaps: list(o.gaps, 4),
    evidenceIntro: str(o.evidenceIntro, 160) || undefined,
    evidence: quote(o.evidence, context),
    strongest: quote(o.strongest, context),
    card: parsedCard,
    followups: list(o.followups, 3, 48),
    sort,
    decisions: num(o.decisions),
    images: num(o.images),
  };
}
