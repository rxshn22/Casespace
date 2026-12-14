import type { ReactNode } from "react";
import { ChevronDown, ChevronUp, CircleAlert, LoaderCircle, Sparkles } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Tag, type TagTone } from "../ui/Chips";
import { StepItem, type StepItemState } from "../ui/Progress";

/*
  Score Card (934:9309) | grey-900, grey-700 border, p 20, radius 10, 380 wide, 8px gap
  Title Label L SemiBold grey-200 | rows 36 high: Label M grey-100 + tag
  Weak = Warning, Okay = Neutral, Strong = Success
*/
export type ScoreLevel = "Weak" | "Okay" | "Strong";
const SCORE_TONE: Record<ScoreLevel, TagTone> = { Weak: "Warning", Okay: "Neutral", Strong: "Success" };

type ScoreCardProps = { title?: string; scores: { label: string; level: ScoreLevel }[]; className?: string };

export function ScoreCard({ title = "How it reads", scores, className }: ScoreCardProps) {
  return (
    <div className={cn("flex w-[380px] max-w-full flex-col gap-2 rounded-field border border-grey-700 bg-grey-900 p-5", className)}>
      <h3 className="text-label-l font-semibold text-grey-200">{title}</h3>
      <ul className="flex flex-col">
        {scores.map((s) => (
          <li key={s.label} className="flex h-9 items-center justify-between gap-3">
            <span className="text-label-m text-grey-100">{s.label}</span>
            <Tag tone={SCORE_TONE[s.level]}>{s.level}</Tag>
          </li>
        ))}
      </ul>
    </div>
  );
}

/*
  Fix Item (940:9314) | grey-900, grey-700 border, px 16, py 14, radius 10, 760 wide, 12px gap
  16px yellow alert + Body M grey-100 + Accent action
*/
type FixItemProps = { children: ReactNode; action: string; onAction?: () => void; className?: string };

export function FixItem({ children, action, onAction, className }: FixItemProps) {
  return (
    <div className={cn("flex w-[760px] max-w-full items-center gap-3 rounded-field border border-grey-700 bg-grey-900 px-4 py-3.5", className)}>
      <CircleAlert size={16} className="shrink-0 text-yellow-400" />
      <p className="min-w-0 flex-1 text-body-m text-grey-100">{children}</p>
      <Button variant="accent" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

/*
  Feedback Item (407:3444) | grey-950, grey-700 border, p 16, radius 12, 460 wide, 10px gap
  Top: 20px badge (primary-400, white Label XXS) + Warning category tag, 8px gap
  Title Label L SemiBold grey-000 | body Body M grey-400 | Accent Apply suggestion + text Dismiss, 12px gap
  Applied: grey-700 badge with grey-400 number, Success Applied tag, title grey-400, body grey-500, no actions
*/
type FeedbackItemProps = {
  number: number;
  category: string;
  title: string;
  body: string;
  applied?: boolean;
  /** Apply suggestion is running */
  busy?: boolean;
  tagTone?: TagTone;
  /** a line under the actions, for errors */
  note?: string;
  onApply?: () => void;
  onDismiss?: () => void;
  /** applied: puts the doc back as it was before this suggestion */
  onUndo?: () => void;
  /** scrolls the doc to where this suggestion points */
  onShow?: () => void;
  /** the top fix (asked for): primary border, soft glow, "Fix this first" line, bigger title */
  featured?: boolean;
  /** the rest of the list as one line each: number, title, tag | onToggle opens it */
  collapsed?: boolean;
  onToggle?: () => void;
  className?: string;
};

export function FeedbackItem({ number, category, title, body, applied, busy, tagTone = "Warning", note, onApply, onDismiss, onUndo, onShow, featured, collapsed, onToggle, className }: FeedbackItemProps) {
  if (collapsed && !applied) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={() => {
          onToggle?.();
          onShow?.();
        }}
        className={cn(
          "group flex w-[460px] max-w-full items-center gap-3 rounded-card border border-grey-800 bg-grey-950 px-4 py-3 text-left cursor-pointer transition-colors duration-hover ease-out hover:border-grey-600",
          className,
        )}
      >
        <span className="flex size-5 shrink-0 items-center justify-center rounded-field bg-grey-800 text-label-xxs text-grey-200">{number}</span>
        <span className="min-w-0 flex-1 truncate text-label-m text-grey-100">{title}</span>
        <Tag tone={tagTone}>{category}</Tag>
        <ChevronDown size={14} className="shrink-0 text-grey-500 transition-colors group-hover:text-grey-200" />
      </button>
    );
  }
  return (
    <div
      onClick={onShow}
      className={cn(
        "relative flex w-[460px] max-w-full flex-col gap-2.5 rounded-card border bg-grey-950 p-4",
        featured && !applied ? "border-primary-400 p-5 shadow-[0_0_0_4px_var(--primary-tint-16),0_12px_40px_-12px_var(--primary-tint-40)]" : "border-grey-700",
        onShow && "cursor-pointer transition-colors duration-hover",
        onShow && !featured && "hover:border-grey-600",
        className,
      )}
    >
      {featured && !applied && (
        <span className="flex items-center gap-1.5 text-label-s text-primary-200">
          <Sparkles size={13} /> Fix this first | biggest impact on a hiring manager
        </span>
      )}
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-field text-label-xxs transition-colors duration-state ease-out",
            applied ? "bg-grey-700 text-grey-400" : "bg-primary-400 text-white",
          )}
        >
          {number}
        </span>
        {applied ? <Tag tone="Success">Applied</Tag> : <Tag tone={tagTone}>{category}</Tag>}
        {onToggle && !applied && !featured && (
          <button
            type="button"
            aria-label="Collapse"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="ml-auto text-grey-500 cursor-pointer transition-colors hover:text-grey-000"
          >
            <ChevronUp size={14} />
          </button>
        )}
        {applied && onUndo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUndo();
            }}
            className="ml-auto text-label-s text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000"
          >
            Undo
          </button>
        )}
      </div>
      <h4 className={cn("font-semibold", featured && !applied ? "text-h5" : "text-label-l", applied ? "text-grey-400" : "text-grey-000")}>{title}</h4>
      <p className={cn("text-body-m", applied ? "text-grey-500" : "text-grey-400")}>{body}</p>
      {!applied && (
        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
          <Button variant="accent" onClick={onApply} disabled={busy} aria-busy={busy}>
            {busy ? "Applying" : "Apply suggestion"}
          </Button>
          <button type="button" onClick={onDismiss} disabled={busy} className="py-2.5 text-label-m text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000">
            Dismiss
          </button>
        </div>
      )}
      {note && (
        <p role="alert" className="text-label-s text-red-300">
          {note}
        </p>
      )}
    </div>
  );
}

