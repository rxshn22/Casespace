import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CircleCheck, Download, FileText, Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { Button, Count, Modal, Segment } from "../../components/ui";
import { Dropzone, FeedbackItem, ReadingCard } from "../../components/content";
import { useStore } from "../../store/AppStore";
import { useAi } from "../../services/useAi";
import { extractText, saveFile } from "../../services/fileStore";
import { applyEdits, blockWith, docFromText, docImages, docToText, exportDocPdf, undoChange } from "../../services/caseDoc";
import { cn } from "../../lib/cn";
import { DocEditor, type DocChangeInfo, type DocMark } from "./reviewDoc";
import { ReviewChat } from "./reviewChat";
import type { DocChange, Review as ReviewT, ReviewChatTurn, ReviewSuggestion } from "../../data/types";
import { newId } from "../../store/AppStore";
import { openSuggestions, READS_LABEL, ReadsList, readId, readSuggestion, ScoreRow, useRunReview } from "./reviewParts";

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
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState<string | null>(null);
  const [quote, setQuote] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [fullscreen, setFullscreen] = useState(false);
  const freshTimer = useRef<number | undefined>(undefined);
  // the latest store, for answers that land after the doc changed
  const stateRef = useRef(state);
  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [fullscreen]);
  // version A: scores again a moment after the doc changes, so the tiles move with the fixes
  const [scoring, setScoring] = useState(false);
  const rescoreTimer = useRef<number | undefined>(undefined);
  const pendingFixes = useRef<string[]>([]);
  const onlyUp = useRef(true);
  stateRef.current = state;

  // reviews made before the doc existed get one from their text
  useEffect(() => {
    if (review && review.status === "ready" && !review.doc?.length && (review.revised ?? review.text))
      dispatch({ type: "review/update", id: review.id, patch: { doc: docFromText(review.revised ?? review.text ?? "") } });
  }, [review, dispatch]);

  if (!review) return <Navigate to="/review" replace />;

  const mode = review.mode ?? "A";
  const status = review.status ?? (review.scores ? "ready" : "reading");
  const doc = review.doc ?? [];
  const version = review.version ?? 1;
  const suggestions = review.suggestions ?? [];
  const open = openSuggestions(review);
  const applied = suggestions.filter((s) => review.feedback[s.id] === "applied");
  const dismissed = suggestions.filter((s) => review.feedback[s.id] === "dismissed");
  const fixedBefore = review.previous?.suggestions.filter((s) => s.fixedNote) ?? [];
  const number = (s: ReviewSuggestion) => Number(s.id.slice(1)) || 1;
  const doneCount = applied.length + fixedBefore.length;
  const shownCount = open.length + doneCount;
  const chat = review.chat ?? [];

  const update = (patch: Partial<ReviewT>) => dispatch({ type: "review/update", id: review.id, patch });
  const flash = (ids: string[]) => {
    setFresh(new Set(ids));
    window.clearTimeout(freshTimer.current);
    freshTimer.current = window.setTimeout(() => setFresh(new Set()), 2600);
    if (ids[0]) setFocusId(null), requestAnimationFrame(() => setFocusId(ids[0]));
  };

  // every block an AI change wrote and is still in the doc, numbered in B
  const changes: DocChange[] = mode === "B" ? chat.flatMap((t) => t.changes ?? []).filter((c) => !c.undone) : Object.values(review.appliedChanges ?? {});
  const changed = new Set(changes.flatMap((c) => c.ids));
  const numbers = new Map<string, number>();
  chat.flatMap((t) => t.changes ?? []).forEach((c, i) => numbers.set(c.id, i + 1));

  const marks: Record<string, DocMark> = {};
  // version B: every block a change wrote, with its number, why and the text before, for the in-doc highlight
  const changeInfo: Record<string, DocChangeInfo> = {};
  if (mode === "B")
    changes.forEach((c) =>
      c.ids.forEach((id, i) => {
        const before = c.before.find((x) => x.id === id);
        changeInfo[id] = { number: numbers.get(c.id) ?? 0, why: c.why, before: before?.text, added: !before, continued: i > 0, joinedBelow: i < c.ids.length - 1 };
      }),
    );
  else if (status === "ready")
    open.forEach((s) => {
      const b = s.where ? blockWith(doc, s.where) : undefined;
      if (b && !marks[b.id]) marks[b.id] = { number: number(s), tone: "suggestion" };
    });

  const subtitle =
    status === "reading"
      ? `${review.fileName}, reading it now, a long PDF can take a minute`
      : status === "failed"
        ? `${review.fileName}, the review did not finish`
        : mode === "B"
          ? `${review.fileName}, ${changes.length} ${changes.length === 1 ? "change" : "changes"} made | edit anything, or ask for more`
          : review.previous
            ? `${review.fileName}, ${fixedBefore.length} of ${review.previous.suggestions.length} fixed since version ${version - 1}, ${open.length} left`
            : open.length
              ? `${review.fileName}, ${open.length} ${open.length === 1 ? "suggestion" : "suggestions"} to make the story land faster`
              : `${review.fileName}, nothing left to fix | export your new version`;

  // the part being rewritten right now: the suggestion being applied (A), or the text they highlighted (B)
  const busySuggestion = busy ? (suggestions.find((x) => x.id === busy) ?? (review.howItReads ?? []).map(readSuggestion).find((x) => x.id === busy)) : undefined;
  const workingId = busySuggestion?.where ? blockWith(doc, busySuggestion.where)?.id : thinking ? (lastFocus.current ? blockWith(doc, lastFocus.current)?.id : undefined) : undefined;

  const rescoreSoon = (fix: string, wait = 1200, up = true) => {
    if (mode !== "A" || !review.scores?.length) return;
    pendingFixes.current.push(fix);
    onlyUp.current = onlyUp.current && up;
    window.clearTimeout(rescoreTimer.current);
    rescoreTimer.current = window.setTimeout(async () => {
      const fixes = pendingFixes.current.splice(0);
      const up = onlyUp.current;
      onlyUp.current = true;
      const now = stateRef.current.reviews.find((x) => x.id === review.id);
      if (!now?.doc || !now.scores) return;
      setScoring(true);
      const images = await docImages(now.doc).catch(() => []);
      const r = await ai.rescoreDoc(docToText(now.doc), { scores: now.scores, howItReads: now.howItReads ?? [] }, fixes, images);
      setScoring(false);
      if (!r.ok) return;
      // a fix only ever raises a score | an undo or the student's own edit can lower it
      const scores = r.data.scores.map((x) => {
        const old = now.scores?.find((o) => o.label.toLowerCase() === x.label.toLowerCase());
        return up && old && x.value < old.value ? { ...x, value: old.value } : x;
      });
      update({ scores, howItReads: r.data.howItReads.length ? r.data.howItReads : now.howItReads, baseScores: now.baseScores ?? now.scores });
    }, wait);
  };

  const onEdit = (blockId: string, text: string) => {
    update({ doc: doc.map((b) => (b.id === blockId ? { ...b, text } : b)) });
    rescoreSoon("the student edited the text", 4000, false);
  };

  /* A | accept one suggestion, the doc changes right there */
  const apply = async (s: ReviewSuggestion) => {
    setBusy(s.id);
    setErrors((e) => ({ ...e, [s.id]: "" }));
    const r = await ai.suggestionEdits(docToText(doc), s);
    setBusy(null);
    if (!r.ok) return setErrors((e) => ({ ...e, [s.id]: r.message }));
    const current = stateRef.current.reviews.find((x) => x.id === review.id)?.doc ?? doc;
    const { blocks, landed } = applyEdits(current, r.data);
    if (!landed.length) return setErrors((e) => ({ ...e, [s.id]: "The AI could not find where to make this change | Try again, or edit the doc yourself" }));
    const change: DocChange = { id: newId("ch"), why: s.title, ids: landed.flatMap((l) => l.ids), before: landed.flatMap((l) => l.before) };
    update({ doc: blocks, appliedChanges: { ...(review.appliedChanges ?? {}), [s.id]: change } });
    dispatch({ type: "review/feedback", id: review.id, suggestionId: s.id, value: "applied" });
    flash(change.ids);
    rescoreSoon(`${s.title}: ${s.body}`);
  };
  const undoApplied = (s: ReviewSuggestion) => {
    const change = review.appliedChanges?.[s.id];
    if (!change) return;
    const { [s.id]: _, ...rest } = review.appliedChanges ?? {};
    update({ doc: undoChange(doc, change), appliedChanges: rest });
    dispatch({ type: "review/feedback", id: review.id, suggestionId: s.id, value: null });
    rescoreSoon(`undid: ${s.title}`, 1200, false);
    const back = change.before[0]?.id;
    if (back) flash([back]);
  };

  /* B | chat turns, each answer can change the doc */
  const send = async (text: string) => {
    const focus = quote ?? undefined;
    lastFocus.current = focus ?? null;
    const userTurn: ReviewChatTurn = { id: newId("m"), role: "user", text, focus };
    const history = chat.map((t) => ({ role: t.role, content: t.focus ? `About: "${t.focus}"\n${t.text}` : t.text }));
    update({ chat: [...chat, userTurn] });
    setQuote(null);
    setThinking(true);
    const r = await ai.docChat(docToText(doc), history, text, focus);
    setThinking(false);
    const now = stateRef.current.reviews.find((x) => x.id === review.id);
    const nowChat = now?.chat ?? [...chat, userTurn];
    const nowDoc = now?.doc ?? doc;
    if (!r.ok) return update({ chat: [...nowChat, { id: newId("m"), role: "assistant", text: r.message, failed: true }] });
    const { blocks, landed } = applyEdits(nowDoc, r.data.changes);
    const made: DocChange[] = landed.map((l) => ({ id: newId("ch"), why: l.edit.why ?? "", ids: l.ids, before: l.before }));
    const missed = r.data.changes.length - landed.length;
    update({
      doc: blocks,
      chat: [...nowChat, { id: newId("m"), role: "assistant", text: missed && !made.length ? `${r.data.reply}\nI could not place that change in the doc | Try highlighting the exact part` : r.data.reply, changes: made }],
    });
    if (made.length) flash(made.flatMap((c) => c.ids));
  };
  const undoChat = (c: DocChange) => {
    update({ doc: undoChange(doc, c), chat: chat.map((t) => (t.changes?.some((x) => x.id === c.id) ? { ...t, changes: t.changes.map((x) => (x.id === c.id ? { ...x, undone: true } : x)) } : t)) });
    const back = c.before[0]?.id;
    if (back) flash([back]);
  };

  const exportPdf = async () => {
    setExporting(true);
    await exportDocPdf(doc, review.fileName).catch(() => undefined);
    setExporting(false);
  };

  const editorFor = (className: string, full = false) => (
    <DocEditor
      doc={doc}
      onEdit={onEdit}
      marks={marks}
      changes={changeInfo}
      fresh={fresh}
      changed={changed}
      focusId={full ? null : focusId}
      workingId={workingId}
      busy={!!busy || thinking}
      onAsk={mode === "B" && status === "ready" ? (q) => setQuote(q) : undefined}
      className={className}
    />
  );

  // the top open fix is featured, the rest are one line each until opened | the one being applied stays open
  const item = (s: ReviewSuggestion, tag?: string, opts: { featured?: boolean; collapsible?: boolean } = {}) => (
    <FeedbackItem
      key={s.id}
      className="w-full!"
      featured={opts.featured}
      collapsed={opts.collapsible && !expanded.has(s.id) && busy !== s.id && !errors[s.id]}
      onToggle={opts.collapsible ? () => setExpanded((e) => (e.has(s.id) ? new Set([...e].filter((x) => x !== s.id)) : new Set([...e, s.id]))) : undefined}
      number={number(s)}
      category={tag ?? s.category}
      tagTone={tag ? "Neutral" : "Warning"}
      title={s.title}
      body={s.body}
      busy={busy === s.id}
      note={errors[s.id] || undefined}
      onShow={() => {
        const b = s.where ? blockWith(doc, s.where) : undefined;
        if (b) setFocusId(null), requestAnimationFrame(() => setFocusId(b.id));
      }}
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
          <div className="flex items-center gap-3">
            <h1 className="text-h2 text-grey-200">Review a case study</h1>
            <span className="rounded-full border border-grey-700 px-2.5 py-1 text-label-xs text-grey-300">Version {mode}</span>
          </div>
          <p className="truncate text-body-l text-grey-400">{subtitle}</p>
        </div>
        {status === "ready" && (
          <div className="flex shrink-0 items-center gap-2">
            {mode === "A" && (
              <Button variant="accent" icon={<RefreshCw size={14} />} onClick={() => setUploadOpen(true)}>
                Upload new version
              </Button>
            )}
            <Button variant="primary" icon={<Download size={14} />} onClick={() => void exportPdf()} disabled={!doc.length || exporting} aria-busy={exporting}>
              {exporting ? "Making your PDF" : "Export PDF"}
            </Button>
          </div>
        )}
      </div>

      <div className={cn("grid min-h-0 flex-1 gap-5", mode === "B" ? "grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px]" : "grid-cols-[1fr_340px] xl:grid-cols-[1fr_400px]")}>
        {doc.length ? (
          <div className="relative flex min-h-0 flex-col">
            {editorFor("min-h-0 flex-1")}
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-field border border-grey-700 bg-grey-950/90 px-2.5 py-1.5 text-label-s text-grey-200 backdrop-blur cursor-pointer transition-colors duration-hover hover:border-grey-500 hover:text-grey-000"
            >
              <Maximize2 size={13} /> Full screen
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-card border border-grey-800 text-label-m text-grey-400">{review.link ? "Opening the page" : "Building your doc"}</div>
        )}

        {mode === "B" && status === "ready" ? (
          <ReviewChat
            turns={chat}
            thinking={thinking}
            numbers={numbers}
            focus={quote}
            onClearFocus={() => setQuote(null)}
            onSend={(t) => void send(t)}
            onShow={(c) => c.ids[0] && (setFocusId(null), requestAnimationFrame(() => setFocusId(c.ids[0])))}
            onUndo={undoChat}
            className="min-h-0"
          />
        ) : (
          <aside className="-m-1 flex min-h-0 flex-col gap-3 overflow-y-auto p-1 pb-2 [&>*]:shrink-0">
            {status === "reading" && (
              <ReadingCard
                className="w-full!"
                title={mode === "B" ? "Reading and fixing your case study" : "Reading your case study"}
                subtitle={mode === "B" ? "Usually under two minutes" : undefined}
                steps={steps.length ? steps : [{ label: "Getting started", state: "Working" }]}
              />
            )}

            {status === "failed" && (
              <div role="alert" className="flex flex-col gap-3 rounded-card border border-grey-700 bg-grey-900 p-5">
                <h3 className="text-h5 text-grey-200">The review did not finish</h3>
                <p className="text-body-s text-grey-400">{review.error || "Something went wrong | Try again"}</p>
                <Button variant="primary" className="w-fit" onClick={() => update({ status: "reading", error: undefined })}>
                  Try again
                </Button>
              </div>
            )}

            {status === "ready" && (
              <>
                {!!review.scores?.length && (
                  <ScoreRow
                    scores={review.scores}
                    scoring={scoring}
                    before={(label) => (review.previous?.scores ?? review.baseScores)?.find((p) => p.label.toLowerCase() === label.toLowerCase())?.value}
                  />
                )}

                <div role="radiogroup" aria-label="Review view" className="grid grid-cols-2 gap-0.5 rounded-field border border-grey-700 bg-grey-950 p-[3px]">
                  <Segment label={review.previous ? `Suggestions (${open.length} left)` : `Suggestions (${open.length})`} selected={tab === "Suggestions"} onSelect={() => setTab("Suggestions")} />
                  <Segment label="How it reads" selected={tab === "How it reads"} onSelect={() => setTab("How it reads")} />
                </div>

                {tab === "Suggestions" ? (
                  <>
                    <div className="flex items-center justify-between pt-1">
                      <h2 className="text-label-l text-grey-200">{review.previous ? "Still to fix" : "Fix these first"}</h2>
                      {shownCount > 0 && <Count tone={doneCount ? "Success" : "Default"}>{`${doneCount} of ${shownCount} applied`}</Count>}
                    </div>
                    {open.map((s, i) => item(s, undefined, { featured: i === 0, collapsible: i > 0 }))}
                    {!open.length && (
                      <p className="flex items-center gap-2 rounded-card border border-grey-800 p-4 text-label-m text-grey-300">
                        <CircleCheck size={16} className="text-green-300" /> Nothing left to fix | Export your new version as a PDF
                      </p>
                    )}
                    {applied.map((s) => (
                      <FeedbackItem
                        key={`done-${s.id}`}
                        className="w-full!"
                        number={number(s)}
                        category={s.category}
                        title={s.title}
                        body={s.body}
                        applied
                        onUndo={review.appliedChanges?.[s.id] ? () => undoApplied(s) : undefined}
                        onShow={() => {
                          const first = review.appliedChanges?.[s.id]?.ids[0];
                          if (first) setFocusId(null), requestAnimationFrame(() => setFocusId(first));
                        }}
                      />
                    ))}
                    {fixedBefore.map((s) => (
                      <FeedbackItem key={`fixed-${s.id}`} className="w-full!" number={number(s)} category={s.category} title={s.title} body={s.fixedNote ?? s.body} applied />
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
                    {!!review.howItReads?.length && (
                      <ReadsList
                        rows={review.howItReads}
                        busy={busy}
                        errors={errors}
                        improved={(label) => review.feedback[readId(label)] === "applied"}
                        onImprove={(row) => void apply(readSuggestion(row))}
                        onUndo={(row) => undoApplied(readSuggestion(row))}
                        onShow={(row) => {
                          const first = review.appliedChanges?.[readId(row.label)]?.ids[0];
                          if (first) setFocusId(null), requestAnimationFrame(() => setFocusId(first));
                        }}
                      />
                    )}
                    <h2 className="pt-2 text-label-l text-grey-200">Behind the weak ratings</h2>
                    {(() => {
                      const weak = new Set((review.howItReads ?? []).filter((r) => r.level === "Weak").map((r) => r.label.toLowerCase()));
                      const behind = open.filter((s) => weak.has(READS_LABEL[s.category].toLowerCase()));
                      return behind.length ? (
                        behind.map((s) => item(s, READS_LABEL[s.category]))
                      ) : (
                        <p className="rounded-card border border-grey-800 p-4 text-label-m text-grey-300">Nothing open reads weak | Check Suggestions for the rest</p>
                      );
                    })()}
                  </>
                )}
              </>
            )}
          </aside>
        )}
      </div>

      {/* Full screen (asked for): the doc alone on the page, still editable, Esc or Close to go back */}
      {fullscreen &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Case study, full screen" className="fixed inset-0 z-50 flex flex-col bg-grey-975 animate-rise motion-reduce:animate-none" style={{ animationDuration: "260ms" }}>
            <div className="flex items-center justify-between gap-4 border-b border-grey-800 px-8 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="truncate text-label-l text-grey-100">{review.fileName}</span>
                <span className="shrink-0 rounded-full border border-grey-700 px-2.5 py-1 text-label-xs text-grey-300">Version {mode}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button variant="primary" icon={<Download size={14} />} onClick={() => void exportPdf()} disabled={exporting} aria-busy={exporting}>
                  {exporting ? "Making your PDF" : "Export PDF"}
                </Button>
                <Button variant="neutral" icon={<Minimize2 size={14} />} onClick={() => setFullscreen(false)}>
                  Close
                </Button>
              </div>
            </div>
            {editorFor("min-h-0 flex-1 rounded-none! border-0! pt-10!", true)}
          </div>,
          document.body,
        )}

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
        doc: undefined,
        appliedChanges: {},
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
