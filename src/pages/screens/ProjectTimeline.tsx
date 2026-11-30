import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GapBanner } from "../../components/content/Cards";
import { StageColumn, type BoardFile } from "../../components/content/Files";
import { projectPath } from "../../app/paths";
import { TIMELINE_COLUMNS } from "../../data/integrations";
import { getFileBlob } from "../../services/fileStore";
import { useProject, useProjectDecisions, useProjectFiles, useStore } from "../../store/AppStore";
import type { ProjectFile, TimelineColumnId } from "../../data/types";
import { columnFor } from "./projectSetup";

/*
  Project timeline (610:6684) | Project Shell, Timeline highlighted
  "Project timeline" H2 grey-200, "We sorted <n> files into stages | Drag anything we got wrong" Body L grey-400
  Gap Banner (yellow border) with Fix gaps (Accent) to Decisions, only when something is missing
  4 Stage Columns, equal width, 20 gap, full height: Research | Ideas | Design | Final, each with its Count and File Cards
  Drag a card to another column: the Drop here slot shows in every column while dragging, the move is saved and the counts follow
  Every card, count and gap comes from this project's own files and decisions
*/

export default function ProjectTimeline() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const decisions = useProjectDecisions(id);
  const { dispatch } = useStore();
  const [dragging, setDragging] = useState<string | null>(null);
  const thumbs = useThumbnails(files);

  const columnOf = (f: ProjectFile): TimelineColumnId => f.column ?? columnFor(f.name, f.source === "figma" ? "figma" : "upload", f.mime);

  const byColumn = useMemo(() => {
    const out: Record<TimelineColumnId, BoardFile[]> = { research: [], ideas: [], design: [], final: [] };
    for (const f of files) out[columnOf(f)].push({ id: f.id, name: f.name.replace(/\.txt$/i, "").replace(/^Figma - /, "Figma: "), meta: f.meta ?? "", thumbSrc: thumbs[f.id] });
    return out;
  }, [files, thumbs]);

  /* gaps from what is really there | nothing invented */
  const gaps = useMemo(() => {
    const out: string[] = [];
    const missing = decisions.filter((d) => !d.reason.trim()).length;
    if (missing) out.push(`${missing} ${missing === 1 ? "decision has" : "decisions have"} no reason yet`);
    if (!decisions.length && files.length) out.push("No design decisions recorded yet");
    for (const c of TIMELINE_COLUMNS) if (!byColumn[c.id].length && files.length) out.push(`Nothing in ${c.title} yet`);
    const unread = files.filter((f) => f.text === "failed").length;
    if (unread) out.push(`${unread} ${unread === 1 ? "file" : "files"} could not be read | Upload a PDF instead`);
    return out;
  }, [decisions, files, byColumn]);

  if (!project) return null;

  const move = (fileId: string, to: string) => {
    const f = files.find((x) => x.id === fileId);
    if (f && columnOf(f) !== to) dispatch({ type: "file/update", id: fileId, patch: { column: to as TimelineColumnId } });
    setDragging(null);
  };

  return (
    <div className="-mt-3 flex min-h-[calc(100vh-88px)] flex-col gap-[22px]">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h2 text-grey-200">Project timeline</h1>
        <p className="text-body-l text-grey-400">
          {files.length
            ? `We sorted ${files.length} ${files.length === 1 ? "file" : "files"} into stages | Drag anything we got wrong`
            : "No files yet | Add your research, sketches and Figma files to start"}
        </p>
      </div>

      {gaps.length > 0 && (
        <GapBanner
          title={`${gaps.length} ${gaps.length === 1 ? "gap" : "gaps"} found`}
          gaps={gaps}
          onAction={() => navigate(projectPath(id, "decisions"))}
        />
      )}

      <div className="grid min-h-0 flex-1 grid-cols-4 gap-5">
        {TIMELINE_COLUMNS.map((c) => (
          <StageColumn
            key={c.id}
            id={c.id}
            title={c.title}
            files={byColumn[c.id]}
            draggingId={dragging}
            onDragStartFile={setDragging}
            onDragEndFile={() => setDragging(null)}
            onMove={move}
            showDrop={dragging !== null}
            emptyLabel="Drag files here"
            className="w-auto! min-w-0"
          />
        ))}
      </div>
    </div>
  );
}

/** image files show themselves as their thumbnail | object URLs are revoked when the files change */
function useThumbnails(files: ProjectFile[]) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const imageIds = files
    .filter((f) => f.mime.startsWith("image/"))
    .map((f) => f.id)
    .join(",");
  useEffect(() => {
    const ids = imageIds ? imageIds.split(",") : [];
    const made: string[] = [];
    let live = true;
    void Promise.all(
      ids.map(async (id) => {
        const blob = await getFileBlob(id).catch(() => null);
        if (!blob) return null;
        const url = URL.createObjectURL(blob);
        made.push(url);
        return [id, url] as const;
      }),
    ).then((pairs) => {
      if (live) setThumbs(Object.fromEntries(pairs.filter((p) => p !== null)));
    });
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [imageIds]);
  return thumbs;
}
