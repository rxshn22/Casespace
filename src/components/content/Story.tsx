import type { ReactNode } from "react";
import { ArrowRight, FileText, RefreshCw } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { OptionChip, Tag } from "../ui/Chips";
import { Checkbox } from "../ui/Controls";
import { ImageSlot } from "./Cards";

/*
  Exploration Card (1153:11411) | grey-950, grey-800 border, p 12, radius 14, 254 wide, 12px gap
  130 high preview (grey-900, radius 8, empty slot) | title Label M grey-000, meta Label XS grey-400, checkbox right
  Selected: 1.5px primary-400 border + checked
*/
type ExplorationCardProps = { title: string; meta: string; selected?: boolean; onToggle?: () => void; previewSrc?: string; className?: string };

export function ExplorationCard({ title, meta, selected, onToggle, previewSrc, className }: ExplorationCardProps) {
  return (
    <div
      onClick={onToggle}
      className={cn(
        "flex w-[254px] max-w-full flex-col gap-3 rounded-tile bg-grey-950 p-3 cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-[1.5px] border-primary-400 p-[11.5px]" : "border border-grey-800 hover:border-grey-700",
        className,
      )}
    >
      <ImageSlot src={previewSrc} className="h-[130px] w-full rounded-control bg-grey-900!" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-label-m text-grey-000">{title}</span>
          <span className="truncate text-label-xs text-grey-400">{meta}</span>
        </div>
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox checked={!!selected} onChange={onToggle} label={`Select ${title}`} />
        </span>
      </div>
    </div>
  );
}

/*
  Evidence Row (1153:11447) | grey-950, grey-800 border, px 16, py 12, radius 12, 820 wide, 14px gap
  Checkbox, 36px grey-800 icon tile with a 16px file icon, name Label M grey-000 + meta Label XS grey-400, match tag
  Selected: grey-900 fill, grey-600 border, checked
*/
type EvidenceRowProps = {
  name: string;
  meta: string;
  match?: string;
  icon?: ReactNode;
  selected?: boolean;
  onToggle?: () => void;
  className?: string;
};

export function EvidenceRow({ name, meta, match = "Strong match", icon, selected, onToggle, className }: EvidenceRowProps) {
  return (
    <div
      onClick={onToggle}
      className={cn(
        "flex w-[820px] max-w-full items-center gap-3.5 rounded-card border px-4 py-3 cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-grey-600 bg-grey-900" : "border-grey-800 bg-grey-950 hover:border-grey-700",
        className,
      )}
    >
      <span onClick={(e) => e.stopPropagation()} className="flex">
        <Checkbox checked={!!selected} onChange={onToggle} label={`Select ${name}`} />
      </span>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-grey-800 text-grey-200 [&_svg]:size-4">{icon ?? <FileText />}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-label-m text-grey-000">{name}</span>
        <span className="truncate text-label-xs text-grey-400">{meta}</span>
      </div>
      {match && <Tag tone="Success">{match}</Tag>}
    </div>
  );
}

/*
  Trade-off Card (1153:11525) | grey-950, grey-800 border, p 20, radius 14, 820 wide, 20px gap
  Two columns split by a 1px grey-800 line | labels Label S: gained green-300, gave up yellow-400 | removable Option Chips
*/
type TradeOffCardProps = {
  gained: string[];
  gaveUp: string[];
  onRemoveGained?: (item: string) => void;
  onRemoveGaveUp?: (item: string) => void;
  className?: string;
};

function TradeOffColumn({ label, tone, items, onRemove }: { label: string; tone: string; items: string[]; onRemove?: (item: string) => void }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <span className={cn("text-label-s", tone)}>{label}</span>
      <div className="flex flex-wrap gap-2">
        {items.length === 0 && <span className="text-label-s text-grey-500">Nothing added yet</span>}
        {items.map((i) => (
          <OptionChip key={i} label={i} onRemove={onRemove ? () => onRemove(i) : undefined} />
        ))}
      </div>
    </div>
  );
}

