import { useEffect, useMemo, useRef, useState } from "react";
import type { DocChange, ReadLevel, Review, ReviewScore, ReviewSuggestion } from "../../data/types";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/AppStore";
import { useAi } from "../../services/useAi";
import { getFileBlob } from "../../services/fileStore";
import { applyEdits, docFromPdf, docFromText, docImages, docToText } from "../../services/caseDoc";
import { newId } from "../../store/AppStore";
import type { StepItemState } from "../../components/ui/Progress";
import { ChevronDown, CircleCheck, Info, Sparkles } from "lucide-react";
import { Button, Tag } from "../../components/ui";

/*
  Review a case study | shared parts
  The review runs on the Review screen while status is "reading" | a reload picks it up again
*/

/* ---------- reading the text ---------- */

export type Block = { kind: "title" | "subtitle" | "heading" | "text" | "image"; text: string };

const isHeading = (l: string) => l.length < 70 && l.split(/\s+/).length <= 9 && !/[.!?,;:]$/.test(l) && !/^[-*•]/.test(l);

/** splits the case study text into a title, headings, paragraphs and [Image: …] lines */
export function toBlocks(text: string): Block[] {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/^#+\s*/, "").trim())
    .filter(Boolean);
  const blocks: Block[] = [];
  for (const line of lines) {
    const image = line.match(/^\[image:?\s*(.*)\]$/i);
    if (image) blocks.push({ kind: "image", text: image[1] });
    else if (!blocks.length && isHeading(line)) blocks.push({ kind: "title", text: line });
    // "UX research and design, team of 3, Fall 2025" right under the title
    else if (blocks.length === 1 && blocks[0].kind === "title" && line.length < 80 && !/[.!?]$/.test(line)) blocks.push({ kind: "subtitle", text: line });
    else if (isHeading(line)) blocks.push({ kind: "heading", text: line });
    else {
      const last = blocks[blocks.length - 1];
      // PDF text breaks lines mid sentence, join them back into paragraphs
      if (last?.kind === "text" && !/[.!?:]$/.test(last.text)) last.text = `${last.text} ${line}`;
      else blocks.push({ kind: "text", text: line });
    }
  }
  return blocks;
}

export const sectionCount = (text: string) => toBlocks(text).filter((b) => b.kind === "heading").length;

const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/* ---------- document preview ---------- */

/*
  Left pane (1156:12744) | grey-800 border card, the page in grey-900, 520 wide
  Where a suggestion points: dashed primary-300 border, primary tint, numbered white badge on the left edge
*/
export function DocPreview({ text, marks, className }: { text: string; marks: { number: number; where: string }[]; className?: string }) {
  const blocks = useMemo(() => toBlocks(text), [text]);
  const markFor = (i: number) => {
    const t = squash(blocks[i].text);
    return marks.find((m) => t.includes(squash(m.where)));
  };
  // a heading and the paragraph under it are marked together, like the frame
  const groups: { start: number; end: number; number?: number }[] = [];
  blocks.forEach((b, i) => {
    const m = markFor(i);
    const prev = groups[groups.length - 1];
    if (b.kind === "heading" || b.kind === "title" || b.kind === "subtitle" || !prev || prev.end !== i - 1 || (m && prev.number !== undefined && prev.number !== m.number)) {
      groups.push({ start: i, end: i, number: m?.number });
    } else {
      prev.end = i;
      if (m && prev.number === undefined) prev.number = m.number;
    }
  });

  return (
    <div className={cn("flex justify-center overflow-y-auto rounded-card border border-grey-800 px-6 pt-4", className)}>
      <article className="flex w-[520px] max-w-full flex-col gap-4 rounded-t-field bg-grey-900 px-5 pb-10 pt-6">
        {groups.map((g) => (
          <div
            key={g.start}
            className={cn("relative flex flex-col gap-1.5", g.number !== undefined && "-mx-1.5 rounded-control border border-dashed border-primary-300 bg-primary-tint-16 p-1.5")}
          >
            {g.number !== undefined && (
              <span className="absolute -left-3.5 -top-2.5 flex size-4 items-center justify-center rounded-full bg-grey-000 text-label-xxs text-grey-950">{g.number}</span>
            )}
            {blocks.slice(g.start, g.end + 1).map((b, i) =>
              b.kind === "title" ? (
                <h2 key={i} className="text-h5 text-grey-000">
                  {b.text}
                </h2>
              ) : b.kind === "subtitle" ? (
                <p key={i} className="text-label-xs text-grey-300">
                  {b.text}
                </p>
              ) : b.kind === "heading" ? (
                <h3 key={i} className="pt-2 text-label-l text-grey-000">
                  {b.text}
                </h3>
              ) : b.kind === "image" ? (
                <div key={i} className="flex min-h-24 items-end rounded-control bg-grey-800 p-3 text-label-xs text-grey-400">
                  {b.text || "Image"}
                </div>
              ) : (
                <p key={i} className="text-body-s text-grey-200">
                  {b.text}
                </p>
              ),
            )}
          </div>
        ))}
      </article>
    </div>
  );
}

