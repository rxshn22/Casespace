import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { RotateCcw, Sparkles } from "lucide-react";
import { EditorShell, type CaseStudyLength } from "../../components/layout";
import { OUTLINE_SECTIONS } from "../../components/layout/Sidebars";
import { SourceCard } from "../../components/content/Review";
import { ReadingCard } from "../../components/content/Review";
import { Button, Modal, TextField } from "../../components/ui";
import { cn } from "../../lib/cn";
import { projectPath } from "../../app/paths";
import type { CaseStudySection, CaseStudyVersion } from "../../data/types";
import { useProject, useProjectDecisions, useProjectFiles, useStore } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { INSTRUCTIONS, rewriteSection, rewriteSentence, writeCaptions, writeCaseStudy } from "../../services/caseStudy";
import { CaseStudyArticle, PublishModal, sectionAnchor } from "./caseStudyParts";
import { useFileUrl, useScreenImages } from "./useScreenImages";

/*
  /#/projects/:id/case-study | Editor Shell (Editor 763:7936, Editor – Publish 1429:21058)
  Outline on the left scrolls to its section and flashes it | the outline follows the scroll
  The writer makes the Short or Long version from the student's files, decisions and role the first time it opens
  Click a sentence: it takes the Highlight Sentence look and its sources show in the right rail
  Writer chips and Ask the writer work on the selected sentence, or the whole section when none is selected
  Short | Long switches version (kept in ?length so Preview and Back to editing keep it)
  Publish opens the Publish case study modal | Next, choose site theme goes to /publish
*/

