import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SendButton } from "../../components/ui/ActionButtons";
import { Tag } from "../../components/ui";
import { cn } from "../../lib/cn";
import type { RecoverAnswer } from "../../data/types";
import { useStore } from "../../store/AppStore";

/*
  Shared by Recover a decision start, the six questions and Rationale ready
  useRecover   the session in the store (survives reloads) and helpers to change one answer
  RecoverPage  the centred 820 column with "← Home", title and subtitle
  AnswerBox    the composer look (grey-900, radius 16) with the project tag and a send button that saves and moves on
*/

const EMPTY: RecoverAnswer = { text: "", picks: [] };

export function useRecover() {
  const { state, dispatch } = useStore();
  const session = state.recover;
  const answer = (n: number) => session?.answers[n] ?? EMPTY;
  const setAnswer = (n: number, patch: Partial<RecoverAnswer>) => {
    if (!session) return;
    dispatch({ type: "recover/set", session: { ...session, answers: { ...session.answers, [n]: { ...answer(n), ...patch } }, rationale: undefined } });
  };
  const project = session ? state.projects.find((p) => p.id === session.projectId) : undefined;
  return { session, project, answer, setAnswer, dispatch };
}

export function RecoverPage({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-6 pb-10">
      <div className="flex flex-col gap-1">
        <button type="button" onClick={() => navigate("/")} className="mb-2 inline-flex w-fit items-center gap-1.5 text-label-m text-grey-300 cursor-pointer hover:text-grey-000">
          <ArrowLeft size={14} /> Home
        </button>
        <h1 className="text-h2 text-grey-200">{title}</h1>
        <p className="text-body-l text-grey-400">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export function AnswerBox({ value, onChange, placeholder, projectName, onSend }: { value: string; onChange: (v: string) => void; placeholder: string; projectName?: string; onSend: () => void }) {
  return (
    <div className="flex w-full flex-col gap-3 rounded-panel border border-grey-700 bg-grey-900 pb-3 pl-4 pr-3 pt-4 focus-within:border-grey-600">
      <textarea
        aria-label="Your answer"
        value={value}
        rows={2}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        placeholder={placeholder}
        className="w-full resize-none bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-400"
      />
      <div className="flex items-center justify-between gap-2">
        {projectName ? <Tag>Project: {projectName}</Tag> : <span />}
        <SendButton aria-label="Save and next" onClick={onSend} />
      </div>
    </div>
  );
}

/** grey suggestion chips that fill the answer | the picked one stays lit */
export function SuggestionChips({ label, chips, value, onPick }: { label: string; chips: string[]; value: string; onPick: (c: string) => void }) {
  if (!chips.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-label-s text-grey-400">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={value === c}
            onClick={() => onPick(c)}
            className={cn(
              "rounded-control border px-2.5 py-1.5 text-label-m cursor-pointer transition-colors duration-hover ease-out",
              value === c ? "border-primary-tint-40 bg-primary-tint-16 text-grey-000" : "border-transparent bg-grey-800 text-grey-200 hover:text-grey-000",
            )}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
