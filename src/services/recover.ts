import { streamMessages, systemPrompt, type AiResult } from "./aiService";
import { quoteIsReal } from "./conversation";

/*
  Recover decisions | for one screen, the AI asks the one question that recovers the decision behind it,
  finds evidence in the student's files and suggests the reason
  The screen's own text and its rendered image (Gemini through the Worker) are sent with the project context
  The quote must be in the student's files word for word, or it is dropped
*/

export type ScreenAsk = {
  question: string;
  /** what was decided on this screen, short, for the Decision log */
  decision: string;
  evidence?: { source: string; quote: string };
  reason?: string;
};

const FORMAT = `Look at this one screen and the student's files
Find the most important design decision on this screen: something they chose that a hiring manager would ask about
Reply with one JSON object and nothing else, no code fence:
{"question":"one question to the student about that decision, under 16 words, ending with ?","decision":"the decision in under 10 words, for example Added passenger verification","evidence":{"source":"file name, page N","quote":"words copied exactly from that file"},"reason":"the likely reason, under 20 words, only if the evidence supports it"}
evidence and reason are null when the files do not support them | never invent a reason, quote, number or person
The question names the exact element on the screen, for example "Why did you add passenger verification to this screen?"`;

export async function askAboutScreen(
  screen: { name: string; text: string; image?: string },
  context: string,
  signal?: AbortSignal,
): Promise<AiResult<ScreenAsk>> {
  const user = `SCREEN | ${screen.name}\n${screen.text.trim() || "no text on this screen"}${screen.image ? "\nThe screen image is attached" : ""}`;
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, FORMAT) },
      { role: "user", content: user, images: screen.image ? [screen.image] : undefined },
    ],
    () => undefined,
    { maxTokens: 400, signal, temperature: 0.2 },
  );
  if (!r.ok) return r;
  const start = r.text.indexOf("{");
  const end = r.text.lastIndexOf("}");
  try {
    const o = JSON.parse(r.text.slice(start, end + 1)) as Record<string, unknown>;
    const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
    const question = str(o.question, 160);
    if (!question) throw new Error("no question");
    const ev = o.evidence && typeof o.evidence === "object" ? (o.evidence as Record<string, unknown>) : null;
    const quote = ev ? str(ev.quote, 300).replace(/^[“"']+|[”"']+$/g, "") : "";
    const evidence = ev && quote && str(ev.source, 120) && quoteIsReal(quote, context) ? { source: str(ev.source, 120), quote } : undefined;
    const reason = str(o.reason, 200).replace(/\.$/, "");
    return {
      ok: true,
      text: question,
      data: {
        question: question.endsWith("?") ? question : `${question}?`,
        decision: str(o.decision, 100).replace(/\.$/, "") || screen.name,
        evidence,
        // a reason only stands with evidence behind it
        reason: evidence && reason ? reason : undefined,
      },
    };
  } catch {
    return { ok: false, error: "bad-response", message: "The AI answer came back in a shape we could not read | Try again" };
  }
}
