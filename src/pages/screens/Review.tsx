import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CircleCheck, Download, FileText, RefreshCw } from "lucide-react";
import { Button, Count, Modal, Segment } from "../../components/ui";
import { Dropzone, FeedbackItem, ReadingCard, ScoreCard } from "../../components/content";
import { useStore } from "../../store/AppStore";
import { useAi } from "../../services/useAi";
import { extractText, saveFile } from "../../services/fileStore";
import type { Review as ReviewT, ReviewSuggestion } from "../../data/types";
import { newId } from "../../store/AppStore";
import { DocPreview, openSuggestions, READS_LABEL, ScoreTile, useRunReview } from "./reviewParts";

/*
  /#/review/:id | App Shell, Review a case study highlighted
  Reading 1156:12290 | Suggestions 1156:12744 | How it reads 1224:13370 | Upload new version 1232:13907 | Version 2 1251:14860
  Left: the case study as read, suggestions marked where they apply (numbered dashed boxes)
  Right: Clarity, Story, Visuals tiles, then Suggestions (n) | How it reads
  Apply suggestion: the AI edits the text (checked find and replace, gaps left as [brackets]) | Download new version saves it as Markdown
  Upload new version: reviews the new file against the earlier suggestions, shows 7 → 8/10 and what got fixed
*/

type Tab = "Suggestions" | "How it reads";

