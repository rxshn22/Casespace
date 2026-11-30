import type { CaseStudySection, CaseStudySentence, CaseStudySource, CaseStudyVersion, Decision } from "../data/types";
import { streamMessages, systemPrompt, type AiResult } from "./aiService";
import { quoteIsReal } from "./conversation";

/*
  Case study writer (Editor 763:7936)
  Writes the Short or Long case study from the student's own context: files, decisions, role line, who did what
  Every sentence carries its sources | a file quote must be in the files word for word and a decision must exist,
  or the source is dropped | a section with nothing behind it says what is missing ("To add: ...") instead of inventing
  The Writer chips and the Ask the writer field rewrite the selected sentence, or the whole section when none is selected
*/

export type Length = "Short" | "Long";

/** a sentence that names a gap rather than a fact | shown dimmed in the editor */
export const isGap = (text: string) => /^to add:/i.test(text.trim());

const LENGTH_RULE: Record<Length, string> = {
  Short: "Short version: 1 or 2 sentences per section, each under 30 words | about 250 words in all",
  Long: "Long version: 3 to 5 sentences per section, each under 40 words | about 700 words in all",
};

const SENTENCE_RULES = `Rules for every sentence:
- It comes from the context only: the files, DECISIONS, ROLE, WHO DID WHAT and what the student said about the project
- Never invent numbers, quotes, people, research methods or results | when the context does not say it, do not write it
- I for the student's own work, we for team work | name the teammate for their parts from WHO DID WHAT
- Plain words a hiring manager reads fast | no buzzwords, no "seamless", "intuitive", "leveraged"
- No period at the end | join two short facts with " | "
- When a section has nothing in the context, write one sentence starting with "To add:" that says what is missing and what to upload, for example "To add: what changed after launch | upload your usability test results"
sources: up to 2 per sentence, [] when no single source backs it
- a file: {"source":"file name, page N","quote":"8 to 40 words copied exactly from that file"}
- a decision: {"source":"Decision log #N","quote":"the decision or its reason exactly as written in DECISIONS"}`;

const writerFormat = (sections: string[], length: Length, screens: string[], guide?: Record<string, string>) => `Write the student's portfolio case study
Sections, in this order: ${sections.join(" | ")}${
  guide && Object.keys(guide).length
    ? `\nWhat each section covers, from the template the student picked:\n${sections.map((n) => (guide[n] ? `${n} | ${guide[n]}` : "")).filter(Boolean).join("\n")}`
    : ""
}
${LENGTH_RULE[length]}
Reply with one JSON object and nothing else, no code fence:
{"title":"the outcome in under 9 words, for example Getting students to their stop on time","subtitle":"what they did, team size and term, for example UX research and design, team of 3, Fall 2025","sections":[{"name":"Overview","sentences":[{"text":"...","sources":[]}],"visuals":[]}]}
${SENTENCE_RULES}
visuals: up to 2 names per section, copied exactly from SCREENS, only where the screen shows what the section says, mostly Key decisions and Solution | [] otherwise
SCREENS
${screens.length ? screens.join("\n") : "none"}`;

/* ---------- parsing ---------- */

const str = (v: unknown, max = 400) =>
  typeof v === "string"
    ? v
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\s*(\.\.\.|…|\.)$/u, "")
        .slice(0, max)
    : "";

const sentenceId = () => `s_${crypto.randomUUID().slice(0, 8)}`;

function json(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** keeps a source only when it is real: a decision that exists, or a quote that is in the files word for word */
function source(v: unknown, context: string, decisions: Decision[]): CaseStudySource | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const label = str(o.source, 120);
  const quote = str(o.quote, 320).replace(/^[“"']+|[”"']+$/g, "");
  if (!label) return undefined;
  const n = /decision log #?(\d+)/i.exec(label);
  if (n) {
    const d = decisions.find((x) => x.number === Number(n[1]));
    if (!d) return undefined;
    const saved = d.saved ? ` ${d.saved}` : "";
    return { label: `Decision log #${d.number}`, excerpt: `${d.decision} | ${d.status}${saved}` };
  }
  if (!quote || !quoteIsReal(quote, context)) return undefined;
  return { label, excerpt: `“${quote}”` };
}

function sentences(v: unknown, context: string, decisions: Decision[]): CaseStudySentence[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x): CaseStudySentence | null => {
      const o = typeof x === "string" ? { text: x } : x && typeof x === "object" ? (x as Record<string, unknown>) : null;
      const text = o ? str(o.text, 400) : "";
      if (!text) return null;
      const sources = Array.isArray(o?.sources) ? o.sources.map((s) => source(s, context, decisions)).filter((s) => s !== undefined).slice(0, 3) : [];
      return { id: sentenceId(), text, sources };
    })
    .filter((s) => s !== null);
}

