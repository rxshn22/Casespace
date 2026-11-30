import type { ComposerMessage } from "../components/content/Chat";
import type { AiMode } from "../app/paths";

/*
  Hands a message from the Home composer to the AI conversation it opens (/ai/:mode)
  Kept in memory (files are File objects): the conversation takes it once on open | a reload starts that screen empty
*/
let pending: ComposerMessage | null = null;

export function handOff(message: ComposerMessage) {
  pending = message;
}

/** reads the message without taking it, safe to call twice (StrictMode runs state initialisers twice) */
export function peekHandoff(): ComposerMessage | null {
  return pending;
}

export function clearHandoff() {
  pending = null;
}

export function takeHandoff(): ComposerMessage | null {
  const m = pending;
  pending = null;
  return m;
}

/*
  Which conversation a message opens: asking for a review goes to /ai/review, asking for a short version
  (a LinkedIn post, résumé bullets, a blurb, a summary) goes to /ai/short, everything else, files included, to /ai/files
*/
const REVIEW = /\b(review|feedback|critique|critic|improve|look over|check|polish|what('?s| is) wrong|rate)\b/i;
const SHORT = /\b(short(er)?( version)?|shorten|summar(y|ise|ize)|tl;?dr|linkedin|r[eé]sum[eé]|cv|bullets?|blurb|one.?liner|condense|quick version)\b/i;

export function modeFor(text: string): AiMode {
  if (SHORT.test(text)) return "short";
  if (REVIEW.test(text)) return "review";
  return "files";
}
