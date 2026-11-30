import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Sparkles } from "lucide-react";
import { DecisionDetailPanel, DecisionTable } from "../../components/content/Decisions";
import { Button, Modal, OptionChip, SearchField } from "../../components/ui";
import { projectPath } from "../../app/paths";
import type { Decision } from "../../data/types";
import { useAllDecisions, useStore } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { findEvidence } from "../../services/recoverFlow";
import { useScreenImages } from "./useScreenImages";

/*
  /#/decision-log | App Shell, Decision Log highlighted (Decision log 879:8366, Editing 901:8824)
  Every decision saved anywhere in the app (Recover decisions, Recover a decision, the AI conversation's Accept), newest project first
  Search (screen, decision, reason, evidence, project) and filter chips All projects | Confirmed | AI suggestion, accepted | Needs evidence
  filter the Decision Table | a row opens it in the Decision Detail Panel (image = that screen from the project)
  Edit → Editing: reason field, Add evidence (pick a file and paste the quote, or Find it for me with the live AI, checked word for word),
  Cancel, Save changes | Open in case study | Export for interview prep downloads the log as Markdown
*/

const FILTERS = ["All projects", "Confirmed", "AI suggestion, accepted", "Needs evidence"] as const;
type Filter = (typeof FILTERS)[number];

type Pending = { evidence: string; quoteSource?: string; quote?: string };

