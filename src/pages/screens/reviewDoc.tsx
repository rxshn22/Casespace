import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImageIcon, MessageSquarePlus } from "lucide-react";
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
  className?: string;
};

export function DocEditor({ doc, onEdit, marks = {}, fresh, changed, onAsk, focusId, className }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState<{ quote: string; x: number; y: number } | null>(null);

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
      <article className="mx-auto flex w-full max-w-[720px] flex-col gap-3 rounded-t-tile bg-grey-900 px-12 pb-16 pt-12">
        {doc.map((b) => (
          <Block key={b.id} block={b} onEdit={onEdit} mark={marks[b.id]} fresh={fresh?.has(b.id)} changed={changed?.has(b.id)} />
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

function Block({ block: b, onEdit, mark, fresh, changed }: { block: DocBlock; onEdit: Props["onEdit"]; mark?: DocMark; fresh?: boolean; changed?: boolean }) {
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
    changed && !mark && "before:absolute before:-left-1 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-full before:bg-green-300",
    fresh && "bg-green-400/15",
  );
  const badge = mark && (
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
          "rounded-[4px] outline-none focus:bg-grey-800/60 focus:shadow-[0_0_0_4px_var(--grey-800)]",
          b.kind === "title" ? "text-h3 text-grey-000" : b.kind === "heading" ? "text-h5 text-grey-000" : "text-body-m text-grey-200",
        )}
      >
        {withPlaceholders(b.text)}
      </Tag>
    </div>
  );
}
