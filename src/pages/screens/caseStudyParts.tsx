import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DestinationOption, ReadinessRow } from "../../components/content/Publish";
import { Button, Modal } from "../../components/ui";
import { cn } from "../../lib/cn";
import type { CaseStudySection, CaseStudyVersion, Decision, Project } from "../../data/types";
import { isGap } from "../../services/caseStudy";
import { projectPath } from "../../app/paths";
import { useStore } from "../../store/AppStore";
import type { ScreenImage } from "./useScreenImages";

/*
  Shared by the case study editor (763:7936) and Preview (805:8166)
  CaseStudyArticle  title, subtitle, hero, then each section: H5 heading, sentences, up to 2 visuals with captions
                    edit: each sentence is clickable and the selected one takes the Highlight Sentence look
                    preview: plain reading view, "To add" gaps are left out
  PublishModal      Editor – Publish (1429:21058): readiness row, three destinations, Next, choose site theme
*/

export const sectionAnchor = (name: string) => `cs-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const find = (screens: ScreenImage[], name: string) => screens.find((s) => s.name.toLowerCase() === name.toLowerCase());

function Visual({ src, name, caption, hero, className }: { src?: string; name: string; caption?: string; hero?: boolean; className?: string }) {
  return (
    <figure className={cn("flex min-w-0 flex-col gap-2", className)}>
      {src ? (
        <img src={src} alt={name} className={cn("w-full rounded-[var(--kit-radius,10px)] border border-grey-800 bg-grey-900 object-cover object-top", hero ? "aspect-[2.4/1]" : "aspect-[16/10]")} />
      ) : (
        <div
          className={cn(
            "flex w-full animate-pulse items-center justify-center rounded-field bg-grey-900 px-4 text-center text-label-s text-grey-500 motion-reduce:animate-none",
            hero ? "aspect-[2.4/1]" : "aspect-[16/10]",
          )}
        >
          {name}
        </div>
      )}
      {caption && <figcaption className="text-body-s text-grey-400">{caption}</figcaption>}
    </figure>
  );
}

type ArticleProps = {
  version: CaseStudyVersion;
  screens: ScreenImage[];
  /** the cover file's image, if the project has one */
  coverSrc?: string;
  mode: "edit" | "preview";
  /** Community layout: Text first (default), Visual first, Side by side */
  layout?: "Text first" | "Visual first" | "Side by side";
  selectedId?: string | null;
  busyIds?: string[];
  flashSection?: string | null;
  onSelect?: (sentenceId: string, section: string) => void;
};

export function CaseStudyArticle({ version, screens, coverSrc, mode, layout = "Text first", selectedId, busyIds = [], flashSection, onSelect }: ArticleProps) {
  const used = new Set(version.sections.flatMap((s) => s.visuals.map((v) => v.name.toLowerCase())));
  // the hero: the cover, else the first screen no section uses | never the same image twice
  const hero = coverSrc ? { name: "Cover", src: coverSrc } : screens.find((s) => !used.has(s.name.toLowerCase()));
  const edit = mode === "edit";

  const section = (s: CaseStudySection) => {
    const lines = edit ? s.sentences : s.sentences.filter((x) => !isGap(x.text));
    if (!edit && !lines.length && !s.visuals.length) return null;
    return (
      <section
        key={s.name}
        id={sectionAnchor(s.name)}
        data-section={s.name}
        className={cn(
          "-mx-3 flex scroll-mt-6 flex-col gap-3 rounded-card px-3 py-2 transition-colors duration-500 ease-out",
          flashSection === s.name ? "bg-primary-tint-16" : "bg-transparent",
        )}
      >
        <h2 className="[font-family:var(--kit-heading,inherit)] text-h5 text-grey-200">{s.name}</h2>
        {(() => {
          const text = (
            <div className="flex flex-col gap-3">
              {lines.length === 0 && edit && <p className="text-body-m text-grey-500">Empty | Ask the writer to fill this section</p>}
              {lines.map((x) => {
                const gap = isGap(x.text);
                if (!edit)
                  return (
                    <p key={x.id} className="text-body-m text-grey-200">
                      {x.text}
                    </p>
                  );
                const selected = selectedId === x.id;
                const busy = busyIds.includes(x.id);
                return (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelect?.(x.id, s.name)}
                    className={cn(
                      "-mx-3.5 w-fit max-w-[calc(100%+28px)] rounded-control border px-3.5 py-2 text-left text-body-m cursor-pointer transition-colors duration-hover ease-out",
                      selected ? "border-grey-700 bg-grey-700 text-grey-000" : "border-transparent hover:bg-grey-900",
                      gap && !selected ? "text-grey-500" : !selected && "text-grey-200",
                      busy && "animate-pulse motion-reduce:animate-none",
                    )}
                  >
                    {x.text}
                  </button>
                );
              })}
            </div>
          );
          const visuals = (
            <>
              {s.visuals.length > 0 && (
                <div className={cn("grid gap-4 pt-2", s.visuals.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
                  {s.visuals.map((v) => (
                    <Visual key={v.name} name={v.name} src={find(screens, v.name)?.src} caption={v.caption} />
                  ))}
                </div>
              )}
            </>
          );
          if (layout === "Visual first")
            return (
              <>
                {visuals}
                {text}
              </>
            );
          if (layout === "Side by side" && s.visuals.length)
            return (
              <div className="grid grid-cols-[1fr_1fr] items-start gap-6">
                {text}
                <div className="[&>div]:grid-cols-1! [&>div]:pt-0">{visuals}</div>
              </div>
            );
          return (
            <>
              {text}
              {visuals}
            </>
          );
        })()}
      </section>
    );
  };

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="[font-family:var(--kit-heading,inherit)] text-h3 text-grey-200">{version.title}</h1>
        {version.subtitle && <p className="text-label-s text-grey-300">{version.subtitle}</p>}
      </header>
      {hero && <Visual name={hero.name} src={hero.src} hero className="pt-2" />}
      {version.sections.map(section)}
    </article>
  );
}

/* ---------- Publish case study modal ---------- */

export type Destination = "site" | "link" | "pdf";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

export function PublishModal({ open, onClose, project, title, decisions }: { open: boolean; onClose: () => void; project: Project; title: string; decisions: Decision[] }) {
  const navigate = useNavigate();
  const { state } = useStore();
  const [to, setTo] = useState<Destination>("site");
  const missing = decisions.filter((d) => d.status === "Needs evidence" || !d.reason.trim()).length;
  const user = slug(state.user?.name ?? "me") || "me";
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Publish case study"
      subtitle={title}
      width={480}
      actions={
        <>
          {project.kind === "Team" && <span className="mr-auto max-w-[150px] self-center text-label-s text-grey-400">Teammates get a link when it’s live</span>}
          <Button variant="danger" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => navigate(`${projectPath(project.id, "publish")}?to=${to}`)}>
            Next, choose site theme
          </Button>
        </>
      }
    >
      <ReadinessRow action={missing ? "Fix now" : ""} onAction={() => navigate(projectPath(project.id, "decisions"))} className="w-full bg-grey-950!">
        {missing
          ? `Almost ready | ${missing} ${missing === 1 ? "decision still needs" : "decisions still need"} evidence`
          : decisions.length
            ? "Ready | every decision has its reason"
            : "Ready to publish"}
      </ReadinessRow>
      <div role="radiogroup" aria-label="Where it goes" className="flex flex-col gap-2.5">
        <span className="pt-1 text-overline-s uppercase text-grey-000/55">Where it goes</span>
        <DestinationOption
          title="Add to my portfolio site"
          detail={`casespace.site/${user}/${slug(project.title) || "case-study"}`}
          selected={to === "site"}
          onSelect={() => setTo("site")}
          className="w-full"
        />
        <DestinationOption title="Share a private link" detail="Only people with the link can view it" selected={to === "link"} onSelect={() => setTo("link")} className="w-full" />
        <DestinationOption title="Download PDF" detail="For applications that ask for a file" selected={to === "pdf"} onSelect={() => setTo("pdf")} className="w-full" />
      </div>
    </Modal>
  );
}
