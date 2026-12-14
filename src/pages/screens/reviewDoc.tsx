import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImageIcon, MessageSquarePlus, Sparkles } from "lucide-react";
import type { DocBlock } from "../../data/types";
import { imageUrl } from "../../services/caseDoc";
import { cn } from "../../lib/cn";

/*
  Review doc | the case study as an editable doc, left side of Review a case study (versions A and B)
  Grey-800 border card, the page in grey-900 (max 720), every paragraph and heading edits in place, saved when you click away
  Marks: a suggestion that points here (A) | dashed primary border, numbered badge
         a change the AI made (A and B) | green bar on the left, green tint while it is new, numbered badge in B
  [Placeholders] the AI leaves for facts only the student knows show in yellow
  Highlight text (B): an "Ask about this" button appears over the selection and hands the quote to the chat
*/

export type DocMark = { number: number; tone: "suggestion" | "change" };
/** version B: what the AI changed in a block | before: the block's text before the change, added: the AI wrote the whole block */
export type DocChangeInfo = { number: number; why: string; before?: string; added?: boolean; /** a later block of the same change: no header, joined to the one above */ continued?: boolean; /** the same change goes on in the next block */ joinedBelow?: boolean };

type Props = {
  doc: DocBlock[];
  onEdit: (id: string, text: string) => void;
  marks?: Record<string, DocMark>;
  /** blocks changed in the last few seconds, tinted until the tint fades */
  fresh?: Set<string>;
  /** blocks changed at any point, keep a green bar */
  changed?: Set<string>;
  onAsk?: (quote: string) => void;
  /** scrolls this block into view when it changes */
  focusId?: string | null;
  /** version B: blocks the AI changed, shown as a tinted section with what changed and why */
  changes?: Record<string, DocChangeInfo>;
  /** the block the AI is rewriting right now | a light sweeps across it */
  workingId?: string | null;
  /** the AI is changing the doc | a light runs along the top of the page */
  busy?: boolean;
  className?: string;
};

export function DocEditor({ doc, onEdit, marks = {}, changes = {}, fresh, changed, onAsk, focusId, workingId, busy, className }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState<{ quote: string; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!workingId) return;
    scroller.current?.querySelector(`[data-block="${workingId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [workingId]);

  useEffect(() => {
    if (!focusId) return;
    scroller.current?.querySelector(`[data-block="${focusId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusId]);

  const onSelect = () => {
    if (!onAsk) return;
    const sel = window.getSelection();
    const quote = sel?.toString().replace(/\s+/g, " ").trim() ?? "";
    if (!sel || !quote || quote.length < 3 || !scroller.current?.contains(sel.anchorNode)) return setAsk(null);
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    const box = scroller.current.getBoundingClientRect();
    setAsk({ quote: quote.slice(0, 400), x: rect.left - box.left + rect.width / 2, y: rect.top - box.top + scroller.current.scrollTop });
  };

  return (
    <div ref={scroller} onMouseUp={onSelect} onKeyUp={onSelect} className={cn("relative overflow-y-auto rounded-card border border-grey-800 px-6 pt-6", className)}>
      {busy && (
        <div aria-hidden className="sticky top-0 z-20 -mx-6 -mt-6 mb-[22px] h-0.5 overflow-hidden">
          <span className="block h-full w-full bg-gradient-to-r from-transparent via-primary-300 to-transparent animate-rewrite motion-reduce:animate-pulse" />
        </div>
      )}
      <article className="mx-auto flex w-full max-w-[720px] flex-col gap-3 rounded-t-tile bg-grey-900 px-12 pb-16 pt-12">
        {doc.map((b) => (
          <Block key={b.id} block={b} onEdit={onEdit} mark={marks[b.id]} change={changes[b.id]} fresh={fresh?.has(b.id)} changed={changed?.has(b.id)} working={workingId === b.id} />
        ))}
      </article>
      {ask && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onAsk?.(ask.quote);
            setAsk(null);
            window.getSelection()?.removeAllRanges();
          }}
          style={{ left: ask.x, top: ask.y - 44 }}
          className="absolute z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-field bg-primary-400 px-3 py-2 text-label-s text-white shadow-dropdown cursor-pointer animate-rise motion-reduce:animate-none hover:bg-primary-300"
        >
          <MessageSquarePlus size={14} /> Ask about this
        </button>
      )}
    </div>
  );
}

/** [placeholder] in yellow, the rest as is */
function withPlaceholders(text: string): ReactNode {
  const parts = text.split(/(\[[^\]]{1,160}\])/g);
  return parts.map((p, i) =>
    /^\[[^\]]+\]$/.test(p) ? (
      <mark key={i} className="rounded-[3px] bg-yellow-400/20 px-0.5 text-yellow-200">
        {p}
      </mark>
    ) : (
      p
    ),
  );
}

/** splits text into what stayed the same before and after, and the words the AI wrote in between */
function inserted(before: string, after: string): [string, string, string] | null {
  if (!before || before === after) return null;
  const a = before.split(/(\s+)/), b = after.split(/(\s+)/);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const mid = b.slice(i, b.length - j).join("");
  if (!mid.trim()) return null;
  return [b.slice(0, i).join(""), mid, b.slice(b.length - j).join("")];
}

