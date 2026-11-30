/*
  aiService (Guidelines.md section 6)
  Components never call an AI API directly: they call these functions through useAi() (services/useAi.ts),
  which builds the context from the user's own project, files and decisions.

  NO SCRIPTED ANSWERS. Every answer comes from a live model reading the user's context.
  When AI is not connected or a call fails, the result says so ({ ok: false, error, message })
  and the screen shows that state with a way to fix it (open AI settings, try again). It never fakes an answer.

  Live AI: Hugging Face Inference Providers, OpenAI compatible chat completions at
  https://router.huggingface.co/v1/chat/completions with the user's own token
  The token is pasted by the user in the AI settings dialog and kept in this browser's localStorage only
  NEVER hard-code a token: GitHub Pages sites are public and anyone can read the bundled code
*/
import type { ReadLevel, ReviewScore, ReviewSuggestion } from "../data/types";

/* ---------- settings ---------- */

export type AiSettings = { token: string; model: string };

const SETTINGS_KEY = "casespace:ai";
export const HF_ENDPOINT = "https://router.huggingface.co/v1/chat/completions";
/* listed for Hugging Face Inference Providers in their docs | append ":provider" to pin one, for example ":cerebras" */
export const DEFAULT_MODEL = "meta-llama/Llama-3.1-8B-Instruct";
const TIMEOUT_MS = 45_000;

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

/** true when a token is saved, so AI calls can run */
export const isConnected = (s = getAiSettings()) => s.token.length > 0;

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
  "not-connected": "AI is not connected | Add your Hugging Face token in AI settings",
  unauthorized: "Hugging Face did not accept your token | Check it in AI settings",
  "model-unavailable": "This model is not available right now | Pick another model in AI settings",
  "rate-limited": "Out of free credits or too many requests | Try again in a minute",
  timeout: "The AI took too long to answer | Try again",
  network: "Could not reach Hugging Face | Check your connection and try again",
  "bad-response": "The AI answer came back in a shape we could not read | Try again",
};

const fail = <T,>(error: AiError): AiResult<T> => ({ ok: false, error, message: AI_ERROR_COPY[error] });

/* ---------- prompt rules (Guidelines hard rule 2) ---------- */

const RULES = [
  "You are Casespace, an assistant that helps design students turn their class projects into portfolio case studies",
  "Use ONLY the student's context below | Never invent research results, numbers, quotes, people or files",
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

export type Msg = { role: "system" | "user" | "assistant"; content: string };

async function complete(messages: Msg[], maxTokens: number, settings = getAiSettings()): Promise<AiResult<string>> {
  if (!isConnected(settings)) return fail("not-connected");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(HF_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: settings.model, messages, max_tokens: maxTokens, temperature: 0.3, stream: false }),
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
  { maxTokens = 900, signal, temperature = 0.3 }: { maxTokens?: number; signal?: AbortSignal; temperature?: number } = {},
  settings = getAiSettings(),
): Promise<AiResult<string>> {
  if (!isConnected(settings)) return fail("not-connected");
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
      body: JSON.stringify({ model: settings.model, messages, max_tokens: maxTokens, temperature, stream: true }),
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

/** the shared rules, the screen's own instructions and the student's context, as one system message */
export const systemPrompt = (context: string, extra?: string) => system(context, extra);

/** one question with the context as the system message */
async function ask(context: string, prompt: string, maxTokens: number, extra?: string) {
  return complete(
    [
      { role: "system", content: system(context, extra) },
      { role: "user", content: prompt },
    ],
    maxTokens,
  );
}

const asText = (r: AiResult<string>): AiResult<string> => (r.ok ? { ok: true, text: cleanText(r.text), data: cleanText(r.text) } : r);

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
  howItReads: { label: string; level: ReadLevel }[];
};

/** Review a case study the student uploaded or pasted */
export async function reviewCaseStudy(caseStudyText: string, context = ""): Promise<AiResult<ReviewResult>> {
  const r = await ask(
    context,
    [
      "Review this case study the way a design hiring manager would | Answer in exactly this format and nothing else",
      "SCORES | Clarity <1-10> | Story <1-10> | Visuals <1-10>",
      "READS | Your role <Weak|Okay|Strong> | Reasoning behind decisions <Weak|Okay|Strong> | Process <Weak|Okay|Strong> | Visuals <Weak|Okay|Strong> | Results <Weak|Okay|Strong>",
      "Then 3 to 6 lines, one suggestion each: <Structure|Reasoning|Impact|Role> | <title under 8 words> | <what to change, under 30 words>",
      "Judge Visuals only from what the text says about images, mark it Okay if you cannot tell",
      "",
      "CASE STUDY",
      caseStudyText.slice(0, 20_000),
    ].join("\n"),
    700,
  );
  if (!r.ok) return r;
  const parsed = parseReview(r.text);
  if (!parsed) return fail("bad-response");
  return { ok: true, text: `${parsed.suggestions.length} suggestions to make the story land faster`, data: parsed };
}

export type ShortFormat = "LinkedIn post" | "Résumé bullets" | "Portfolio blurb";
export type ShortOptions = { length: "Short" | "Long"; format: ShortFormat; tone?: string };

/** Make a short version of the project's case study */
export async function shortVersion(options: ShortOptions, context: string) {
  const words = options.length === "Long" ? 180 : 70;
  return asText(
    await ask(
      context,
      `Write a ${options.format} for this project in under ${words} words${options.tone ? `, tone ${options.tone}` : ""}\n${
        options.format === "Résumé bullets" ? "One bullet per line, start each with a verb, no bullet symbols" : "Plain text"
      }\nOnly claim what the context supports, credit teammates for their parts`,
      options.length === "Long" ? 420 : 200,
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

const CATEGORIES = ["Structure", "Reasoning", "Impact", "Role"] as const;
const LEVELS: ReadLevel[] = ["Weak", "Okay", "Strong"];

function parseReview(answer: string): ReviewResult | null {
  const lines = answer.split("\n").map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);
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

  const suggestions: ReviewSuggestion[] = lines
    .filter((l) => CATEGORIES.some((c) => l.toLowerCase().startsWith(c.toLowerCase())))
    .map(cells)
    .filter((c) => c.length >= 3)
    .slice(0, 6)
    .map(([cat, title, ...body], i) => ({
      id: `s${i + 1}`,
      category: CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase()) ?? "Structure",
      title: cleanText(title),
      body: cleanText(body.join(", ")),
    }));

  return suggestions.length ? { scores, suggestions, howItReads } : null;
}
