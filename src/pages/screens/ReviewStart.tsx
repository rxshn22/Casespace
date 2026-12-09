import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileSearch, Gauge, History, Wand2 } from "lucide-react";
import { PromptInput } from "../../components/content/Prompt";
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
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reviews = [...state.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const start = (review: Omit<Review, "id" | "createdAt" | "feedback" | "status" | "version">) => {
    const id = newId("rv");
    dispatch({ type: "review/add", review: { id, createdAt: new Date().toISOString(), feedback: {}, status: "reading", version: 1, ...review } });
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

  const onReview = (raw: string) => {
    const v = raw.trim();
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

  // staggered entrance: each block rises in 70ms after the one before
  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });

  return (
    /*
      layout (cleaned up, asked for): one centred column up to 720 wide, 96 from the top when empty
      heading | composer card (link field, divider, drop a file row, Review) | what happens next | recent reviews
      the box is the AI chat box (PromptInput, asked for) | motion: blocks rise in one after another, the icon has a slow
      sheen, the note cards and recent reviews lift on hover | all still with reduced motion
    */
    <div className="-m-10 flex min-h-[calc(100vh-8px)] flex-col items-center overflow-y-auto px-10 pb-10">
      <div className={cn("flex w-full max-w-[720px] flex-col gap-8", reviews.length ? "pt-16" : "pt-24")}>
        <div className="flex flex-col items-center gap-2 text-center">
          <span
            aria-hidden
            {...rise(0)}
            className={cn(
              "relative mb-2 flex size-12 items-center justify-center overflow-hidden rounded-field border bg-grey-950 transition-colors duration-state",
              "border-grey-800 text-grey-300",
              rise(0).className,
            )}
          >
            <FileSearch size={22} strokeWidth={1.5} className="relative" />
            <span className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-sheen motion-reduce:hidden" />
          </span>
          <h1 {...rise(1)} className={cn("text-h2 text-grey-200", rise(1).className)}>
            Review a case study
          </h1>
          <p {...rise(2)} className={cn("text-body-l text-grey-400", rise(2).className)}>
            Paste a link or upload a file | We score how it reads and help you fix each part
          </p>
        </div>

        {/* the same box as the AI chat (PromptInput): paste a link or the text, + adds a file, drop works too */}
        <div {...rise(3)} className={cn("flex flex-col gap-2.5", rise(3).className)}>
          <PromptInput
            label="Case study link, text or file"
            placeholder="Paste a Behance, Notion or portfolio link, or add a PDF..."
            accept={ACCEPT}
            onSubmit={({ text, files }) => (files[0] ? void onUpload(files[0]) : onReview(text))}
          />
          {busy && <p className="px-1 text-label-s text-grey-400 animate-pulse motion-reduce:animate-none">Reading your file</p>}
          {note && (
            <p role="alert" className="px-1 text-label-s text-grey-300 animate-rise motion-reduce:animate-none">
              {note}
            </p>
          )}
        </div>

        <ul className="grid grid-cols-3 gap-3">
          {(
            [
              [Gauge, "Score", "How clearly the story, process and outcome read"],
              [Wand2, "Fix", "Suggestions for each part, applied with one click"],
              [History, "Track", "Every new version is saved, so you can see it improve"],
            ] as const
          ).map(([Icon, t, d], k) => (
            <li
              key={t}
              {...rise(4 + k)}
              className={cn(
                "group flex flex-col gap-2 rounded-field border border-grey-800 px-4 py-3.5 transition-[border-color,background-color,transform] duration-state ease-out hover:-translate-y-0.5 hover:border-grey-700 hover:bg-grey-950",
                rise(4 + k).className,
              )}
            >
              <span className="flex items-center gap-2 text-label-m text-grey-200">
                <Icon size={15} aria-hidden className="text-grey-400 transition-colors duration-state group-hover:text-primary-300" />
                {t}
              </span>
              <span className="text-label-s text-grey-500">{d}</span>
            </li>
          ))}
        </ul>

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
    </div>
  );
}

function meta(r: Review) {
  const date = shortDate(r.createdAt);
  if (r.status === "reading") return `${date} | Reading`;
  if (r.status === "failed") return `${date} | Could not finish, open to try again`;
  const story = r.scores?.find((s) => /story/i.test(s.label));
  const left = openSuggestions(r).length;
  return [date, story ? `Story ${story.value}/10` : null, left ? `${left} to fix` : "Nothing left to fix", (r.version ?? 1) > 1 ? `Version ${r.version}` : null].filter(Boolean).join(" | ");
}