type Gen = { status: "writing"; started: number } | { status: "error"; message: string };
type Busy = { label: string; ids: string[] } | null;

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function WriterChip({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-control bg-grey-800 px-2 py-1.5 text-label-s text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-700 hover:text-grey-000 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export default function CaseStudyEditor() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const decisions = useProjectDecisions(id);
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const length: CaseStudyLength = params.get("length") === "long" ? "Long" : "Short";
  const version = state.caseStudies[id]?.[length];

  const { screens, ready } = useScreenImages(files);
  const coverSrc = useFileUrl(project?.coverFileId);

  const [active, setActive] = useState<string>("Overview");
  const [flash, setFlash] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ id: string; section: string } | null>(null);
  const [gen, setGen] = useState<Partial<Record<CaseStudyLength, Gen>>>({});
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState<Busy>(null);
  const [writerNote, setWriterNote] = useState<string | null>(null);
  const [ask, setAsk] = useState("");
  const [publishOpen, setPublishOpen] = useState(params.get("publish") === "1");
  const [adding, setAdding] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const jumping = useRef(0);
  const writing = useRef<AbortController | null>(null);

  // a Community template sets the sections and what each should cover | the Figma outline otherwise
  const baseSections = project?.template?.sections.map((s) => s.name) ?? [...OUTLINE_SECTIONS];
  const sections = useMemo(() => version?.sections.map((s) => s.name) ?? baseSections, [version, baseSections.join("|")]);

  const context = async () => (await buildContext(state, { projectId: id, budget: 22_000 })).text;

  /* ---------- the writer makes this version the first time it opens ---------- */
  const write = async () => {
    if (!project) return;
    writing.current?.abort();
    const controller = new AbortController();
    writing.current = controller;
    const forLength = length;
    setGen((g) => ({ ...g, [forLength]: { status: "writing", started: Date.now() } }));
    setProgress(0);
    setSelected(null);
    const ctx = await buildContext(state, { projectId: id, budget: 22_000 });
    if (ctx.empty && !decisions.length) {
      setGen((g) => ({ ...g, [forLength]: { status: "error", message: "Nothing to write from yet | Add your files or recover your decisions first" } }));
      return;
    }
    const r = await writeCaseStudy(
      {
        sections: version?.sections.map((s) => s.name) ?? baseSections,
        length: forLength,
        context: ctx.text,
        decisions,
        screens: screens.map((s) => s.name),
        guide: Object.fromEntries((project.template?.sections ?? []).map((s) => [s.name, s.prompt])),
      },
      setProgress,
      controller.signal,
    );
    if (controller.signal.aborted) return;
    if (!r.ok) {
      setGen((g) => ({ ...g, [forLength]: { status: "error", message: r.message } }));
      return;
    }
    dispatch({ type: "caseStudy/set", projectId: id, length: forLength, version: r.data });
    if (project.stages.find((s) => s.label === "Write")?.state !== "Done")
      dispatch({ type: "project/update", id, patch: { stages: project.stages.map((s) => (s.label === "Write" ? { ...s, state: "Current" } : s)) } });
    setGen((g) => ({ ...g, [forLength]: undefined }));
  };

  useEffect(() => {
    if (!project || version || gen[length] || !ready) return;
    void write();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, length, Boolean(version), ready]);

  useEffect(() => () => writing.current?.abort(), []);

  /* ---------- outline follows the scroll ---------- */
  useEffect(() => {
    const scroller = rootRef.current?.parentElement;
    if (!scroller) return;
    const onScroll = () => {
      if (Date.now() < jumping.current) return;
      const top = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3;
      let current: string | null = null;
      for (const el of scroller.querySelectorAll<HTMLElement>("[data-section]")) if (el.getBoundingClientRect().top <= top) current = el.dataset.section ?? null;
      setActive(current ?? sections[0]);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [sections, version]);

  const jumpTo = (name: string) => {
    setActive(name);
    const el = document.getElementById(sectionAnchor(name));
    if (!el) return;
    jumping.current = Date.now() + 800;
    el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    setFlash(name);
    window.setTimeout(() => setFlash((f) => (f === name ? null : f)), 1400);
  };

  const setLength = (next: CaseStudyLength) => {
    setSelected(null);
    setWriterNote(null);
    const p = new URLSearchParams(params);
    if (next === "Long") p.set("length", "long");
    else p.delete("length");
    setParams(p, { replace: true });
  };

  if (!project) return null;

  /* ---------- editing ---------- */
  const save = (fn: (v: CaseStudyVersion) => CaseStudyVersion) => {
    const now = state.caseStudies[id]?.[length];
    if (now) dispatch({ type: "caseStudy/set", projectId: id, length, version: fn(now) });
  };
  const patchSection = (name: string, fn: (s: CaseStudySection) => CaseStudySection) =>
    save((v) => ({ ...v, sections: v.sections.map((s) => (s.name === name ? fn(s) : s)) }));

  const targetSection = version?.sections.find((s) => s.name === (selected?.section ?? active)) ?? version?.sections[0];
  const selectedSentence = selected ? version?.sections.find((s) => s.name === selected.section)?.sentences.find((x) => x.id === selected.id) : undefined;

  const run = async (label: string, instruction: string) => {
    if (!version || !targetSection || busy) return;
    setWriterNote(null);
    const ctx = await context();
    if (selectedSentence && selected) {
      setBusy({ label, ids: [selectedSentence.id] });
      const r = await rewriteSentence({ section: selected.section, sentence: selectedSentence, instruction }, ctx, decisions);
      setBusy(null);
      if (!r.ok) return setWriterNote(r.message);
      if (label === "Add evidence" && r.data.sources.length === selectedSentence.sources.length) setWriterNote("Nothing in your files backs this sentence yet | Upload the notes or results it comes from");
      patchSection(selected.section, (s) => ({ ...s, sentences: s.sentences.map((x) => (x.id === r.data.id ? r.data : x)) }));
      return;
    }
    setBusy({ label, ids: targetSection.sentences.map((x) => x.id) });
    const r = await rewriteSection({ section: targetSection, instruction, length }, ctx, decisions);
    setBusy(null);
    if (!r.ok) return setWriterNote(r.message);
    patchSection(targetSection.name, (s) => ({ ...s, sentences: r.data }));
  };

  const captions = async () => {
    if (!version || !targetSection || busy) return;
    setWriterNote(null);
    const used = new Set(version.sections.flatMap((s) => s.visuals.map((v) => v.name.toLowerCase())));
    // a section without visuals takes up to 2 screens no other section uses
    const list = targetSection.visuals.length ? targetSection.visuals.map((v) => v.name) : screens.filter((s) => !used.has(s.name.toLowerCase())).slice(0, 2).map((s) => s.name);
    if (!list.length) return setWriterNote("No screens to caption | Add your Figma file or upload screen images to the project");
    setBusy({ label: "Write captions", ids: [] });
    const r = await writeCaptions({ section: targetSection.name, screens: list.map((name) => ({ name, image: screens.find((s) => s.name === name)?.src })) }, await context());
    setBusy(null);
    if (!r.ok) return setWriterNote(r.message);
    patchSection(targetSection.name, (s) => ({ ...s, visuals: list.map((name) => ({ name, caption: r.data[name] ?? s.visuals.find((v) => v.name === name)?.caption })) }));
  };

  const submitAsk = (e: FormEvent) => {
    e.preventDefault();
    const text = ask.trim();
    if (!text) return;
    setAsk("");
    void run("Ask", text);
  };

  const addSection = (name: string) => {
    const clean = name.trim().replace(/\.$/, "");
    if (!clean || !version || version.sections.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return;
    save((v) => ({ ...v, sections: [...v.sections, { name: clean, sentences: [], visuals: [] }] }));
    setAdding(null);
    window.setTimeout(() => jumpTo(clean), 50);
  };

  const g = gen[length];
  const target = selectedSentence ? "the selected sentence" : targetSection ? `the ${targetSection.name} section` : "";

  const rail = version ? (
    <>
      <div className="flex flex-col gap-2.5">
        <span className="text-label-m text-grey-200">Source for selected sentence</span>
        {!selectedSentence && <p className="text-body-s text-grey-400">Click a sentence to see the file or decision it came from</p>}
        {selectedSentence && selectedSentence.sources.length === 0 && (
          <p className="text-body-s text-grey-400">No source for this sentence yet | Add evidence links it to your files</p>
        )}
        {selectedSentence?.sources.map((s) => <SourceCard key={s.label + s.excerpt} source={s.label} excerpt={s.excerpt} className="w-full" />)}
      </div>
      <div className="mt-auto flex flex-col gap-3 pt-6">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-label-l text-grey-200">Writer</span>
          <span className="truncate text-label-xs text-grey-400">{selectedSentence ? "On the selected sentence" : targetSection ? `On ${targetSection.name}` : ""}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <WriterChip disabled={!!busy} onClick={() => void run("Shorten", INSTRUCTIONS.Shorten)}>
            Shorten
          </WriterChip>
          <WriterChip disabled={!!busy} onClick={() => void run("Add evidence", INSTRUCTIONS["Add evidence"])}>
            Add evidence
          </WriterChip>
          <WriterChip disabled={!!busy} onClick={() => void captions()}>
            Write captions
          </WriterChip>
        </div>
        <form onSubmit={submitAsk}>
          <TextField
            aria-label="Ask the writer"
            icon={<Sparkles size={16} />}
            placeholder="Ask the writer | for example focus on my role"
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            disabled={!!busy}
            containerClassName="w-full!"
          />
        </form>
        <p aria-live="polite" className={cn("text-label-s", writerNote ? "text-red-300" : "text-grey-400")}>
          {busy ? `Writing | ${busy.label === "Ask" ? "your request" : busy.label} on ${target}` : (writerNote ?? "Writes only from your files and your answers")}
        </p>
      </div>
    </>
  ) : undefined;

  return (
    <div className="h-screen w-full">
      <EditorShell
        projectName={project.title}
        sections={sections}
        activeSection={active}
        onSelectSection={jumpTo}
        onAddSection={version ? () => setAdding("") : undefined}
        onBack={() => navigate(projectPath(id, "timeline"))}
        length={length}
        onLengthChange={setLength}
        onPreview={() => navigate(`${projectPath(id, "preview")}${length === "Long" ? "?length=long" : ""}`)}
        onPublish={() => setPublishOpen(true)}
        rail={rail}
      >
        <div ref={rootRef} className="min-h-full w-full rounded-card border border-grey-800 bg-grey-950 px-12 py-10">
          <div className="mx-auto w-full max-w-[772px]">
          {g?.status === "writing" && (
            <ReadingCard
              title={`Writing the ${length.toLowerCase()} version`}
              subtitle="From your files, decisions and role | Usually under a minute"
              steps={sections.slice(0, Math.max(1, Math.min(progress, sections.length))).map((s, i, all) => ({ label: s, state: i < all.length - 1 ? "Done" : "Working" }))}
              className="mx-auto"
            />
          )}
          {g?.status === "error" && (
            <div role="alert" className="mx-auto flex max-w-[440px] flex-col items-start gap-3">
              <h2 className="text-h4 text-grey-200">The writer could not finish</h2>
              <p className="text-body-m text-grey-300">{g.message}</p>
              <div className="flex gap-2 pt-1">
                <Button variant="primary" onClick={() => void write()}>
                  Try again
                </Button>
                <Button variant="neutral" onClick={() => navigate(projectPath(id, "decisions"))}>
                  Recover decisions
                </Button>
              </div>
            </div>
          )}
          {!g && version && (
            <>
              <div className="-mt-4 mb-2 flex justify-end">
                <Button variant="text" icon={<RotateCcw />} onClick={() => void write()} disabled={!!busy}>
                  Write this version again
                </Button>
              </div>
              <CaseStudyArticle
                version={version}
                screens={screens}
                coverSrc={coverSrc}
                layout={project.layout}
                mode="edit"
                selectedId={selected?.id}
                busyIds={busy?.ids}
                flashSection={flash}
                onSelect={(sid, section) => {
                  setWriterNote(null);
                  setSelected((cur) => (cur?.id === sid ? null : { id: sid, section }));
                  setActive(section);
                }}
              />
            </>
          )}
          </div>
        </div>
      </EditorShell>

      {version && <PublishModal open={publishOpen} onClose={() => setPublishOpen(false)} project={project} title={version.title} decisions={decisions} />}

      <Modal
        open={adding !== null}
        onClose={() => setAdding(null)}
        title="Add section"
        subtitle="It goes at the end of the outline"
        actions={
          <>
            <Button variant="neutral" onClick={() => setAdding(null)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={!adding?.trim()} onClick={() => addSection(adding ?? "")}>
              Add section
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addSection(adding ?? "");
          }}
        >
          <TextField label="Section name" icon={false} placeholder="For example Usability testing" value={adding ?? ""} onChange={(e) => setAdding(e.target.value)} autoFocus containerClassName="w-full!" />
        </form>
      </Modal>
    </div>
  );
}
