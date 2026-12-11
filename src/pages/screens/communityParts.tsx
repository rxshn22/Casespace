import { useState, type ReactNode } from "react";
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
  TemplatePreview  a mini case study page with a made-up sample project and a flat SVG cover (no stock photos)
  useApplyTemplate a template sets the project's sections, a layout sets how it reads | written sections move into the new
                   structure by name and anything that does not fit is kept at the end, nothing is deleted
  UseTemplateModal Apply to a project (picker + how many recovered decisions fill the prompts) | Start a new project
*/

/*
  sample case studies that fill the template previews (asked for, so they look real) | each template gets its own
  made-up student project, author, palette and a flat cover illustration drawn in SVG | layouts reuse one sample
*/
export type Sample = { project: string; author: string; kicker: string; bg: string; ink: string; muted: string; accent: string; accent2: string; motif: "notes" | "timeline" | "branches" | "team" | "map" | "screens" | "brand" };
export const SAMPLES: Record<string, Sample> = {
  "research-first": { project: "Making dining hall wait times visible", author: "Maya Chen", kicker: "UX research | 8 weeks", bg: "#F6F1E7", ink: "#1E2233", muted: "#7A7466", accent: "#3D5AFE", accent2: "#FFC857", motif: "notes" },
  "process-diary": { project: "A study planner built in one semester", author: "Jordan Lee", kicker: "Product design | Studio", bg: "#F4EDE4", ink: "#2B1D16", muted: "#8A7768", accent: "#D9653B", accent2: "#F2B880", motif: "timeline" },
  "decision-led": { project: "Rethinking checkout for a campus store", author: "Priya Nair", kicker: "Product design | 6 weeks", bg: "#F5F6FB", ink: "#151A33", muted: "#6B7090", accent: "#5B4BDB", accent2: "#F25F8B", motif: "branches" },
  "team-project": { project: "Bike share for a college town", author: "Sam Ortiz", kicker: "Team of 4 | My part", bg: "#EEF6F1", ink: "#13261C", muted: "#617668", accent: "#1F8A5B", accent2: "#F2C14E", motif: "team" },
  "field-notes": { project: "How night shift nurses take breaks", author: "Ava Brooks", kicker: "Ethnography | Field study", bg: "#F3F1E8", ink: "#24261A", muted: "#777A63", accent: "#6B7F2A", accent2: "#E07A5F", motif: "map" },
  "ui-deep-dive": { project: "A calmer banking app for students", author: "Leo Park", kicker: "UI design | Design system", bg: "#F1EEFB", ink: "#1C1733", muted: "#736C90", accent: "#7B61FF", accent2: "#4FD1C5", motif: "screens" },
  "brand-story": { project: "Identity for a neighborhood bakery", author: "Zoe Martin", kicker: "Branding | Client project", bg: "#FFF1EC", ink: "#2E1410", muted: "#8F6A62", accent: "#E4572E", accent2: "#F3A712", motif: "brand" },
};
const LAYOUT_SAMPLE: Sample = { project: "Redesigning library room booking", author: "Noah Kim", kicker: "Product design | Class project", bg: "#F4F5F7", ink: "#161A22", muted: "#6E7482", accent: "#5B7CFA", accent2: "#F26B8A", motif: "screens" };