function Block({ block: b, onEdit, mark, change, fresh, changed, working }: { block: DocBlock; onEdit: Props["onEdit"]; mark?: DocMark; change?: DocChangeInfo; fresh?: boolean; changed?: boolean; working?: boolean }) {
  // remounts the editable element when the text changes from outside, so the DOM and the doc never drift
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (b.kind !== "image" || !b.imageId) return;
    let alive = true;
    let made: string | null = null;
    void imageUrl(b.imageId).then((u) => {
      made = u;
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [b.kind, b.imageId]);

  const wrap = cn(
    "relative -mx-3 rounded-control px-3 py-1 transition-colors duration-[1200ms] ease-out",
    mark?.tone === "suggestion" && "border border-dashed border-primary-300 bg-primary-tint-16",
    changed && !mark && !change && "before:absolute before:-left-1 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-full before:bg-green-300",
    // version B change (asked for: a clearer highlight of the whole section): soft green tint, green bar on the left,
    // a line on top with the change number and why, the words the AI wrote marked inside the text
    change && "-mx-4! bg-green-400/[0.06] px-4! pb-3! before:absolute before:left-0 before:w-[3px] before:rounded-full before:bg-green-300",
    change && (change.continued ? "-mt-3! rounded-t-none! pt-3! before:top-0" : "mt-1! pt-2.5! before:top-2"),
    change && (change.joinedBelow ? "rounded-b-none! before:bottom-0" : "before:bottom-2"),
    fresh && "bg-green-400/15",
    working && "border-transparent! bg-primary-tint-16 animate-rewrite-glow motion-reduce:animate-none",
  );
  // the AI is rewriting this part: a light sweeps across it, the text dims and a chip says so
  const sweep = working && (
    <>
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-control">
        <span className="absolute inset-y-0 -left-1/2 w-[200%] bg-gradient-to-r from-transparent via-primary-300/25 to-transparent animate-rewrite motion-reduce:hidden" />
      </span>
      <span className="absolute -top-3 right-2 flex items-center gap-1 rounded-full bg-primary-400 px-2 py-0.5 text-label-xxs text-white shadow-dropdown animate-rise motion-reduce:animate-none">
        <Sparkles size={10} className="animate-pulse" /> Rewriting
      </span>
    </>
  );
  const changeHead = change && !change.continued && (
    <span contentEditable={false} className="mb-1.5 flex min-w-0 select-none items-center gap-2" title={change.why}>
      <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-green-300 text-label-xxs text-grey-950">{change.number}</span>
      <span className="shrink-0 text-label-xs text-green-200">{change.added ? "Added by AI" : "AI edit"}</span>
      {change.why && <span className="min-w-0 truncate text-label-xs text-grey-400">{change.why}</span>}
    </span>
  );
  const ins = change && !change.added && change.before ? inserted(change.before, b.text) : null;
  const badge = !change && mark && (
    <span
      className={cn(
        "absolute -left-4 -top-2 flex size-5 items-center justify-center rounded-full text-label-xxs",
        mark.tone === "suggestion" ? "bg-grey-000 text-grey-950" : "bg-green-300 text-grey-950",
      )}
    >
      {mark.number}
    </span>
  );

  if (b.kind === "image") {
    return (
      <figure data-block={b.id} className={cn(wrap, "my-2")}>
        {badge}
        {changeHead}
        {sweep}
        {b.imageId ? (
          url ? (
            <img src={url} alt={b.text} className="w-full rounded-field border border-grey-800" style={b.ratio ? { aspectRatio: `1 / ${b.ratio}` } : undefined} />
          ) : (
            <div className="w-full animate-pulse rounded-field bg-grey-800" style={{ aspectRatio: `1 / ${b.ratio ?? 0.5}` }} />
          )
        ) : (
          <div className="flex min-h-28 items-center justify-center gap-2 rounded-field border border-dashed border-grey-700 text-label-s text-grey-400">
            <ImageIcon size={14} /> {b.text || "Image"}
          </div>
        )}
      </figure>
    );
  }

  const Tag = b.kind === "title" ? "h1" : b.kind === "heading" ? "h2" : "p";
  return (
    <div data-block={b.id} className={cn(wrap, b.kind === "heading" && "mt-5", b.kind === "title" && "mb-2")}>
      {badge}
      {changeHead}
      {sweep}
      <Tag
        key={b.text}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onBlur={(e) => {
          const next = e.currentTarget.innerText.replace(/\s*\n\s*/g, " ").trim();
          if (next !== b.text) onEdit(b.id, next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && b.kind !== "text") {
            e.preventDefault();
            e.currentTarget.blur();
          }
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className={cn(
          "rounded-[4px] outline-none transition-opacity duration-state focus:bg-grey-800/60 focus:shadow-[0_0_0_4px_var(--grey-800)]",
          working && "opacity-60",
          b.kind === "title" ? "text-h3 text-grey-000" : b.kind === "heading" ? "text-h5 text-grey-000" : "text-body-m text-grey-200",
        )}
      >
        {ins ? (
          <>
            {withPlaceholders(ins[0])}
            <span className="rounded-[3px] bg-green-400/15 px-0.5 text-green-100 [box-decoration-break:clone]">{withPlaceholders(ins[1])}</span>
            {withPlaceholders(ins[2])}
          </>
        ) : (
          withPlaceholders(b.text)
        )}
      </Tag>
    </div>
  );
}
