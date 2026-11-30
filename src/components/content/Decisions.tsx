import { useState, type ReactNode } from "react";
import { CircleCheck, Plus } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Count, Tag, type CountTone, type TagTone } from "../ui/Chips";
import { ImageSlot } from "./Cards";

/* AI suggestion tag | grey-700 fill, secondary-300 text, same shape as Tag */
export function AiTag({ children = "AI suggestion", className }: { children?: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-start whitespace-nowrap rounded-full bg-grey-700 px-2 py-[3px] text-label-xxs text-secondary-300", className)}>{children}</span>;
}

/*
  Evidence Card (597:6288) | grey-950, grey-700 border, p 14, radius 10, 354 wide, 8px gap
  Header: source Label S grey-000 + Success tag | quote Body S grey-000 at 75%
*/
type EvidenceCardProps = { source: string; quote: string; status?: string; className?: string };

export function EvidenceCard({ source, quote, status = "Linked", className }: EvidenceCardProps) {
  return (
    <div className={cn("flex w-[354px] max-w-full flex-col gap-2 rounded-field border border-grey-700 bg-grey-950 p-3.5", className)}>
      <div className="flex min-h-[22px] items-center justify-between gap-3">
        <span className="truncate text-label-s text-grey-000">{source}</span>
        {status && <Tag tone="Success">{status}</Tag>}
      </div>
      <p className="text-body-s text-grey-000/75">{quote}</p>
    </div>
  );
}

/*
  Suggestion Card (600:6297) | dashed grey-700 border, p 14, radius 10, 354 wide, 10px gap
  Label row: Label M grey-000 at 60% + AI tag | reason Body S grey-000 | actions 6px gap: Primary Accept, Quiet Edit, Danger Reject
*/
type SuggestionCardProps = {
  label?: string;
  reason: string;
  /** the tag beside the label | "AI suggestion" by default, e.g. "Full review" or "Short" */
  tag?: ReactNode;
  acceptLabel?: string;
  onAccept?: () => void;
  onEdit?: () => void;
  onReject?: () => void;
  /** replaces the reason, e.g. a textarea while editing */
  children?: ReactNode;
  /** replaces the buttons, e.g. "Saved to Decision log" after Accept */
  footer?: ReactNode;
  className?: string;
};

export function SuggestionCard({ label = "Suggested reason", reason, tag, acceptLabel = "Accept", onAccept, onEdit, onReject, children, footer, className }: SuggestionCardProps) {
  return (
    <div className={cn("flex w-[354px] max-w-full flex-col gap-2.5 rounded-field border border-dashed border-grey-700 p-3.5", className)}>
      <div className="flex items-center gap-2">
        <span className="text-label-m text-grey-000/60">{label}</span>
        {tag ?? <AiTag />}
      </div>
      {children ?? <p className="whitespace-pre-line text-body-s text-grey-000">{reason}</p>}
      {footer ?? (
        <div className="flex flex-wrap gap-1.5">
          <Button variant="primary" onClick={onAccept}>
            {acceptLabel}
          </Button>
          <Button variant="quiet" onClick={onEdit}>
            Edit
          </Button>
          {onReject && (
            <Button variant="danger" onClick={onReject}>
              Reject
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/*
  Summary Card (619:6705) | grey-950, grey-700 border, p 32, radius 14, 540 wide, 22px gap
  Title: 28px green check + H3 grey-200 | subtitle Body S grey-000 at 55%
  Summary List: grey-950, border, radius 10, py 4 | rows px 12, py 11, Label M grey-000 + Count
  Actions right aligned, 8px gap
*/
export type SummaryRow = { label: string; count: number | string; tone?: CountTone };

type SummaryCardProps = {
  title: string;
  subtitle: string;
  rows: SummaryRow[];
  actions?: ReactNode;
  className?: string;
};

export function SummaryCard({ title, subtitle, rows, actions, className }: SummaryCardProps) {
  return (
    <div className={cn("flex w-[540px] max-w-full flex-col gap-[22px] rounded-tile border border-grey-700 bg-grey-950 p-8", className)}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <CircleCheck size={28} className="shrink-0 text-green-300" />
          <h3 className="text-h3 text-grey-200">{title}</h3>
        </div>
        <p className="text-body-s text-grey-000/55">{subtitle}</p>
      </div>
      <ul className="flex flex-col rounded-field border border-grey-700 bg-grey-950 py-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 px-3 py-[11px]">
            <span className="text-label-m text-grey-000">{r.label}</span>
            <Count tone={r.tone}>{r.count}</Count>
          </li>
        ))}
      </ul>
      {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
    </div>
  );
}

/*
  Decision Table (851:8317) | grey-950, grey-700 border, radius 10, 1020 wide
  Header: 40 high, px 18, bottom border, Label S grey-200 at 60%
  Columns: Screen 156 | Decision 226 | Reason 316 | Evidence 136 | Status fills
  Decision Row: px 12, py 14, radius 8 inside a p 6 container
    Screen Label M grey-000 | Decision Label M grey-200 | Reason Body S grey-200 at 80% | Evidence Label S grey-200 at 70%
    Selected: grey-800 fill, primary-400 border | hover grey-900 (no Figma hover frame)
*/
export type DecisionStatus = "Confirmed" | "AI accepted" | "Needs evidence";
export type Decision = {
  id: string;
  number: number;
  screen: string;
  decision: string;
  reason: string;
  evidence: string;
  status: DecisionStatus;
  title?: string;
  quoteSource?: string;
  quote?: string;
  saved?: string;
  usedIn?: string;
  /** the reason came from an AI suggestion the student accepted */
  aiSuggested?: boolean;
};

const STATUS_TONE: Record<DecisionStatus, TagTone> = { Confirmed: "Success", "AI accepted": "Neutral", "Needs evidence": "Warning" };
const COLS = "grid grid-cols-[156px_226px_316px_136px_minmax(0,1fr)] items-center";

type DecisionRowProps = { decision: Decision; selected?: boolean; onSelect?: () => void; className?: string };

export function DecisionRow({ decision: d, selected, onSelect, className }: DecisionRowProps) {
  return (
    <button
      type="button"
      aria-pressed={!!selected}
      onClick={onSelect}
      className={cn(
        COLS,
        "w-full rounded-control border px-3 py-3.5 text-left cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-primary-400 bg-grey-800" : "border-transparent hover:bg-grey-900",
        className,
      )}
    >
      <span className="pr-3 text-label-m text-grey-000">{d.screen}</span>
      <span className="pr-3 text-label-m text-grey-200">{d.decision}</span>
      <span className="pr-6 text-body-s text-grey-200/80">{d.reason}</span>
      <span className="pr-3 text-label-s text-grey-200/70">{d.evidence}</span>
      <span>
        <Tag tone={STATUS_TONE[d.status]}>{d.status}</Tag>
      </span>
    </button>
  );
}

type DecisionTableProps = { decisions: Decision[]; selectedId?: string | null; onSelect?: (id: string) => void; className?: string };

export function DecisionTable({ decisions, selectedId, onSelect, className }: DecisionTableProps) {
  return (
    <div className={cn("w-[1020px] max-w-full overflow-x-auto rounded-field border border-grey-700 bg-grey-950", className)}>
      <div className="min-w-[1000px]">
        <div className={cn(COLS, "h-10 border-b border-grey-700 px-[18px] text-label-s text-grey-200/60")}>
          <span>Screen</span>
          <span>Decision</span>
          <span>Reason</span>
          <span>Evidence</span>
          <span>Status</span>
        </div>
        <div className="flex flex-col p-1.5">
          {decisions.map((d) => (
            <DecisionRow key={d.id} decision={d} selected={d.id === selectedId} onSelect={() => onSelect?.(d.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

/*
  Decision Detail Panel (870:8341) | grey-950, p 24, radius 10, 380 wide, 14px gap
  Default: number, title H5 grey-200, 128 image, Reason, Evidence card, meta tags, Used in, footer Quiet Edit + Primary Open in case study
  Editing: reason becomes an input (grey-975, grey-700 border, radius 8, px 12, py 10, Body S), Accent + Add evidence,
           no Used in, footer Danger Cancel + Primary Save changes
*/
function PanelLabel({ children }: { children: ReactNode }) {
  return <span className="text-label-s text-grey-200/60">{children}</span>;
}

type DecisionDetailPanelProps = {
  decision: Decision;
  editing?: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
  onSave?: (reason: string) => void;
  onOpen?: () => void;
  onAddEvidence?: () => void;
  /** the screen the decision is about, from the project's own images or Figma frames */
  imageSrc?: string;
  className?: string;
};

export function DecisionDetailPanel({ decision: d, editing, onEdit, onCancel, onSave, onOpen, onAddEvidence, imageSrc, className }: DecisionDetailPanelProps) {
  const [draft, setDraft] = useState(d.reason);
  const [draftFor, setDraftFor] = useState({ id: d.id, editing });
  /* reset the draft when the panel shows another decision or enters edit mode */
  if (draftFor.id !== d.id || draftFor.editing !== editing) {
    setDraftFor({ id: d.id, editing });
    setDraft(d.reason);
  }

  return (
    <aside className={cn("flex w-[380px] max-w-full flex-col gap-3.5 rounded-field bg-grey-950 p-6", className)}>
      <PanelLabel>Decision #{d.number}</PanelLabel>
      <h3 className="text-h5 text-grey-200">{d.title ?? d.decision}</h3>
      <ImageSlot src={imageSrc} className="h-32 w-full shrink-0 rounded-field" />

      <PanelLabel>Reason</PanelLabel>
      {editing ? (
        <textarea
          aria-label="Reason"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-control border border-grey-700 bg-grey-975 px-3 py-2.5 text-body-s text-grey-000 outline-none transition-colors duration-hover ease-out focus:border-grey-600"
        />
      ) : (
        <p className="text-body-s text-grey-000">{d.reason}</p>
      )}

      <PanelLabel>Evidence</PanelLabel>
      {d.quote ? (
        <EvidenceCard source={d.quoteSource ?? d.evidence} quote={d.quote} className="w-full" />
      ) : d.evidence ? (
        <p className="text-body-s text-grey-000">{d.evidence}</p>
      ) : (
        <p className="text-body-s text-grey-400">No evidence linked yet</p>
      )}
      {editing && (
        <Button variant="accent" icon={<Plus />} onClick={onAddEvidence} className="self-start">
          Add evidence
        </Button>
      )}

      <div className="flex flex-wrap gap-1.5">
        {d.aiSuggested || d.status === "AI accepted" ? <AiTag>AI suggestion, accepted</AiTag> : <Tag tone={STATUS_TONE[d.status]}>{d.status}</Tag>}
        {d.saved && <Tag>Saved {d.saved}</Tag>}
      </div>

      {!editing && d.usedIn && (
        <>
          <PanelLabel>Used in</PanelLabel>
          <span className="text-label-m text-grey-000">{d.usedIn}</span>
        </>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        {editing ? (
          <>
            <Button variant="danger" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => onSave?.(draft.trim() || d.reason)}>
              Save changes
            </Button>
          </>
        ) : (
          <>
            <Button variant="quiet" onClick={onEdit}>
              Edit
            </Button>
            <Button variant="primary" onClick={onOpen}>
              Open in case study
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}
