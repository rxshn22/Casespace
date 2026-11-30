import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, FileText, Frame, Image as ImageIcon, LoaderCircle, Paperclip, X } from "lucide-react";
import { cn } from "../../lib/cn";
import { LogoMark } from "../brand/Logo";
import { FigmaLogo } from "../icons/BrandIcons";
import { Button } from "../ui/Button";
import { IconButton, SendButton } from "../ui/ActionButtons";
import { ContextPill } from "../ui/ContextPill";

/*
  Chat Composer (342:182965) | 720 wide, 142 high, grey-900 fill, grey-700 border, radius 16
  pt 16, pl 16, pr 12, pb 12 | placeholder Body L grey-400
  Bottom row: paperclip Icon Button, Project pill, Source pill (8px gap) | Send on the right
  Enter sends, Shift + Enter adds a line (Guidelines 7)
*/
export type ComposerMessage = { text: string; project: string | null; source: string | null; files: File[] };

type ChatComposerProps = {
  placeholder?: string;
  onSend?: (message: ComposerMessage) => void;
  defaultProject?: string | null;
  defaultSource?: string | null;
  /** the user's project names for the Project pill */
  projects?: readonly string[];
  onNewProject?: () => void;
  onConnect?: () => void;
  className?: string;
};

export function ChatComposer({
  placeholder = "Describe a project, paste a link, or drop files here",
  onSend,
  defaultProject = null,
  defaultSource = null,
  projects,
  onNewProject,
  onConnect,
  className,
}: ChatComposerProps) {
  const [text, setText] = useState("");
  const [project, setProject] = useState<string | null>(defaultProject);
  const [source, setSource] = useState<string | null>(defaultSource);
  const [files, setFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const canSend = text.trim().length > 0 || files.length > 0;

  const send = () => {
    if (!canSend) return;
    onSend?.({ text: text.trim(), project, source, files });
    setText("");
    setFiles([]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div
      className={cn(
        "flex min-h-[142px] w-full max-w-[720px] flex-col justify-between gap-3 rounded-panel border border-grey-700 bg-grey-900 pb-3 pl-4 pr-3 pt-4 transition-colors duration-hover ease-out focus-within:border-grey-600",
        className,
      )}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        setFiles((f) => [...f, ...Array.from(e.dataTransfer.files)]);
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Message"
        rows={2}
        className="w-full resize-none bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-400"
      />
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <FileChip key={`${f.name}-${i}`} name={f.name} onRemove={() => setFiles((all) => all.filter((_, j) => j !== i))} />
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconButton aria-label="Attach files" onClick={() => fileInput.current?.click()}>
            <Paperclip size={20} strokeWidth={1.75} />
          </IconButton>
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              setFiles((f) => [...f, ...Array.from(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          <ContextPill type="Project" value={project} onChange={setProject} projects={projects} onNewProject={onNewProject} />
          <ContextPill type="Source" value={source} onChange={setSource} onConnect={onConnect} />
        </div>
        <SendButton onClick={send} disabled={!canSend} />
      </div>
    </div>
  );
}

/*
  File Chip (215:3472) | grey-700 fill, radius 10, file icon, Body L grey-000, remove x
  The icon follows what it is (asked for): a Figma link shows the Figma logo, an image the image icon,
  a PDF a page with PDF written in it, anything else the file icon
*/
export type ChipKind = "figma" | "image" | "pdf" | "file";

export const chipKind = (name: string, type = ""): ChipKind =>
  type.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|svg|heic)$/i.test(name) ? "image" : type === "application/pdf" || /\.pdf$/i.test(name) ? "pdf" : "file";

/* a page with its corner folded and PDF inside, drawn for this chip */
export function PdfIcon({ size = 17.5, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden className={className}>
      <path d="M4 1.75h6.4L14.25 5.6V15a1.25 1.25 0 0 1-1.25 1.25H4A1.25 1.25 0 0 1 2.75 15V3A1.25 1.25 0 0 1 4 1.75Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
      <path d="M10.25 1.75V5a.75.75 0 0 0 .75.75h3.25" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
      <text x="8.5" y="12.9" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="currentColor" style={{ fontFamily: "inherit", letterSpacing: "0.02em" }}>
        PDF
      </text>
    </svg>
  );
}

function ChipIcon({ kind }: { kind: ChipKind }) {
  if (kind === "figma") return <FigmaLogo size={15} className="mx-[1.25px] shrink-0" />;
  if (kind === "image") return <ImageIcon size={17.5} strokeWidth={1.5} className="shrink-0 text-grey-200" />;
  if (kind === "pdf") return <PdfIcon className="shrink-0 text-grey-200" />;
  return <FileText size={17.5} strokeWidth={1.5} className="shrink-0 text-grey-200" />;
}

export function FileChip({ name, kind, onRemove, className }: { name: string; kind?: ChipKind; onRemove?: () => void; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full items-center gap-[7.5px] rounded-field bg-grey-700 px-[7.5px] py-[5px] text-body-l text-grey-000", className)}>
      <ChipIcon kind={kind ?? chipKind(name)} />
      <span title={name} className="truncate whitespace-nowrap">{name}</span>
      {onRemove && (
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="flex shrink-0 text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000">
          <X size={15} />
        </button>
      )}
    </span>
  );
}

/*
  User Message (1098:10778) | right aligned
  Bubble: grey-000 fill, grey-950 text Body L, radius 12, px 16, py 12, up to 412 wide
  File chips 8px under it, 6px apart
*/
export function UserMessage({ text, files = [], className }: { text: string; files?: string[]; className?: string }) {
  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      <div className="max-w-[412px] whitespace-pre-line rounded-card bg-grey-000 px-4 py-3 text-body-l text-grey-950 [overflow-wrap:anywhere]">{text}</div>
      {files.length > 0 && (
        <div className="flex flex-wrap justify-end gap-1.5">
          {files.map((f) => (
            <FileChip key={f} name={f} />
          ))}
        </div>
      )}
    </div>
  );
}

/*
  Gap Row (1085:10741) | 16px yellow-400 alert + Label M grey-100, 8px gap
  Gap List (1090:10756) | grey-900 fill, grey-700 border, px 16, py 14, radius 10, rows 8px apart
*/
export function GapRow({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <CircleAlert size={16} className="shrink-0 text-yellow-400" />
      <span className="text-label-m text-grey-100">{children}</span>
    </li>
  );
}

export function GapList({ gaps, className }: { gaps: string[]; className?: string }) {
  return (
    <ul className={cn("flex w-full flex-col gap-2 rounded-field border border-grey-700 bg-grey-900 px-4 py-3.5", className)}>
      {gaps.map((g) => (
        <GapRow key={g}>{g}</GapRow>
      ))}
    </ul>
  );
}

/*
  Source Row (1110:10786) | 28px grey-800 icon tile (radius 6) + Label S grey-100, 10px gap
*/
export function SourceRow({ label, icon, className }: { label: string; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-chip bg-grey-800 text-grey-200 [&_svg]:size-4">
        {icon ?? <Frame />}
      </span>
      <span className="truncate text-label-s text-grey-100">{label}</span>
    </div>
  );
}

/*
  Project CTA (1115:10790) | right rail card: grey-900 fill, grey-700 border, p 18, radius 12, 272 wide
  Title H6 grey-200, body Body S grey-400, full width Primary button
*/
type ProjectCTAProps = { title: string; body: string; action: string; onAction?: () => void; className?: string };

export function ProjectCTA({ title, body, action, onAction, className }: ProjectCTAProps) {
  return (
    <div className={cn("flex w-full max-w-[272px] flex-col gap-2 rounded-card border border-grey-700 bg-grey-900 p-[18px]", className)}>
      <h4 className="text-h6 text-grey-200">{title}</h4>
      <p className="text-body-s text-grey-400">{body}</p>
      <Button variant="primary" className="mt-1 w-full" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

/*
  Assistant Message (1153:11102) | 26px AI mark, then the reply column 14px to its right
  First line Body L grey-000, the rest of the reply (gaps, evidence, cards, follow-ups) stacks 16px apart
*/
export function AssistantMessage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex w-full items-start gap-3.5", className)}>
      <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-grey-800 text-grey-000">
        <LogoMark size={14} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-4 pt-0.5">{children}</div>
    </div>
  );
}

/* Typing dots while the first answer loads | opacity only, still under reduced motion */
export function TypingDots({ className }: { className?: string }) {
  return (
    <span role="status" aria-label="Reading your files" className={cn("inline-flex items-center gap-1 py-2", className)}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-grey-300 motion-safe:animate-pulse" style={{ animationDelay: `${i * 160}ms` }} />
      ))}
    </span>
  );
}

