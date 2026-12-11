import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileSearch, Gauge, History, Link2, ListChecks, MessagesSquare, Upload, Wand2 } from "lucide-react";
import { Button, Modal } from "../../components/ui";
import { ActionCard } from "../../components/content/Cards";
import { cn } from "../../lib/cn";
import { newId, useStore } from "../../store/AppStore";
import { saveFile } from "../../services/fileStore";
import type { Review } from "../../data/types";
import { openSuggestions, shortDate } from "./reviewParts";

/*
  /#/review | App Shell, Review a case study highlighted (Review – Start 1153:11951)
  Paste a link (Gemini opens the page through the Casespace AI Worker) or upload a PDF, Word or text file
  Pasting the case study text itself also works | Recent reviews open /review/:id
  Recent review card: grey-800 border, p 8, radius 10 | 36px grey-800 icon tile, Label M grey-000 name, Label S grey-400 meta
*/

const ACCEPT = ".pdf,.doc,.docx,.txt,.md";

export default function ReviewStart() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const [value, setValue] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const reviews = [...state.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // user test: asked every time the feature opens | the tester picks
  const [mode, setMode] = useState<"A" | "B" | null>(null);
  const [picking, setPicking] = useState(true);

  const start = (review: Omit<Review, "id" | "createdAt" | "feedback" | "status" | "version">) => {
    if (!mode) return setPicking(true);
    const id = newId("rv");
    dispatch({ type: "review/add", review: { id, createdAt: new Date().toISOString(), feedback: {}, status: "reading", version: 1, mode, ...review } });
    navigate(`/review/${id}`);
  };

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    setNote(null);
    setBusy(true);
    const fileId = newId("f");
    const r = await saveFile(fileId, file).catch(() => null);
    setBusy(false);
    if (!r || r.status !== "ready" || !r.text?.trim()) return setNote("We could not read text from this file | Upload a PDF, Word or text file, or paste the link");
    start({ fileId, fileName: file.name, text: r.text });
  };

  const onReview = () => {
    const v = value.trim();
    if (!v) return setNote("Paste a link to your case study, or upload a PDF");
    let url: URL | null = null;
    try {
      url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    } catch {
      url = null;
    }
    const looksLikeLink = !/\s/.test(v) && !!url && url.hostname.includes(".");
    if (looksLikeLink && url) {
      const name = `${url.hostname.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname}`.replace(/\/$/, "");
      return start({ fileId: "", fileName: name, link: url.toString() });
    }
    if (v.split(/\s+/).length < 80) return setNote("That does not look like a link | Paste the full link, or the whole case study text");
    const first = v.split("\n").find((l) => l.trim())?.trim() ?? "Pasted case study";
    start({ fileId: "", fileName: first.length > 48 ? `${first.slice(0, 48).trim()}…` : first, text: v });
  };

  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);

  // what the field holds right now, so the card can answer as they type
  const trimmed = value.trim();
  const kind: "empty" | "link" | "text" | "short" = !trimmed
    ? "empty"
    : !/\s/.test(trimmed) && /\.[a-z]{2,}/i.test(trimmed)
      ? "link"
      : trimmed.split(/\s+/).length >= 80
        ? "text"
        : "short";
  const host = kind === "link" ? trimmed.replace(/^https?:\/\//i, "").split("/")[0].replace(/^www\./, "") : "";
  const ready = kind === "link" || kind === "text";

  // staggered entrance: each block rises in 70ms after the one before
  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });

  return (
    /*
      layout (cleaned up, asked for): one centred column up to 720 wide, 96 from the top when empty
      heading | composer card (link field, divider, drop a file row, Review) | what happens next | recent reviews
      motion: blocks rise in one after another | the card has the AI chat box colours (grey-900, thin border that shows on hover, grey-100 once ready) and glows blue when focused, answers what you pasted (a link with
      its icon, or a word count), Review always full colour with its arrow, which nudges forward once there is something to review | dragging a file lifts the card with a
      "Drop to review" overlay | the note cards lift on hover | all still with reduced motion
    */
    <div className="-m-10 flex min-h-[calc(100vh-8px)] flex-col items-center overflow-y-auto px-10 pb-10">
      <div className={cn("flex w-full max-w-[720px] flex-col gap-8", reviews.length ? "pt-16" : "pt-24")}>
        <div className="flex flex-col items-center gap-2 text-center">
          <span
            aria-hidden
            {...rise(0)}
            className={cn(
              "relative mb-2 flex size-12 items-center justify-center overflow-hidden rounded-field border bg-grey-950 transition-colors duration-state",
              focused || dragging ? "border-primary-400/60 text-primary-200" : "border-grey-800 text-grey-300",
              rise(0).className,
            )}
          >
            <FileSearch size={22} strokeWidth={1.5} className={cn("relative transition-transform duration-state ease-out", (focused || dragging) && "scale-110")} />
            <span className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-sheen motion-reduce:hidden" />
          </span>
          <h1 {...rise(1)} className={cn("text-h2 text-grey-200", rise(1).className)}>
            Review a case study
          </h1>
          <p {...rise(2)} className={cn("text-body-l text-grey-400", rise(2).className)}>
            {mode === "B"
              ? "Paste a link or upload a PDF | The AI fixes it in one go and tells you why"
              : "Paste a link or upload a PDF | We score how it reads and help you fix each part"}
          </p>
          {mode && (
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="mt-1 flex items-center gap-2 rounded-full border border-grey-700 px-3 py-1.5 text-label-s text-grey-300 cursor-pointer transition-colors duration-hover hover:border-grey-500 hover:text-grey-000"
            >
              Version {mode} <span className="text-grey-500">|</span> Change
            </button>
          )}
        </div>

        <div {...rise(3)} className={cn("flex flex-col gap-2.5", rise(3).className)}>
          <div
            onDragOver={(e) => (e.preventDefault(), setDragging(true))}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void onUpload(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "relative flex flex-col rounded-card border-[0.8px] bg-grey-900 transition-[border-color,box-shadow,transform] duration-state ease-out",
              dragging
                ? "scale-[1.015] border-primary-400 shadow-[0_0_0_4px_var(--primary-tint-16),0_20px_60px_-20px_var(--primary-tint-40)]"
                : focused
                  ? "border-primary-400/70 shadow-[0_0_0_4px_var(--primary-tint-16),0_16px_48px_-24px_var(--primary-tint-40)]"
                  : ready
                    ? "border-grey-100"
                    : "border-transparent hover:border-grey-300",
            )}
          >
            <label className="flex items-center gap-3 px-5 py-4">
              <span className="relative flex size-[18px] shrink-0 items-center justify-center">
                {kind === "link" ? (
                  <img
                    key={host}
                    src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`}
                    alt=""
                    onError={(e) => (e.currentTarget.style.display = "none")}
                    className="size-[18px] rounded-[4px] animate-dissolve motion-reduce:animate-none"
                  />
                ) : (
                  <Link2 size={18} className={cn("transition-colors duration-hover", focused ? "text-grey-200" : "text-grey-400")} aria-hidden />
                )}
              </span>
              <span className="sr-only">Case study link or text</span>
              <input
                value={value}
                onChange={(e) => (setValue(e.target.value), setNote(null))}
                onKeyDown={(e) => e.key === "Enter" && onReview()}
                id="review-input"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Paste a Behance, Notion or portfolio link"
                className="min-w-0 flex-1 bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-500"
              />
              {kind !== "empty" && kind !== "short" && (
                <span key={kind} className="shrink-0 rounded-full border border-primary-tint-40 bg-primary-tint-16 px-2.5 py-1 text-label-xs text-primary-100 animate-rise motion-reduce:animate-none">
                  {kind === "link" ? "Link" : `${trimmed.split(/\s+/).length} words`}
                </span>
              )}
            </label>
            <div className="flex items-center gap-3 border-t border-grey-800 px-5 py-3">
              <button
                type="button"
                onClick={() => input.current?.click()}
                disabled={busy}
                className="group flex h-10 items-center gap-2 rounded-field border border-grey-700 bg-grey-800 px-3.5 text-label-m text-grey-100 cursor-pointer transition-[background-color,border-color,color,transform] duration-hover hover:border-grey-600 hover:bg-grey-700 hover:text-grey-000 active:scale-[0.97] disabled:cursor-default disabled:opacity-60"
              >
                <Upload size={15} aria-hidden className={cn("transition-transform duration-state ease-out group-hover:-translate-y-0.5", busy && "animate-pulse")} />
                {busy ? "Reading your file" : "Upload file"}
              </button>
              <span className="hidden text-label-s text-grey-500 sm:inline">PDF, Word or text | or drop it here</span>
              <Button
                variant="primary"
                onClick={onReview}
                disabled={busy}
                className="group ml-auto transition-[background-color,transform] active:scale-[0.97]"
              >
                Review
                <ArrowRight
                  size={15}
                  aria-hidden
                  className={cn("-mr-0.5 transition-transform duration-state ease-out group-hover:translate-x-0.5", ready && "translate-x-0.5")}
                />
              </Button>
              <input ref={input} type="file" hidden accept={ACCEPT} onChange={(e) => (void onUpload(e.target.files?.[0]), (e.target.value = ""))} />
            </div>
            {dragging && (
              <div className="pointer-events-none absolute inset-1.5 flex items-center justify-center gap-2 rounded-field border border-dashed border-primary-300 bg-grey-975/85 text-label-l text-primary-100 animate-dissolve motion-reduce:animate-none">
                <Upload size={16} aria-hidden className="animate-bounce motion-reduce:animate-none" />
                Drop to review
              </div>
            )}
          </div>
          {note && (
            <p role="alert" className="px-1 text-label-s text-grey-300 animate-rise motion-reduce:animate-none">
              {note}
            </p>
          )}
        </div>

        {/* same as Home's "How Casespace works": a grey-900 panel with three Action Cards | each one puts you in the box */}
        <section {...rise(4)} aria-labelledby="how-reviews-work" className={cn("flex w-full flex-col gap-5 rounded-tile border border-grey-800 bg-grey-900 p-6", rise(4).className)}>
          <h2 id="how-reviews-work" className="text-h4 text-grey-100">
            How a review works
          </h2>
          <div className="flex gap-3">
            {(
              [
                [Gauge, "Get a score", "How clearly the story, process and outcome read"],
                [Wand2, "Fix each part", "Suggestions for every section, applied with one click"],
                [History, "Track versions", "Every new version is saved, so you can see it improve"],
              ] as const
            ).map(([Icon, t, d]) => (
              <ActionCard key={t} fill noArrow icon={<Icon strokeWidth={1.5} />} title={t} description={d} onClick={() => document.querySelector<HTMLInputElement>("#review-input")?.focus()} />
            ))}
          </div>
        </section>

        {reviews.length > 0 && (
          <section {...rise(7)} className={cn("flex flex-col gap-3 pt-2", rise(7).className)}>
            <h2 className="text-label-m text-grey-400">Recent reviews</h2>
            <ul className="grid grid-cols-2 gap-2">
              {reviews.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/review/${r.id}`)}
                    className="group flex w-full items-center gap-3 rounded-field border border-grey-800 p-2.5 text-left cursor-pointer transition-[border-color,background-color,transform] duration-state ease-out hover:-translate-y-0.5 hover:border-grey-700 hover:bg-grey-900 active:translate-y-0 active:scale-[0.99]"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-grey-800 text-grey-300 transition-colors duration-state group-hover:text-primary-200">
                      <FileSearch size={16} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-label-m text-grey-000">{r.fileName}</span>
                      <span className="truncate text-label-s text-grey-400">{meta(r)}</span>
                    </span>
                    <ArrowRight size={14} className="shrink-0 text-grey-400 transition-[color,transform] duration-state group-hover:translate-x-0.5 group-hover:text-grey-000" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <Modal
        open={picking}
        onClose={() => (mode ? setPicking(false) : navigate("/"))}
        title="Which version are you testing?"
        subtitle="Both read your case study the same way | they differ in how you fix it"
        width={560}
      >
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["A", ListChecks, "Step by step", "The AI suggests fixes | you accept them one at a time and watch your doc change"],
              ["B", MessagesSquare, "Chat", "The AI fixes the whole case study in one go and tells you why | chat or highlight text to change more"],
            ] as const
          ).map(([m, Icon, title, body]) => (
            <button
              key={m}
              type="button"
              onClick={() => (setMode(m), setPicking(false))}
              className={cn(
                "group flex flex-col gap-3 rounded-card border bg-grey-950 p-4 text-left cursor-pointer transition-[border-color,transform] duration-state ease-out hover:-translate-y-0.5 hover:border-primary-400",
                mode === m ? "border-primary-400" : "border-grey-700",
              )}
            >
              <span className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-control bg-primary-tint-16 text-primary-200">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <span className="rounded-full border border-grey-700 px-2.5 py-1 text-label-xs text-grey-300">Version {m}</span>
              </span>
              <span className="text-h5 text-grey-000">{title}</span>
              <span className="text-body-s text-grey-400">{body}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function meta(r: Review) {
  const date = shortDate(r.createdAt);
  if (r.status === "reading") return `${date} | Reading`;
  if (r.status === "failed") return `${date} | Could not finish, open to try again`;
  if (r.mode === "B") {
    const made = (r.chat ?? []).flatMap((t) => t.changes ?? []).filter((c) => !c.undone).length;
    return [date, "Version B", `${made} ${made === 1 ? "change" : "changes"}`].join(" | ");
  }
  const story = r.scores?.find((s) => /story/i.test(s.label));
  const left = openSuggestions(r).length;
  return [date, r.mode ? "Version A" : null, story ? `Story ${story.value}/10` : null, left ? `${left} to fix` : "Nothing left to fix", (r.version ?? 1) > 1 ? `Version ${r.version}` : null].filter(Boolean).join(" | ");
}