/* ---------- score tiles ---------- */

/* Score tile (1156:12744) | grey-800 border, p 10, radius 10 | Label S grey-400, H5 value, 4px primary bar
   With a reason (asked for): the tile is a button, an i shows there is more, the open one gets a primary border */
export function ScoreTile({ score, before, selected, onSelect, scoring }: { score: ReviewScore; before?: number; selected?: boolean; onSelect?: () => void; scoring?: boolean }) {
  const Tag = onSelect ? "button" : "div";
  return (
    <Tag
      {...(onSelect ? { type: "button" as const, onClick: onSelect, "aria-expanded": !!selected } : {})}
      className={cn(
        "relative flex min-w-0 flex-1 flex-col gap-1 overflow-hidden rounded-field border p-2.5 text-left transition-colors duration-hover",
        selected ? "border-primary-400 bg-primary-tint-16" : "border-grey-800",
        onSelect && !selected && "cursor-pointer hover:border-grey-600",
        onSelect && "cursor-pointer",
      )}
    >
      {scoring && (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute inset-y-0 -left-1/2 w-[200%] bg-gradient-to-r from-transparent via-primary-300/20 to-transparent animate-rewrite motion-reduce:hidden" />
        </span>
      )}
      <span className="flex items-center justify-between gap-1 text-label-s text-grey-400">
        {score.label}
        {onSelect && <Info size={12} className={cn("shrink-0", selected ? "text-primary-200" : "text-grey-500")} />}
      </span>
      <span className="text-h5 text-grey-000">
        {before !== undefined && before !== score.value ? (
          <>
            <span className="text-grey-500">{before} → </span>
            <span key={score.value} className={cn("inline-block animate-rise motion-reduce:animate-none", score.value > before ? "text-green-300" : "text-grey-000")}>
              {score.value}
            </span>
            /10
          </>
        ) : (
          `${score.value}/10`
        )}
      </span>
      <span className="mt-1 h-1 w-full overflow-hidden rounded-full bg-grey-800" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={score.value} aria-label={score.label}>
        <span className="block h-full rounded-full bg-primary-400 transition-[width] duration-state ease-out" style={{ width: `${score.value * 10}%` }} />
      </span>
    </Tag>
  );
}

/* Score card (asked for: easier to read than three small tiles)
   grey-950 card, p 20 | overall: H2 average + /10 and a verdict word, then one row per score:
   label + number (coloured by level, with the change since the first review), a 6px bar, the reason in Body S
   Colour by level: under 5 yellow, 5 to 6 primary, 7 and up green | a light sweeps over it while it rescores */
const levelColor = (v: number) => (v < 5 ? { text: "text-yellow-400", bar: "bg-yellow-400" } : v < 7 ? { text: "text-primary-200", bar: "bg-primary-400" } : { text: "text-green-300", bar: "bg-green-300" });
const verdict = (v: number) => (v < 5 ? "Needs work" : v < 7 ? "Getting there" : v < 8.5 ? "Strong" : "Portfolio ready");

