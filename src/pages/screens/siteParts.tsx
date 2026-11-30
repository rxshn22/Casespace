import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { projectPath } from "../../app/paths";
import type { Project, SiteSettings, SiteTemplate } from "../../data/types";
import { firstName, siteSlug } from "../../data/onboarding";
import { DEFAULT_SITE, useStore } from "../../store/AppStore";
import { isGap } from "../../services/caseStudy";
import { useFileUrl } from "./useScreenImages";
import { kitStyle } from "../../lib/styleKit";

/*
  Portfolio site parts | shared by Publish, Choose a template, Portfolio site and the full page site (/site)
  The site is built only from the student's own work: their name, the headline they write, and the projects
  they include, each showing its case study title, subtitle and cover
*/

export const TEMPLATES: { name: SiteTemplate; description: string; layout: "grid" | "stack" | "list" }[] = [
  { name: "Catalogue", description: "Grid of projects, visual first", layout: "grid" },
  { name: "Story", description: "One project at a time, words first", layout: "stack" },
  { name: "Index", description: "A simple list, fast to scan", layout: "list" },
];

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

/** the site settings with defaults filled in from the student's own data */
export function useSite() {
  const { state, dispatch } = useStore();
  const site: SiteSettings = state.site ?? {
    ...DEFAULT_SITE,
    slug: siteSlug(firstName(state.user?.fullName ?? state.user?.name)),
  };
  // a project is on the site once it has a case study, unless the student took it off
  const included = (p: Project) => site.include[p.id] ?? Boolean(state.caseStudies[p.id]?.Short || state.caseStudies[p.id]?.Long);
  const lengthFor = (p: Project) => site.lengths[p.id] ?? (state.caseStudies[p.id]?.Short || !state.caseStudies[p.id]?.Long ? "Short" : "Long");
  const set = (patch: Partial<SiteSettings>) => dispatch({ type: "site/set", patch: { ...site, ...patch } });
  const address = site.domain?.verified ? site.domain.name : `casespace.site/${site.slug}`;
  const projects = state.projects.filter((p) => included(p) && (state.caseStudies[p.id]?.Short || state.caseStudies[p.id]?.Long));
  return { site, set, included, lengthFor, address, projects };
}

/** Copy link | copies and says Copied for 2 s */
export function CopyButton({ text, label = "Copy link", icon, className }: { text: string; label?: string; icon?: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);
  return (
    <Button
      variant="neutral"
      className={className}
      icon={copied ? <Check /> : icon}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          // clipboard blocked: select-and-copy fallback
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.append(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          setCopied(true);
        }
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}

/* ---------- the site itself ---------- */

function Cover({ project, className }: { project: Project; className?: string }) {
  const { state } = useStore();
  const coverId = project.coverFileId ?? state.files.find((f) => f.projectId === project.id && f.mime.startsWith("image/"))?.id;
  const src = useFileUrl(coverId);
  return <div className={cn("overflow-hidden rounded-[var(--kit-radius,10px)] bg-grey-900", className)}>{src && <img src={src} alt="" className="size-full object-cover object-top" />}</div>;
}

type SiteViewProps = { editable?: boolean; className?: string };

/** the portfolio site as visitors see it | editable: the headline can be written in place */
export function SiteView({ editable, className }: SiteViewProps) {
  const { state } = useStore();
  const navigate = useNavigate();
  const { site, set, projects, lengthFor } = useSite();
  const name = state.user?.fullName ?? state.user?.name ?? "";
  const [draft, setDraft] = useState(site.headline);
  useEffect(() => setDraft(site.headline), [site.headline]);

  const info = (p: Project) => {
    const v = state.caseStudies[p.id]?.[lengthFor(p)] ?? state.caseStudies[p.id]?.Short ?? state.caseStudies[p.id]?.Long;
    const first = v?.sections.flatMap((s) => s.sentences).find((x) => !isGap(x.text))?.text;
    return { title: v?.title ?? p.title, meta: [v?.subtitle, p.term].filter(Boolean).join(" | "), first };
  };
  const open = (p: Project) => navigate(`${projectPath(p.id, "preview")}${lengthFor(p) === "Long" ? "?length=long" : ""}`);

  return (
    <div style={kitStyle(state.styleKit)} className={cn("flex flex-col gap-10 px-12 py-8", className)}>
      <header className="flex items-center justify-between gap-6">
        <span className="text-label-l text-grey-100">{name}</span>
        <nav className="flex gap-6 text-label-m">
          <span className="text-grey-000 underline decoration-[var(--kit-accent)] decoration-2 underline-offset-8">Work</span>
          <span className="text-grey-400">About</span>
          <span className="text-grey-400">Contact</span>
        </nav>
      </header>
      {editable ? (
        <textarea
          aria-label="Site headline"
          value={draft}
          rows={2}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => draft.trim() !== site.headline && set({ headline: draft.trim().replace(/\.$/, "") })}
          placeholder="Write your headline | for example Product designer who starts with research"
          className="w-full max-w-[640px] resize-none rounded-field border border-transparent bg-transparent [font-family:var(--kit-heading)] text-display-m text-grey-000 outline-none transition-colors duration-hover placeholder:text-grey-700 hover:border-grey-800 focus:border-grey-700"
        />
      ) : (
        site.headline && <h1 className="max-w-[640px] [font-family:var(--kit-heading)] text-display-m text-grey-000">{site.headline}</h1>
      )}

      {projects.length === 0 && <p className="text-body-m text-grey-400">No case studies on your site yet | Write one in a project, then include it on Publish</p>}

      {site.template === "Catalogue" && projects.length > 0 && (
        <div className="grid grid-cols-3 gap-5">
          {projects.map((p) => {
            const i = info(p);
            return (
              <button key={p.id} type="button" onClick={() => open(p)} className="group flex flex-col gap-3 text-left cursor-pointer">
                <Cover project={p} className="aspect-[4/5] w-full transition-opacity duration-hover group-hover:opacity-90" />
                <span className="[font-family:var(--kit-heading)] text-h5 text-grey-000">{i.title}</span>
                {i.meta && <span className="-mt-1.5 text-label-s text-grey-400">{i.meta}</span>}
              </button>
            );
          })}
        </div>
      )}
      {site.template === "Story" && projects.length > 0 && (
        <div className="flex flex-col gap-12">
          {projects.map((p) => {
            const i = info(p);
            return (
              <button key={p.id} type="button" onClick={() => open(p)} className="group grid grid-cols-[1fr_1.4fr] items-center gap-8 text-left cursor-pointer">
                <span className="flex flex-col gap-2">
                  <span className="[font-family:var(--kit-heading)] text-h3 text-grey-000">{i.title}</span>
                  {i.meta && <span className="text-label-s text-grey-400">{i.meta}</span>}
                  {i.first && <span className="pt-2 text-body-l text-grey-300">{i.first}</span>}
                </span>
                <Cover project={p} className="aspect-[16/10] w-full transition-opacity duration-hover group-hover:opacity-90" />
              </button>
            );
          })}
        </div>
      )}
      {site.template === "Index" && projects.length > 0 && (
        <div className="flex flex-col border-t border-grey-800">
          {projects.map((p) => {
            const i = info(p);
            return (
              <button key={p.id} type="button" onClick={() => open(p)} className="flex items-baseline justify-between gap-6 border-b border-grey-800 py-5 text-left cursor-pointer hover:bg-grey-950">
                <span className="[font-family:var(--kit-heading)] text-h4 text-grey-000">{i.title}</span>
                <span className="shrink-0 text-label-s text-grey-400">{i.meta}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
