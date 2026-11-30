import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ReadingCard } from "../../components/content/Review";
import { RationaleSection } from "../../components/content/Story";
import { Button } from "../../components/ui";
import { newId, useStore } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { rewritePart, writeRationale } from "../../services/recoverFlow";
import { RecoverPage, useRecover } from "./recoverParts";

/*
  /#/recover/rationale | App Shell, Home highlighted (Rationale ready 1653:29147)
  The live AI writes the six Rationale Sections (Context, Decision, Alternatives, Evidence, Trade-off, Outcome) from the answers,
  each with Rewrite | Edit answers goes back to Q1 (changing an answer writes the rationale again)
  Add to Decision Log saves the decision with its rationale, ends the session and opens /decision-log
*/
export default function RecoverRationale() {
  const navigate = useNavigate();
  const { state } = useStore();
  const { session, project, dispatch } = useRecover();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [writing, setWriting] = useState(false);
  // set when saved: the Decision log screen may still be loading, this screen must not bounce to /recover meanwhile
  const leaving = useRef(false);

  const write = async () => {
    if (!session) return;
    setError(null);
    setWriting(true);
    const ctx = await buildContext(state, { projectId: session.projectId, budget: 16_000 });
    const r = await writeRationale(session.draft, session.answers, ctx.text);
    setWriting(false);
    if (!r.ok) return setError(r.message);
    dispatch({ type: "recover/set", session: { ...session, rationale: r.data } });
  };

  useEffect(() => {
    if (session && !session.rationale && !writing && !error) void write();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.rationale]);

  if (leaving.current) return null;
  if (!session || !project) return <Navigate to="/recover" replace />;

  const answered = Object.entries(session.answers).filter(([, a]) => !a.skipped && (a.text.trim() || a.picks.length || a.metrics?.length)).length;

  const rewrite = async (i: number) => {
    if (!session.rationale) return;
    setBusy(i);
    setError(null);
    const ctx = await buildContext(state, { projectId: session.projectId, budget: 12_000 });
    const r = await rewritePart(session.rationale[i], session.draft, session.answers, ctx.text);
    setBusy(null);
    if (!r.ok) return setError(r.message);
    dispatch({ type: "recover/set", session: { ...session, rationale: session.rationale.map((p, j) => (j === i ? { ...p, body: r.data } : p)) } });
  };

  const save = () => {
    if (!session.rationale) return;
    const d = session.draft;
    const part = (label: string) => session.rationale!.find((p) => p.label === label)?.body ?? "";
    const evidence = session.answers[4]?.skipped ? [] : (session.answers[4]?.picks ?? []);
    const quote = d.q1.quotes[0];
    const mine = state.decisions.filter((x) => x.projectId === project.id);
    const saved = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
    dispatch({
      type: "decision/add",
      decision: {
        id: newId("d"),
        projectId: project.id,
        number: mine.reduce((m, x) => Math.max(m, x.number), 0) + 1,
        screen: d.q2.after ?? d.decision,
        decision: d.decision,
        title: d.decision,
        reason: part("Decision") || part("Context"),
        evidence: evidence.join(" | "),
        status: evidence.length ? "Confirmed" : "Needs evidence",
        quoteSource: quote?.source,
        quote: quote?.quote,
        saved,
        rationale: session.rationale,
      },
    });
    leaving.current = true;
    navigate("/decision-log");
    dispatch({ type: "recover/set", session: null });
  };

  return (
    <RecoverPage
      title={session.rationale ? "Your rationale is ready" : "Writing your rationale"}
      subtitle={`${session.draft.decision} | Built from your ${answered} ${answered === 1 ? "answer" : "answers"} | Rewrite any part before you save it`}
    >
      {!session.rationale && !error && (
        <ReadingCard title="Writing your rationale" subtitle="From your six answers and your files" steps={[{ label: `Reading your ${answered} answers`, state: "Working" }]} />
      )}
      {session.rationale && (
        <div className="flex flex-col">
          {session.rationale.map((p, i) => (
            <div key={p.label} className={busy === i ? "animate-pulse motion-reduce:animate-none" : undefined}>
              <RationaleSection label={p.label} body={busy === i ? "Rewriting" : p.body} source={p.source} onRewrite={() => busy === null && void rewrite(i)} className="w-full bg-transparent" />
            </div>
          ))}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-3">
          <p className="text-label-s text-red-300">{error}</p>
          {!session.rationale && (
            <Button variant="neutral" onClick={() => void write()}>
              Try again
            </Button>
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <Button variant="accent" onClick={() => navigate("/recover/q/1")}>
          Edit answers
        </Button>
        <Button variant="primary" disabled={!session.rationale || busy !== null} onClick={save}>
          Add to Decision Log
        </Button>
      </div>
    </RecoverPage>
  );
}
