import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cloud, Image as ImageIcon, Link2, StickyNote } from "lucide-react";
import { Dropzone, FileRow, SortingCard } from "../../components/content/Files";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Fields";
import { SegmentedControl } from "../../components/ui/Segments";
import { FigmaLogo } from "../../components/icons/BrandIcons";
import { projectPath } from "../../app/paths";
import { findLinks, readLink } from "../../services/linkReader";
import { newId, useStore, useStoreActions } from "../../store/AppStore";
import type { StepItemState } from "../../components/ui/Progress";
import type { TimelineColumnId } from "../../data/types";

/*
  New project (610:6680) and New project – Sorting (610:6682) | App Shell, Projects highlighted
  Content: pt 28, px 48, 22 gap | "Projects / New project" Label S grey-400 | "Bring your project together" H2 grey-200,
  "Add everything you have | We'll sort it into stages for you" Body L grey-400
  Details row (14 gap, bottom aligned): Project name (fills), Semester (200), Type: Solo | Team project segment
  Dropzone with Browse files (Accent) | link row: Paste a Figma file link, Connect (Neutral), Google Drive (Neutral)
  Files list: grey-950, grey-700 border, radius 12, p 4, File Rows (uploads show a short upload bar first, asked for)
  Footer: Sort my project (Primary) right
  Sorting: the Sorting Card centered in the panel, its steps tick one by one over 2.5 s, then the project timeline | Cancel closes it
  Everything here is the user's: the project is created from what they typed and added, only when sorting finishes
*/

type Item = {
  id: string;
  name: string;
  kind: "upload" | "figma";
  meta: string;
  progress: number;
  file?: File;
  /** Figma: the text read from the file, saved with the project */
  text?: string;
  frames?: number;
  error?: string;
};

const TYPES = ["Solo", "Team project"] as const;
type Kind = (typeof TYPES)[number];
const SORT_MS = 2500;

/** a first guess at the timeline column from the file's name and type | the timeline lets the user move it */
function columnFor(name: string, kind: Item["kind"], mime = ""): TimelineColumnId {
  const n = name.toLowerCase();
  if (/research|interview|transcript|survey|notes|persona|usability|test(ing)?\b|findings|competitive/.test(n)) return "research";
  if (/sketch|idea|brainstorm|mood ?board|concept|whiteboard|storyboard|crazy/.test(n)) return "ideas";
  if (/final|report|case ?study|presentation|deck|handoff|portfolio/.test(n)) return "final";
  if (kind === "figma" || mime.startsWith("image/") || /wireframe|mockup|prototype|screen|ui\b/.test(n)) return "design";
  return "research";
}

const sizeLabel = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);
const typeLabel = (f: File) => {
  const ext = f.name.split(".").pop()?.toUpperCase();
  return ext && ext.length <= 5 ? ext : "File";
};

