import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DestinationOption } from "../../components/content/Publish";
import { ReadingCard } from "../../components/content/Review";
import { Button, SegmentedControl, Tag, TextField } from "../../components/ui";
import type { RecoverAnswer } from "../../data/types";
import { useStore, useStoreActions } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { findLinks, readLink } from "../../services/linkReader";
import { draftRecover } from "../../services/recoverFlow";
import { RecoverPage } from "./recoverParts";
import { useScreenImages } from "./useScreenImages";

/*
  /#/recover | App Shell, Home highlighted (Start existing 1721:30180, Start new 1721:30338)
  Before you start | How it works (3 steps) | Existing project | New project
  Existing: the student's projects as radio rows, Find changes | New: name, Figma link, research notes (optional upload,
  no Drive), Create project and find changes
  Finding: the live AI reads the project and pre-fills the six questions (services/recoverFlow), then /recover/q/1
*/

const MODES = ["Existing project", "New project"] as const;

const short = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function RecoverStart() {
  const { state, dispatch } = useStore();
  const actions = useStoreActions();
  const navigate = useNavigate();
  const projects = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [mode, setMode] = useState<(typeof MODES)[number]>(projects.length ? "Existing project" : "New project");
  const [picked, setPicked] = useState<string | undefined>(state.recover?.projectId ?? projects[0]?.id);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState<File[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [finding, setFinding] = useState<{ chars: number } | null>(null);
  const [waitingFor, setWaitingFor] = useState<string | null>(null);
  const files = state.files.filter((f) => f.projectId === picked);
  const { screens, ready } = useScreenImages(files);
  const notesInput = useRef<HTMLInputElement>(null);

  const find = async (projectId: string) => {
    setNote(null);
    setFinding({ chars: 0 });
    const ctx = await buildContext(state, { projectId, budget: 22_000 });
    if (ctx.empty) {
      setFinding(null);
      setNote("This project has no files to read yet | Add your Figma file or notes first");
      return;
    }
    const projectFiles = state.files.filter((f) => f.projectId === projectId);
    const r = await draftRecover({ context: ctx.text, screens: screens.map((s) => s.name), files: projectFiles.map((f) => f.name) }, (chars) => setFinding({ chars }));
    setFinding(null);
    if (!r.ok) {
      setNote(r.message);
      return;
    }
    const d = r.data;
    // first guesses the student can change: strong evidence kept, the trade-offs as found, the numbers as found
    const answers: Record<number, RecoverAnswer> = {
      4: { text: "", picks: d.q4.evidence.filter((e) => e.strong).map((e) => e.name) },
      5: { text: "", picks: [...d.q5.gained.map((g) => `+${g}`), ...d.q5.gaveUp.map((g) => `-${g}`)] },
      6: { text: "", picks: [], metrics: d.q6.metrics },
    };
    dispatch({ type: "recover/set", session: { projectId, draft: d, answers, startedAt: new Date().toISOString() } });
    navigate("/recover/q/1");
  };

  /* a new project starts finding once its files are read */
  const pending = files.some((f) => f.text === "pending");
  useEffect(() => {
    if (waitingFor && picked === waitingFor && ready && !pending) {
      setWaitingFor(null);
      void find(waitingFor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingFor, picked, ready, pending]);

  const create = async () => {
    setNote(null);
    if (!name.trim()) return setNote("Give the project a name");
    const found = findLinks(link).find((l) => l.kind === "figma");
    if (!found && !notes.length) return setNote("Paste a Figma link or add your notes so there is something to compare");
    setFinding({ chars: 0 });
    let figmaFile: File | null = null;
    if (found) {
      const r = await readLink(found);
      if (!r.ok) {
        setFinding(null);
        return setNote(r.message);
      }
      figmaFile = new File([r.text], `${r.name.replace(/[:/\\]/g, " -")}.txt`, { type: "text/plain" });
    }
    const project = actions.createProject({ title: name, kind: "Solo" });
    if (figmaFile) await actions.addFiles(project.id, [figmaFile], "figma", "design");
    if (notes.length) await actions.addFiles(project.id, notes, "upload", "research");
    setPicked(project.id);
    setWaitingFor(project.id);
  };

  const steps = [
    { label: "Reading your files", done: (finding?.chars ?? 0) > 0 },
    { label: `Looking at ${screens.length} ${screens.length === 1 ? "screen" : "screens"}`, done: (finding?.chars ?? 0) > 200 },
    { label: "Finding the change worth explaining", done: (finding?.chars ?? 0) > 600 },
    { label: "Filling in your 6 questions", done: false },
  ];
  const shown = steps.slice(0, Math.max(1, steps.findIndex((s) => !s.done) + 1));

  return (
    <RecoverPage title="Recover why I made a decision" subtitle="Pick where this decision lives | We’ll compare its versions and find what changed">
      {finding ? (
        <ReadingCard title="Finding changes" subtitle="Comparing your screens and notes | Usually under a minute" steps={shown.map((s, i) => ({ label: s.label, state: i < shown.length - 1 ? "Done" : "Working" }))} />
      ) : (
        <>
          <div className="flex flex-col items-start gap-2">
            <Tag>Before you start</Tag>
            <h2 className="text-h3 text-grey-000">Which project is this decision from?</h2>
            <p className="text-body-l text-grey-400">Use a project you already have, or start a new one from a Figma link</p>
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-label-s text-grey-400">How it works</span>
            <div className="grid grid-cols-3 gap-3">
              {[
                ["Step 1", "Pick a project", "We compare its Figma screens and your notes and find the design change worth explaining"],
                ["Step 2", "Answer 6 quick questions", "Each one comes filled in from your files | Confirm it, fix it or type your own answer"],
                ["Step 3", "Get your rationale", "We write it up for you | Rewrite any part, then save it to your Decision Log"],
              ].map(([step, title, body]) => (
                <div key={step} className="flex flex-col gap-1.5 rounded-card border border-grey-800 p-4">
                  <span className="text-label-xs text-grey-400">{step}</span>
                  <span className="text-h5 text-grey-000">{title}</span>
                  <span className="text-body-s text-grey-300">{body}</span>
                </div>
              ))}
            </div>
          </div>
          <SegmentedControl options={MODES} value={mode} onChange={setMode} label="Which project" />

          {mode === "Existing project" ? (
            <>
              {projects.length === 0 ? (
                <p className="text-body-m text-grey-400">No projects yet | Start a new one from a Figma link</p>
              ) : (
                <div role="radiogroup" aria-label="Your projects" className="flex flex-col gap-2">
                  {projects.map((p) => {
                    const fs = state.files.filter((f) => f.projectId === p.id);
                    const kinds = [fs.some((f) => f.source === "figma") && "Figma", fs.some((f) => f.source === "upload") && "Uploads"].filter(Boolean).join(" and ") || "No files";
                    return (
                      <DestinationOption
                        key={p.id}
                        title={p.title}
                        detail={`${kinds} | ${fs.length} ${fs.length === 1 ? "file" : "files"} | Last edited ${short(p.updatedAt)}`}
                        selected={picked === p.id}
                        onSelect={() => setPicked(p.id)}
                        className="w-full"
                      />
                    );
                  })}
                </div>
              )}
              <div className="flex justify-end">
                <Button variant="primary" disabled={!picked || !ready} onClick={() => picked && void find(picked)}>
                  Find changes
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4">
              <TextField label="Project name" icon={false} placeholder="Commute app v2" value={name} onChange={(e) => setName(e.target.value)} containerClassName="w-full!" />
              <TextField label="Figma link" placeholder="Paste a link to your Figma file" value={link} onChange={(e) => setLink(e.target.value)} containerClassName="w-full!" />
              <div className="flex flex-col gap-2">
                <span className="text-label-xs text-grey-400">Research notes | Optional</span>
                <div className="flex items-center gap-3">
                  <Button variant="neutral" onClick={() => notesInput.current?.click()}>
                    Add notes
                  </Button>
                  <span className="truncate text-label-s text-grey-300">{notes.length ? notes.map((f) => f.name).join(" | ") : "PDF, Word or text | Interviews, test results, crit notes"}</span>
                  <input ref={notesInput} type="file" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg" onChange={(e) => setNotes([...(e.target.files ?? [])])} />
                </div>
              </div>
              <div className="flex justify-end">
                <Button variant="primary" onClick={() => void create()}>
                  Create project and find changes
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {note && (
        <p role="alert" className="text-label-s text-yellow-400">
          {note}
        </p>
      )}
    </RecoverPage>
  );
}