export function ScoreRow({ scores, before, scoring }: { scores: ReviewScore[]; before: (label: string) => number | undefined; scoring?: boolean }) {
  const avg = scores.reduce((n, s) => n + s.value, 0) / Math.max(1, scores.length);
  const firstAvg = scores.every((s) => before(s.label) !== undefined) ? scores.reduce((n, s) => n + (before(s.label) ?? 0), 0) / scores.length : undefined;
  const c = levelColor(avg);
  return (
    <section aria-label="Scores" className="relative flex shrink-0 flex-col gap-4 overflow-hidden rounded-card border border-grey-800 bg-grey-950 p-5">
      {scoring && (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute inset-y-0 -left-1/2 w-[200%] bg-gradient-to-r from-transparent via-primary-300/15 to-transparent animate-rewrite motion-reduce:hidden" />
        </span>
      )}
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span key={avg.toFixed(1)} className={cn("text-h2 tabular-nums animate-rise motion-reduce:animate-none", c.text)}>
            {avg.toFixed(1)}
          </span>
          <span className="text-label-m text-grey-400">/10 overall</span>
        </div>
        <span className="flex flex-col items-end gap-0.5">
          <span className={cn("text-label-m", c.text)}>{verdict(avg)}</span>
          {firstAvg !== undefined && Math.abs(avg - firstAvg) >= 0.05 && (
            <span className="text-label-xs text-grey-400">
              {avg > firstAvg ? "+" : ""}
              {(avg - firstAvg).toFixed(1)} since the first review
            </span>
          )}
        </span>
      </div>
      <div aria-hidden className="h-px bg-grey-800" />
      {scores.map((s) => {
        const b = before(s.label);
        const k = levelColor(s.value);
        return (
          <div key={s.label} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-label-l text-grey-100">{s.label}</span>
              <span className="flex items-baseline gap-2">
                {b !== undefined && b !== s.value && (
                  <span className={cn("rounded-full px-1.5 py-0.5 text-label-xxs", s.value > b ? "bg-green-400/15 text-green-300" : "bg-grey-800 text-grey-300")}>
                    {s.value > b ? "+" : ""}
                    {s.value - b}
                  </span>
                )}
                <span key={s.value} className={cn("text-h5 tabular-nums animate-rise motion-reduce:animate-none", k.text)}>
                  {s.value}
                  <span className="text-label-s text-grey-500">/10</span>
                </span>
              </span>
            </div>
            <span className="h-1.5 w-full overflow-hidden rounded-full bg-grey-800" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={s.value} aria-label={s.label}>
              <span className={cn("block h-full rounded-full transition-[width] duration-state ease-out", k.bar)} style={{ width: `${s.value * 10}%` }} />
            </span>
            {s.why && <p className="text-body-s text-grey-400">{s.why}</p>}
          </div>
        );
      })}
      {scoring && <span className="text-label-xs text-primary-200 animate-pulse motion-reduce:animate-none">Updating your scores with the changes</span>}
    </section>
  );
}

/* ---------- running the review ---------- */

/** which How it reads row each suggestion explains */
export const READS_LABEL: Record<ReviewSuggestion["category"], string> = {
  Role: "Your role",
  Reasoning: "Reasoning behind decisions",
  Structure: "Process",
  Visuals: "Visuals",
  Impact: "Results",
};

export type ReadingStep = { label: string; state: StepItemState };
const running = new Set<string>();