export default function NewProject() {
  const navigate = useNavigate();
  const { dispatch } = useStore();
  const actions = useStoreActions();
  const [name, setName] = useState("");
  const [term, setTerm] = useState("");
  const [kind, setKind] = useState<Kind>("Solo");
  const [items, setItems] = useState<Item[]>([]);
  const [link, setLink] = useState("");
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [sorting, setSorting] = useState<{ step: number; progress: number } | null>(null);
  const [tried, setTried] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), []);

  const patch = (id: string, p: Partial<Item>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...p } : i)));

  /* uploads show a short upload bar (asked for), the files themselves are saved when the project is created */
  const addFiles = (files: File[]) => {
    const added = files.map((file) => ({ id: newId("u"), name: file.name, kind: "upload" as const, meta: `${typeLabel(file)} | ${sizeLabel(file.size)}`, progress: 0, file }));
    setItems((all) => [...all, ...added]);
    added.forEach((item) => {
      const ms = Math.min(1800, 500 + item.file.size / 20_000);
      const start = performance.now();
      const t = window.setInterval(() => {
        const p = Math.min(100, ((performance.now() - start) / ms) * 100);
        patch(item.id, { progress: p });
        if (p >= 100) window.clearInterval(t);
      }, 80);
      timers.current.push(t);
    });
  };

  const connectFigma = async () => {
    const found = findLinks(link).find((l) => l.kind === "figma");
    if (!found) {
      setLinkNote("Paste a link to a Figma file, it starts with figma.com/design");
      return;
    }
    setLinkNote(null);
    setConnecting(true);
    const id = newId("u");
    setItems((all) => [...all, { id, name: "Figma file", kind: "figma", meta: "Reading", progress: 30 }]);
    const r = await readLink(found);
    setConnecting(false);
    if (r.ok) {
      patch(id, { name: `Figma: ${r.name}`, meta: r.frames?.length ? `${r.frames.length} frames` : `${r.pages ?? 0} pages`, progress: 100, text: r.text, frames: r.frames?.length });
      setLink("");
    } else {
      setItems((all) => all.filter((i) => i.id !== id));
      setLinkNote(r.message);
    }
  };

  const ready = items.length > 0 && items.every((i) => i.progress >= 100);
  const canSort = name.trim().length > 0 && ready;

  /* the steps describe what really happens to what the user added */
  const uploads = items.filter((i) => i.kind === "upload");
  const figma = items.filter((i) => i.kind === "figma");
  const docs = uploads.filter((i) => /\.(pdf|docx|txt|md)$/i.test(i.name));
  const biggestDoc = [...docs].sort((a, b) => (b.file?.size ?? 0) - (a.file?.size ?? 0))[0];
  const frames = figma.reduce((n, i) => n + (i.frames ?? 0), 0);
  const steps = [
    biggestDoc ? `Read ${biggestDoc.name}${docs.length > 1 ? ` and ${docs.length - 1} more` : ""}` : `Saved ${uploads.length} ${uploads.length === 1 ? "file" : "files"}`,
    figma.length ? `Read ${figma.map((f) => f.name).join(", ")}` : `Matched files to research, ideas, design and final`,
    frames ? `Grouping ${frames} Figma frames into stages` : "Grouping your files into stages",
    "Looking for gaps",
  ];

  const sort = () => {
    setTried(true);
    if (!canSort) return;
    const start = performance.now();
    setSorting({ step: 0, progress: 0 });
    const t = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const progress = Math.min(100, (elapsed / SORT_MS) * 100);
      setSorting({ step: Math.min(steps.length, Math.floor((elapsed / SORT_MS) * steps.length)), progress });
      if (elapsed >= SORT_MS) {
        window.clearInterval(t);
        void finish();
      }
    }, 100);
    timers.current.push(t);
  };

  const cancel = () => {
    timers.current.forEach((t) => window.clearInterval(t));
    timers.current = [];
    setSorting(null);
  };

  async function finish() {
    const project = actions.createProject({ title: name, kind: kind === "Team project" ? "Team" : "Solo", term });
    const byColumn = new Map<TimelineColumnId, File[]>();
    for (const i of uploads) {
      const col = columnFor(i.name, "upload", i.file!.type);
      byColumn.set(col, [...(byColumn.get(col) ?? []), i.file!]);
    }
    for (const [col, files] of byColumn) await actions.addFiles(project.id, files, "upload", col);
    for (const f of figma) {
      await actions.addFiles(project.id, [new File([f.text ?? ""], `${f.name.replace(/[:/\\]/g, " -")}.txt`, { type: "text/plain" })], "figma", "design");
    }
    // the files are in, sorting moves the project on to its decisions
    dispatch({
      type: "project/update",
      id: project.id,
      patch: { stages: project.stages.map((s) => ({ ...s, state: s.label === "Import" ? "Done" : s.label === "Decisions" ? "Current" : s.state })) },
    });
    navigate(projectPath(project.id, "timeline"));
  }

  if (sorting) {
    return (
      <div className="flex min-h-[calc(100vh-88px)] items-center justify-center">
        <SortingCard
          subtitle={`${items.length} ${items.length === 1 ? "file" : "files"}, this takes a few seconds`}
          progress={sorting.progress}
          steps={steps.map((label, i) => ({ label, state: (i < sorting.step ? "Done" : "Working") as StepItemState }))}
          onCancel={cancel}
        />
      </div>
    );
  }

  return (
    <div className="-mt-3 flex flex-col gap-[22px] px-2 pb-2">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-s text-grey-400">
        <button type="button" onClick={() => navigate("/projects")} className="cursor-pointer transition-colors duration-hover ease-out hover:text-grey-100">
          Projects
        </button>
        <span>/</span>
        <span>New project</span>
      </nav>

      <div className="flex flex-col gap-1.5">
        <h1 className="text-h2 text-grey-200">Bring your project together</h1>
        <p className="text-body-l text-grey-400">Add everything you have | We’ll sort it into stages for you</p>
      </div>

      <div className="flex items-end gap-3.5">
        <TextField
          label="Project name"
          icon={false}
          placeholder="Name your project"
          value={name}
          onChange={(e) => setName(e.target.value)}
          containerClassName="min-w-0 flex-1"
          autoFocus
        />
        <TextField label="Semester" icon={false} placeholder="Fall 2025" value={term} onChange={(e) => setTerm(e.target.value)} containerClassName="w-[200px]" />
        <div className="flex flex-col gap-2">
          <span className="text-label-s text-grey-400">Type</span>
          <SegmentedControl label="Type" options={TYPES} value={kind} onChange={setKind} />
        </div>
      </div>

      <Dropzone onFiles={addFiles} accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" />

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <TextField
            aria-label="Figma file link"
            placeholder="Paste a Figma file link"
            icon={<Link2 size={16} />}
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setLinkNote(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && link.trim()) void connectFigma();
            }}
            containerClassName="min-w-0 flex-1"
          />
          <Button variant="neutral" onClick={() => void connectFigma()} disabled={!link.trim() || connecting}>
            {connecting ? "Connecting" : "Connect"}
          </Button>
          <Button variant="neutral" icon={<Cloud />} onClick={() => setLinkNote("Casespace does not open Google Drive | Download the file as a PDF and drop it above")}>
            Google Drive
          </Button>
        </div>
        {linkNote && <span className="text-label-s text-yellow-400">{linkNote}</span>}
      </div>

      {items.length > 0 && (
        <div className="flex w-full flex-col rounded-card border border-grey-700 bg-grey-950 p-1">
          {items.map((i) => (
            <FileRow
              key={i.id}
              name={i.name}
              meta={i.meta}
              progress={i.progress}
              icon={i.kind === "figma" ? <FigmaLogo /> : i.file?.type.startsWith("image/") ? <ImageIcon /> : <StickyNote />}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-4">
        {tried && !canSort && (
          <span className="text-label-s text-yellow-400">
            {!name.trim() ? "Give the project a name" : !items.length ? "Add at least one file or a Figma link" : "Wait for the uploads to finish"}
          </span>
        )}
        <Button variant="primary" onClick={sort}>
          Sort my project
        </Button>
      </div>
    </div>
  );
}
