import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ReadingCard } from "../../components/content/Review";
import { ArrowRight, Check, Folder, Plus, Upload } from "lucide-react";
import { Button, TextField } from "../../components/ui";
import { FigmaLogo } from "../../components/icons/BrandIcons";
import { cn } from "../../lib/cn";
import type { RecoverAnswer } from "../../data/types";
import { useStore, useStoreActions } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { findLinks, readLink } from "../../services/linkReader";
import { draftRecover } from "../../services/recoverFlow";
import { RecoverPage } from "./recoverParts";
import { useScreenImages } from "./useScreenImages";

/*
  /#/recover | App Shell, Home highlighted (Start existing 1721:30180, Start new 1721:30338)
  3 step tracker | project tiles with a New project tile | New opens name, Figma link and notes inline (no Drive)
  Footer: what will be compared + Find changes or Create and find changes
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

  const pickedProject = projects.find((p) => p.id === picked);
  const isNew = mode === "New project";
  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });

  return (
    /*
      spacing: 32 between blocks (24 under the tracker), card padding 28, 24 inside the card, 20 between fields
      redesigned flow (asked for): a small 3 step tracker (you are on 1) instead of the How it works cards |
      one card asks "Which project is this decision from?" with your projects as tiles and a "New project" tile last
      (no Existing | New toggle) | picking New opens its form inline (name, Figma link, notes) |
      a footer says what will be compared and holds the one action | the reading card replaces it all while it works
    */
    <RecoverPage title="Recover why you made a decision" subtitle="We compare your screens and notes, find the change worth explaining and ask you 6 quick questions">
      {finding ? (
        <ReadingCard title="Finding changes" subtitle="Comparing your screens and notes | Usually under a minute" steps={shown.map((s, i) => ({ label: s.label, state: i < shown.length - 1 ? "Done" : "Working" }))} />
      ) : (
        <>
          <ol {...rise(0)} aria-label="Steps" className={cn("-mt-2 grid grid-cols-3 gap-3", rise(0).className)}>
            {[
              ["Pick a project", "We find the change"],
              ["Answer 6 questions", "Pre-filled from your files"],
              ["Get your rationale", "Saved to your Decision Log"],
            ].map(([t, d], k) => (
              <li
                key={t}
                aria-current={k === 0 ? "step" : undefined}
                className={cn("flex items-center gap-3 rounded-field border px-4 py-3.5", k === 0 ? "border-primary-tint-40 bg-primary-tint-16" : "border-grey-800")}
              >
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-label-s", k === 0 ? "bg-primary-400 text-white" : "border border-grey-700 text-grey-400")}>{k + 1}</span>
                <span className="flex min-w-0 flex-col">
                  <span className={cn("truncate text-label-m", k === 0 ? "text-grey-000" : "text-grey-300")}>{t}</span>
                  <span className="truncate text-label-xs text-grey-500">{d}</span>
                </span>
              </li>
            ))}
          </ol>

          <section {...rise(1)} aria-labelledby="rc-project" className={cn("flex flex-col gap-6 rounded-panel border border-grey-800 bg-grey-950 p-7", rise(1).className)}>
            <div className="flex flex-col gap-1.5">
              <h2 id="rc-project" className="text-h4 text-grey-100">
                Which project is this decision from?
              </h2>
              <p className="text-body-m text-grey-400">Pick one of yours, or start a new one from your Figma file</p>
            </div>

            <div role="radiogroup" aria-label="Project" className="grid grid-cols-2 gap-3">
              {projects.map((p) => {
                const fs = state.files.filter((f) => f.projectId === p.id);
                const hasFigma = fs.some((f) => f.source === "figma");
                const on = !isNew && picked === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => (setMode("Existing project"), setPicked(p.id))}
                    className={cn(
                      "group flex items-center gap-3.5 rounded-card border p-4 text-left cursor-pointer transition-[border-color,background-color,transform] duration-state ease-out hover:-translate-y-0.5",
                      on ? "border-primary-400 bg-primary-tint-16" : "border-grey-800 hover:border-grey-700 hover:bg-grey-900",
                    )}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-grey-800 text-grey-200">
                      {hasFigma ? <FigmaLogo /> : <Folder size={18} strokeWidth={1.75} />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-label-l text-grey-000">{p.title}</span>
                      <span className="truncate text-label-s text-grey-400">
                        {fs.length} {fs.length === 1 ? "file" : "files"} | Edited {short(p.updatedAt)}
                      </span>
                    </span>
                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors", on ? "border-primary-400 bg-primary-400" : "border-grey-600")}>
                      {on && <Check size={12} strokeWidth={3} className="text-white" />}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                role="radio"
                aria-checked={isNew}
                onClick={() => setMode("New project")}
                className={cn(
                  "flex items-center gap-3.5 rounded-card border border-dashed p-4 text-left cursor-pointer transition-[border-color,background-color] duration-state ease-out",
                  isNew ? "border-grey-600 bg-grey-900" : "border-grey-700 hover:border-grey-600 hover:bg-grey-900",
                  projects.length % 2 === 0 && "col-span-2",
                )}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control border border-grey-700 bg-grey-800 text-grey-200">
                  <Plus size={18} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-label-l text-grey-000">New project</span>
                  <span className="text-label-s text-grey-400">From a Figma link and your notes</span>
                </span>
              </button>
            </div>

            {isNew && (
              <div className="flex flex-col gap-5 border-t border-grey-800 pt-6 animate-rise motion-reduce:animate-none">
                <div className="grid grid-cols-2 gap-5">
                  <TextField label="Project name" icon={false} placeholder="Commute app v2" value={name} onChange={(e) => setName(e.target.value)} containerClassName="w-full!" autoFocus />
                  <TextField label="Figma link" icon={<FigmaLogo />} placeholder="Paste a link to your Figma file" value={link} onChange={(e) => setLink(e.target.value)} containerClassName="w-full!" />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-label-s text-grey-400">Research notes | Optional</span>
                  <button
                    type="button"
                    onClick={() => notesInput.current?.click()}
                    className="flex items-center gap-3 rounded-field border border-dashed border-grey-700 px-4 py-3.5 text-left cursor-pointer transition-colors duration-hover hover:border-grey-600 hover:bg-grey-900"
                  >
                    <Upload size={16} className="shrink-0 text-grey-300" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-label-m text-grey-200">
                      {notes.length ? notes.map((f) => f.name).join(" | ") : "Add interviews, test results or crit notes"}
                    </span>
                    <span className="shrink-0 text-label-xs text-grey-500">PDF, Word or text</span>
                  </button>
                  <input ref={notesInput} type="file" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg" onChange={(e) => setNotes([...(e.target.files ?? [])])} />
                </div>
              </div>
            )}
          </section>

          <div {...rise(2)} className={cn("flex items-center justify-between gap-4", rise(2).className)}>
            <span className={cn("min-w-0 truncate text-label-s", note ? "text-yellow-400" : "text-grey-500")} role={note ? "alert" : undefined}>
              {note ??
                (isNew
                  ? "We’ll create the project, read your file and find the change"
                  : pickedProject
                    ? `We’ll compare ${files.length} ${files.length === 1 ? "file" : "files"} in ${pickedProject.title}`
                    : "Pick a project to compare")}
            </span>
            <Button
              variant="primary"
              disabled={!isNew && (!picked || !ready)}
              onClick={() => (isNew ? void create() : picked && void find(picked))}
              className="group shrink-0 transition-transform active:scale-[0.97]"
            >
              {isNew ? "Create and find changes" : "Find changes"}
              <ArrowRight size={16} aria-hidden className="transition-transform duration-state group-hover:translate-x-0.5" />
            </Button>
          </div>
        </>
      )}
      {finding && note && (
        <p role="alert" className="text-label-s text-yellow-400">
          {note}
        </p>
      )}
    </RecoverPage>
  );
}
