import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Dropzone } from "../../components/content/Files";
import { EvidenceRow, ExplorationCard, OutcomeMetric, QuestionBlock, TradeOffCard } from "../../components/content/Story";
import { Button, StepProgress, Tag } from "../../components/ui";
import { RECOVER_QUESTIONS, stepParam } from "../../app/paths";
import { useStore, useStoreActions } from "../../store/AppStore";
import { AnswerBox, RecoverPage, SuggestionChips, useRecover } from "./recoverParts";
import { useScreenImages } from "./useScreenImages";

/*
  /#/recover/q/:n | App Shell, Home highlighted (Q1 1540:27276, Q2 1721:29036, Q3 1559:27657, Q4 1598:28051, Q5 1614:28415, Q6 1633:28769)
  Step Progress shows the question | every question comes pre-filled from the student's files (the session in the store)
  Q1 quotes + suggested chips | Q2 before → after screens + chips | Q3 Exploration Cards to select | Q4 Evidence Rows to keep,
  Browse files adds more proof | Q5 Trade-off chips to remove or add | Q6 Outcome Metrics, add another number, or not measured
  Chips fill the answer | Save & next and Previous move | Skip question skips | Q6 ends with Write rationale
*/

export default function RecoverQuestion() {
  const n = stepParam(useParams().n, RECOVER_QUESTIONS);
  const navigate = useNavigate();
  const { state } = useStore();
  const actions = useStoreActions();
  const { session, project, answer, setAnswer } = useRecover();
  const files = state.files.filter((f) => f.projectId === session?.projectId);
  const { screens } = useScreenImages(files);
  const [gained, setGained] = useState("");
  const [gaveUp, setGaveUp] = useState("");
  const [metric, setMetric] = useState<{ label: string; before: string; after: string } | null>(null);

  if (!n) return <Navigate to="/recover/q/1" replace />;
  if (!session || !project) return <Navigate to="/recover" replace />;

  const d = session.draft;
  const a = answer(n);
  const src = (name?: string) => screens.find((s) => s.name === name)?.src;
  const go = (to: number) => navigate(to > RECOVER_QUESTIONS ? "/recover/rationale" : `/recover/q/${to}`);
  const next = () => {
    setAnswer(n, { skipped: false });
    go(n + 1);
  };
  const skip = () => {
    setAnswer(n, { skipped: true });
    go(n + 1);
  };
  const toggle = (item: string) => setAnswer(n, { picks: a.picks.includes(item) ? a.picks.filter((p) => p !== item) : [...a.picks, item] });
  const box = (placeholder: string) => <AnswerBox value={a.text} onChange={(text) => setAnswer(n, { text })} placeholder={placeholder} projectName={project.title} onSend={next} />;
  const source = (where: string) => `Found in ${where}`;

  let body;
  if (n === 1) {
    body = (
      <>
        <QuestionBlock source={d.q1.quotes.length ? source("your notes") : undefined} question={d.q1.question} hint={d.q1.hint} />
        {d.q1.quotes.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {d.q1.quotes.map((q) => (
              <div key={q.quote} className="flex flex-col gap-2 rounded-card border border-grey-800 bg-grey-950 p-4">
                <span className="text-label-s text-grey-000">{q.source}</span>
                <p className="text-body-s text-grey-300">“{q.quote}”</p>
              </div>
            ))}
          </div>
        )}
        <SuggestionChips label="Suggested from your notes" chips={d.q1.chips} value={a.text} onPick={(text) => setAnswer(1, { text })} />
        {box("Or answer in your own words")}
      </>
    );
  } else if (n === 2) {
    const both = d.q2.before && d.q2.after;
    body = (
      <>
        {both ? (
          <div className="flex items-center gap-5 rounded-tile border border-grey-800 p-4">
            {[d.q2.before!, d.q2.after!].map((name, i) => (
              <div key={name} className="flex items-center gap-5">
                {i === 1 && <ArrowRight size={14} className="shrink-0 text-grey-500" />}
                <figure className="flex w-[150px] flex-col gap-1.5">
                  <div className="h-[110px] overflow-hidden rounded-control bg-grey-900">{src(name) && <img src={src(name)} alt="" className="size-full object-cover object-top" />}</div>
                  <figcaption className="truncate text-label-xs text-grey-400">{name}</figcaption>
                </figure>
              </div>
            ))}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <Tag>{source(`Figma: ${project.title}`)}</Tag>
              <h2 className="text-h3 text-grey-000">{d.q2.question}</h2>
              {d.q2.hint && <p className="text-body-s text-grey-400">{d.q2.hint}</p>}
            </div>
          </div>
        ) : (
          <QuestionBlock question={d.q2.question} hint={d.q2.hint} />
        )}
        <SuggestionChips label="Suggested from your notes" chips={d.q2.chips} value={a.text} onPick={(text) => setAnswer(2, { text })} />
        {box(d.q2.placeholder)}
      </>
    );
  } else if (n === 3) {
    body = (
      <>
        <QuestionBlock source={d.q3.options.length ? source("Figma") : undefined} question={d.q3.question} hint={d.q3.options.length ? d.q3.hint : "We did not find other versions in your files | Say what else you tried below"} />
        {d.q3.options.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            {d.q3.options.map((o) => (
              <ExplorationCard key={o.name} title={o.name} meta={o.detail} previewSrc={src(o.name)} selected={a.picks.includes(o.name)} onToggle={() => toggle(o.name)} className="w-full" />
            ))}
          </div>
        )}
        {box(d.q3.placeholder)}
      </>
    );
  } else if (n === 4) {
    const added = a.picks.filter((p) => !d.q4.evidence.some((e) => e.name === p));
    body = (
      <>
        <QuestionBlock source={d.q4.evidence.length ? source("your files") : undefined} question={d.q4.question} hint={d.q4.evidence.length ? d.q4.hint : "We could not match a file to this decision yet | Add the proof you have"} />
        <div className="flex flex-col gap-2">
          {d.q4.evidence.map((e) => (
            <EvidenceRow key={e.name} name={e.name} meta={e.detail} match={e.strong ? "Strong match" : "Possible match"} selected={a.picks.includes(e.name)} onToggle={() => toggle(e.name)} className="w-full" />
          ))}
          {added.map((name) => (
            <EvidenceRow key={name} name={name} meta="Added by you" match="Your proof" selected onToggle={() => toggle(name)} className="w-full" />
          ))}
        </div>
        <Dropzone
          label="Add more proof | Test notes, screenshots or links"
          accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
          onFiles={async (list) => {
            const saved = await actions.addFiles(project.id, list, "upload", "research");
            setAnswer(4, { picks: [...a.picks, ...saved.map((f) => f.name)] });
          }}
          className="w-full"
        />
      </>
    );
  } else if (n === 5) {
    const kept = (sign: string) => a.picks.filter((p) => p.startsWith(sign)).map((p) => p.slice(1));
    const add = (sign: "+" | "-", value: string, clear: () => void) => {
      const v = value.trim().replace(/\.$/, "");
      if (v && !a.picks.includes(sign + v)) setAnswer(5, { picks: [...a.picks, sign + v] });
      clear();
    };
    const field = (sign: "+" | "-", value: string, set: (v: string) => void, label: string) => (
      <input
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add(sign, value, () => set(""))}
        placeholder={label}
        className="min-w-0 flex-1 rounded-control border border-grey-800 bg-grey-950 px-3 py-2 text-label-m text-grey-000 outline-none placeholder:text-grey-500 focus:border-grey-600"
      />
    );
    body = (
      <>
        <QuestionBlock source="Drafted from your answers" question={d.q5.question} hint={d.q5.hint} />
        <TradeOffCard gained={kept("+")} gaveUp={kept("-")} onRemoveGained={(i) => toggle(`+${i}`)} onRemoveGaveUp={(i) => toggle(`-${i}`)} className="w-full" />
        <div className="flex gap-3">
          {field("+", gained, setGained, "Add what you gained")}
          {field("-", gaveUp, setGaveUp, "Add what you gave up")}
        </div>
        {box("Was the trade-off worth it? Say why in your own words")}
      </>
    );
  } else {
    const metrics = a.metrics ?? [];
    const none = a.text === "We didn’t measure this yet";
    body = (
      <>
        <QuestionBlock source={d.q6.metrics.length ? source("your files") : undefined} question={d.q6.question} hint={d.q6.hint} />
        <div className="grid grid-cols-3 gap-3">
          {metrics.map((m) => (
            <OutcomeMetric key={m.label} label={m.label} before={m.before} after={m.after} source={m.source ? `From ${m.source}` : "Added by you"} className="w-full" />
          ))}
          {metric ? (
            <form
              className="flex flex-col gap-2 rounded-tile border border-grey-700 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!metric.label.trim() || !metric.before.trim() || !metric.after.trim()) return;
                setAnswer(6, { metrics: [...metrics, { label: metric.label.trim(), before: metric.before.trim(), after: metric.after.trim() }], text: none ? "" : a.text });
                setMetric(null);
              }}
            >
              {(["label", "before", "after"] as const).map((k) => (
                <input
                  key={k}
                  aria-label={k === "label" ? "What you measured" : k === "before" ? "Before" : "After"}
                  autoFocus={k === "label"}
                  value={metric[k]}
                  onChange={(e) => setMetric({ ...metric, [k]: e.target.value })}
                  placeholder={k === "label" ? "What you measured" : k === "before" ? "Before, for example 14s" : "After, for example 6s"}
                  className="rounded-control border border-grey-800 bg-grey-950 px-2.5 py-1.5 text-label-s text-grey-000 outline-none placeholder:text-grey-500 focus:border-grey-600"
                />
              ))}
              <div className="flex gap-2">
                <Button variant="primary" type="submit">
                  Add number
                </Button>
                <Button variant="text" onClick={() => setMetric(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <OutcomeMetric label="Add another number" onAdd={() => setMetric({ label: "", before: "", after: "" })} className="w-full" />
          )}
        </div>
        <SuggestionChips label="" chips={["We didn’t measure this yet"]} value={a.text} onPick={(c) => setAnswer(6, { text: none ? "" : c })} />
      </>
    );
  }

  return (
    <RecoverPage title="Recover why I made a decision" subtitle={`${d.decision} | Answer a few questions and we’ll write the rationale`}>
      <StepProgress current={n} total={RECOVER_QUESTIONS} />
      {body}
      <div className="flex items-center justify-between gap-3">
        <Button variant="neutral" onClick={skip}>
          Skip question
        </Button>
        <div className="flex gap-2">
          {n > 1 && (
            <Button variant="neutral" onClick={() => go(n - 1)}>
              Previous
            </Button>
          )}
          <Button variant="primary" onClick={next}>
            {n === RECOVER_QUESTIONS ? "Write rationale" : "Save & next"}
          </Button>
        </div>
      </div>
    </RecoverPage>
  );
}
