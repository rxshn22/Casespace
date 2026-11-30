import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Cloud, Hash } from "lucide-react";
import { AI_MODES, projectPath, type AiMode } from "../../app/paths";
import { ShellRail } from "../../app/rail";
import { AssistantMessage, ChatComposer, ThinkingBlock, FoundList, GapList, ProjectCTA, SourceRow, TypingDots, UserMessage, type ComposerMessage } from "../../components/content/Chat";
import { AiTag, EvidenceCard, SuggestionCard } from "../../components/content/Decisions";
import { Button } from "../../components/ui/Button";
import { FollowUpChip, Tag } from "../../components/ui/Chips";
import { AI_ERROR_COPY, canSeeImages, isConnected, type AiError } from "../../services/aiService";
import { clearHandoff, peekHandoff } from "../../services/composerHandoff";
import { onAiMeta } from "../../services/aiService";
import { converse, conversationContext, label, SEPARATOR, type Attachment, type Reply, type Turn } from "../../services/conversation";
import { extractText } from "../../services/fileStore";
import { findLinks, readLink } from "../../services/linkReader";
import { newId, useStore, useStoreActions } from "../../store/AppStore";
import type { Decision } from "../../data/types";

/*
  AI conversation (/ai/:mode) | files 1153:11102 | review 1345:16243 | short 1345:16603 | App Shell, Home highlighted
  Conversation column: header with "Casespace AI / <context>" and the mode's accent action, the thread, Chat Composer
  Right rail (outside the panel): Found in your files, Sources, Project CTA
  Opens with the message sent from Home (services/composerHandoff), reads its files and links, then streams the
  first answer from aiService | NO SCRIPTED ANSWERS: every reply, card and follow-up comes from the live model
  The model may switch the mode (a review that turns into "make a short version"), the URL follows it
*/

type CardState = { status: "open" | "editing" | "accepted" | "rejected" | "copied"; text?: string };

const ACTION: Record<AiMode, string> = { files: "Open project", review: "Start full review", short: "Open editor" };

export default function AiConversation() {
  const { mode } = useParams();
  if (!AI_MODES.includes(mode as AiMode)) return <Navigate to="/ai/files" replace />;
  return <Conversation mode={mode as AiMode} />;
}