/*
  Found in your files (1153:11102 right rail) | Label S grey-300 title, rows Label M grey-000 with Label XS grey-400 counts
*/
export function FoundList({ title = "Found in your files", rows, className }: { title?: string; rows: { label: string; count: number | string }[]; className?: string }) {
  return (
    <section className={cn("flex flex-col", className)}>
      <h3 className="text-label-s text-grey-300">{title}</h3>
      <ul className="mt-3 flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3">
            <span className="text-label-m text-grey-000">{r.label}</span>
            <span className="text-label-xs text-grey-400">{r.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/*
  Thinking (no Figma frame, asked for) | sits at the top of an assistant reply
  Header: spinner + "Thinking" while it works, "Thought for 6s" once the answer starts, chevron to open or close
  Body: the real steps (reading files, opening Figma, looking at screens) with checks, then the model's own
  thought summary in Body S grey-400 | open while it thinks, closes itself when the answer starts
*/
type ThinkingProps = {
  active: boolean;
  steps?: { label: string; done: boolean }[];
  thinking?: string;
  seconds?: number;
  className?: string;
};

export function ThinkingBlock({ active, steps = [], thinking, seconds, className }: ThinkingProps) {
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? active;
  if (!active && !steps.length && !thinking) return null;
  const title = active ? "Thinking" : seconds !== undefined ? `Thought for ${Math.max(1, seconds)}s` : "Thought";
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <button
        type="button"
        onClick={() => setOpen(!shown)}
        aria-expanded={shown}
        className="flex w-fit items-center gap-1.5 text-label-s text-grey-300 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000"
      >
        {active && <LoaderCircle size={14} className="motion-safe:animate-spin" />}
        <span>{title}</span>
        <ChevronDown size={14} className={cn("transition-transform duration-hover ease-out", shown && "rotate-180")} />
      </button>
      {shown && (
        <div className="flex max-h-[280px] flex-col gap-2 overflow-y-auto border-l border-grey-700 pl-3">
          {steps.map((s, i) => (
            <div key={`${s.label}-${i}`} className="flex items-center gap-2 text-label-s text-grey-300">
              {s.done ? <Check size={13} className="shrink-0 text-green-300" /> : <LoaderCircle size={13} className="shrink-0 motion-safe:animate-spin" />}
              <span>{s.label}</span>
            </div>
          ))}
          {thinking && <ThoughtText text={thinking} />}
        </div>
      )}
    </div>
  );
}

/* Gemini's thought summaries come as short sections with **bold** titles */
function ThoughtText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {text
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line, i) => {
          const title = line.match(/^\*\*(.+?)\*\*$/);
          return title ? (
            <p key={i} className="text-label-s text-grey-200">
              {title[1]}
            </p>
          ) : (
            <p key={i} className="text-body-s text-grey-400">
              {line.replace(/\*\*/g, "").replace(/\.\s*$/, "")}
            </p>
          );
        })}
    </div>
  );
}
