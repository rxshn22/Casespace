import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { CircleCheck, FileText, GripVertical, LoaderCircle, Upload } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Count } from "../ui/Chips";
import { StepItem, type StepItemState } from "../ui/Progress";
import { ImageSlot } from "./Cards";

/*
  Dropzone (530:4852) | 150 high, dashed grey-700 border, radius 14
  16px upload icon, Body S grey-100, Accent "Browse files" | Drag over: grey-600 border, grey-900 fill
*/
type DropzoneProps = {
  label?: string;
  action?: string;
  accept?: string;
  onFiles?: (files: File[]) => void;
  className?: string;
};

export function Dropzone({ label = "Drop PDFs, Word files, slides and images", action = "Browse files", accept, onFiles, className }: DropzoneProps) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) onFiles?.(files);
      }}
      onClick={(e) => e.target === e.currentTarget && input.current?.click()}
      className={cn(
        "flex min-h-[150px] w-full cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-tile border border-dashed px-6 py-6 text-center transition-[background-color,border-color] duration-state ease-out",
        over ? "border-primary-400 bg-primary-tint-16" : "border-grey-700 hover:border-grey-600 hover:bg-grey-950",
        className,
      )}
    >
      {/* icon tile that lifts while a file is held over the zone */}
      <span
        className={cn(
          "pointer-events-none flex size-11 items-center justify-center rounded-field border transition-[transform,border-color,color] duration-state ease-out",
          over ? "-translate-y-1 border-primary-400 text-primary-100" : "border-grey-700 bg-grey-900 text-grey-300",
        )}
      >
        <Upload size={18} />
      </span>
      <span className="pointer-events-none flex flex-col gap-1">
        <span className="text-label-l text-grey-100">{over ? "Drop to add" : label}</span>
        <span className="text-label-s text-grey-500">Drag files here, or</span>
      </span>
      <Button variant="accent" onClick={() => input.current?.click()}>
        {action}
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={accept}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles?.(files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/*
  File Row (526:4847) | pl 12, pr 14, py 10, 12px gap
  32px grey-700 tile (radius 8) with a file icon, name Label M grey-100, meta Label XS grey-400
  Done: green check | Uploading: 240 x 4 progress under the name, "Uploading, n%", spinner
*/
type FileRowProps = { name: string; meta?: string; progress?: number; icon?: ReactNode; className?: string };

export function FileRow({ name, meta, progress, icon, className }: FileRowProps) {
  const uploading = progress !== undefined && progress < 100;
  return (
    <div className={cn("flex w-full items-center gap-3 overflow-hidden py-2.5 pl-3 pr-3.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-control bg-grey-700 text-grey-200 [&_svg]:size-4">
        {icon ?? <FileText />}
      </span>
      <span className={cn("flex min-w-0 flex-1 flex-col", uploading && "gap-1.5")}>
        <span className="truncate text-label-m text-grey-100">{name}</span>
        {uploading && (
          <span className="block h-1 w-60 max-w-full overflow-hidden rounded-full bg-grey-700" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <span className="block h-full rounded-full bg-primary-400 transition-[width] duration-state ease-out" style={{ width: `${progress}%` }} />
          </span>
        )}
      </span>
      <span className="shrink-0 whitespace-nowrap text-label-xs text-grey-400">{uploading ? `Uploading, ${Math.round(progress!)}%` : meta}</span>
      {uploading ? (
        <LoaderCircle size={16} className="shrink-0 animate-spin text-grey-400 motion-reduce:animate-none" />
      ) : (
        <CircleCheck size={16} className="shrink-0 text-green-300" />
      )}
    </div>
  );
}

/*
  File Card (564:5578) | 304 wide, grey-900 fill, grey-700 border, radius 8, pt 6, px 6, pb 10, 10px gap
  90px thumbnail (radius 6), name Label M grey-000, meta Label XS grey-000 at 45%, grip on the right
  Dragging: grey-800 fill, shadow-drag
*/
export type BoardFile = { id: string; name: string; meta: string; thumbSrc?: string };

type FileCardProps = {
  file: BoardFile;
  dragging?: boolean;
  draggable?: boolean;
  onDragStart?: (e: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
  className?: string;
};

export function FileCard({ file, dragging, draggable, onDragStart, onDragEnd, className }: FileCardProps) {
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "flex w-full flex-col gap-2.5 overflow-hidden rounded-control border border-grey-700 px-1.5 pb-2.5 pt-1.5 transition-colors duration-hover ease-out",
        dragging ? "bg-grey-800 shadow-drag" : "bg-grey-900",
        draggable && "cursor-grab active:cursor-grabbing",
        className,
      )}
    >
      <ImageSlot src={file.thumbSrc} className="h-[90px] w-full rounded-chip" />
      <div className="flex items-start gap-2 px-1">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-label-m text-grey-000">{file.name}</span>
          <span className="truncate text-label-xs text-grey-000/45">{file.meta}</span>
        </div>
        <GripVertical size={16} className="shrink-0 text-grey-400" aria-hidden="true" />
      </div>
    </div>
  );
}

/*
  Drop Slot (566:5584) | 46 high, dashed grey-700 border, radius 8, "Drop here" Label M grey-000 at 45%
  Active (a card is over it): grey-600 border, label at full grey-200
*/
export function DropSlot({ active, label = "Drop here", className }: { active?: boolean; label?: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex h-[46px] w-full items-center justify-center rounded-control border border-dashed text-label-m transition-colors duration-hover ease-out",
        active ? "border-grey-600 text-grey-200" : "border-grey-700 text-grey-000/45",
        className,
      )}
    >
      {label}
    </div>
  );
}