const visuals = (v: unknown, screens: string[]) => {
  if (!Array.isArray(v)) return [];
  const byName = new Map(screens.map((s) => [s.toLowerCase(), s]));
  return [...new Set(v.map((x) => byName.get(str(x, 120).toLowerCase())).filter((x) => x !== undefined))].slice(0, 2).map((name) => ({ name }));
};

/** how many sections the answer has started so far, for the progress steps while it streams */
export const sectionsSoFar = (raw: string) => (raw.match(/"name"\s*:/g) ?? []).length;

/* ---------- writer ---------- */

type WriteInput = { sections: string[]; length: Length; context: string; decisions: Decision[]; screens: string[]; guide?: Record<string, string> };

export async function writeCaseStudy(
  { sections, length, context, decisions, screens, guide }: WriteInput,
  onProgress: (sectionsStarted: number) => void,
  signal?: AbortSignal,
): Promise<AiResult<CaseStudyVersion>> {
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, writerFormat(sections, length, screens, guide)) },
      { role: "user", content: `Write the ${length.toLowerCase()} version now` },
    ],
    (soFar) => onProgress(sectionsSoFar(soFar)),
    { maxTokens: length === "Long" ? 3200 : 1800, signal, temperature: 0.35 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  const list = o && Array.isArray(o.sections) ? (o.sections as unknown[]) : null;
  if (!o || !list) return { ok: false, error: "bad-response", message: "The writer's answer came back in a shape we could not read | Try again" };
  const byName = new Map(
    list
      .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
      .map((x) => [str(x.name, 60).toLowerCase(), x] as const),
  );
  const out: CaseStudySection[] = sections.map((name) => {
    const x = byName.get(name.toLowerCase());
    return { name, sentences: x ? sentences(x.sentences, context, decisions) : [], visuals: x ? visuals(x.visuals, screens) : [] };
  });
  if (!out.some((s) => s.sentences.length)) return { ok: false, error: "bad-response", message: "The writer came back empty | Try again" };
  return {
    ok: true,
    text: str(o.title, 120),
    data: { title: str(o.title, 120) || "Case study", subtitle: str(o.subtitle, 160), sections: out, writtenAt: new Date().toISOString() },
  };
}

/* ---------- Writer chips and Ask the writer ---------- */

async function askJson(context: string, format: string, user: string, maxTokens: number, signal?: AbortSignal) {
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, format) },
      { role: "user", content: user },
    ],
    () => undefined,
    { maxTokens, signal, temperature: 0.3 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  return o ? ({ ok: true, text: r.text, data: o } as const) : ({ ok: false, error: "bad-response", message: "The writer's answer came back in a shape we could not read | Try again" } as const);
}

const ONE_SENTENCE = `Reply with one JSON object and nothing else, no code fence:
{"text":"the new sentence","sources":[]}
${SENTENCE_RULES}`;

