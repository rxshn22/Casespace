/*
  aiService (Guidelines.md section 6)
  Components never call an AI API directly: they call these functions through useAi() (services/useAi.ts),
  which builds the context from the user's own project, files and decisions.

  NO SCRIPTED ANSWERS. Every answer comes from a live model reading the user's context.
  When AI is not connected or a call fails, the result says so ({ ok: false, error, message })
  and the screen shows that state with a way to fix it (open AI settings, try again). It never fakes an answer.

  Live AI, two ways
  1. Casespace AI Worker (default, AI_PROXY): a Cloudflare Worker (worker/casespace-ai.js) holds the Gemini key, so
     signed in users need no token | the app sends a native Gemini request body, the Worker adds the key
  2. The user's own Hugging Face token (AI settings, optional override): OpenAI compatible chat completions at
     https://router.huggingface.co/v1/chat/completions
  NEVER hard-code a token: GitHub Pages sites are public and anyone can read the bundled code
*/
import type { ReadLevel, ReviewScore, ReviewSuggestion } from "../data/types";

/* ---------- settings ---------- */

export type AiSettings = { token: string; model: string };

const SETTINGS_KEY = "casespace:ai";
export const HF_ENDPOINT = "https://router.huggingface.co/v1/chat/completions";
/* listed for Hugging Face Inference Providers in their docs | append ":provider" to pin one, for example ":cerebras" */
export const DEFAULT_MODEL = "meta-llama/Llama-3.1-8B-Instruct";
const TIMEOUT_MS = 60_000;
/* the Worker may try a few Gemini models one after another before the first word comes back, so the first wait is longer */
const FIRST_BYTE_MS = 120_000;

/** the Casespace AI Worker | not a secret, it only answers the Casespace site | VITE_AI_PROXY overrides it */
export const AI_PROXY = ((import.meta.env.VITE_AI_PROXY as string | undefined) ?? "https://casespace-ai.roshanrv22.workers.dev").replace(/\/$/, "");
const useProxy = (s: AiSettings) => !s.token && AI_PROXY.length > 0;

export function getAiSettings(): AiSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<AiSettings>;
    return { token: typeof saved.token === "string" ? saved.token : "", model: saved.model?.trim() || DEFAULT_MODEL };
  } catch {
    return { token: "", model: DEFAULT_MODEL };
  }
}

export function saveAiSettings(next: Partial<AiSettings>) {
  const merged = { ...getAiSettings(), ...next };
  merged.token = merged.token.trim();
  merged.model = merged.model.trim() || DEFAULT_MODEL;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
  } catch {
    // storage blocked: settings last for this visit only
  }
  listeners.forEach((fn) => fn(merged));
  return merged;
}

export const clearAiToken = () => saveAiSettings({ token: "" });

/** true when AI calls can run: the Casespace AI Worker is set up, or the user saved their own token */
export const isConnected = (s = getAiSettings()) => s.token.length > 0 || AI_PROXY.length > 0;

type Listener = (s: AiSettings) => void;
const listeners = new Set<Listener>();
export function onAiSettingsChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/* ---------- results ---------- */

export type AiError = "not-connected" | "unauthorized" | "model-unavailable" | "rate-limited" | "timeout" | "network" | "bad-response";
export type AiResult<T> = { ok: true; text: string; data: T } | { ok: false; error: AiError; message: string };

/** UI copy for each error | Guidelines: no periods, " | " between facts */
export const AI_ERROR_COPY: Record<AiError, string> = {
  "not-connected": "AI is not set up yet | Ask the Casespace team, or add your own Hugging Face token in AI settings",
  unauthorized: "The AI service did not accept the key | Check the key in the Casespace AI Worker or AI settings",
  "model-unavailable": "This model is not available right now | Pick another model in AI settings",
  "rate-limited": "The AI is busy or out of free requests for today | Try again in a minute",
  timeout: "The AI took too long to answer | Try again",
  network: "Could not reach the AI | Check your connection and try again",
  "bad-response": "The AI answer came back in a shape we could not read | Try again",
};

const fail = <T,>(error: AiError): AiResult<T> => ({ ok: false, error, message: AI_ERROR_COPY[error] });

/* ---------- prompt rules (Guidelines hard rule 2) ---------- */

const RULES = [
  "You are Casespace, an assistant that helps design students turn their class projects into portfolio case studies",
  "Facts about the student's work come ONLY from their context below | Never invent research results, numbers, quotes, people or files | General design knowledge and your own judgement are fine when you say it is your view",
  "If the context does not have what is needed, say exactly what the student should add or upload",
  "Answer in plain sentences, no periods at the end of lines, use \" | \" between short facts",
].join("\n");

const system = (context: string, extra?: string) =>
  [RULES, extra, context ? `STUDENT CONTEXT\n${context}` : "STUDENT CONTEXT\nnone yet"].filter(Boolean).join("\n\n");