/*
  Stage Column (569:5640) | 340 wide, grey-950 fill, grey-700 border, radius 10, pt 14, px 12, pb 12, 12px gap
  Header 22 high: title H5 grey-200 + Count | File Cards | Drop Slot
  Cards drag between columns: onMove(fileId, toColumn)
*/
type StageColumnProps = {
  id: string;
  title: string;
  files: BoardFile[];
  draggingId?: string | null;
  onDragStartFile?: (fileId: string) => void;
  onDragEndFile?: () => void;
  onMove?: (fileId: string, toColumn: string) => void;
  /** show the Drop here slot | the timeline shows it only while a card is being dragged */
  showDrop?: boolean;
  /** shown when the column has no files */
  emptyLabel?: string;
  className?: string;
};

export function StageColumn({ id, title, files, draggingId, onDragStartFile, onDragEndFile, onMove, showDrop = true, emptyLabel, className }: StageColumnProps) {
  const [over, setOver] = useState(false);
  return (
    <section
      aria-label={title}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const fileId = e.dataTransfer.getData("text/plain");
        if (fileId) onMove?.(fileId, id);
      }}
      className={cn("flex w-[340px] shrink-0 flex-col gap-3 overflow-hidden rounded-field border border-grey-700 bg-grey-950 px-3 pb-3 pt-3.5", className)}
    >
      <header className="flex h-[22px] items-center justify-between px-1">
        <h3 className="text-h5 text-grey-200">{title}</h3>
        <Count>{files.length}</Count>
      </header>
      {files.map((f) => (
        <FileCard
          key={f.id}
          file={f}
          draggable
          dragging={draggingId === f.id}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", f.id);
            e.dataTransfer.effectAllowed = "move";
            onDragStartFile?.(f.id);
          }}
          onDragEnd={onDragEndFile}
        />
      ))}
      {files.length === 0 && emptyLabel && !showDrop && <p className="px-1 text-label-s text-grey-500">{emptyLabel}</p>}
      {showDrop && <DropSlot active={over} />}
    </section>
  );
}

/*
  Sorting Card (556:5294) | 520 wide, grey-950 fill, grey-700 border, radius 16, p 28, 18px gap
  32px spinner, title H4 grey-200 + subtitle Body L grey-400 (6px apart), 6px progress bar, Step Items 10px apart, Danger Cancel
*/
type SortingCardProps = {
  title?: string;
  subtitle: string;
  progress: number;
  steps: { label: string; state: StepItemState }[];
  onCancel?: () => void;
  className?: string;
};

export function SortingCard({ title = "Sorting your project", subtitle, progress, steps, onCancel, className }: SortingCardProps) {
  return (
    <section role="status" aria-live="polite" className={cn("flex w-full max-w-[520px] flex-col items-start gap-[18px] overflow-hidden rounded-panel border border-grey-700 bg-grey-950 p-7", className)}>
      <LoaderCircle size={32} strokeWidth={1.5} className="animate-spin text-grey-300 motion-reduce:animate-none" />
      <div className="flex flex-col gap-1.5">
        <h3 className="text-h4 text-grey-200">{title}</h3>
        <p className="text-body-l text-grey-400">{subtitle}</p>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-grey-700" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-primary-400 transition-[width] duration-state ease-out" style={{ width: `${progress}%` }} />
      </div>
      <div className="flex flex-col gap-2.5">
        {steps.map((s) => (
          <StepItem key={s.label} state={s.state} label={s.label} />
        ))}
      </div>
      <Button variant="danger" onClick={onCancel}>
        Cancel
      </Button>
    </section>
  );
}
