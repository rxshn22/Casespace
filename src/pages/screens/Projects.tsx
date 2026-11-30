import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImportCard, ProjectCard } from "../../components/content/Cards";
import { Button } from "../../components/ui/Button";
import { OptionChip } from "../../components/ui/Chips";
import { SearchField } from "../../components/ui/Fields";
import { projectPath } from "../../app/paths";
import { getFileBlob } from "../../services/fileStore";
import { useStore } from "../../store/AppStore";
import type { Decision, Project, ProjectFile } from "../../data/types";

/*
  Projects (508:4358) | App Shell, Projects highlighted
  Content: pt 28, px 48, 26 gap | Search Field 320 | header: "Your projects" H2 grey-200, "Pick up where you left off" Body L grey-400,
  New project (Primary) right | filter Option Chips All | Team | Solo | In progress | Published (one at a time)
  Grid of 300 wide Project Cards, 20 gap, wrapping, ending with Import another project
  Every card comes from the user's own projects: tags are the kind and term, the status line is what the project needs next,
  the stages are the project's own, the cover is the cover file or the first image they uploaded
*/

const FILTERS = ["All", "Team", "Solo", "In progress", "Published"] as const;
type Filter = (typeof FILTERS)[number];

const matches = (p: Project, f: Filter) =>
  f === "All" || (f === "Team" && p.kind === "Team") || (f === "Solo" && p.kind === "Solo") || (f === "In progress" && !p.published) || (f === "Published" && p.published);

/** what the project needs next, from its own files, decisions and stages */
function statusFor(p: Project, files: ProjectFile[], decisions: Decision[]) {
  if (p.published) return undefined;
  if (!files.length) return "No files yet";
  const missing = decisions.filter((d) => !d.reason.trim()).length;
  if (missing) return `Needs reasons for ${missing} ${missing === 1 ? "screen" : "screens"}`;
  const next = p.stages.find((s) => s.state !== "Done");
  if (!next) return "Ready to publish";
  if (next.label === "Import") return `${files.length} ${files.length === 1 ? "file" : "files"} to sort`;
  if (next.label === "Decisions") return decisions.length ? "Decisions to review" : "No decisions recorded yet";
  if (next.label === "Write") return "Ready to write";
  if (next.label === "Publish") return "Ready to publish";
  return undefined;
}

export default function Projects() {
  const navigate = useNavigate();
  const { state } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.projects]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((p) => matches(p, filter) && (!q || p.title.toLowerCase().includes(q)));
  }, [state.projects, query, filter]);

  const filtered = query.trim() !== "" || filter !== "All";

  return (
    <div className="-mt-3 flex flex-col gap-[26px] px-2">
      <SearchField value={query} onChange={(e) => setQuery(e.target.value)} />

      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-h2 text-grey-200">Your projects</h1>
          <p className="text-body-l text-grey-400">Pick up where you left off</p>
        </div>
        <Button variant="primary" onClick={() => navigate("/projects/new")}>
          New project
        </Button>
      </div>

      <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <OptionChip key={f} label={f} selected={filter === f} onToggle={() => setFilter(f)} />
        ))}
      </div>

      {filtered && projects.length === 0 && (
        <p className="text-body-l text-grey-400">
          {state.projects.length === 0 ? "No projects yet" : `No projects match${query.trim() ? ` "${query.trim()}"` : ""}${filter !== "All" ? ` in ${filter}` : ""}`}
        </p>
      )}

      <div className="flex flex-wrap items-stretch gap-5">
        {projects.map((p) => (
          <ProjectTile key={p.id} project={p} onOpen={() => navigate(projectPath(p.id, "timeline"))} />
        ))}
        <ImportCard className="h-auto min-h-[308px]" onClick={() => navigate("/start-from-figma")} />
      </div>
    </div>
  );
}

function ProjectTile({ project: p, onOpen }: { project: Project; onOpen: () => void }) {
  const { state } = useStore();
  const files = useMemo(() => state.files.filter((f) => f.projectId === p.id), [state.files, p.id]);
  const decisions = useMemo(() => state.decisions.filter((d) => d.projectId === p.id), [state.decisions, p.id]);
  const coverId = p.coverFileId ?? files.find((f) => f.mime.startsWith("image/"))?.id;
  const cover = useFileUrl(coverId);
  return (
    <ProjectCard
      title={p.title}
      tags={[p.kind, p.term].filter((t): t is string => Boolean(t))}
      status={statusFor(p, files, decisions)}
      stages={p.stages}
      coverSrc={cover}
      onOpen={onOpen}
    />
  );
}

/** object URL for a saved file, revoked when the card goes away */
function useFileUrl(id: string | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let made: string | undefined;
    let live = true;
    getFileBlob(id)
      .then((blob) => {
        if (!live || !blob) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(undefined);
    };
  }, [id]);
  return url;
}