export function Cover({ sample: x, className }: { sample: Sample; className?: string }) {
  const art: Record<Sample["motif"], ReactNode> = {
    notes: (
      <>
        <rect width="200" height="110" fill={x.accent} />
        {[[18, 18, -6, x.accent2], [62, 30, 4, "#FFFFFF"], [104, 16, -3, "#FFE3A3"], [146, 32, 7, x.accent2], [40, 62, 3, "#FFFFFF"], [90, 64, -5, x.accent2], [134, 68, 2, "#FFFFFF"]].map(([cx, cy, r, f], k) => (
          <g key={k} transform={`rotate(${r} ${Number(cx) + 16} ${Number(cy) + 14})`}>
            <rect x={cx as number} y={cy as number} width="32" height="28" rx="2" fill={f as string} />
            <rect x={(cx as number) + 5} y={(cy as number) + 7} width="20" height="2.5" rx="1" fill={x.ink} opacity=".35" />
            <rect x={(cx as number) + 5} y={(cy as number) + 13} width="14" height="2.5" rx="1" fill={x.ink} opacity=".25" />
          </g>
        ))}
      </>
    ),
    timeline: (
      <>
        <rect width="200" height="110" fill={x.accent2} />
        <path d="M14 70 C 50 30, 80 95, 112 55 S 170 40, 188 62" fill="none" stroke={x.ink} strokeWidth="2.5" strokeDasharray="5 4" />
        {[[14, 70], [62, 58], [112, 55], [158, 48], [188, 62]].map(([cx, cy], k) => (
          <circle key={k} cx={cx} cy={cy} r={k === 2 ? 9 : 6} fill={k === 2 ? x.accent : "#FFFFFF"} stroke={x.ink} strokeWidth="2" />
        ))}
        <rect x="96" y="14" width="64" height="22" rx="4" fill="#FFFFFF" />
        <rect x="102" y="21" width="40" height="3" rx="1.5" fill={x.ink} opacity=".5" />
        <rect x="102" y="27" width="28" height="3" rx="1.5" fill={x.ink} opacity=".3" />
      </>
    ),
    branches: (
      <>
        <rect width="200" height="110" fill={x.ink} />
        <path d="M30 55 H70 M70 55 C 90 55, 92 25, 115 25 H150 M70 55 C 90 55, 92 85, 115 85 H150" fill="none" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth="2" />
        <rect x="14" y="44" width="34" height="22" rx="5" fill="#FFFFFF" />
        <rect x="112" y="14" width="64" height="22" rx="5" fill={x.accent} />
        <rect x="112" y="74" width="64" height="22" rx="5" fill="#FFFFFF" fillOpacity=".12" stroke="#FFFFFF" strokeOpacity=".35" />
        <circle cx="168" cy="25" r="4" fill={x.accent2} />
        <rect x="120" y="22" width="34" height="3" rx="1.5" fill="#FFFFFF" />
        <rect x="120" y="82" width="34" height="3" rx="1.5" fill="#FFFFFF" opacity=".5" />
      </>
    ),
    team: (
      <>
        <rect width="200" height="110" fill={x.accent} />
        {[[50, 52, x.accent2], [84, 46, "#FFFFFF"], [118, 52, "#BFE6D0"], [152, 46, x.accent2]].map(([cx, cy, f], k) => (
          <g key={k}>
            <circle cx={cx as number} cy={cy as number} r="15" fill={f as string} />
            <circle cx={cx as number} cy={(cy as number) - 3} r="5" fill={x.ink} opacity=".7" />
            <path d={`M${(cx as number) - 8} ${(cy as number) + 10} q8 -9 16 0`} fill={x.ink} opacity=".7" />
          </g>
        ))}
        <rect x="70" y="78" width="60" height="16" rx="8" fill="#FFFFFF" />
        <rect x="80" y="84" width="40" height="4" rx="2" fill={x.accent} />
      </>
    ),
    map: (
      <>
        <rect width="200" height="110" fill="#DCE3C8" />
        <path d="M0 80 C 40 60, 70 90, 110 70 S 170 50, 200 66 V110 H0Z" fill="#C6D1A8" />
        <path d="M20 20 C 60 40, 90 10, 130 30 S 180 50, 196 28" fill="none" stroke="#FFFFFF" strokeWidth="5" />
        <g transform="rotate(-6 120 45)">
          <rect x="96" y="26" width="48" height="52" fill="#FFFFFF" />
          <rect x="100" y="30" width="40" height="34" fill={x.accent2} />
          <circle cx="112" cy="42" r="6" fill="#FFF3D6" />
        </g>
        <path d="M46 40 a8 8 0 1 1 16 0 c0 7 -8 14 -8 14 s-8 -7 -8 -14z" fill={x.accent} />
        <circle cx="54" cy="40" r="3" fill="#FFFFFF" />
      </>
    ),
    screens: (
      <>
        <rect width="200" height="110" fill={x.accent} />
        <circle cx="170" cy="18" r="36" fill={x.accent2} opacity=".55" />
        {[[52, 14, -8], [86, 10, 0], [120, 14, 8]].map(([px, py, r], k) => (
          <g key={k} transform={`rotate(${r} ${(px as number) + 15} ${(py as number) + 45})`}>
            <rect x={px} y={py} width="30" height="58" rx="5" fill="#FFFFFF" />
            <rect x={(px as number) + 4} y={(py as number) + 6} width="22" height="14" rx="2" fill={k === 1 ? x.accent2 : "#E9E6FF"} />
            <rect x={(px as number) + 4} y={(py as number) + 24} width="18" height="3" rx="1.5" fill={x.ink} opacity=".4" />
            <rect x={(px as number) + 4} y={(py as number) + 30} width="14" height="3" rx="1.5" fill={x.ink} opacity=".25" />
            <rect x={(px as number) + 4} y={(py as number) + 46} width="22" height="6" rx="3" fill={x.accent} />
          </g>
        ))}
      </>
    ),
    brand: (
      <>
        <rect width="200" height="110" fill={x.accent2} />
        <circle cx="62" cy="55" r="30" fill={x.accent} />
        <path d="M62 30 a25 25 0 0 1 0 50" fill="#FFF1EC" />
        <rect x="110" y="30" width="22" height="50" rx="11" fill={x.ink} />
        <rect x="140" y="44" width="40" height="36" rx="4" fill="#FFF1EC" />
        <circle cx="160" cy="62" r="8" fill={x.accent} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" className={className}>
      {art[x.motif]}
    </svg>
  );
}

export function TemplatePreview({ item, page, className }: { item: CommunityItem; page?: string; className?: string }) {
  // a mini case study page in the template's structure, sized with container units so it reads the same at any width
  const x = SAMPLES[item.id] ?? LAYOUT_SAMPLE;
  const layout = item.layout ?? (item.id === "brand-story" || item.id === "ui-deep-dive" ? "Visual first" : "Text first");
  const sections = (item.sections.length ? item.sections : [{ name: "Overview" }, { name: "Key decisions" }, { name: "Outcome" }]).slice(1, 4);
  const line = (w: string, o = 0.18) => <span className="block h-[1.4cqw] rounded-full" style={{ width: w, background: x.ink, opacity: o }} />;
  const head = (
    <div className="flex flex-col gap-[1.6cqw]">
      <span className="text-[2.6cqw] font-semibold uppercase tracking-wide" style={{ color: x.accent }}>
        {page ?? x.kicker}
      </span>
      <span className="text-[5.6cqw] font-semibold leading-[1.1] tracking-tight" style={{ color: x.ink }}>
        {x.project}
      </span>
    </div>
  );
  const body = (
    <div className="flex flex-col gap-[3cqw]">
      {sections.map((sec, k) => (
        <div key={sec.name} className="flex flex-col gap-[1.2cqw]">
          <span className="text-[3cqw] font-semibold" style={{ color: x.ink }}>
            {sec.name}
          </span>
          {line(k % 2 ? "88%" : "96%")}
          {line(k % 2 ? "64%" : "72%", 0.12)}
        </div>
      ))}
    </div>
  );
  return (
    <div className={cn("@container overflow-hidden rounded-field", className)} style={{ background: x.bg }} aria-hidden>
      <div className="flex h-full flex-col gap-[3.4cqw] p-[5cqw]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-[1.6cqw]">
            <span className="size-[3.6cqw] rounded-full" style={{ background: x.accent }} />
            <span className="text-[2.8cqw] font-semibold" style={{ color: x.ink }}>
              {x.author}
            </span>
          </span>
          <span className="flex gap-[3cqw] text-[2.4cqw]" style={{ color: x.muted }}>
            <span>Work</span>
            <span>About</span>
          </span>
        </div>
        {layout === "Side by side" ? (
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-[4cqw]">
            <div className="flex flex-col gap-[3cqw]">
              {head}
              {body}
            </div>
            <Cover sample={x} className="h-full w-full rounded-[2cqw]" />
          </div>
        ) : layout === "Visual first" ? (
          <>
            <Cover sample={x} className="min-h-0 w-full flex-1 rounded-[2cqw]" />
            {head}
          </>
        ) : (
          <>
            {head}
            <Cover sample={x} className="min-h-[22cqw] w-full flex-1 rounded-[2cqw]" />
            {body}
          </>
        )}
      </div>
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