/*
  Reading Card (958:9336) | grey-900, grey-700 border, p 24, radius 12, 440 wide, 10px gap
  24px spinner, H4 grey-200 title, Label M grey-400 subtitle, then step rows (pt 10, 10px gap)
*/
type ReadingCardProps = {
  title?: string;
  subtitle?: string;
  steps: { label: string; state: StepItemState }[];
  className?: string;
};

export function ReadingCard({ title = "Reading your case study", subtitle = "Usually under a minute", steps, className }: ReadingCardProps) {
  return (
    <div role="status" className={cn("flex w-[440px] max-w-full flex-col gap-2.5 rounded-card border border-grey-700 bg-grey-900 p-6", className)}>
      <LoaderCircle size={24} className="animate-spin text-grey-200 motion-reduce:animate-none" aria-hidden />
      <h3 className="text-h4 text-grey-200">{title}</h3>
      <p className="text-label-m text-grey-400">{subtitle}</p>
      <div className="flex flex-col gap-2.5 pt-2.5">
        {steps.map((s) => (
          <StepItem key={s.label} state={s.state} label={s.label} />
        ))}
      </div>
    </div>
  );
}

/*
  Highlight Sentence (751:7931) | grey-700 fill and border, px 14, py 12, radius 8, 600 wide, Body M grey-000
*/
export function HighlightSentence({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("w-[600px] max-w-full rounded-control border border-grey-700 bg-grey-700 px-3.5 py-3 text-body-m text-grey-000", className)}>{children}</p>
  );
}

/*
  Source Card (756:7933) | grey-950, grey-700 border, p 14, radius 10, 300 wide, 6px gap
  Source Label S grey-000 | excerpt Body S grey-000 at 65%
*/
export function SourceCard({ source, excerpt, className }: { source: string; excerpt: string; className?: string }) {
  return (
    <div className={cn("flex w-[300px] max-w-full flex-col gap-1.5 rounded-field border border-grey-700 bg-grey-950 p-3.5", className)}>
      <span className="text-label-s text-grey-000">{source}</span>
      <p className="text-body-s text-grey-000/65">{excerpt}</p>
    </div>
  );
}