function Conversation({ mode }: { mode: AiMode }) {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const actions = useStoreActions();
  const [initial] = useState(peekHandoff);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [projectId, setProjectId] = useState<string | undefined>(() => state.projects.find((p) => p.title === initial?.project)?.id);
  const [cards, setCards] = useState<Record<string, CardState>>({});
  const [busy, setBusy] = useState(false);
  const attRef = useRef<Attachment[]>([]);
  const rawRef = useRef<Record<string, string>>({});
  const started = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const project = state.projects.find((p) => p.id === projectId);
  const replies = turns.filter((t): t is Extract<Turn, { role: "assistant" }> => t.role === "assistant" && t.status === "done").map((t) => t.reply).reverse();
  const lastReply = replies[0];
  // the rail keeps the latest counts the AI gave, a later reply without them does not blank it
  const latestSort = replies.find((r) => r.sort)?.sort;
  const latestDecisions = replies.find((r) => r.decisions !== undefined)?.decisions;
  const latestImages = replies.find((r) => r.images !== undefined)?.images;

  const setAtt = (next: Attachment[]) => {
    attRef.current = next;
    setAttachments(next);
  };
  const patchAtt = (id: string, patch: Partial<Attachment>) => setAtt(attRef.current.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const patchTurn = (id: string, patch: Partial<Extract<Turn, { role: "assistant" }>>) =>
    setTurns((all) => all.map((t) => (t.id === id && t.role === "assistant" ? { ...t, ...patch } : t)));

  /* ---------- reading files and links ---------- */

  async function readAttachment(a: Attachment): Promise<void> {
    if (a.file && a.file.type.startsWith("image/")) {
      // screenshots and exports: Gemini looks at them, other models are told they could not be read
      if (canSeeImages() && a.file.size < 4_000_000) patchAtt(a.id, { status: "ready", images: [{ name: a.name, uri: await fileToDataUri(a.file) }] });
      else patchAtt(a.id, { status: "unreadable", problem: { message: `${a.name} is an image | Attach a PDF of it so the AI can read it` } });
      return;
    }
    if (a.file) {
      const r = await extractText(a.file);
      patchAtt(a.id, r.status === "ready" && r.text ? { status: "ready", text: r.text, pages: r.pages } : { status: "unreadable", problem: { message: `${a.name} has no text the AI can read | Upload a PDF, Word or text file` } });
      return;
    }
    if (!a.url) return;
    const link = findLinks(a.url)[0];
    if (!link) return;
    const r = await readLink(link);
    if (r.ok) patchAtt(a.id, { status: "ready", name: r.name, text: r.text, pages: r.pages, frames: r.frames, images: r.images, problem: undefined });
    else patchAtt(a.id, { status: "unreadable", problem: { message: r.message, fix: r.error === "needs-figma-token" ? "figma-token" : undefined } });
  }

  /* ---------- sending ---------- */

  async function reply(turnId: string, history: Turn[], replyMode: AiMode) {
    setBusy(true);
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    patchTurn(turnId, { status: "loading", error: undefined, errorMessage: undefined, thinking: undefined, thoughtMs: undefined, startedAt: Date.now(), reply: { prose: "", gaps: [], followups: [] } });

    /* live steps in the Thinking panel (asked for): what the AI is doing right now, so a long wait never looks stuck */
    const setLive = (live: { label: string; done: boolean }[]) =>
      setTurns((all) =>
        all.map((t) => (t.id === turnId && t.role === "assistant" ? { ...t, steps: [...(t.steps ?? []).filter((x) => !x.live), ...live.map((x) => ({ ...x, live: true }))] } : t)),
      );
    const secs = (from: number) => `${Math.max(1, Math.round((Date.now() - from) / 1000))}s`;
    setLive([{ label: "Putting your question, files and decisions together", done: false }]);

    const pid = projectIdRef.current;
    const context = await conversationContext(stateRef.current, pid, attRef.current);
    const words = context.split(/\s+/).filter(Boolean).length;
    const gathered = { label: `Put together what the AI reads | about ${words.toLocaleString()} words`, done: true };
    const asked = Date.now();
    let phase: "waiting" | "thinking" | "writing" = "waiting";
    let firstAt = 0;
    let skipped: { label: string; done: boolean }[] = [];
    let modelName = "";
    const tick = () => {
      const started = { label: `Gemini started${modelName ? ` | ${modelName}` : ""} | ${firstAt ? `${Math.round((firstAt - asked) / 1000) || 1}s` : secs(asked)}`, done: true };
      if (phase === "waiting")
        setLive([gathered, ...skipped, { label: `Waiting for Gemini to start | ${secs(asked)}${Date.now() - asked > 20_000 ? " | long files take a little longer" : ""}`, done: false }]);
      else if (phase === "thinking") setLive([gathered, ...skipped, started, { label: `Thinking it through | ${secs(firstAt)}`, done: false }]);
      else setLive([gathered, ...skipped, started, { label: "Writing the answer", done: false }]);
    };
    tick();
    const ticker = window.setInterval(tick, 1000);
    // the Worker says which model answered and what it skipped on the way (only when the Worker is used)
    const stopMeta = onAiMeta((m) => {
      modelName = m.model;
      skipped = m.tries
        .filter((t) => t.model !== m.model)
        .map((t) => ({
          label: `Skipped ${t.model} | ${t.status === "timeout" ? `no answer in ${Math.round(t.ms / 1000)}s` : t.status === "429" ? "out of free requests" : t.status === "404" || t.status === "400" ? "not available" : "busy"}`,
          done: true,
        }));
      tick();
    });
    const reached = (next: "thinking" | "writing") => {
      if (phase === "writing" || phase === next) return;
      if (!firstAt) firstAt = Date.now();
      phase = next;
      tick();
    };
    const messages = history.map((t) =>
      t.role === "user"
        ? { role: "user" as const, content: t.text + (t.attachmentIds.length ? `\n[attached: ${t.attachmentIds.map((id) => attRef.current.find((a) => a.id === id)).filter((a) => a !== undefined).map(label).join(" | ")}]` : "") }
        : { role: "assistant" as const, content: rawRef.current[t.id] ?? t.reply.prose },
    );
    const started = Date.now();
    const images = attRef.current.flatMap((a) => a.images?.map((i) => i.uri) ?? []);
    const t0 = Date.now();
    const r = await converse(
      messages,
      context,
      replyMode,
      (partial) => (
        partial.prose && reached("writing"),
        setTurns((all) =>
          all.map((t) =>
            t.id === turnId && t.role === "assistant"
              ? { ...t, status: "streaming", reply: partial, thoughtMs: t.thoughtMs ?? (partial.prose ? Date.now() - (t.startedAt ?? t0) : undefined) }
              : t,
          ),
        )
      ),
      controller.signal,
      images,
      (thinking) => (reached("thinking"), patchTurn(turnId, { thinking })),
    );
    window.clearInterval(ticker);
    stopMeta();
    if (controller.signal.aborted) return;
    if (r.ok) setLive([gathered, ...skipped, { label: `Answered in ${secs(asked)}${modelName ? ` | ${modelName}` : ""}`, done: true }]);
    else setLive([gathered, ...skipped]);
    // a short loading state even on a fast answer, so the reply does not flash in
    if (Date.now() - started < 450) await new Promise((res) => setTimeout(res, 450 - (Date.now() - started)));
    if (r.ok) {
      rawRef.current[turnId] = `${r.data.prose}\n${SEPARATOR}\n${JSON.stringify({ ...r.data, prose: undefined })}`;
      setTurns((all) =>
        all.map((t) => (t.id === turnId && t.role === "assistant" ? { ...t, status: "done", reply: r.data, thoughtMs: t.thoughtMs ?? Date.now() - (t.startedAt ?? t0) } : t)),
      );
      if (r.data.mode && r.data.mode !== modeRef.current) navigate(`/ai/${r.data.mode}`, { replace: true });
    } else {
      patchTurn(turnId, { status: "error", error: r.error, errorMessage: r.message });
    }
    setBusy(false);
  }

  async function send(message: Pick<ComposerMessage, "text" | "files"> & { project?: string | null }) {
    if (message.project !== undefined) {
      const p = stateRef.current.projects.find((x) => x.title === message.project);
      if (p) setProjectIdBoth(p.id);
    }
    // a project named in the message becomes the conversation's project, so its files and decisions are read
    if (!projectIdRef.current) {
      const lower = message.text.toLowerCase();
      const named = stateRef.current.projects.find((p) => p.title.length > 2 && lower.includes(p.title.toLowerCase()));
      if (named) setProjectIdBoth(named.id);
    }
    const added: Attachment[] = [
      ...message.files.map((file) => ({ id: newId("a"), name: file.name, source: "upload" as const, text: null, status: "reading" as const, file })),
      ...findLinks(message.text)
        .filter((l) => !attRef.current.some((a) => a.url === l.url))
        .map((l) => ({ id: newId("a"), name: l.kind === "figma" ? "Figma file" : "Google link", source: l.kind, text: null, status: "reading" as const, url: l.url })),
    ];
    setAtt([...attRef.current, ...added]);
    const user: Turn = { id: newId("t"), role: "user", text: message.text || "Here are my files", attachmentIds: added.map((a) => a.id) };
    const assistant: Turn = { id: newId("t"), role: "assistant", status: "loading", reply: { prose: "", gaps: [], followups: [] } };
    const history = [...turnsRef.current, user];
    setTurns([...history, { ...assistant, startedAt: Date.now(), steps: added.map((a) => ({ label: readingLabel(a), done: false })) }]);
    await Promise.all(
      added.map(async (a, i) => {
        await readAttachment(a);
        const read = attRef.current.find((x) => x.id === a.id) ?? a;
        setTurns((all) =>
          all.map((t) => (t.id === assistant.id && t.role === "assistant" ? { ...t, steps: (t.steps ?? []).map((s, j) => (j === i ? { label: readLabel(read), done: true } : s)) } : t)),
        );
      }),
    );
    await reply(assistant.id, history, modeRef.current);
  }

  /** re-reads what could not be read (after connecting Drive or adding a Figma token) and answers the last message again */
  async function retry() {
    const all = turnsRef.current;
    const last = all[all.length - 1];
    if (!last || last.role !== "assistant") return;
    await Promise.all(attRef.current.filter((a) => a.status === "unreadable" && a.url).map((a) => (patchAtt(a.id, { status: "reading" }), readAttachment(a))));
    await reply(last.id, all.slice(0, -1), modeRef.current);
  }

  // refs so async work always sees the latest values
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  const setProjectIdBoth = (id: string) => {
    projectIdRef.current = id;
    setProjectId(id);
  };

  useEffect(() => {
    if (started.current || !initial) return;
    started.current = true;
    clearHandoff();
    void send(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns]);

  /* ---------- project, decisions and routes ---------- */

  async function ensureProject() {
    if (projectIdRef.current) return projectIdRef.current;
    const firstUser = turnsRef.current.find((t) => t.role === "user");
    const first = attRef.current[0];
    const title = lastReply?.title || (first ? first.name.replace(/\.[a-z0-9]+$/i, "") : "") || "Untitled project";
    const p = actions.createProject({ title, kind: "Solo", summary: firstUser?.role === "user" ? firstUser.text : undefined });
    setProjectIdBoth(p.id);
    const uploads = attRef.current.filter((a) => a.file).map((a) => a.file!);
    if (uploads.length) await actions.addFiles(p.id, uploads, "upload");
    for (const a of attRef.current.filter((x) => !x.file && x.status === "ready" && x.text)) {
      await actions.addFiles(p.id, [new File([a.text!], `${label(a).replace(/[:/\\]/g, " -")}.txt`, { type: "text/plain" })], a.source === "figma" ? "figma" : "google-drive");
    }
    return p.id;
  }

  async function saveReason(turnId: string, r: Reply, text: string, status: Decision["status"]) {
    if (r.card?.type !== "reason") return;
    const card = r.card;
    const pid = await ensureProject();
    const decisions = stateRef.current.decisions.filter((d) => d.projectId === pid);
    const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const match = decisions.find((d) => card.decision && (n(d.decision).includes(n(card.decision)) || n(card.decision).includes(n(d.decision))));
    const evidence = r.evidence ? { quote: r.evidence.quote, quoteSource: r.evidence.source, evidence: r.evidence.source } : {};
    if (match) {
      dispatch({ type: "decision/update", id: match.id, patch: { reason: text, status, aiSuggested: status === "AI accepted", ...evidence } });
    } else {
      dispatch({
        type: "decision/add",
        decision: {
          id: newId("d"),
          projectId: pid,
          number: decisions.reduce((m, d) => Math.max(m, d.number), 0) + 1,
          screen: card.screen || "General",
          decision: card.decision || text,
          reason: text,
          evidence: r.evidence?.source ?? "",
          status,
          aiSuggested: status === "AI accepted",
          ...evidence,
        },
      });
    }
    setCards((c) => ({ ...c, [turnId]: { status: "accepted", text } }));
  }

  const goAction = async (m: AiMode) => {
    if (m === "review") return navigate("/review");
    const pid = await ensureProject();
    navigate(projectPath(pid, m === "short" ? "case-study" : "timeline"));
  };

  /* ---------- rail ---------- */

  const knownNames = useMemo(() => {
    const names = attachments.flatMap((a) => [a.name, label(a)]);
    if (projectId) names.push(...state.files.filter((f) => f.projectId === projectId).map((f) => f.name));
    return names.map((x) => x.toLowerCase());
  }, [attachments, projectId, state.files]);
  const realCount = (list?: string[]) => (list ? list.filter((n) => knownNames.some((k) => k.includes(n.toLowerCase()) || n.toLowerCase().includes(k))).length : undefined);

  const words = attachments.reduce((sum, a) => sum + (a.text ? a.text.split(/\s+/).filter(Boolean).length : 0), 0);
  const pages = attachments.reduce((sum, a) => sum + (a.source === "figma" ? 0 : (a.pages ?? 0)), 0);
  const dash = "–";
  const found =
    mode === "review"
      ? [
          { label: "Pages", count: pages || dash },
          { label: "Decisions", count: latestDecisions ?? dash },
          { label: "Images", count: latestImages ?? dash },
          { label: "Words", count: words || dash },
        ]
      : (["Research", "Ideas", "Design", "Final"] as const).map((k) => ({ label: k, count: realCount(latestSort?.[k]) ?? dash }));

  const sources = [
    ...attachments.map((a) => ({ key: a.id, label: a.source === "upload" ? `Upload: ${a.name}` : label(a), icon: a.source === "figma" ? <Hash /> : <Cloud /> })),
    ...(project ? state.files.filter((f) => f.projectId === project.id && !attachments.some((a) => a.name === f.name)).slice(0, 6).map((f) => ({ key: f.id, label: f.name, icon: <Cloud /> })) : []),
  ];

  const cta =
    mode === "review"
      ? { title: "Review the full case study?", body: "Get scores, page notes and suggestions you can apply", action: "Start full review" }
      : mode === "short"
        ? { title: "Want the long version too?", body: "Open the full case study in the editor", action: "Open editor" }
        : project
          ? { title: `Keep going on ${project.title}`, body: "Your files, decisions and role are in the project", action: "Open project" }
          : { title: "Make this a project?", body: "Keep files, decisions and your role in one place", action: "Create project" };

  const crumb = mode === "review" ? "Review my case study" : mode === "short" ? "Short version" : project?.title || lastReply?.title || "New conversation";

  /* ---------- render ---------- */

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-[68px] shrink-0 items-center justify-between gap-4 border-b border-grey-800 px-6 py-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-label-m">
          <span className="text-grey-300">Casespace AI</span>
          <span className="text-grey-500">/</span>
          <span className="truncate text-grey-100">{crumb}</span>
        </nav>
        <Button variant="accent" onClick={() => void goAction(mode)}>
          {ACTION[mode]}
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[768px] flex-col gap-6 px-6 pb-8 pt-6">
          {turns.length === 0 && (
            <p className="pt-24 text-center text-body-l text-grey-300">Ask about a project, paste a Figma link, or attach your files as PDFs</p>
          )}
          {turns.map((t) =>
            t.role === "user" ? (
              <UserMessage key={t.id} text={t.text} files={t.attachmentIds.map((id) => attachments.find((a) => a.id === id)).filter((a) => a !== undefined).map(label)} />
            ) : (
              <AssistantTurn
                key={t.id}
                turn={t}
                isLast={t.id === turns[turns.length - 1]?.id}
                attachments={attachments.filter((a) => a.status === "unreadable")}
                card={cards[t.id] ?? { status: "open" }}
                setCard={(c) => setCards((all) => ({ ...all, [t.id]: c }))}
                onFollowUp={(text) => void send({ text, files: [] })}
                onRetry={() => void retry()}
                onAccept={(r, text, status) => void saveReason(t.id, r, text, status)}
                onReview={() => navigate("/review")}
                onDecisionLog={() => navigate("/decision-log")}
                busy={busy}
              />
            ),
          )}
          <div ref={bottom} />
        </div>
      </div>

      <div className="flex shrink-0 justify-center px-6 pb-4 pt-2">
        <ChatComposer
          key={project?.title ?? "none"}
          placeholder="Ask a follow-up question"
          defaultProject={project?.title ?? null}
          projects={state.projects.map((p) => p.title)}
          onNewProject={() => navigate("/projects/new")}
          onConnect={() => navigate("/connections")}
          onSend={(m) => void send(m)}
        />
      </div>

      <ShellRail>
        <FoundList rows={found} />
        {sources.length > 0 && (
          <section className="mt-6 flex flex-col">
            <h3 className="text-label-s text-grey-300">Sources</h3>
            <div className="mt-2.5 flex flex-col gap-2.5">
              {sources.map((s) => (
                <SourceRow key={s.key} label={s.label} icon={s.icon} />
              ))}
            </div>
          </section>
        )}
        <ProjectCTA className="mt-auto" title={cta.title} body={cta.body} action={cta.action} onAction={() => void goAction(mode)} />
      </ShellRail>
    </div>
  );
}

/* ---------- one assistant reply ---------- */

type AssistantTurnProps = {
  turn: Extract<Turn, { role: "assistant" }>;
  isLast: boolean;
  attachments: Attachment[];
  card: CardState;
  setCard: (c: CardState) => void;
  onFollowUp: (text: string) => void;
  onRetry: () => void;
  onAccept: (r: Reply, text: string, status: Decision["status"]) => void;
  onReview: () => void;
  onDecisionLog: () => void;
  busy: boolean;
};

function AssistantTurn({ turn, isLast, attachments, card, setCard, onFollowUp, onRetry, onAccept, onReview, onDecisionLog, busy }: AssistantTurnProps) {
  const r = turn.reply;
  const done = turn.status === "done";
  const needsFix = isLast ? attachments.filter((a) => a.problem) : [];

  const cardView = r.card ? <ReplyCardView reply={r} card={card} setCard={setCard} onAccept={onAccept} onReview={onReview} onDecisionLog={onDecisionLog} onSend={onFollowUp} /> : null;

  return (
    <AssistantMessage>
      {needsFix.length > 0 && (
        <div className="flex flex-col gap-2 rounded-field border border-grey-700 bg-grey-900 px-4 py-3">
          {needsFix.map((a) => (
            <span key={a.id} className="text-label-s text-yellow-400">
              {label(a)} | {a.problem!.message}
            </span>
          ))}
          <div className="flex flex-wrap gap-1.5">
            {needsFix.some((a) => a.problem?.fix === "figma-token") && (
              <Button variant="neutral" onClick={() => window.dispatchEvent(new Event("casespace:ai-settings"))}>
                Add Figma token
              </Button>
            )}
            <Button variant="quiet" onClick={onRetry} disabled={busy}>
              Read again
            </Button>
          </div>
        </div>
      )}

      <ThinkingBlock
        active={turn.status === "loading" || (turn.status === "streaming" && !r.prose)}
        steps={turn.steps}
        thinking={turn.thinking}
        seconds={turn.thoughtMs !== undefined ? Math.round(turn.thoughtMs / 1000) : undefined}
      />
      {turn.status === "loading" && !turn.steps?.length && !turn.thinking && <TypingDots />}

      {turn.status === "error" && (
        <div className="flex flex-col items-start gap-2.5">
          <p className="text-body-l text-yellow-400">{turn.errorMessage ?? AI_ERROR_COPY[(turn.error as AiError) ?? "bad-response"] ?? turn.error}</p>
          <div className="flex gap-1.5">
            {(!isConnected() || turn.error === "unauthorized" || turn.error === "model-unavailable") && (
              <Button variant="neutral" onClick={() => window.dispatchEvent(new Event("casespace:ai-settings"))}>
                Open AI settings
              </Button>
            )}
            <Button variant="quiet" onClick={onRetry} disabled={busy}>
              Try again
            </Button>
          </div>
        </div>
      )}

      {r.prose && <p className="whitespace-pre-line text-body-l text-grey-000">{r.prose}</p>}
      {turn.status === "streaming" && !r.prose && <TypingDots />}

      {/* order follows the answer: the draft it promised, then the proof, then what is missing, then the action */}
      {done && r.card?.type === "draft" && cardView}

      {done && r.evidence && (
        <>
          {r.evidenceIntro && <p className="text-body-l text-grey-000">{r.evidenceIntro}</p>}
          <EvidenceCard className="w-full" source={r.evidence.source} quote={`“${r.evidence.quote}”`} status="Linked" />
        </>
      )}

      {done && r.strongest && (
        <>
          <p className="text-body-l text-grey-000">{r.strongestIntro ?? "The strongest part of your case study:"}</p>
          <EvidenceCard className="w-full" source={r.strongest.source} quote={`“${r.strongest.quote}”`} status="Strong" />
        </>
      )}

      {done && r.gaps.length > 0 && (
        <>
          {r.gapsIntro && (!/:\s*$/.test(r.prose) || r.card?.type === "draft" || r.evidence || r.strongest) && <p className="text-body-l text-grey-000">{r.gapsIntro}</p>}
          <GapList gaps={r.gaps} />
        </>
      )}

      {done && r.card && r.card.type !== "draft" && cardView}

      {done && isLast && r.followups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.followups.map((f) => (
            <FollowUpChip key={f} onClick={() => onFollowUp(f)}>
              {f}
            </FollowUpChip>
          ))}
        </div>
      )}
    </AssistantMessage>
  );
}

