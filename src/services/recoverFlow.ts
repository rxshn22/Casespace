import type { RationalePart, RecoverAnswer, RecoverDraft } from "../data/types";
import { streamMessages, systemPrompt, type AiResult } from "./aiService";
import { quoteIsReal } from "./conversation";

/*
  Recover a decision (/recover → /recover/q/1..6 → /recover/rationale)
  draftRecover   reads the project (files, Figma screen text and names) and finds the one design change worth explaining,
                 then pre-fills the six questions from the files: quotes (checked word for word), suggested answers,
                 before and after screens, explorations, evidence, trade-offs, numbers
  writeRationale writes the six Rationale Sections from the student's answers | rewritePart rewrites one of them
  Nothing is invented: what the files do not show stays empty and the student fills it in
*/

const LABELS = ["Context", "Decision", "Alternatives", "Evidence", "Trade-off", "Outcome"] as const;

function json(raw: string): Record<string, unknown> | null {
  const a = raw.indexOf("{");
  const b = raw.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(raw.slice(a, b + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const str = (v: unknown, max = 200) =>
  typeof v === "string"
    ? v
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^[“"']+|[”"']+$/g, "")
        .replace(/\s*(\.\.\.|…|\.)$/u, "")
        .slice(0, max)
    : "";
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const strs = (v: unknown, n: number, max = 60) => [...new Set(arr(v).map((x) => str(x, max)).filter(Boolean))].slice(0, n);

const bad = (message: string): AiResult<never> => ({ ok: false, error: "bad-response", message });

/* ---------- 1. find the decision and pre-fill the questions ---------- */

const DRAFT_FORMAT = (screens: string[], files: string[]) => `Help the student recover WHY they made one design decision
Find the one design change in this project most worth explaining to a hiring manager: something that changed between versions or screens, for example a map replaced by a list
Then pre-fill six questions about it from their files | use only the context, never invent quotes, numbers, files, people or results | leave a list empty when the files do not support it
Reply with one JSON object and nothing else, no code fence:
{"decision":"the change in 2 to 5 words, for example Map to list view",
"q1":{"question":"What problem were you trying to solve on <screen>?","hint":"what the files say, one line | ends with: Pick what was true, or say it in your own words","quotes":[{"source":"file name | who or page","quote":"8 to 40 words copied exactly from that file"}],"chips":["3 short possible problems, under 7 words each, from the files"]},
"q2":{"question":"Why did you switch <what> from <before> to <after>?","hint":"what changed and where you saw it, one line","before":"exact screen name from SCREENS or null","after":"exact screen name from SCREENS or null","chips":["3 short possible reasons from the files"],"placeholder":"Why did you make the switch? Say it in your own words"},
"q3":{"question":"What else did you try before <after>?","hint":"one line | ends with: Select the ones you seriously considered","options":[{"name":"exact screen name from SCREENS that was an alternative","detail":"version or page, under 6 words"}],"placeholder":"a question about why the first alternative did not make it"},
"q4":{"question":"What evidence backs up <the decision>?","hint":"We matched these files to this decision | Keep the ones that support it, or add your own","evidence":[{"name":"exact file name from FILES","detail":"what in it supports the decision, under 12 words","strong":true}]},
"q5":{"question":"What did you give up by <the decision>?","hint":"Every decision has a cost | Check our guess, remove what's wrong and add what's missing","gained":["up to 3, under 5 words"],"gaveUp":["up to 3, under 5 words"]},
"q6":{"question":"Did <the after> work?","hint":"one line about the numbers you found, or that none were found | ends with: Confirm it and add any others you tracked","metrics":[{"label":"what was measured, under 6 words","before":"number exactly as written in the files","after":"number exactly as written in the files","source":"file name"}]}}
No periods at the end of any text
SCREENS
${screens.length ? screens.join("\n") : "none"}
FILES
${files.length ? files.join("\n") : "none"}`;

export async function draftRecover(input: { context: string; screens: string[]; files: string[] }, onProgress?: (chars: number) => void, signal?: AbortSignal): Promise<AiResult<RecoverDraft>> {
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(input.context, DRAFT_FORMAT(input.screens, input.files)) },
      { role: "user", content: "Find the decision and pre-fill the six questions" },
    ],
    (soFar) => onProgress?.(soFar.length),
    { maxTokens: 2200, signal, temperature: 0.3 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  if (!o) return bad("The answer came back in a shape we could not read | Try again");
  const { context } = input;
  const screen = (v: unknown) => {
    const name = str(v, 120).toLowerCase();
    return input.screens.find((s) => s.toLowerCase() === name);
  };
  const file = (v: unknown) => {
    const name = str(v, 160).toLowerCase();
    return input.files.find((f) => f.toLowerCase() === name || f.toLowerCase().replace(/\.[a-z0-9]+$/, "") === name);
  };
  // a number has to be in the files as written
  const inFiles = (n: string) => n.length > 0 && context.includes(n);

  const q1 = obj(o.q1);
  const q2 = obj(o.q2);
  const q3 = obj(o.q3);
  const q4 = obj(o.q4);
  const q5 = obj(o.q5);
  const q6 = obj(o.q6);
  const decision = str(o.decision, 60);
  if (!decision || !str(q1.question)) return bad("The AI could not find a decision in this project | Add more files or screens, then try again");

  const draft: RecoverDraft = {
    decision,
    q1: {
      question: str(q1.question, 160),
      hint: str(q1.hint, 200),
      quotes: arr(q1.quotes)
        .map((x) => ({ source: str(obj(x).source, 80), quote: str(obj(x).quote, 300) }))
        .filter((x) => x.source && x.quote && quoteIsReal(x.quote, context))
        .slice(0, 2),
      chips: strs(q1.chips, 3),
    },
    q2: {
      question: str(q2.question, 160) || "Why did you make this change?",
      hint: str(q2.hint, 200),
      before: screen(q2.before),
      after: screen(q2.after),
      chips: strs(q2.chips, 3),
      placeholder: str(q2.placeholder, 100) || "Why did you make the switch? Say it in your own words",
    },
    q3: {
      question: str(q3.question, 160) || "What else did you try?",
      hint: str(q3.hint, 200),
      options: arr(q3.options)
        .map((x) => ({ name: screen(obj(x).name) ?? "", detail: str(obj(x).detail, 60) }))
        .filter((x) => x.name)
        .slice(0, 3),
      placeholder: str(q3.placeholder, 100) || "Why didn't the others make it?",
    },
    q4: {
      question: str(q4.question, 160) || "What evidence backs up this decision?",
      hint: str(q4.hint, 200),
      evidence: arr(q4.evidence)
        .map((x) => ({ name: file(obj(x).name) ?? "", detail: str(obj(x).detail, 120), strong: obj(x).strong !== false }))
        .filter((x) => x.name)
        .slice(0, 4),
    },
    q5: { question: str(q5.question, 160) || "What did you give up?", hint: str(q5.hint, 200), gained: strs(q5.gained, 3, 40), gaveUp: strs(q5.gaveUp, 3, 40) },
    q6: {
      question: str(q6.question, 160) || "Did it work?",
      hint: str(q6.hint, 200),
      metrics: arr(q6.metrics)
        .map((x) => ({ label: str(obj(x).label, 60), before: str(obj(x).before, 20), after: str(obj(x).after, 20), source: str(obj(x).source, 80) }))
        .filter((m) => m.label && inFiles(m.before) && inFiles(m.after))
        .slice(0, 2),
    },
  };
  return { ok: true, text: decision, data: draft };
}

/* ---------- 2. the rationale from the answers ---------- */

/** the student's answers as plain lines for the prompt | skipped questions say so */
export function answersText(d: RecoverDraft, a: Record<number, RecoverAnswer>) {
  const line = (n: number, q: string, extra: string[]) => {
    const x = a[n];
    if (!x || x.skipped) return `Q${n} ${q}\nSKIPPED`;
    return [`Q${n} ${q}`, x.text && `ANSWER | ${x.text}`, ...extra].filter(Boolean).join("\n");
  };
  const picks = (n: number) => a[n]?.picks ?? [];
  return [
    line(1, d.q1.question, d.q1.quotes.map((q) => `QUOTE | ${q.source} | ${q.quote}`)),
    line(2, d.q2.question, [d.q2.before && d.q2.after ? `CHANGE | ${d.q2.before} → ${d.q2.after}` : ""]),
    line(3, d.q3.question, picks(3).length ? [`CONSIDERED | ${picks(3).join(" | ")}`] : []),
    line(4, d.q4.question, picks(4).length ? [`EVIDENCE KEPT | ${picks(4).join(" | ")}`] : []),
    line(5, d.q5.question, [
      `GAINED | ${picks(5).filter((p) => p.startsWith("+")).map((p) => p.slice(1)).join(" | ") || "none"}`,
      `GAVE UP | ${picks(5).filter((p) => p.startsWith("-")).map((p) => p.slice(1)).join(" | ") || "none"}`,
    ]),
    line(6, d.q6.question, (a[6]?.metrics ?? []).map((m) => `NUMBER | ${m.label} | ${m.before} → ${m.after}${m.source ? ` | ${m.source}` : ""}`)),
  ].join("\n\n");
}

const RATIONALE_FORMAT = `Write the rationale for one design decision from the student's six answers
Six parts: Context (Q1), Decision (Q2), Alternatives (Q3), Evidence (Q4), Trade-off (Q5), Outcome (Q6)
Each part one or two sentences, under 35 words, first person plural or I as the answers use, plain words, no period at the end
Use only what the answers and the context say | for a skipped or empty question write "To add: " and what is missing, never invent it
Reply with one JSON object and nothing else, no code fence:
{"parts":[{"label":"Context","body":"..."},{"label":"Decision","body":"..."},{"label":"Alternatives","body":"..."},{"label":"Evidence","body":"..."},{"label":"Trade-off","body":"..."},{"label":"Outcome","body":"..."}]}`;

/** the "From your answer to question N | ..." line under each part, from what the student actually gave */
export function partSource(i: number, d: RecoverDraft, a: Record<number, RecoverAnswer>) {
  const n = i + 1;
  const x = a[n];
  if (!x || x.skipped) return `Question ${n} skipped`;
  const extra =
    n === 1
      ? d.q1.quotes.map((q) => q.source.split("|")[0].trim())
      : n === 3 && x.picks.length
        ? [`${x.picks.length} ${x.picks.length === 1 ? "exploration" : "explorations"}`]
        : n === 4 && x.picks.length
          ? [`${x.picks.length} ${x.picks.length === 1 ? "file" : "files"} linked`]
          : n === 6
            ? [...new Set((x.metrics ?? []).map((m) => m.source).filter((s): s is string => !!s))]
            : [];
  return [`From your answer to question ${n}`, ...new Set(extra)].join(" | ");
}

export async function writeRationale(d: RecoverDraft, a: Record<number, RecoverAnswer>, context: string, signal?: AbortSignal): Promise<AiResult<RationalePart[]>> {
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, RATIONALE_FORMAT) },
      { role: "user", content: `DECISION | ${d.decision}\n\n${answersText(d, a)}` },
    ],
    () => undefined,
    { maxTokens: 1200, signal, temperature: 0.35 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  const parts = arr(o?.parts).map((x) => ({ label: str(obj(x).label, 30), body: str(obj(x).body, 400) }));
  const out = LABELS.map((label, i) => ({ label, body: parts.find((p) => p.label.toLowerCase() === label.toLowerCase())?.body ?? "", source: partSource(i, d, a) }));
  if (!out.some((p) => p.body)) return bad("The rationale came back empty | Try again");
  return { ok: true, text: out.map((p) => p.body).join(" | "), data: out.map((p) => ({ ...p, body: p.body || "To add: answer this question to fill it in" })) };
}

export async function rewritePart(part: RationalePart, d: RecoverDraft, a: Record<number, RecoverAnswer>, context: string): Promise<AiResult<string>> {
  const r = await streamMessages(
    [
      {
        role: "system",
        content: systemPrompt(
          context,
          `Rewrite one part of a design rationale a different way, clearer and shorter, under 35 words, no period at the end | keep every fact, add nothing the answers do not say
Reply with one JSON object and nothing else: {"body":"..."}`,
        ),
      },
      { role: "user", content: `DECISION | ${d.decision}\n\n${answersText(d, a)}\n\nPART | ${part.label}\nNOW | ${part.body}` },
    ],
    () => undefined,
    { maxTokens: 300, temperature: 0.6 },
  );
  if (!r.ok) return r;
  const body = str(json(r.text)?.body, 400);
  return body ? { ok: true, text: body, data: body } : bad("The rewrite came back empty | Try again");
}

/* ---------- 3. Decision log: find evidence for one decision ---------- */

/** Add evidence → Find it for me: the strongest quote in the project's files that backs the reason, checked word for word */
export async function findEvidence(input: { decision: string; reason: string; screen: string }, context: string): Promise<AiResult<{ source: string; quote: string }>> {
  const r = await streamMessages(
    [
      {
        role: "system",
        content: systemPrompt(
          context,
          `Find the one quote in the student's files that best backs this design decision and its reason
Reply with one JSON object and nothing else: {"source":"file name, page N if known","quote":"8 to 40 words copied exactly from that file"}
If nothing in the files backs it, reply {"source":null,"quote":null} | never invent a quote`,
        ),
      },
      { role: "user", content: `SCREEN | ${input.screen}\nDECISION | ${input.decision}\nREASON | ${input.reason || "none yet"}` },
    ],
    () => undefined,
    { maxTokens: 300, temperature: 0.2 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  const source = str(o?.source, 120);
  const quote = str(o?.quote, 320);
  if (!source || !quote || !quoteIsReal(quote, context)) return bad("Nothing in this project’s files backs this decision yet | Upload the notes or test results it comes from");
  return { ok: true, text: quote, data: { source, quote } };
}
