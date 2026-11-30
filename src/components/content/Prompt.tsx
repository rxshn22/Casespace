import { useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import { CornerDownLeft, Plus } from "lucide-react";
import { cn } from "../../lib/cn";
import { FileChip, chipKind } from "./Chat";
import { figmaFileName, figmaNameFromUrl, findLinks } from "../../services/linkReader";

/*
  Prompt Glow (198:2166) | the pink to blue glow under a prompt box (Welcome, Onboarding)
  Two blurred 230 x 80 ellipses: pink (secondary-400) on the left, blue (primary-400) on the right
  Each drifts 200px sideways, sways 4deg and pulses over 24s, timings from Figma motion data
  The container clips them, so only their top edge glows under the box | still when reduced motion is on
*/
export function PromptGlow({ className }: { className?: string }) {
  const light = "absolute h-20 w-[230px] rounded-full blur-[20px]";
  const still = "motion-reduce:animate-none";
  return (
    <div aria-hidden className={cn("pointer-events-none overflow-hidden rounded-b-control", className)}>
      {/* Light 1 (198:2078) pink, starts on the left and drifts right */}
      <div className={cn("absolute left-[-33px] top-[101px] h-20 w-[230px] animate-glow-drift-right", still)}>
        <div className={cn("size-full animate-glow-sway", still)} style={{ transformOrigin: "86% 19.231%" }}>
          <div className={cn(light, "inset-0 bg-secondary-400 opacity-90 animate-glow-pulse-pink", still)} />
        </div>
      </div>
      {/* Light (198:2077) blue, starts on the right and drifts left */}
      <div className={cn("absolute left-[167px] top-[101px] h-20 w-[230px] animate-glow-drift-left", still)}>
        <div className={cn("size-full animate-glow-sway", still)} style={{ transformOrigin: "14% 19.231%" }}>
          <div className={cn(light, "inset-0 bg-primary-400 opacity-65 animate-glow-pulse-blue", still)} />
        </div>
      </div>
    </div>
  );
}

/*
  Prompt Input (182:776) | grey-900, p 14, radius 12, at least 118 high (Welcome), grows with file chips
  States from Figma:
    Default     no border, placeholder Body L grey-400
    Hover       0.8px grey-300 border
    Text Enter  0.8px grey-100 border, text white
    File enter  File Chips above the text, box grows
  Bottom row: 28px Add (plus) left, 28px Submit (enter) right, grey-700, radius 8
  Submit turns primary-400 once there is text or a file (asked for, Figma keeps it grey) and does nothing while empty
  Add opens the file picker, files can also be dropped on the box | Enter sends, Shift+Enter adds a line
*/
export type PromptSubmit = { text: string; files: File[] };

/** per file, so a whole design export fits but a video does not */
export const MAX_FILE_MB = 25;
const MAX_FILES = 10;

type PromptInputProps = {
  placeholder?: string;
  label?: string;
  onSubmit: (value: PromptSubmit) => void;
  /** file types the picker offers, same format as <input accept> | empty means any */
  accept?: string;
  className?: string;
  /** quiet look (Welcome): plain icons with no filled squares, the send icon turns blue once there is something to send */
  minimal?: boolean;
};

/** about 12 lines of Body L before the text scrolls inside the box */
const MAX_TEXT_HEIGHT = 264;

export function PromptInput({
  placeholder = "Start describing your problem statement...",
  label = "Describe your case study",
  onSubmit,
  accept,
  className,
  minimal = false,
}: PromptInputProps) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  /* pasted Figma links become chips (asked for) | name from the link first, then Figma's own name when it can be read */
  const [links, setLinks] = useState<{ url: string; key: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  // grows with the text (the box is bottom anchored on Welcome, so it grows upward), scrolls after MAX_TEXT_HEIGHT
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    // the CSS max-height also keeps it clear of the text above on short screens
    const cap = Math.min(MAX_TEXT_HEIGHT, parseFloat(getComputedStyle(el).maxHeight) || MAX_TEXT_HEIGHT);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, cap)}px`;
    el.style.overflowY = el.scrollHeight > cap ? "auto" : "hidden";
  }, [text]);
  const ready = text.trim().length > 0 || files.length > 0 || links.length > 0;

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData("text");
    const found = findLinks(pasted).filter((l) => l.kind === "figma");
    if (!found.length) return;
    e.preventDefault();
    let rest = pasted;
    found.forEach((l) => (rest = rest.replace(l.url, " ")));
    rest = rest.replace(/[ \t]{2,}/g, " ").trim();
    const el = e.currentTarget;
    const next = text.slice(0, el.selectionStart) + rest + text.slice(el.selectionEnd);
    setText(next);
    const fresh = found.filter((l) => !links.some((x) => x.key === l.id));
    setLinks((list) => [...list, ...fresh.map((l) => ({ url: l.url, key: l.id, name: figmaNameFromUrl(l.url) }))]);
    fresh.forEach(async (l) => {
      const real = await figmaFileName(l.id);
      if (real) setLinks((list) => list.map((x) => (x.key === l.id ? { ...x, name: real } : x)));
    });
  };

  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    const limit = MAX_FILE_MB * 1024 * 1024;
    const incoming = Array.from(list);
    const tooBig = incoming.filter((f) => f.size > limit);
    const seen = new Set(files.map((f) => `${f.name}:${f.size}`));
    const merged = [...files, ...incoming.filter((f) => f.size <= limit && !seen.has(`${f.name}:${f.size}`))];
    setFiles(merged.slice(0, MAX_FILES));
    if (tooBig.length) setError(`Files over ${MAX_FILE_MB} MB can't be added | ${tooBig.map((f) => f.name).join(", ")}`);
    else if (merged.length > MAX_FILES) setError(`Up to ${MAX_FILES} files at a time | Remove one to add another`);
    else setError(null);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!ready) return;
    // links travel in the text, so the AI conversation reads them like any pasted link
    onSubmit({ text: [text.trim(), ...links.map((l) => l.url)].filter(Boolean).join("\n"), files });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const square =
    "flex size-7 shrink-0 items-center justify-center rounded-control cursor-pointer transition-colors duration-hover ease-out [&_svg]:size-5";

  return (
    <form
      onSubmit={submit}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        "flex min-h-[118px] flex-col gap-2.5 rounded-card border-[0.8px] bg-grey-900 p-3.5 transition-colors duration-hover ease-out",
        minimal
          ? ready || dragging ? "border-grey-600" : "border-grey-800 hover:border-grey-700"
          : ready || dragging ? "border-grey-100" : "border-transparent hover:border-grey-300",
        className,
      )}
    >
      {files.length + links.length > 0 && (
        <ul aria-label="Attached files and links" className="flex flex-wrap gap-1.5">
          {links.map((l) => (
            <li key={l.key} className="max-w-full">
              <FileChip name={l.name} kind="figma" onRemove={() => setLinks((list) => list.filter((x) => x.key !== l.key))} />
            </li>
          ))}
          {files.map((f, i) => (
            <li key={`${f.name}:${f.size}`} className="max-w-full">
              <FileChip name={f.name} kind={chipKind(f.name, f.type)} onRemove={() => setFiles((list) => list.filter((_, j) => j !== i))} />
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        ref={area}
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        placeholder={placeholder}
        rows={2}
        className="min-h-11 max-h-[max(44px,calc(100dvh-620px))] w-full resize-none bg-transparent text-body-l text-white outline-none placeholder:text-grey-400"
      />
      {error && (
        <p role="alert" className="text-label-xs text-yellow-400">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Add files"
          onClick={() => fileInput.current?.click()}
          className={cn(square, minimal ? "text-grey-400 hover:bg-grey-800 hover:text-grey-000" : "bg-grey-700 text-grey-200 hover:bg-grey-600 hover:text-grey-000")}
        >
          <Plus strokeWidth={1.75} />
        </button>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={accept}
          tabIndex={-1}
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="submit"
          aria-label="Send"
          aria-disabled={!ready}
          className={cn(
            square,
            minimal
              ? ready ? "bg-primary-400 text-white hover:bg-primary-300" : "cursor-default text-grey-500"
              : ready ? "bg-primary-400 text-white hover:bg-primary-300" : "cursor-default bg-grey-700 text-grey-200",
          )}
        >
          <CornerDownLeft strokeWidth={1.75} />
        </button>
      </div>
    </form>
  );
}