/** starts the review when it is waiting to be read, and reports the steps for the Reading card */
export function useRunReview(review: Review | undefined) {
  const { dispatch } = useStore();
  const ai = useAi();
  const [steps, setSteps] = useState<ReadingStep[]>([]);
  const aiRef = useRef(ai);
  aiRef.current = ai;

  useEffect(() => {
    if (!review || review.status !== "reading" || running.has(review.id)) return;
    const id = review.id;
    running.add(id);
    const update = (patch: Partial<Review>) => dispatch({ type: "review/update", id, patch });
    (async () => {
      // 1 | the case study as an editable doc: a PDF page by page with its visuals, a link or pasted text as paragraphs
      let doc = review.doc;
      if (!doc?.length) {
        if (review.fileId && /\.pdf$/i.test(review.fileName)) {
          setSteps([{ label: "Opening your PDF", state: "Working" }]);
          const blob = await getFileBlob(review.fileId).catch(() => null);
          if (blob)
            doc = await docFromPdf(new File([blob], review.fileName, { type: "application/pdf" }), (page, total) =>
              setSteps([{ label: `Turning it into a doc you can edit | page ${page} of ${total}`, state: "Working" }]),
            ).catch(() => undefined);
        }
        if (!doc?.length) {
          let text = review.text ?? "";
          if (!text && review.link) {
            setSteps([{ label: "Opening the page", state: "Working" }]);
            const read = await aiRef.current.readLink(review.link);
            if (!read.ok) return update({ status: "failed", error: read.message });
            text = read.data;
          }
          doc = docFromText(text);
        }
        if (!doc.length) return update({ status: "failed", error: "We could not find any text in it | Upload a PDF with selectable text, or paste the link" });
        update({ doc, text: docToText(doc) });
      }
      const text = docToText(doc);
      // the AI looks at the visuals too, so it can judge them and write captions
      const images = await docImages(doc).catch(() => []);
      const sections = doc.filter((b) => b.kind === "heading").length;
      const visuals = doc.filter((b) => b.kind === "image").length;
      const found = `Found ${sections || "the"} ${sections === 1 ? "section" : "sections"}${visuals ? `, ${visuals} ${visuals === 1 ? "visual" : "visuals"}` : ""} | ${text.split(/\s+/).length} words`;

      // 2B | fixed in one go, every change with its reason, as the first chat message
      if (review.mode === "B") {
        setSteps([
          { label: found, state: "Done" },
          { label: "Fixing what holds it back", state: "Working" },
        ]);
        const r = await aiRef.current.fixWholeDoc(text, images);
        if (!r.ok) return update({ status: "failed", error: r.message });
        const { blocks, landed } = applyEdits(doc, r.data.changes);
        const changes: DocChange[] = landed.map((l) => ({ id: newId("ch"), why: l.edit.why ?? "", ids: l.ids, before: l.before }));
        const missed = r.data.changes.length - landed.length;
        return update({
          status: "ready",
          error: undefined,
          doc: blocks,
          feedback: {},
          chat: [
            {
              id: newId("m"),
              role: "assistant",
              text: changes.length
                ? `${r.data.summary}${missed ? `\n${missed} more ${missed === 1 ? "change" : "changes"} could not be placed, ask me again if something looks missing` : ""}`
                : "I read it but could not place my changes in the doc | Ask me what to fix and I will try again",
              changes,
            },
          ],
        });
      }

      // 2A | scores and suggestions you accept one by one
      setSteps([
        { label: found, state: "Done" },
        { label: "Checking your role, reasoning and results", state: "Working" },
      ]);
      const prev = review.previous?.suggestions;
      const r = await aiRef.current.reviewText(text, prev, images);
      if (!r.ok) return update({ status: "failed", error: r.message });
      setSteps([
        { label: found, state: "Done" },
        { label: "Checking your role, reasoning and results", state: "Done" },
        { label: "Matching suggestions to your text", state: "Working" },
      ]);
      const fixed = new Map(r.data.fixed.map((f) => [f.id, f.note]));
      update({
        status: "ready",
        error: undefined,
        scores: r.data.scores,
        howItReads: r.data.howItReads,
        suggestions: r.data.suggestions,
        feedback: {},
        ...(review.previous
          ? { previous: { ...review.previous, suggestions: review.previous.suggestions.map((s) => (fixed.has(s.id) ? { ...s, fixedNote: fixed.get(s.id) } : s)) } }
          : {}),
      });
    })().finally(() => running.delete(id));
  }, [review, dispatch]);

  return steps;
}