export default function DecisionLog() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const all = useAllDecisions();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All projects");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [adding, setAdding] = useState(false);

  // projects most recently worked on first, then decision number
  const order = useMemo(() => new Map([...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((p, i) => [p.id, i])), [state.projects]);
  const sorted = useMemo(() => [...all].sort((a, b) => (order.get(a.projectId) ?? 99) - (order.get(b.projectId) ?? 99) || a.number - b.number), [all, order]);
  const shown = sorted.filter((d) => {
    const q = query.trim().toLowerCase();
    const hit = !q || [d.screen, d.decision, d.title, d.reason, d.evidence, d.projectTitle].some((x) => x?.toLowerCase().includes(q));
    const status =
      filter === "All projects" ||
      (filter === "Confirmed" && d.status === "Confirmed") ||
      (filter === "AI suggestion, accepted" && (d.status === "AI accepted" || d.aiSuggested)) ||
      (filter === "Needs evidence" && d.status === "Needs evidence");
    return hit && status;
  });

  const selected = shown.find((d) => d.id === selectedId) ?? shown[0];
  const files = state.files.filter((f) => f.projectId === selected?.projectId);
  const { screens } = useScreenImages(files);
  const image = selected ? screens.find((s) => s.name.toLowerCase() === selected.screen.toLowerCase())?.src : undefined;

  // where the decision is used: case study sections that cite it
  const usedIn = (d: Decision & { projectTitle: string }) => {
    const cs = state.caseStudies[d.projectId];
    const sections = new Set<string>();
    for (const v of [cs?.Short, cs?.Long]) for (const s of v?.sections ?? []) if (s.sentences.some((x) => x.sources.some((src) => src.label === `Decision log #${d.number}`))) sections.add(s.name);
    return sections.size ? `${d.projectTitle}, ${[...sections].join(", ")}` : undefined;
  };

  const select = (id: string) => {
    setSelectedId(id);
    setEditing(false);
    setPending(null);
  };

  const save = (reason: string) => {
    if (!selected) return;
    const hasEvidence = !!(pending?.evidence || selected.evidence || selected.quote);
    dispatch({
      type: "decision/update",
      id: selected.id,
      patch: {
        reason: reason.replace(/\.\s*$/, ""),
        ...(pending ?? {}),
        // a reason with evidence is the student's own now | without evidence it still needs some
        status: reason.trim() && hasEvidence ? "Confirmed" : "Needs evidence",
        aiSuggested: selected.aiSuggested && reason === selected.reason,
      },
    });
    setEditing(false);
    setPending(null);
  };

  const exportLog = () => {
    const lines = [`# Decision log`, ""];
    for (const d of shown) {
      lines.push(`## ${d.title ?? d.decision}`, `${d.projectTitle} | ${d.screen} | ${d.status}`, "", `**Why** ${d.reason || "No reason recorded yet"}`);
      if (d.quote) lines.push(`**Evidence** “${d.quote}” (${d.quoteSource ?? d.evidence})`);
      else if (d.evidence) lines.push(`**Evidence** ${d.evidence}`);
      for (const p of d.rationale ?? []) lines.push(`**${p.label}** ${p.body}`);
      lines.push("");
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "decision-log-interview-prep.md";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const view = selected ? { ...selected, ...(pending ?? {}), usedIn: usedIn(selected) } : undefined;

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-8 pb-8 pt-8">
        <SearchField placeholder="Search decisions" value={query} onChange={(e) => setQuery(e.target.value)} containerClassName="w-[320px]!" />
        <div className="flex items-start justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-h2 text-grey-200">Decision log</h1>
            <p className="text-body-l text-grey-400">Every reason you recovered, with its source | Reuse them in your case studies and interviews</p>
          </div>
          <Button variant="accent" icon={<Download />} disabled={!shown.length} onClick={exportLog}>
            Export for interview prep
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <OptionChip key={f} label={f} selected={filter === f} onToggle={() => setFilter(f)} className={f === "AI suggestion, accepted" && filter !== f ? "text-secondary-300!" : undefined} />
          ))}
        </div>
        {all.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-field border border-grey-800 p-6">
            <p className="text-body-m text-grey-400">No decisions yet | They show up here as you recover them in your projects</p>
            <Button variant="primary" onClick={() => navigate("/recover")}>
              Recover a decision
            </Button>
          </div>
        ) : shown.length === 0 ? (
          <p className="text-body-m text-grey-400">No decisions match {query.trim() ? `“${query.trim()}”` : "this filter"}</p>
        ) : (
          <DecisionTable decisions={shown} selectedId={selected?.id} onSelect={select} className="w-full" />
        )}
      </div>

      {view && (
        <DecisionDetailPanel
          decision={view}
          editing={editing}
          imageSrc={image}
          onEdit={() => setEditing(true)}
          onCancel={() => {
            setEditing(false);
            setPending(null);
          }}
          onSave={save}
          onAddEvidence={() => setAdding(true)}
          onOpen={() => navigate(projectPath(view.projectId, "case-study"))}
          className="w-[340px] shrink-0 overflow-y-auto rounded-none bg-transparent px-5 pt-8"
        />
      )}

      {selected && (
        <AddEvidenceModal
          key={selected.id}
          open={adding}
          onClose={() => setAdding(false)}
          decision={selected}
          onAdd={(p) => {
            setPending(p);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------- Add evidence: a file from the project and the words in it ---------- */

function AddEvidenceModal({ open, onClose, decision, onAdd }: { open: boolean; onClose: () => void; decision: Decision; onAdd: (p: Pending) => void }) {
  const { state } = useStore();
  const files = state.files.filter((f) => f.projectId === decision.projectId);
  const [file, setFile] = useState(files[0]?.name ?? "");
  const [quote, setQuote] = useState("");
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const find = async () => {
    setFinding(true);
    setNote(null);
    const ctx = await buildContext(state, { projectId: decision.projectId, budget: 20_000 });
    const r = await findEvidence({ decision: decision.decision, reason: decision.reason, screen: decision.screen }, ctx.text);
    setFinding(false);
    if (!r.ok) return setNote(r.message);
    const match = files.find((f) => r.data.source.toLowerCase().startsWith(f.name.toLowerCase().replace(/\.[a-z0-9]+$/, "")));
    if (match) setFile(match.name);
    setQuote(r.data.quote);
    setNote(`Found in ${r.data.source}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add evidence"
      subtitle={`Decision #${decision.number} | ${decision.title ?? decision.decision}`}
      actions={
        <>
          <Button variant="danger" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!file} onClick={() => onAdd({ evidence: file, quoteSource: file, quote: quote.trim().replace(/^[“"]|[”"]$/g, "") || undefined })}>
            Add evidence
          </Button>
        </>
      }
    >
      {files.length === 0 ? (
        <p className="text-body-s text-grey-400">This project has no files yet | Add your notes on the project timeline first</p>
      ) : (
        <>
          <label className="flex flex-col gap-2">
            <span className="text-label-xs text-grey-400">File</span>
            <select
              value={file}
              onChange={(e) => setFile(e.target.value)}
              className="cursor-pointer rounded-field border border-grey-700 bg-grey-950 px-3 py-2.5 text-label-m text-grey-000 outline-none focus:border-grey-600"
            >
              {files.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-label-xs text-grey-400">Quote | Optional</span>
            <textarea
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              rows={3}
              placeholder="Paste the words from the file that back this decision"
              className="resize-none rounded-control border border-grey-700 bg-grey-975 px-3 py-2.5 text-body-s text-grey-000 outline-none placeholder:text-grey-500 focus:border-grey-600"
            />
          </label>
          <div className="flex items-center gap-3">
            <Button variant="neutral" icon={<Sparkles />} disabled={finding} onClick={() => void find()}>
              {finding ? "Looking in your files" : "Find it for me"}
            </Button>
            {note && <span className="text-label-s text-grey-300">{note}</span>}
          </div>
        </>
      )}
    </Modal>
  );
}
