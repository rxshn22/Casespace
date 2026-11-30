import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, Folder } from "lucide-react";
import { DestinationOption } from "../../components/content/Publish";
import { Button, MenuItem, Modal, SelectField } from "../../components/ui";
import { cn } from "../../lib/cn";
import { projectPath } from "../../app/paths";
import type { CommunityItem } from "../../data/community";
import type { CaseStudySection, CaseStudyVersion } from "../../data/types";
import { useStore } from "../../store/AppStore";

/*
  Community parts | shared by Community (1204:12827) and Template details (1239:14313, Use template 1250:14876)
  TemplatePreview  a wireframe of the case study structure (no stock photos: the student's own screens fill it once used)
  useApplyTemplate a template sets the project's sections, a layout sets how it reads | written sections move into the new
                   structure by name and anything that does not fit is kept at the end, nothing is deleted
  UseTemplateModal Apply to a project (picker + how many recovered decisions fill the prompts) | Start a new project
*/

export function TemplatePreview({ item, page, className }: { item: CommunityItem; page?: string; className?: string }) {
  const bar = (w: string, tone = "bg-grey-600") => <span className={cn("block h-1.5 rounded-[2px]", tone)} style={{ width: w }} />;
  const visualFirst = item.layout === "Visual first";
  const sideBySide = item.layout === "Side by side";
  return (
    <div className={cn("flex flex-col gap-2 overflow-hidden rounded-field bg-grey-900 p-3", className)} aria-hidden>
      <div className="flex items-center justify-between">
        {bar("38%", "bg-grey-200")}
        {bar("18%")}
      </div>
      {bar("24%", "bg-grey-700")}
      {page && <span className="text-micro-l uppercase tracking-wide text-grey-500">{page}</span>}
      {sideBySide ? (
        <div className="grid flex-1 grid-cols-2 gap-2">
          <div className="flex flex-col gap-1.5 pt-1">
            {bar("80%", "bg-grey-400")}
            {bar("100%", "bg-grey-700")}
            {bar("90%", "bg-grey-700")}
            {bar("70%", "bg-grey-700")}
          </div>
          <span className="rounded-chip bg-grey-700" />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-2">
          {!visualFirst && (
            <div className="flex flex-col gap-1.5">
              {bar("60%", "bg-grey-400")}
              {bar("95%", "bg-grey-700")}
              {bar("80%", "bg-grey-700")}
            </div>
          )}
          <span className="min-h-8 flex-1 rounded-chip bg-grey-700" />
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-6 rounded-chip bg-grey-800" />
            ))}
          </div>
          {visualFirst && (
            <div className="flex flex-col gap-1.5">
              {bar("60%", "bg-grey-400")}
              {bar("90%", "bg-grey-700")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** moves a written case study into the template's sections by name | sections that do not fit stay at the end */
function restructure(v: CaseStudyVersion, names: string[]): CaseStudyVersion {
  const byName = new Map(v.sections.map((s) => [s.name.toLowerCase(), s]));
  const next: CaseStudySection[] = names.map((name) => {
    const old = byName.get(name.toLowerCase());
    return old ? { ...old, name } : { name, sentences: [], visuals: [] };
  });
  const kept = v.sections.filter((s) => !names.some((n) => n.toLowerCase() === s.name.toLowerCase()) && (s.sentences.length || s.visuals.length));
  return { ...v, sections: [...next, ...kept] };
}

export function useApplyTemplate() {
  const { state, dispatch } = useStore();
  return (item: CommunityItem, projectId: string) => {
    if (item.kind === "Layout") {
      dispatch({ type: "project/update", id: projectId, patch: { layout: item.layout } });
      return;
    }
    dispatch({ type: "project/update", id: projectId, patch: { template: { id: item.id, name: item.name, sections: item.sections } } });
    const cs = state.caseStudies[projectId];
    const names = item.sections.map((s) => s.name);
    for (const length of ["Short", "Long"] as const) {
      const v = cs?.[length];
      if (v) dispatch({ type: "caseStudy/set", projectId, length, version: restructure(v, names) });
    }
  };
}

export function SaveButton({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const saved = state.savedTemplates.includes(id);
  return (
    <Button variant="neutral" icon={<Bookmark className={saved ? "fill-current" : undefined} />} aria-pressed={saved} onClick={() => dispatch({ type: "template/save", id, saved: !saved })}>
      {saved ? "Saved" : "Save"}
    </Button>
  );
}

export function UseTemplateModal({ item, open, onClose }: { item: CommunityItem; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { state } = useStore();
  const apply = useApplyTemplate();
  const projects = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [mode, setMode] = useState<"apply" | "new">(projects.length ? "apply" : "new");
  const [projectId, setProjectId] = useState(projects[0]?.id);
  const project = projects.find((p) => p.id === projectId);
  const decisions = state.decisions.filter((d) => d.projectId === projectId && d.reason.trim()).length;
  const written = project && (state.caseStudies[project.id]?.Short || state.caseStudies[project.id]?.Long);

  const go = () => {
    if (mode === "new") {
      navigate(`/projects/new?template=${item.id}`);
      return;
    }
    if (!project) return;
    apply(item, project.id);
    navigate(projectPath(project.id, "case-study"));
  };

  const hint =
    item.kind === "Layout"
      ? "Your case study reads in this layout in Preview and on your site"
      : decisions
        ? `${decisions} recovered ${decisions === 1 ? "decision fills" : "decisions fill"} the decision prompts`
        : "No recovered decisions yet | Recover them so the decision sections have reasons";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item.kind === "Layout" ? "Use this layout" : "Use this template"}
      subtitle={item.name}
      width={480}
      actions={
        <>
          <span className="mr-auto self-center text-label-s text-grey-300">Your style kit carries over</span>
          <Button variant="danger" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={mode === "apply" && !project} onClick={go}>
            {mode === "new" ? "Start project" : item.kind === "Layout" ? "Apply layout" : "Apply template"}
          </Button>
        </>
      }
    >
      <div role="radiogroup" className="flex flex-col gap-3">
        <div className={cn("flex flex-col gap-3 rounded-tile border p-3", mode === "apply" ? "border-primary-400" : "border-grey-700")}>
          <DestinationOption
            title="Apply to a project"
            detail={written ? "Your writing moves into this layout, nothing is deleted" : "The writer uses this structure for your case study"}
            selected={mode === "apply"}
            onSelect={() => setMode("apply")}
            className="w-full border-0! bg-transparent p-0!"
          />
          {mode === "apply" &&
            (projects.length ? (
              <>
                <SelectField
                  label="Project"
                  options={[]}
                  value={project?.title ?? "Pick a project"}
                  onChange={() => undefined}
                  className="w-full"
                  renderMenu={(close) => (
                    <div role="listbox" className="flex w-full flex-col rounded-control border border-grey-700 bg-grey-900 p-1 shadow-menu">
                      {projects.map((p) => (
                        <MenuItem
                          key={p.id}
                          label={p.title}
                          selected={p.id === projectId}
                          onSelect={() => {
                            setProjectId(p.id);
                            close();
                          }}
                        />
                      ))}
                    </div>
                  )}
                />
                <span className={cn("flex items-center gap-1.5 text-label-s", item.kind === "Template" && decisions ? "text-green-300" : "text-grey-400")}>
                  <Folder size={12} className="shrink-0" /> {hint}
                </span>
              </>
            ) : (
              <span className="text-label-s text-grey-400">No projects yet | Start a new one instead</span>
            ))}
        </div>
        <div className={cn("rounded-tile border p-3", mode === "new" ? "border-primary-400" : "border-grey-700")}>
          <DestinationOption
            title="Start a new project"
            detail={`An empty project with this ${item.kind === "Layout" ? "layout" : "structure"}`}
            selected={mode === "new"}
            onSelect={() => setMode("new")}
            className="w-full border-0! bg-transparent p-0!"
          />
        </div>
      </div>
    </Modal>
  );
}