/* Suggested reason | short version draft | next step, all on the Suggestion Card */
function ReplyCardView({
  reply,
  card,
  setCard,
  onAccept,
  onReview,
  onDecisionLog,
  onSend,
}: {
  reply: Reply;
  card: CardState;
  setCard: (c: CardState) => void;
  onAccept: AssistantTurnProps["onAccept"];
  onReview: () => void;
  onDecisionLog: () => void;
  onSend: (text: string) => void;
}) {
  const c = reply.card!;
  const text = card.text ?? c.text;
  const editor =
    card.status === "editing" ? (
      <textarea
        autoFocus
        aria-label="Edit"
        defaultValue={text}
        rows={c.type === "draft" ? 6 : 3}
        onChange={(e) => setCard({ status: "editing", text: e.target.value })}
        className="w-full resize-y rounded-field border border-grey-700 bg-grey-900 px-3 py-2 text-body-s text-grey-000 outline-none focus:border-grey-500"
      />
    ) : undefined;
  const editFooter = (save: () => void) => (
    <div className="flex gap-1.5">
      <Button variant="primary" onClick={save}>
        Save
      </Button>
      <Button variant="quiet" onClick={() => setCard({ status: "open" })}>
        Cancel
      </Button>
    </div>
  );
  const note = (msg: string, action?: { label: string; onClick: () => void }) => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-label-s text-grey-300">{msg}</span>
      {action && (
        <Button variant="quiet" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );

  if (c.type === "reason") {
    return (
      <SuggestionCard
        className="w-full"
        reason={text}
        onAccept={() => onAccept(reply, text, "AI accepted")}
        onEdit={() => setCard({ status: "editing", text })}
        onReject={() => setCard({ status: "rejected" })}
        footer={
          card.status === "editing"
            ? editFooter(() => text.trim() && onAccept(reply, text.trim(), "Confirmed"))
            : card.status === "accepted"
              ? note("Saved to the Decision log", { label: "Open Decision log", onClick: onDecisionLog })
              : card.status === "rejected"
                ? note("Rejected | nothing was saved", { label: "Ask for another reason", onClick: () => onSend(`That reason is not right for "${c.decision || c.screen}" | look for another one in my files`) })
                : undefined
        }
      >
        {editor}
      </SuggestionCard>
    );
  }

  if (c.type === "draft") {
    return (
      <>
        <p className="text-body-l text-grey-000">Short version:</p>
        <div className="flex w-full flex-col gap-2 rounded-field border border-grey-700 bg-grey-950 p-3.5">
          <div className="flex min-h-[22px] items-center justify-between gap-3">
            <span className="truncate text-label-s text-grey-000">{c.title || "Short version"}</span>
            <Tag tone="Success">Draft</Tag>
          </div>
          {editor ?? <p className="whitespace-pre-line text-body-s text-grey-000/75">{text}</p>}
        </div>
        <SuggestionCard
          className="w-full"
          label="Share it as"
          tag={<AiTag>Short</AiTag>}
          reason="Copy the text, open it in the editor, or ask for another tone"
          acceptLabel={card.status === "copied" ? "Copied" : "Copy text"}
          onAccept={() => {
            void navigator.clipboard?.writeText(text).catch(() => undefined);
            setCard({ status: "copied", text });
          }}
          onEdit={() => setCard({ status: "editing", text })}
          onReject={() => setCard({ status: "rejected", text })}
          footer={
            card.status === "editing"
              ? editFooter(() => setCard({ status: "open", text }))
              : card.status === "rejected"
                ? note("Draft removed", { label: "Write another version", onClick: () => onSend("Write a different short version") })
                : undefined
          }
        />
      </>
    );
  }

  return (
    <SuggestionCard
      className="w-full"
      label="Next step"
      tag={<AiTag>Full review</AiTag>}
      reason={text}
      acceptLabel="Start full review"
      onAccept={onReview}
      onEdit={() => setCard({ status: "editing", text: "" })}
      footer={card.status === "editing" ? editFooter(() => text.trim() && onSend(`For the review, focus on: ${text.trim()}`)) : undefined}
    >
      {card.status === "editing" ? (
        <textarea
          autoFocus
          aria-label="What should the review focus on"
          placeholder="What should the review focus on"
          rows={2}
          onChange={(e) => setCard({ status: "editing", text: e.target.value })}
          className="w-full resize-y rounded-field border border-grey-700 bg-grey-900 px-3 py-2 text-body-s text-grey-000 outline-none placeholder:text-grey-400 focus:border-grey-500"
        />
      ) : undefined}
    </SuggestionCard>
  );
}

function fileToDataUri(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/* Thinking panel steps | what is really happening to each file */
function readingLabel(a: Attachment) {
  if (a.source === "figma") return "Opening the Figma file";
  if (a.source === "drive") return "Checking the Google link";
  if (a.file?.type.startsWith("image/")) return `Looking at ${a.name}`;
  return `Reading ${a.name}`;
}

function readLabel(a: Attachment) {
  if (a.status !== "ready") return `Could not read ${label(a)}`;
  if (a.source === "figma") {
    const facts = [a.frames?.length ? `${a.frames.length} screens` : "", a.images?.length ? `looked at ${a.images.length}` : ""].filter(Boolean);
    return `Opened ${label(a)}${facts.length ? ` | ${facts.join(" | ")}` : ""}`;
  }
  if (a.images?.length) return `Looked at ${a.name}`;
  const words = a.text ? a.text.split(/\s+/).filter(Boolean).length : 0;
  return `Read ${a.name}${a.pages ? ` | ${a.pages} pages` : ""}${words ? ` | ${words} words` : ""}`;
}