/** "Today", "Nov 18" */
export function shortDate(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Today";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** suggestions still open, in their shown order */
export const openSuggestions = (r: Review) => (r.suggestions ?? []).filter((s) => !r.feedback[s.id]);

/* ---------- how it reads, with the reason and a fix per row ---------- */

type ReadRow = { label: string; level: ReadLevel; why?: string };

export const readId = (label: string) => `r:${label}`;
const CATEGORY_FOR = Object.fromEntries(Object.entries(READS_LABEL).map(([c, l]) => [l.toLowerCase(), c])) as Record<string, ReviewSuggestion["category"]>;

/** a How it reads row as a suggestion, so Improve runs the same way Apply suggestion does */
export function readSuggestion(row: ReadRow): ReviewSuggestion {
  return {
    id: readId(row.label),
    category: CATEGORY_FOR[row.label.toLowerCase()] ?? "Structure",
    title: `Make "${row.label}" read ${row.level === "Weak" ? "clearly" : "stronger"}`,
    body: row.why || `This part reads ${row.level.toLowerCase()} | make it clear and specific, using what the case study already says`,
  };
}

const LEVEL_TONE = { Weak: "Warning", Okay: "Neutral", Strong: "Success" } as const;

/*
  How it reads (asked for: show the reasoning and a way to improve)
  grey-900 card, one row per part | click a row to open it: why it got that rating, then Improve, which rewrites that part in the doc
  Weak rows start open | Improved rows show a green tag, Undo, and jump to the change
*/
export function ReadsList({
  rows,
  busy,
  errors,
  improved,
  onImprove,
  onUndo,
  onShow,
}: {
  rows: ReadRow[];
  busy: string | null;
  errors: Record<string, string>;
  improved: (label: string) => boolean;
  onImprove: (row: ReadRow) => void;
  onUndo: (row: ReadRow) => void;
  onShow: (row: ReadRow) => void;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(rows.filter((r) => r.level === "Weak").map((r) => r.label)));
  const toggle = (label: string) => setOpen((o) => (o.has(label) ? new Set([...o].filter((x) => x !== label)) : new Set([...o, label])));

  return (
    <div className="flex w-full flex-col gap-1 rounded-card border border-grey-700 bg-grey-900 p-2">
      <h3 className="px-3 pb-1 pt-3 text-label-l font-semibold text-grey-200">How it reads</h3>
      {rows.map((r) => {
        const id = readId(r.label);
        const isOpen = open.has(r.label);
        const done = improved(r.label);
        const working = busy === id;
        return (
          // the keyboard focus ring goes around the whole row, header and what opens under it, never only the header
          <div
            key={r.label}
            className={cn(
              "rounded-field transition-colors duration-hover has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-primary-400",
              isOpen && "bg-grey-950",
            )}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(r.label)}
              className="flex w-full items-center gap-3 rounded-field px-3 py-2.5 text-left outline-none cursor-pointer transition-colors duration-hover hover:bg-grey-800/60 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1 text-label-m text-grey-100">{r.label}</span>
              {done ? <Tag tone="Success">Improved</Tag> : <Tag tone={LEVEL_TONE[r.level]}>{r.level}</Tag>}
              <ChevronDown size={14} className={cn("shrink-0 text-grey-400 transition-transform duration-state", isOpen && "rotate-180")} />
            </button>
            {isOpen && (
              <div className="flex flex-col gap-3 px-3 pb-3.5 pt-0.5 animate-rise motion-reduce:animate-none">
                <p className="text-body-s text-grey-300">{r.why || (r.level === "Strong" ? "This part already comes across clearly" : "The AI did not say why | Improve asks it to fix this part")}</p>
                {done ? (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => onShow(r)} className="flex items-center gap-1.5 text-label-s text-green-300 cursor-pointer hover:text-green-200">
                      <CircleCheck size={14} /> See the change
                    </button>
                    <button type="button" onClick={() => onUndo(r)} className="text-label-s text-grey-400 cursor-pointer hover:text-grey-000">
                      Undo
                    </button>
                  </div>
                ) : (
                  r.level !== "Strong" && (
                    <Button variant="accent" className="w-fit" icon={<Sparkles size={14} />} onClick={() => onImprove(r)} disabled={!!busy} aria-busy={working}>
                      {working ? "Improving" : `Improve ${r.label.toLowerCase()}`}
                    </Button>
                  )
                )}
                {errors[id] && (
                  <p role="alert" className="text-label-s text-red-300">
                    {errors[id]}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