/** Shorten, Add evidence or an Ask the writer instruction, on one sentence | keeps its sources unless the writer finds better */
export async function rewriteSentence(
  input: { section: string; sentence: CaseStudySentence; instruction: string },
  context: string,
  decisions: Decision[],
  signal?: AbortSignal,
): Promise<AiResult<CaseStudySentence>> {
  const current = input.sentence.sources.map((s) => `${s.label} | ${s.excerpt}`).join("\n") || "none";
  const r = await askJson(
    context,
    ONE_SENTENCE,
    `SECTION | ${input.section}\nSENTENCE | ${input.sentence.text}\nITS SOURCES\n${current}\nDO THIS | ${input.instruction}`,
    700,
    signal,
  );
  if (!r.ok) return r;
  const text = str(r.data.text, 400);
  if (!text) return { ok: false, error: "bad-response", message: "The writer came back empty | Try again" };
  const found = Array.isArray(r.data.sources) ? r.data.sources.map((s) => source(s, context, decisions)).filter((s) => s !== undefined) : [];
  // new sources first, then the ones it had, no repeats
  const seen = new Set<string>();
  const sources = [...found, ...input.sentence.sources].filter((s) => (seen.has(s.label + s.excerpt) ? false : (seen.add(s.label + s.excerpt), true))).slice(0, 3);
  return { ok: true, text, data: { id: input.sentence.id, text, sources } };
}

export const INSTRUCTIONS = {
  Shorten: "Make it about half as long, keep every fact that matters and keep it true",
  "Add evidence":
    "Find the strongest quote or decision in the context that backs this sentence and add it to sources | you may tighten the sentence so it matches the evidence | if nothing backs it, keep the text and return sources []",
} as const;

const SECTION_FORMAT = (length: Length) => `Rewrite one section of the case study
${LENGTH_RULE[length]}
Reply with one JSON object and nothing else, no code fence:
{"sentences":[{"text":"...","sources":[]}]}
${SENTENCE_RULES}`;

/** Ask the writer with no sentence selected: rewrites the whole section */
export async function rewriteSection(
  input: { section: CaseStudySection; instruction: string; length: Length },
  context: string,
  decisions: Decision[],
  signal?: AbortSignal,
): Promise<AiResult<CaseStudySentence[]>> {
  const now = input.section.sentences.map((s) => s.text).join("\n") || "empty";
  const r = await askJson(context, SECTION_FORMAT(input.length), `SECTION | ${input.section.name}\nNOW\n${now}\nDO THIS | ${input.instruction}`, 1400, signal);
  if (!r.ok) return r;
  const list = sentences(r.data.sentences, context, decisions);
  if (!list.length) return { ok: false, error: "bad-response", message: "The writer came back empty | Try again" };
  return { ok: true, text: list.map((s) => s.text).join(" | "), data: list };
}

const CAPTION_FORMAT = `Write a caption for each screen
Each caption under 18 words: what the user can do on the screen and why it matters, from the context only | no period at the end
Reply with one JSON object and nothing else, no code fence:
{"captions":[{"screen":"exact screen name","caption":"..."}]}`;

/** Write captions: one caption per visual in the section | screen images go to Gemini when there are any */
export async function writeCaptions(
  input: { section: string; screens: { name: string; image?: string }[] },
  context: string,
  signal?: AbortSignal,
): Promise<AiResult<Record<string, string>>> {
  const images = input.screens.map((s) => s.image).filter((x): x is string => !!x?.startsWith("data:"));
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, CAPTION_FORMAT) },
      {
        role: "user",
        content: `SECTION | ${input.section}\nSCREENS\n${input.screens.map((s) => s.name).join("\n")}${images.length ? "\nThe screen images are attached in the same order" : ""}`,
        images: images.length ? images : undefined,
      },
    ],
    () => undefined,
    { maxTokens: 600, signal, temperature: 0.3 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  const list = o && Array.isArray(o.captions) ? (o.captions as unknown[]) : [];
  const names = new Map(input.screens.map((s) => [s.name.toLowerCase(), s.name]));
  const out: Record<string, string> = {};
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const c = x as Record<string, unknown>;
    const name = names.get(str(c.screen, 120).toLowerCase());
    const caption = str(c.caption, 200);
    if (name && caption) out[name] = caption;
  }
  if (!Object.keys(out).length) return { ok: false, error: "bad-response", message: "The writer did not come back with captions | Try again" };
  return { ok: true, text: Object.values(out).join(" | "), data: out };
}

/** the case study as plain text, for the Review screen and the PDF later */
export const caseStudyText = (v: CaseStudyVersion) =>
  [v.title, v.subtitle, ...v.sections.flatMap((s) => [s.name, ...s.sentences.filter((x) => !isGap(x.text)).map((x) => x.text)])].filter(Boolean).join("\n");
