import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "../../lib/cn";
import { useNavigate, useSearchParams } from "react-router-dom";
import { findCommunity } from "../../data/community";
import { SortingCard } from "../../components/content/Files";
import { projectPath } from "../../app/paths";
import { newId, useStore, useStoreActions } from "../../store/AppStore";
import type { StepItemState } from "../../components/ui/Progress";
import type { TimelineColumnId } from "../../data/types";

/*
  Shared by New project and Start from Figma: the added items list with its short upload bar,
  and Sort my project (the Sorting Card ticks its steps over 2.5 s, then the project is created and its timeline opens)
  Nothing is created until sorting finishes, so Cancel leaves nothing behind
*/

export type SetupItem = {
  id: string;
  name: string;
  kind: "upload" | "figma";
  meta: string;
  progress: number;
  file?: File;
  /** Figma: the text of the frames kept, saved with the project */
  text?: string;
  frames?: number;
};

export const SORT_MS = 2500;
export const PROJECT_TYPES = ["Solo", "Team project"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

/** a first guess at the timeline column from the file's name and type | the timeline lets the user move it */
export function columnFor(name: string, kind: SetupItem["kind"], mime = ""): TimelineColumnId {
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

/** the added items, uploads get a short upload bar (asked for), the files are saved when the project is created */
export function useSetupItems() {
  const [items, setItems] = useState<SetupItem[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), []);

  const patch = (id: string, p: Partial<SetupItem>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...p } : i)));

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

  return { items, setItems, patch, addFiles };
}

/** the steps describe what really happens to what the user added */
function stepsFor(items: SetupItem[]) {
  const uploads = items.filter((i) => i.kind === "upload");
  const figma = items.filter((i) => i.kind === "figma");
  const docs = uploads.filter((i) => /\.(pdf|docx|txt|md)$/i.test(i.name));
  const biggestDoc = [...docs].sort((a, b) => (b.file?.size ?? 0) - (a.file?.size ?? 0))[0];
  const frames = figma.reduce((n, i) => n + (i.frames ?? 0), 0);
  return [
    biggestDoc
      ? `Read ${biggestDoc.name}${docs.length > 1 ? ` and ${docs.length - 1} more` : ""}`
      : uploads.length
        ? `Saved ${uploads.length} ${uploads.length === 1 ? "file" : "files"}`
        : `Read ${figma.map((f) => f.name).join(", ")}`,
    figma.length && uploads.length ? `Read ${figma.map((f) => f.name).join(", ")}` : "Matched files to research, ideas, design and final",
    frames ? `Grouping ${frames} Figma frames into stages` : "Grouping your files into stages",
    "Looking for gaps",
  ];
}

export function useSortProject() {
  const navigate = useNavigate();
  // Community → Use template → Start a new project lands here with ?template=<id>
  const template = findCommunity(useSearchParams()[0].get("template") ?? undefined);
  const { dispatch } = useStore();
  const actions = useStoreActions();
  const [sorting, setSorting] = useState<{ step: number; progress: number; steps: string[]; count: number } | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearInterval(timer.current)), []);

  const cancel = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setSorting(null);
  };

  const start = (input: { name: string; term: string; type: ProjectType; items: SetupItem[] }) => {
    const steps = stepsFor(input.items);
    const t0 = performance.now();
    setSorting({ step: 0, progress: 0, steps, count: input.items.length });
    timer.current = window.setInterval(() => {
      const elapsed = performance.now() - t0;
      setSorting({ step: Math.min(steps.length, Math.floor((elapsed / SORT_MS) * steps.length)), progress: Math.min(100, (elapsed / SORT_MS) * 100), steps, count: input.items.length });
      if (elapsed >= SORT_MS) {
        cancelTimer();
        void finish(input);
      }
    }, 100);
  };
  const cancelTimer = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
  };

  async function finish({ name, term, type, items }: { name: string; term: string; type: ProjectType; items: SetupItem[] }) {
    const project = actions.createProject({ title: name, kind: type === "Team project" ? "Team" : "Solo", term });
    const byColumn = new Map<TimelineColumnId, File[]>();
    for (const i of items.filter((x) => x.kind === "upload" && x.file)) {
      const col = columnFor(i.name, "upload", i.file!.type);
      byColumn.set(col, [...(byColumn.get(col) ?? []), i.file!]);
    }
    for (const [col, files] of byColumn) await actions.addFiles(project.id, files, "upload", col);
    for (const f of items.filter((x) => x.kind === "figma")) {
      await actions.addFiles(project.id, [new File([f.text ?? ""], `${f.name.replace(/[:/\\]/g, " -")}.txt`, { type: "text/plain" })], "figma", "design");
    }
    // the files are in, sorting moves the project on to its decisions
    dispatch({
      type: "project/update",
      id: project.id,
      patch: {
        stages: project.stages.map((s) => ({ ...s, state: s.label === "Import" ? "Done" : s.label === "Decisions" ? "Current" : s.state })),
        ...(template?.kind === "Template" ? { template: { id: template.id, name: template.name, sections: template.sections } } : {}),
        ...(template?.kind === "Layout" ? { layout: template.layout } : {}),
      },
    });
    navigate(projectPath(project.id, "timeline"));
  }

  const view = sorting ? (
    <div className="flex min-h-[calc(100vh-88px)] items-center justify-center">
      <SortingCard
        subtitle={`${sorting.count} ${sorting.count === 1 ? "item" : "items"}, this takes a few seconds`}
        progress={sorting.progress}
        steps={sorting.steps.map((label, i) => ({ label, state: (i < sorting.step ? "Done" : "Working") as StepItemState }))}
        onCancel={cancel}
      />
    </div>
  ) : null;

  return { sorting: Boolean(sorting), start, cancel, view };
}

/** the one line under Sort my project when something is missing */
export function missingFor(name: string, items: SetupItem[]) {
  if (!name.trim()) return "Give the project a name";
  if (!items.length) return "Add at least one file or Figma frame";
  if (items.some((i) => i.progress < 100)) return "Wait for the uploads to finish";
  return null;
}

/* a numbered section title: the number turns into a blue check once the section has what it needs */
export function StepTitle({ n, id, title, done, note }: { n: number; id: string; title: string; done: boolean; note?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full border text-label-s tabular-nums transition-colors duration-state",
            done ? "border-primary-400 bg-primary-400 text-white" : "border-grey-700 text-grey-300",
          )}
        >
          {done ? <Check size={14} strokeWidth={2.5} /> : n}
        </span>
        <h2 id={id} className="text-h5 text-grey-100">
          {title}
        </h2>
      </div>
      {note && <p className="pl-10 text-label-s text-grey-500">{note}</p>}
    </div>
  );
}
