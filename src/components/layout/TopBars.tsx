import { ArrowLeft, Eye } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { SegmentedControl } from "../ui/Segments";

export const LENGTH_OPTIONS = ["Short", "Long"] as const;
export type CaseStudyLength = (typeof LENGTH_OPTIONS)[number];

/*
  Editor Top Bar (744:7927) | full width, grey-700 bottom border, pl 24, pr 12, py 10
  Left: breadcrumb Label S grey-000 at 80% | Right (8px gap): Short | Long, Preview (Accent, eye), Publish (Primary)
*/
type EditorTopBarProps = {
  breadcrumb: string[];
  length: CaseStudyLength;
  onLengthChange: (value: CaseStudyLength) => void;
  onPreview?: () => void;
  onPublish?: () => void;
  className?: string;
};

export function EditorTopBar({ breadcrumb, length, onLengthChange, onPreview, onPublish, className }: EditorTopBarProps) {
  return (
    <header className={cn("flex w-full shrink-0 items-center justify-between gap-4 border-b border-grey-700 py-2.5 pl-6 pr-3", className)}>
      <nav aria-label="Breadcrumb" className="truncate text-label-s text-grey-000/80">
        {breadcrumb.map((b, i) => (
          <span key={b}>
            {i > 0 && <span className="px-2">/</span>}
            {b}
          </span>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-2">
        <SegmentedControl label="Case study length" options={LENGTH_OPTIONS} value={length} onChange={onLengthChange} />
        <Button variant="accent" icon={<Eye />} onClick={onPreview}>
          Preview
        </Button>
        <Button variant="primary" onClick={onPublish}>
          Publish
        </Button>
      </div>
    </header>
  );
}

/*
  Preview Top Bar (804:8166) | 60 high, px 24, grey-700 bottom border
  Left: Label M grey-200 | Right: Back to editing (Neutral, arrow left), Publish (Primary)
*/
type PreviewTopBarProps = {
  title: string;
  onBack?: () => void;
  onPublish?: () => void;
  className?: string;
};

export function PreviewTopBar({ title, onBack, onPublish, className }: PreviewTopBarProps) {
  return (
    <header className={cn("flex h-[60px] w-full shrink-0 items-center justify-between gap-4 border-b border-grey-700 px-6", className)}>
      <span className="truncate text-label-m text-grey-200">{title}</span>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="neutral" icon={<ArrowLeft />} onClick={onBack}>
          Back to editing
        </Button>
        <Button variant="primary" onClick={onPublish}>
          Publish
        </Button>
      </div>
    </header>
  );
}