/** drops periods and ellipses at line ends, keeps dots inside file names and URLs */
export function cleanText(text: string) {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s*(\.\.\.|…|\.)\s*$/u, "").replace(/\s+·\s+/g, " | "))
    .join("\n")
    .trim();
}

/* ---------- transport ---------- */

export type Msg = { role: "system" | "user" | "assistant"; content: string; /** data URIs, sent only to Gemini */ images?: string[] };

async function complete(messages: Msg[], maxTokens: number, settings = getAiSettings()): Promise<AiResult<string>> {
  if (!isConnected(settings)) return fail("not-connected");
  if (useProxy(settings)) return streamMessages(messages, () => undefined, { maxTokens }, settings);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(HF_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: settings.model, messages: messages.map(({ role, content }) => ({ role, content })), max_tokens: maxTokens, temperature: 0.3, stream: false }),
      signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) return fail("unauthorized");
    if (res.status === 400 || res.status === 404 || res.status === 422) return fail("model-unavailable");
    if (res.status === 402 || res.status === 429) return fail("rate-limited");
    if (!res.ok) return fail(res.status >= 500 ? "model-unavailable" : "bad-response");
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content?.trim();
    if (!content) return fail("bad-response");
    return { ok: true, text: content, data: content };
  } catch (err) {
    return fail(err instanceof DOMException && err.name === "AbortError" ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}

/**
  Streams an answer token by token (OpenAI compatible SSE, stream: true)
  onText gets the whole answer so far after every chunk | falls back to one JSON answer when the provider does not stream
*/
export async function streamMessages(
  messages: Msg[],
  onText: (soFar: string) => void,
  {
    maxTokens = 900,
    signal,
    temperature = 0.3,
    onThought,
    readUrls,
  }: {
    maxTokens?: number;
    signal?: AbortSignal;
    temperature?: number;
    /** the model's thought summary so far, Gemini only */ onThought?: (soFar: string) => void;
    /** lets Gemini open links in the prompt (url_context tool), Gemini only */ readUrls?: boolean;
  } = {},
  settings = getAiSettings(),
): Promise<AiResult<string>> {
  if (!isConnected(settings)) return fail("not-connected");
  if (useProxy(settings)) return streamGemini(messages, onText, { maxTokens, signal, temperature, onThought, readUrls });
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  // the timer covers the wait for the first byte and every pause between chunks
  let timer = setTimeout(abort, TIMEOUT_MS);
  const bump = () => {
    clearTimeout(timer);
    timer = setTimeout(abort, TIMEOUT_MS);
  };
  try {
    const res = await fetch(HF_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: settings.model, messages: messages.map(({ role, content }) => ({ role, content })), max_tokens: maxTokens, temperature, stream: true }),
      signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) return fail("unauthorized");
    if (res.status === 400 || res.status === 404 || res.status === 422) return fail("model-unavailable");
    if (res.status === 402 || res.status === 429) return fail("rate-limited");
    if (!res.ok) return fail(res.status >= 500 ? "model-unavailable" : "bad-response");

    let full = "";
    if (!res.body || !(res.headers.get("content-type") ?? "").includes("event-stream")) {
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      full = json.choices?.[0]?.message?.content ?? "";
      onText(full);
    } else {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bump();
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const data = line.replace(/^data:\s?/, "").trim();
          if (!line.startsWith("data:") || !data || data === "[DONE]") continue;
          try {
            const chunk = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
            const delta = chunk.choices?.[0]?.delta?.content;
            if (delta) {
              full += delta;
              onText(full);
            }
          } catch {
            // a keep-alive or partial line, skip it
          }
        }
      }
    }
    full = full.trim();
    if (!full) return fail("bad-response");
    return { ok: true, text: full, data: full };
  } catch (err) {
    if (signal?.aborted) return fail("timeout");
    return fail(err instanceof DOMException && err.name === "AbortError" ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

/* ---------- Gemini through the Casespace AI Worker ---------- */

/** which model answered and what the Worker tried first ("model:status:ms"), for the Thinking panel */
export type AiMeta = { model: string; tries: { model: string; status: string; ms: number }[] };
const metaListeners = new Set<(m: AiMeta) => void>();
export function onAiMeta(fn: (m: AiMeta) => void) {
  metaListeners.add(fn);
  return () => {
    metaListeners.delete(fn);
  };
}

type GeminiPart = { text?: string; thought?: boolean; inline_data?: { mime_type: string; data: string } };

function geminiBody(messages: Msg[], maxTokens: number, temperature: number, thoughts: boolean, readUrls = false) {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents: { role: "user" | "model"; parts: GeminiPart[] }[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    const parts: GeminiPart[] = [{ text: m.content || " " }];
    for (const uri of m.images ?? []) {
      const match = uri.match(/^data:([^;]+);base64,(.+)$/);
      if (match) parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
    }
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    // Gemini wants user and model turns to alternate
    if (last && last.role === role) last.parts.push(...parts);
    else contents.push({ role, parts });
  }
  return {
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    contents,
    ...(readUrls ? { tools: [{ url_context: {} }] } : {}),
    // room for the model's own thinking on top of the answer
    generationConfig: {
      temperature,
      maxOutputTokens: Math.max(2048, maxTokens * 3),
      // Gemini 3 thinks at "high" unless told otherwise, which made answers slow | "low" keeps replies quick
      // thought summaries stream as parts marked thought: true, shown in the Thinking panel
      thinkingConfig: { thinkingLevel: "low", ...(thoughts ? { includeThoughts: true } : {}) },
    },
  };
}

async function streamGemini(
  messages: Msg[],
  onText: (soFar: string) => void,
  { maxTokens, signal, temperature, onThought, readUrls }: { maxTokens: number; signal?: AbortSignal; temperature: number; onThought?: (soFar: string) => void; readUrls?: boolean },
): Promise<AiResult<string>> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  let timer = setTimeout(abort, FIRST_BYTE_MS);
  const bump = () => {
    clearTimeout(timer);
    timer = setTimeout(abort, TIMEOUT_MS);
  };
  try {
    const res = await fetch(`${AI_PROXY}/ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(geminiBody(messages, maxTokens, temperature, Boolean(onThought), readUrls)),
      signal: controller.signal,
    });
    const tries = (res.headers.get("X-Casespace-Tries") ?? "")
      .split(",")
      .filter(Boolean)
      .map((t) => {
        const [model, status, ms] = t.split(":");
        return { model, status, ms: Number(ms) || 0 };
      });
    metaListeners.forEach((fn) => fn({ model: res.headers.get("X-Casespace-Model") ?? "", tries }));
    if (!res.ok || !res.body) {
      // Google says why in error.message, keep it so the screen can show it
      const detail = await res
        .json()
        .then((j: { error?: { message?: string } }) => j.error?.message ?? "")
        .catch(() => "");
      const error: AiError =
        res.status === 401 || res.status === 403 || /api key|credential|auth/i.test(detail)
          ? "unauthorized"
          : res.status === 429
            ? "rate-limited"
            : res.status === 400 || res.status === 404 || res.status >= 500
              ? "model-unavailable"
              : "bad-response";
      // through the Worker there is no model to pick in AI settings: the Worker already tried every model it knows
      const base = fail<string>(error);
      const r = error === "model-unavailable" && !base.ok ? { ...base, message: "Casespace AI could not reach a working Gemini model | Try again in a minute" } : base;
      return detail && !r.ok ? { ...r, message: `${r.message} | Google says: ${detail.replace(/\.\s*$/, "")}` } : r;
    }

    let full = "";
    let thought = "";
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bump();
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const chunk = JSON.parse(line.slice(5)) as { candidates?: { content?: { parts?: GeminiPart[] } }[] };
          const parts = chunk.candidates?.[0]?.content?.parts ?? [];
          const thinking = parts
            .filter((p) => p.thought && p.text)
            .map((p) => p.text)
            .join("");
          if (thinking) {
            thought += thinking;
            onThought?.(thought);
          }
          const text = parts
            .filter((p) => !p.thought && p.text)
            .map((p) => p.text)
            .join("");
          if (text) {
            full += text;
            onText(full);
          }
        } catch {
          // partial line, skip it
        }
      }
    }
    full = full.trim();
    if (!full) return fail("bad-response");
    return { ok: true, text: full, data: full };
  } catch (err) {
    if (signal?.aborted) return fail("timeout");
    return fail(err instanceof DOMException && err.name === "AbortError" ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

/** true when answers come from Gemini through the Worker, so screen images can be sent */
export const canSeeImages = (s = getAiSettings()) => useProxy(s);

/** the shared rules, the screen's own instructions and the student's context, as one system message */
export const systemPrompt = (context: string, extra?: string) => system(context, extra);

/** one question with the context as the system message */
async function ask(context: string, prompt: string, maxTokens: number, extra?: string, images?: string[]) {
  return complete(
    [
      { role: "system", content: system(context, extra) },
      { role: "user", content: prompt, ...(images?.length ? { images } : {}) },
    ],
    maxTokens,
  );
}

const asText = (r: AiResult<string>): AiResult<string> => (r.ok ? { ok: true, text: cleanText(r.text), data: cleanText(r.text) } : r);

/*
  How a design hiring manager reads a case study | shared by review, fixes, chat and rescoring so they judge the same way
  Each line is a thing a reader looks for in under a minute, and what weak looks like
*/
const CASE_RUBRIC = [
  "HOW A HIRING MANAGER READS A UX CASE STUDY (judge and fix against this)",
  "1 Problem | who exactly has it, how often, what it costs them, with evidence | weak: 'X is hard' or 'a big problem'",
  "2 Role | what THIS student owned, on a team say who did what | weak: 'we' everywhere, a solo project that never says so",
  "3 Research to insight | what they did, how many people, and what they LEARNED (2-3 specific findings) | weak: methods listed with no findings",
  "4 Insight to decision | each key design decision traces back to a finding, with the option they did not pick and why | weak: features listed with no reason",
  "5 Process with outcomes | each step says what changed because of it | weak: 'Empathize, Define, Ideate' or 'then we sketched'",
  "6 Results | what was tested, with whom, numbers (task success, time, SEQ, quotes) and what changed after | weak: 'users liked it', future claims, no test",
  "7 Reflection | what they would do differently, what they learned | weak: none, or 'thank you'",
  "8 Story and scanning | problem first, outcome visible early, short paragraphs, headings that say something | weak: final screens before the problem, a wall of features",
  "9 Visuals | every visual has a caption saying what to notice | weak: images dropped in with no words",
  "Before asking for a new fact, look for it elsewhere in the case study (a number in a table, a finding on another page) and move it where it belongs",
].join("\n");

const IMAGE_NOTE = "The images attached are the case study's visuals, in the order of its [Image: ...] lines | look at them to judge the visuals and to write captions that say what each one shows";

/* ---------- public API (use through useAi) ---------- */

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** AI conversation on Home and /ai/:mode */
export async function chat(messages: ChatMessage[], context: string) {
  const r = await complete([{ role: "system", content: system(context, "Keep answers under 120 words unless the student asks for more") }, ...messages], 400);
  return asText(r);
}

/** Suggested reason for one decision, from the linked evidence and the project files */
export async function suggestReason(input: { screen: string; decision: string; evidence?: string }, context: string) {
  return asText(
    await ask(
      context,
      `Suggest the reason behind this design decision in one sentence under 25 words\nScreen: ${input.screen}\nDecision: ${input.decision}\nEvidence: ${input.evidence || "find it in the files"}\nIf nothing in the context supports a reason, answer exactly: NEEDS EVIDENCE | then what to upload`,
      90,
    ),
  );
}

export type ReviewResult = {
  scores: ReviewScore[];
  suggestions: ReviewSuggestion[];
  howItReads: { label: string; level: ReadLevel; why?: string }[];
  /** version 2: earlier suggestions the new upload fixed, with what changed */
  fixed: { id: string; note: string }[];
};

/**
  Review a case study the student uploaded or pasted
  previous: the earlier version's suggestions, so the model says which ones the new upload fixed
*/
export async function reviewCaseStudy(caseStudyText: string, context = "", previous?: ReviewSuggestion[], images?: string[]): Promise<AiResult<ReviewResult>> {
  const text = caseStudyText.slice(0, 24_000);
  const r = await ask(
    context,
    [
      "Review this case study the way a design hiring manager would | Answer in exactly this format and nothing else",
      CASE_RUBRIC,
      "",
      "SCORES | Clarity <1-10> | Story <1-10> | Visuals <1-10>",
      "Scoring: 9-10 ready for a top studio, 7-8 solid with gaps, 5-6 the work is there but the reader has to dig, 3-4 key parts missing, 1-2 barely a case study | be honest, most student drafts land 3-6",
      "Then 3 lines, one per score: SCOREWHY | <Clarity|Story|Visuals> | <why it got that score and what would raise it, under 30 words, talk to the student as you>",
      "READS | Your role <Weak|Okay|Strong> | Reasoning behind decisions <Weak|Okay|Strong> | Process <Weak|Okay|Strong> | Visuals <Weak|Okay|Strong> | Results <Weak|Okay|Strong>",
      "Then 5 lines, one per READS row, why it got that rating: WHY | <row name> | <under 22 words, point at what the case study says or leaves out, talk to the student as you>",
      ...(previous?.length
        ? [
            "FIXED | <id>: <what changed, under 15 words> | <id>: <what changed> ... list only earlier suggestions this version really fixed, or FIXED | none",
            "Then one line per thing that still needs work, earlier suggestions that are not fixed included, at most 6:",
          ]
        : ["Then 4 to 6 lines, one suggestion each, the one that would change a hiring manager's mind most first:"]),
      "<Structure|Reasoning|Impact|Role|Visuals> | <title under 8 words, says the fix not the problem> | <under 40 words: quote or name the exact part, say what is weak about it, then say what to write instead with a short example in the student's voice> | <the exact words, under 12, copied from the case study where the fix goes, or none>",
      "Every suggestion is about THIS case study, never generic advice | two suggestions never cover the same part",
      images?.length ? IMAGE_NOTE : "Judge Visuals only from what the text says about images, mark it Okay if you cannot tell",
      "Point at what is really in the text | never claim something is missing when it is there",
      ...(previous?.length ? ["", "EARLIER VERSION SUGGESTIONS", ...previous.map((p) => `${p.id} | ${p.category} | ${p.title} | ${p.body}`)] : []),
      "",
      "CASE STUDY",
      text,
    ].join("\n"),
    1600,
    undefined,
    images,
  );
  if (!r.ok) return r;
  const parsed = parseReview(r.text, text, previous);
  if (!parsed) return fail("bad-response");
  return { ok: true, text: `${parsed.suggestions.length} suggestions to make the story land faster`, data: parsed };
}

/**
  Apply one review suggestion to the case study text
  The model answers with small find and replace edits, every find is checked against the text so nothing else changes
  Facts the text does not have become [brackets] for the student to fill in, never invented
*/
export async function applySuggestion(caseStudyText: string, suggestion: { title: string; body: string; where?: string }): Promise<AiResult<string>> {
  const text = caseStudyText.slice(0, 20_000);
  const r = await ask(
    "",
    [
      "Apply this suggestion to the case study below, the way a strong design mentor would edit it",
      `SUGGESTION: ${suggestion.title} | ${suggestion.body}${suggestion.where ? ` | about: "${suggestion.where}"` : ""}`,
      "Fix it properly, not cosmetically: if the suggestion asks for a reason, a finding or a result, write that sentence | 1 to 3 edits, each adds or rewrites a sentence or two, keep everything else",
      "Use facts already in the case study first (a number, a finding, a quote from another section) | only use a [placeholder] for facts that are nowhere in it",
      CASE_RUBRIC,
      "Answer with JSON only: {\"edits\":[{\"find\":\"<exact text copied from the case study, a whole sentence or heading>\",\"replace\":\"<the new text that takes its place>\"}]}",
      "To add something, find the sentence it goes after and replace it with that sentence plus the new text | to move something, delete it with an empty replace and add it where it belongs",
      "Write in the student's own voice | keep every fact | when the fix needs a fact the text does not have, write a short [placeholder in brackets] for the student to fill in, never invent numbers, quotes or results",
      "",
      "CASE STUDY",
      text,
    ].join("\n"),
    1200,
  );
  if (!r.ok) return r;
  const json = r.text.slice(r.text.indexOf("{"), r.text.lastIndexOf("}") + 1);
  let edits: { find?: unknown; replace?: unknown }[] = [];
  try {
    edits = (JSON.parse(json) as { edits?: typeof edits }).edits ?? [];
  } catch {
    return fail("bad-response");
  }
  let out = caseStudyText;
  let applied = 0;
  for (const e of edits) {
    if (typeof e.find !== "string" || typeof e.replace !== "string" || !e.find.trim()) continue;
    const at = out.indexOf(e.find);
    if (at < 0) continue;
    out = out.slice(0, at) + e.replace + out.slice(at + e.find.length);
    applied++;
  }
  if (!applied) return { ok: false, error: "bad-response", message: "The AI could not find where to make this change | Try again, or edit it yourself" };
  return { ok: true, text: `${applied} ${applied === 1 ? "change" : "changes"}`, data: out };
}

/**
  Scores the case study again after fixes went in (version A) | the scores and How it reads move with the doc
  before: the scores and ratings it had, fixes: what was changed since, so the model judges what changed
  [placeholders] still to fill count as half done
*/
export async function rescoreDoc(
  docText: string,
  before: { scores: ReviewScore[]; howItReads: { label: string; level: ReadLevel }[] },
  fixes: string[],
  images?: string[],
): Promise<AiResult<{ scores: ReviewScore[]; howItReads: { label: string; level: ReadLevel; why?: string }[] }>> {
  const r = await ask(
    "",
    [
      "Score this case study again the way a design hiring manager would, after the student made changes | Answer in exactly this format and nothing else",
      CASE_RUBRIC,
      "Scoring: 9-10 ready for a top studio, 7-8 solid with gaps, 5-6 the work is there but the reader has to dig, 3-4 key parts missing, 1-2 barely a case study",
      "SCORES | Clarity <1-10> | Story <1-10> | Visuals <1-10>",
      "READS | Your role <Weak|Okay|Strong> | Reasoning behind decisions <Weak|Okay|Strong> | Process <Weak|Okay|Strong> | Visuals <Weak|Okay|Strong> | Results <Weak|Okay|Strong>",
      "Then 3 lines: SCOREWHY | <Clarity|Story|Visuals> | <why it has that score now and what would raise it, under 30 words, talk to the student as you>",
      "Then 5 lines: WHY | <READS row name> | <under 22 words, why it reads that way now>",
      `BEFORE | ${before.scores.map((x) => `${x.label} ${x.value}`).join(" | ")} | ${before.howItReads.map((x) => `${x.label} ${x.level}`).join(" | ")}`,
      `CHANGES MADE | ${fixes.join(" | ") || "edits by the student"}`,
      "A change that fixes a weakness raises that score | a [placeholder in brackets] the student still has to fill counts as half a fix | only lower a score if the text really got worse",
      images?.length ? IMAGE_NOTE : "Judge Visuals only from what the text says about images",
      "",
      "CASE STUDY",
      docText.slice(0, 24_000),
    ].join("\n"),
    1200,
    undefined,
    images,
  );
  if (!r.ok) return r;
  const { scores, howItReads } = parseScores(r.text);
  if (!scores.length) return fail("bad-response");
  return { ok: true, text: "rescored", data: { scores, howItReads } };
}

/* ---------- review docs (Review a case study, versions A and B) ---------- */

export type DocEditOut = { find: string; replace: string; why?: string };

const EDIT_RULES = [
  "Each find is exact text copied from ONE paragraph or heading of the case study (no # marks), long enough to be unique | never span two paragraphs",
  "To add something, find the sentence it goes after and replace it with that sentence plus the new text | start a new paragraph with a blank line, a new section with a blank line and ## Heading",
  "Write in the student's own voice, first person, plain and specific, the way they already write | no buzzwords (seamless, leverage, delightful, robust) | keep every fact",
  "When a fix needs a fact the case study does not have (a number, a quote, a result, a date), write a placeholder that says exactly what goes there, like [number of survey responses] or [task success rate in round 2], never invent it",
  "To caption a visual, find the sentence right before its [Image: ...] line and add the caption after it, starting with 'Below:'",
];

function parseJson<T>(text: string): T | null {
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

const cleanEdits = (raw: unknown): DocEditOut[] =>
  (Array.isArray(raw) ? raw : [])
    .filter((e): e is { find: string; replace: string; why?: unknown } => !!e && typeof e.find === "string" && typeof e.replace === "string" && !!e.find.trim())
    .map((e) => ({ find: e.find, replace: e.replace, why: typeof e.why === "string" ? cleanText(e.why) : undefined }));

/** Version A | the edits for one accepted suggestion, checked against the doc by caseDoc.applyEdits */
export async function suggestionEdits(docText: string, suggestion: { title: string; body: string; where?: string }): Promise<AiResult<DocEditOut[]>> {
  const r = await ask(
    "",
    [
      "Apply this suggestion to the case study below, the way a strong design mentor would edit it",
      `SUGGESTION: ${suggestion.title} | ${suggestion.body}${suggestion.where ? ` | about: "${suggestion.where}"` : ""}`,
      "Fix it properly, not cosmetically: if the suggestion asks for a reason, a finding or a result, write that sentence | 1 to 3 edits, each adds or rewrites a sentence or two, keep everything else",
      "Use facts already in the case study first (a number, a finding, a quote from another section) | only use a [placeholder] for facts that are nowhere in it",
      CASE_RUBRIC,
      'Answer with JSON only: {"edits":[{"find":"...","replace":"..."}]}',
      ...EDIT_RULES,
      "",
      "CASE STUDY",
      docText.slice(0, 24_000),
    ].join("\n"),
    1500,
  );
  if (!r.ok) return r;
  const edits = cleanEdits(parseJson<{ edits?: unknown }>(r.text)?.edits);
  if (!edits.length) return fail("bad-response");
  return { ok: true, text: `${edits.length} edits`, data: edits };
}

export type FixAllResult = { summary: string; changes: DocEditOut[] };

/** Version B | reviews the case study and fixes it in one go, every change with the reason behind it */
export async function fixWholeDoc(docText: string, images?: string[]): Promise<AiResult<FixAllResult>> {
  const r = await ask(
    "",
    [
      "You are a senior design hiring manager and mentor | read this student's UX case study, decide what would stop you from interviewing them, then fix it yourself",
      CASE_RUBRIC,
      "",
      "First think it through on your own: which rubric points are weakest, and which facts elsewhere in the case study can fix them | then make the 6 to 10 changes that matter most, biggest first in your thinking",
      "Every change must make a real difference to a reader (a reason, a finding, a result, the student's role, a caption, a clearer problem) | no cosmetic rewording, no rewriting parts that already work",
      images?.length ? IMAGE_NOTE : "",
      'Answer with JSON only: {"summary":"<what was holding it back most and what you changed, 2-3 short sentences, talk to the student as you, name the case study\'s own parts>","changes":[{"why":"<what was weak and how this fixes it, under 25 words, as you>","find":"...","replace":"..."}]}',
      "List changes in the order they appear in the case study",
      ...EDIT_RULES,
      "",
      "CASE STUDY",
      docText.slice(0, 24_000),
    ]
      .filter((l) => l !== "")
      .join("\n"),
    5000,
    undefined,
    images,
  );
  if (!r.ok) return r;
  let out = parseJson<{ summary?: unknown; changes?: unknown }>(r.text);
  // a long answer can be cut off at the end | keep every change that came through whole
  if (!out) {
    const whole = [...r.text.matchAll(/\{\s*"why"\s*:\s*"(?:[^"\\]|\\.)*"\s*,\s*"find"\s*:\s*"(?:[^"\\]|\\.)*"\s*,\s*"replace"\s*:\s*"(?:[^"\\]|\\.)*"\s*\}/g)].flatMap((m) => {
      try {
        return [JSON.parse(m[0])];
      } catch {
        return [];
      }
    });
    const summary = r.text.match(/"summary"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1];
    out = { summary: summary ? JSON.parse(`"${summary}"`) : "Here is what I changed", changes: whole };
  }
  const changes = cleanEdits(out.changes);
  if (!changes.length) return fail("bad-response");
  return { ok: true, text: String(out.summary ?? ""), data: { summary: cleanText(String(out.summary ?? "")), changes } };
}

/** Version B | one chat turn about the doc | focus: the text the student highlighted */
export async function docChat(docText: string, history: ChatMessage[], message: string, focus?: string): Promise<AiResult<{ reply: string; changes: DocEditOut[] }>> {
  const r = await complete(
    [
      {
        role: "system",
        content: system(
          "",
          [
            "You are a senior design mentor helping a student improve their UX case study, which is below in its current state | you can change it",
            CASE_RUBRIC,
            'Answer with JSON only: {"reply":"<your answer, under 90 words, talk to them as you, say what you changed and why, or answer their question with a concrete next step>","changes":[{"why":"<under 20 words>","find":"...","replace":"..."}]}',
            "When they ask for a change or agree to one, make it | when they ask a question (why, what is weak, is this good), answer it honestly with specifics from their case study and leave changes as []",
            "When they highlighted a part, change only that part unless they ask for more | when they give you a fact (a number, a finding), put it in the right place",
            "If what they ask would make it worse for a hiring manager, say so in one line and offer the better option",
            ...EDIT_RULES,
            "",
            "CASE STUDY",
            docText.slice(0, 24_000),
          ].join("\n"),
        ),
      },
      ...history.slice(-10),
      { role: "user", content: focus ? `About this part: "${focus}"\n${message}` : message },
    ],
    3000,
  );
  if (!r.ok) return r;
  const out = parseJson<{ reply?: unknown; changes?: unknown }>(r.text);
  if (!out) return { ok: true, text: cleanText(r.text), data: { reply: cleanText(r.text), changes: [] } };
  return { ok: true, text: String(out.reply ?? ""), data: { reply: cleanText(String(out.reply ?? "Done")), changes: cleanEdits(out.changes) } };
}

/**
  Read a case study from a link (Behance, Notion, a portfolio page)
  Gemini opens the page itself with its URL context tool | only through the Casespace AI Worker
*/
export async function readLink(url: string): Promise<AiResult<string>> {
  const settings = getAiSettings();
  if (!useProxy(settings)) return { ok: false, error: "model-unavailable", message: "Reading links needs Casespace AI | Upload a PDF of the case study instead" };
  const r = await streamMessages(
    [
      {
        role: "user",
        content: [
          `Open ${url} and copy the case study on that page as plain text`,
          "Keep its headings, each on its own line, and its paragraphs in order | describe each image in one line as [Image: what it shows]",
          "Copy, do not summarise or improve | if you cannot open the page or it has no case study, answer exactly: CANNOT READ",
        ].join("\n"),
      },
    ],
    () => undefined,
    { maxTokens: 4000, temperature: 0, readUrls: true },
    settings,
  );
  if (!r.ok) return r;
  if (/^\s*CANNOT READ/i.test(r.text) || r.text.trim().length < 200)
    return { ok: false, error: "bad-response", message: "We could not read that page | Check that it is public, or upload a PDF of it" };
  return r;
}

export type ShortFormat = "LinkedIn post" | "Résumé bullets" | "Portfolio blurb";
export type ShortOptions = { length: "Short" | "Long"; format: ShortFormat; tone?: string; /** target words, overrides length */ words?: number };

const FORMAT_RULE: Record<ShortFormat, string> = {
  "Portfolio blurb": "A portfolio blurb: one paragraph, problem, what I did, what changed, what I learned | join short facts with \" | \"",
  "LinkedIn post": "A LinkedIn post: a first line that makes people stop, then short lines, what I did and what I learned, no hashtags spam, at most 3 hashtags at the end",
  "Résumé bullets": "Résumé bullets: one bullet per line, start each with a strong verb, no bullet symbols, a number in a bullet only when the context has it",
};

/** Make a short version of the project's case study */
export async function shortVersion(options: ShortOptions, context: string) {
  const words = options.words ?? (options.length === "Long" ? 180 : 70);
  return asText(
    await ask(
      context,
      `Write a short version of this project's case study\n${FORMAT_RULE[options.format]}\nAbout ${words} words, never more${options.tone ? `\nTone: ${options.tone.toLowerCase()}` : ""}\nOnly claim what the context supports, never invent numbers, quotes or results | credit teammates for their parts | plain text, no markdown`,
      Math.min(1600, Math.round(words * 2.4) + 120),
    ),
  );
}

/** Caption for one screen in Visuals */
export async function writeCaption(screen: string, context: string) {
  return asText(await ask(context, `Write one caption under 18 words for the "${screen}" screen | Say what the user can do there and why it matters`, 70));
}

/** Rewrite, shorten or clarify a passage the student wrote */
export async function rewrite(text: string, instruction: string, context = "") {
  return asText(await ask(context, `${instruction} | Keep the meaning and every fact, add nothing new\n\n${text}`, 400));
}

/** AI settings dialog: checks a token and model before saving */
export async function testConnection(token: string, model: string): Promise<AiResult<string>> {
  const r = await complete([{ role: "user", content: "Reply with ok" }], 5, { token: token.trim(), model: model.trim() || DEFAULT_MODEL });
  return r.ok ? { ok: true, text: "Connected | AI answers are on", data: "" } : r;
}

/* ---------- parsing ---------- */

const CATEGORIES = ["Structure", "Reasoning", "Impact", "Role", "Visuals"] as const;
const LEVELS: ReadLevel[] = ["Weak", "Okay", "Strong"];
const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** the phrase as it is written in the text, or undefined when the model made it up */
function locate(phrase: string | undefined, text: string) {
  const p = (phrase ?? "").replace(/^["'“”]+|["'“”]+$/g, "").trim();
  if (!p || /^none$/i.test(p) || p.length < 6) return undefined;
  if (text.includes(p)) return p;
  return squash(text).includes(squash(p)) ? p : undefined;
}

/** the SCORES, SCOREWHY, READS and WHY lines of a review answer */
function parseScores(answer: string) {
  const lines = answer.split("\n").map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").replace(/\*\*/g, "").trim()).filter(Boolean);
  const cells = (l: string) => l.split("|").map((x) => x.trim()).filter(Boolean);

  const scoreLine = lines.find((l) => /^scores\b/i.test(l));
  const scores: ReviewScore[] = scoreLine
    ? cells(scoreLine)
        .slice(1)
        .map((c) => {
          const m = c.match(/^(.+?)\s+(\d{1,2})/);
          return m ? { label: m[1], value: Math.min(10, Math.max(1, Number(m[2]))) } : null;
        })
        .filter((x) => x !== null)
    : [];

  const readLine = lines.find((l) => /^reads\b/i.test(l));
  const howItReads = readLine
    ? cells(readLine)
        .slice(1)
        .map((c) => {
          const level = LEVELS.find((lv) => new RegExp(`\\b${lv}\\b`, "i").test(c));
          return level ? { label: c.replace(new RegExp(`\\s*\\b${level}\\b`, "i"), "").trim(), level } : null;
        })
        .filter((x) => x !== null)
    : [];
  // SCOREWHY | Clarity | ... explains each score
  for (const l of lines.filter((l) => /^score\s*why\b/i.test(l))) {
    const [, label, why] = cells(l);
    const score = scores.find((x) => label && x.label.toLowerCase() === label.trim().toLowerCase());
    if (score && why) (score as { why?: string }).why = cleanText(why);
  }
  // WHY | Your role | ... gives each row the reason behind its rating
  for (const l of lines.filter((l) => /^why\b/i.test(l))) {
    const [, label, why] = cells(l);
    const row = howItReads.find((r) => label && r.label.toLowerCase() === label.trim().toLowerCase());
    if (row && why) (row as { why?: string }).why = cleanText(why);
  }

  return { lines, cells, scores, howItReads };
}

function parseReview(answer: string, text = "", previous?: ReviewSuggestion[]): ReviewResult | null {
  const { lines, cells, scores, howItReads } = parseScores(answer);
  const known = new Set((previous ?? []).map((p) => p.id));
  const fixedLine = lines.find((l) => /^fixed\b/i.test(l));
  const fixed = fixedLine
    ? cells(fixedLine)
        .slice(1)
        .map((c) => c.match(/^(s\d+)\s*[:\-]\s*(.+)$/i))
        .filter((m): m is RegExpMatchArray => !!m && known.has(m[1].toLowerCase()))
        .map((m) => ({ id: m[1].toLowerCase(), note: cleanText(m[2]) }))
    : [];

  // new ids continue after the earlier version's, so a fixed s2 and a new s2 never clash
  const offset = previous?.length ? Math.max(...previous.map((p) => Number(p.id.slice(1)) || 0)) : 0;
  const suggestions: ReviewSuggestion[] = lines
    .filter((l) => CATEGORIES.some((c) => l.toLowerCase().startsWith(c.toLowerCase())))
    .map(cells)
    .filter((c) => c.length >= 3)
    .slice(0, 6)
    .map(([cat, title, body, where], i) => ({
      id: `s${offset + i + 1}`,
      category: CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase()) ?? "Structure",
      title: cleanText(title),
      body: cleanText(body),
      where: locate(where, text),
    }));

  return suggestions.length || fixed.length ? { scores, suggestions, howItReads, fixed } : null;
}