export default function Review() {
  const { id } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const ai = useAi();
  const review = state.reviews.find((r) => r.id === id);
  const steps = useRunReview(review);
  const [tab, setTab] = useState<Tab>("Suggestions");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadOpen, setUploadOpen] = useState(false);
  if (!review) return <Navigate to="/review" replace />;

  const status = review.status ?? (review.scores ? "ready" : "reading");
  const text = review.revised ?? review.text ?? "";
  const version = review.version ?? 1;
  const suggestions = review.suggestions ?? [];
  const open = openSuggestions(review);
  const applied = suggestions.filter((s) => review.feedback[s.id] === "applied");
  const dismissed = suggestions.filter((s) => review.feedback[s.id] === "dismissed");
  const fixedBefore = review.previous?.suggestions.filter((s) => s.fixedNote) ?? [];
  const number = (s: ReviewSuggestion) => Number(s.id.slice(1)) || 1;
  const doneCount = applied.length + fixedBefore.length;
  const shownCount = open.length + doneCount;

  const subtitle =
    status === "reading"
      ? `${review.fileName}, reading it now, this usually takes under a minute`
      : status === "failed"
        ? `${review.fileName}, the review did not finish`
        : review.previous
          ? `${review.fileName}, ${fixedBefore.length} of ${review.previous.suggestions.length} fixed since version ${version - 1}, ${open.length} left`
          : open.length
            ? `${review.fileName}, ${open.length} ${open.length === 1 ? "suggestion" : "suggestions"} to make the story land faster`
            : `${review.fileName}, nothing left to fix`;

  const apply = async (s: ReviewSuggestion) => {
    setBusy(s.id);
    setErrors((e) => ({ ...e, [s.id]: "" }));
    const r = await ai.applySuggestion(text, s);
    setBusy(null);
    if (!r.ok) return setErrors((e) => ({ ...e, [s.id]: r.message }));
    dispatch({ type: "review/update", id: review.id, patch: { revised: r.data } });
    dispatch({ type: "review/feedback", id: review.id, suggestionId: s.id, value: "applied" });
  };

  const download = () => {
    const blob = new Blob([text], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${review.fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[\\/:*?"<>|]+/g, "-")} v${version + 1}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const beforeScore = (label: string) => review.previous?.scores.find((p) => p.label.toLowerCase() === label.toLowerCase())?.value;
  const marks = open.filter((s) => s.where).map((s) => ({ number: number(s), where: s.where! }));
  const weakLabels = new Set((review.howItReads ?? []).filter((r) => r.level === "Weak").map((r) => r.label.toLowerCase()));
  const behindWeak = open.filter((s) => weakLabels.has(READS_LABEL[s.category].toLowerCase()));

  const item = (s: ReviewSuggestion, tag?: string) => (
    <FeedbackItem
      key={s.id}
      className="w-full!"
      number={number(s)}
      category={tag ?? s.category}
      tagTone={tag ? "Neutral" : "Warning"}
      title={s.title}
      body={s.body}
      busy={busy === s.id}
      note={errors[s.id] || undefined}
      onApply={() => void apply(s)}
      onDismiss={() => dispatch({ type: "review/feedback", id: review.id, suggestionId: s.id, value: "dismissed" })}
    />
  );

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] flex-col gap-5 px-10 pb-6 pt-8">
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <button type="button" onClick={() => navigate("/review")} className="mb-2 flex w-fit items-center gap-1.5 text-label-s text-grey-300 cursor-pointer hover:text-grey-000">
            <ArrowLeft size={14} /> Reviews
          </button>
          <h1 className="text-h2 text-grey-200">Review a case study</h1>
          <p className="truncate text-body-l text-grey-400">{subtitle}</p>
        </div>
        {status === "ready" && (
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="accent" icon={<RefreshCw size={14} />} onClick={() => setUploadOpen(true)}>
              Upload new version
            </Button>
            <Button variant="primary" icon={<Download size={14} />} onClick={download} disabled={!review.revised} title={review.revised ? undefined : "Apply a suggestion first"}>
              Download new version
            </Button>
          </div>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[1fr_340px] gap-5 xl:grid-cols-[1fr_400px]">
        {text ? (
          <DocPreview text={text} marks={status === "ready" ? marks : []} className="min-h-0" />
        ) : (
          <div className="flex items-center justify-center rounded-card border border-grey-800 text-label-m text-grey-400">{review.link ? "Opening the page" : "Nothing to show yet"}</div>
        )}

        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto pb-2">
          {status === "reading" && <ReadingCard className="w-full!" steps={steps.length ? steps : [{ label: "Getting started", state: "Working" }]} />}

          {status === "failed" && (
            <div role="alert" className="flex flex-col gap-3 rounded-card border border-grey-700 bg-grey-900 p-5">
              <h3 className="text-h5 text-grey-200">The review did not finish</h3>
              <p className="text-body-s text-grey-400">{review.error || "Something went wrong | Try again"}</p>
              <Button variant="primary" className="w-fit" onClick={() => dispatch({ type: "review/update", id: review.id, patch: { status: "reading", error: undefined } })}>
                Try again
              </Button>
            </div>
          )}

          {status === "ready" && (
            <>
              {!!review.scores?.length && (
                <div className="flex gap-2">
                  {review.scores.map((s) => (
                    <ScoreTile key={s.label} score={s} before={beforeScore(s.label)} />
                  ))}
                </div>
              )}

              <div role="radiogroup" aria-label="Review view" className="grid grid-cols-2 gap-0.5 rounded-field border border-grey-700 bg-grey-950 p-[3px]">
                <Segment label={review.previous ? `Suggestions (${open.length} left)` : `Suggestions (${open.length})`} selected={tab === "Suggestions"} onSelect={() => setTab("Suggestions")} />
                <Segment label="How it reads" selected={tab === "How it reads"} onSelect={() => setTab("How it reads")} />
              </div>

              {tab === "Suggestions" ? (
                <>
                  <div className="flex items-center justify-between pt-1">
                    <h2 className="text-label-l text-grey-200">{review.previous ? "Still to fix" : "Fix these first"}</h2>
                    {shownCount > 0 && <Count tone={review.previous && doneCount ? "Success" : "Default"}>{`${doneCount} of ${shownCount} applied`}</Count>}
                  </div>
                  {open.map((s) => item(s))}
                  {!open.length && (
                    <p className="flex items-center gap-2 rounded-card border border-grey-800 p-4 text-label-m text-grey-300">
                      <CircleCheck size={16} className="text-green-300" /> Nothing left to fix | Upload a new version to check it again
                    </p>
                  )}
                  {[...applied, ...fixedBefore].map((s) => (
                    <FeedbackItem key={`done-${s.id}`} className="w-full!" number={number(s)} category={s.category} title={s.title} body={s.fixedNote ? `${s.fixedNote}` : s.body} applied />
                  ))}
                  {dismissed.length > 0 && (
                    <button
                      type="button"
                      onClick={() => dismissed.forEach((s) => dispatch({ type: "review/feedback", id: review.id, suggestionId: s.id, value: null }))}
                      className="w-fit text-label-s text-grey-400 cursor-pointer hover:text-grey-000"
                    >
                      {dismissed.length} dismissed | Bring {dismissed.length === 1 ? "it" : "them"} back
                    </button>
                  )}
                </>
              ) : (
                <>
                  {!!review.howItReads?.length && <ScoreCard className="w-full!" scores={review.howItReads} />}
                  <h2 className="pt-2 text-label-l text-grey-200">Behind the weak ratings</h2>
                  {behindWeak.length ? (
                    behindWeak.map((s) => item(s, READS_LABEL[s.category]))
                  ) : (
                    <p className="rounded-card border border-grey-800 p-4 text-label-m text-grey-300">Nothing open reads weak | Check Suggestions for the rest</p>
                  )}
                </>
              )}
            </>
          )}
        </aside>
      </div>

      <UploadVersionModal open={uploadOpen} onClose={() => setUploadOpen(false)} review={review} />
    </div>
  );
}

/*
  Upload new version (1232:13907) | 470 wide | Dropzone "Drop your updated PDF here"
  Picked file row: grey-900, file icon tile, Label M name, pages, green check | Cancel (danger) + Review new version (primary)
*/
function UploadVersionModal({ open, onClose, review }: { open: boolean; onClose: () => void; review: ReviewT }) {
  const { dispatch } = useStore();
  const [picked, setPicked] = useState<{ file: File; pages?: number; text: string } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const version = review.version ?? 1;

  const close = () => {
    setPicked(null);
    setNote(null);
    onClose();
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setNote(null);
    const r = await extractText(file);
    if (r.status !== "ready" || !r.text?.trim()) return setNote("We could not read text from this file | Upload a PDF, Word or text file");
    setPicked({ file, pages: r.pages, text: r.text });
  };

  const submit = async () => {
    if (!picked) return;
    const fileId = newId("f");
    await saveFile(fileId, picked.file).catch(() => undefined);
    dispatch({
      type: "review/update",
      id: review.id,
      patch: {
        fileId,
        fileName: picked.file.name,
        text: picked.text,
        revised: undefined,
        link: undefined,
        status: "reading",
        error: undefined,
        version: version + 1,
        feedback: {},
        previous: {
          fileName: review.fileName,
          scores: review.scores ?? [],
          // dismissed ones stay dismissed, everything else is checked again
          suggestions: (review.suggestions ?? []).filter((s) => review.feedback[s.id] !== "dismissed").map(({ fixedNote: _, ...s }) => s),
        },
        suggestions: [],
        createdAt: new Date().toISOString(),
      },
    });
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Upload new version"
      subtitle={`We'll review it again and show what changed since version ${version}`}
      width={470}
      actions={
        <>
          <Button variant="danger" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!picked} onClick={() => void submit()}>
            Review new version
          </Button>
        </>
      }
    >
      <Dropzone label="Drop your updated PDF here" accept=".pdf,.doc,.docx,.txt,.md" onFiles={(files) => void pick(files[0])} />
      {picked && (
        <div className="flex items-center gap-3 rounded-field bg-grey-900 p-2">
          <span className="flex size-8 items-center justify-center rounded-control bg-grey-800 text-grey-300">
            <FileText size={14} />
          </span>
          <span className="min-w-0 flex-1 truncate text-label-m text-grey-000">{picked.file.name}</span>
          {picked.pages ? <span className="text-label-xs text-grey-400">{picked.pages} pages</span> : null}
          <CircleCheck size={14} className="text-green-300" aria-label="Ready" />
        </div>
      )}
      {note && (
        <p role="alert" className="text-label-s text-grey-300">
          {note}
        </p>
      )}
    </Modal>
  );
}