export function TradeOffCard({ gained, gaveUp, onRemoveGained, onRemoveGaveUp, className }: TradeOffCardProps) {
  return (
    <div className={cn("flex w-[820px] max-w-full gap-5 rounded-tile border border-grey-800 bg-grey-950 p-5", className)}>
      <TradeOffColumn label="What you gained" tone="text-green-300" items={gained} onRemove={onRemoveGained} />
      <span className="w-px shrink-0 self-stretch bg-grey-800" />
      <TradeOffColumn label="What you gave up" tone="text-yellow-400" items={gaveUp} onRemove={onRemoveGaveUp} />
    </div>
  );
}

/*
  Outcome Metric (1153:11553) | px 18, py 16, radius 14, 264 wide, 10px gap
  Found: grey-950, grey-800 border | label Label M grey-400 | before H4 grey-500, arrow, after H4 grey-000 + Success tag | source Label XS grey-500
  Empty: dashed grey-700 border, "?" values, prompt line
*/
type OutcomeMetricProps = {
  label: string;
  before?: string;
  after?: string;
  change?: string;
  source?: string;
  onAdd?: () => void;
  className?: string;
};

export function OutcomeMetric({ label, before, after, change, source, onAdd, className }: OutcomeMetricProps) {
  const empty = !before || !after;
  const Root = empty && onAdd ? "button" : "div";
  return (
    <Root
      type={Root === "button" ? "button" : undefined}
      onClick={empty ? onAdd : undefined}
      className={cn(
        "flex w-[264px] max-w-full flex-col gap-2.5 rounded-tile px-[18px] py-4 text-left",
        empty ? "border border-dashed border-grey-700 cursor-pointer transition-colors duration-hover ease-out hover:border-grey-600" : "border border-grey-800 bg-grey-950",
        className,
      )}
    >
      <span className="text-label-m text-grey-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-h4 text-grey-500">{before ?? "?"}</span>
        <ArrowRight size={16} className="shrink-0 text-grey-500" />
        <span className={cn("text-h4", empty ? "text-grey-500" : "text-grey-000")}>{after ?? "?"}</span>
        {!empty && change && <Tag tone="Success">{change}</Tag>}
      </div>
      <span className="text-label-xs text-grey-500">{empty ? "Add before and after numbers" : source}</span>
    </Root>
  );
}

/*
  Rationale Section (1153:11605) | grey-950, bottom border grey-800, px 20, py 18, 820 wide, 24px gap
  110 wide label Label S grey-400 | body Body L grey-100 + source Label XS grey-500 | Accent Rewrite with a refresh icon
*/
type RationaleSectionProps = { label: string; body: string; source?: string; onRewrite?: () => void; className?: string };

export function RationaleSection({ label, body, source, onRewrite, className }: RationaleSectionProps) {
  return (
    <div className={cn("flex w-[820px] max-w-full items-start gap-6 border-b border-grey-800 bg-grey-950 px-5 py-[18px]", className)}>
      <span className="w-[110px] shrink-0 pt-0.5 text-label-s text-grey-400">{label}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-body-l text-grey-100">{body}</p>
        {source && <span className="text-label-xs text-grey-500">{source}</span>}
      </div>
      <Button variant="accent" icon={<RefreshCw />} onClick={onRewrite}>
        Rewrite
      </Button>
    </div>
  );
}

/*
  Question Block (1153:11868) | 820 wide, 10px gap
  Neutral source tag | question H3 grey-000 | hint Body L grey-400
*/
type QuestionBlockProps = { source?: string; question: string; hint?: string; children?: ReactNode; className?: string };

export function QuestionBlock({ source, question, hint, children, className }: QuestionBlockProps) {
  return (
    <div className={cn("flex w-[820px] max-w-full flex-col items-start gap-2.5", className)}>
      {source && <Tag>{source}</Tag>}
      <h3 className="text-h3 text-grey-000">{question}</h3>
      {hint && <p className="text-body-l text-grey-400">{hint}</p>}
      {children}
    </div>
  );
}
