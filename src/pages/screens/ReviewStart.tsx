import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileSearch, Link2, Upload } from "lucide-react";
import { Button } from "../../components/ui";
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

  return (
    /*
      layout (cleaned up, asked for): one centred column up to 720 wide, 96 from the top when empty
      heading | composer card (link field, divider, drop a file row, Review) | what happens next | recent reviews
    */
    <div className="-m-10 flex min-h-[calc(100vh-8px)] flex-col items-center overflow-y-auto px-10 pb-10">
      <div className={cn("flex w-full max-w-[720px] flex-col gap-8", reviews.length ? "pt-16" : "pt-24")}>
        <div className="flex flex-col items-center gap-2 text-center">
          <span aria-hidden className="mb-2 flex size-12 items-center justify-center rounded-field border border-grey-800 bg-grey-950 text-grey-300">
            <FileSearch size={22} strokeWidth={1.5} />
          </span>
          <h1 className="text-h2 text-grey-200">Review a case study</h1>
          <p className="text-body-l text-grey-400">Paste a link or upload a file | We score how it reads and help you fix each part</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <div
            onDragOver={(e) => (e.preventDefault(), setDragging(true))}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void onUpload(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col rounded-card border bg-grey-950 transition-colors duration-hover ease-out",
              dragging ? "border-primary-400 bg-primary-tint-16" : "border-grey-800 focus-within:border-grey-600",
            )}
          >
            <label className="flex items-center gap-3 px-5 py-4">
              <Link2 size={18} className="shrink-0 text-grey-400" aria-hidden />
              <span className="sr-only">Case study link or text</span>
              <input
                value={value}
                onChange={(e) => (setValue(e.target.value), setNote(null))}
                onKeyDown={(e) => e.key === "Enter" && onReview()}
                placeholder="Paste a Behance, Notion or portfolio link"
                className="min-w-0 flex-1 bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-500"
              />
            </label>
            <div className="flex items-center gap-3 border-t border-grey-800 px-5 py-3">
              <button
                type="button"
                onClick={() => input.current?.click()}
                disabled={busy}
                className="flex items-center gap-2 rounded-control px-2 py-1.5 -ml-2 text-label-m text-grey-300 cursor-pointer transition-colors duration-hover hover:bg-grey-900 hover:text-grey-000 disabled:cursor-default disabled:opacity-60"
              >
                <Upload size={15} aria-hidden />
                {busy ? "Reading your file" : "Upload a PDF, Word or text file"}
              </button>
              <span className="hidden text-label-s text-grey-500 sm:inline">or drop it here</span>
              <Button variant="primary" onClick={onReview} disabled={busy} className="ml-auto">
                Review
              </Button>
              <input ref={input} type="file" hidden accept={ACCEPT} onChange={(e) => (void onUpload(e.target.files?.[0]), (e.target.value = ""))} />
            </div>
          </div>
          {note && (
            <p role="alert" className="px-1 text-label-s text-grey-300">
              {note}
            </p>
          )}
        </div>

        <ul className="grid grid-cols-3 gap-3">
          {[
            ["Score", "How clearly the story, process and outcome read"],
            ["Fix", "Suggestions for each part, applied with one click"],
            ["Track", "Every new version is saved, so you can see it improve"],
          ].map(([t, d]) => (
            <li key={t} className="flex flex-col gap-1 rounded-field border border-grey-800 px-4 py-3.5">
              <span className="text-label-m text-grey-200">{t}</span>
              <span className="text-label-s text-grey-500">{d}</span>
            </li>
          ))}
        </ul>

        {reviews.length > 0 && (
          <section className="flex flex-col gap-3 pt-2">
            <h2 className="text-label-m text-grey-400">Recent reviews</h2>
            <ul className="grid grid-cols-2 gap-2">
              {reviews.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/review/${r.id}`)}
                    className="group flex w-full items-center gap-3 rounded-field border border-grey-800 p-2.5 text-left cursor-pointer transition-colors duration-hover ease-out hover:border-grey-700 hover:bg-grey-900"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-grey-800 text-grey-300">
                      <FileSearch size={16} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-label-m text-grey-000">{r.fileName}</span>
                      <span className="truncate text-label-s text-grey-400">{meta(r)}</span>
                    </span>
                    <ArrowRight size={14} className="shrink-0 text-grey-400 transition-colors duration-hover group-hover:text-grey-000" />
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
