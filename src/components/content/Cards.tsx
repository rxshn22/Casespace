import type { ReactNode } from "react";
import { ArrowRight, CircleAlert, Folder, Plus } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Tag } from "../ui/Chips";
import { Stage, type StageState } from "../ui/Progress";

/*
  Image Placeholder | images in the frames are context only, so an empty grey-800 box fills the slot
  until real content comes in through src
*/
export function ImageSlot({ src, alt = "", className }: { src?: string; alt?: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-grey-800", className)}>
      {src && <img src={src} alt={alt} className="absolute inset-0 size-full object-cover" />}
    </div>
  );
}

/* 40px grey-700 tile with an 18px icon, used by Action Card and Recent Item */
function IconTile({ icon }: { icon?: ReactNode }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control bg-grey-700 text-grey-200 transition-colors duration-state group-hover:bg-primary-tint-16 group-hover:text-primary-100 [&_svg]:size-[18px]">
      {icon ?? <Folder />}
    </span>
  );
}

/*
  Action Card (349:183165) | Home action cards, 171 wide, p 14, 14px gap, radius 12, grey-800 border
  Default grey-950 | Variant2 (hover) grey-900, lifts 2px, grey-700 border, icon tile picks up the blue tint
  Icon tile + 16px arrow, title Body L SemiBold grey-100, description Body M grey-300
*/
type ActionCardProps = { title: string; description: string; icon?: ReactNode; onClick?: () => void; forceHover?: boolean; fill?: boolean; noArrow?: boolean; className?: string };

/** fill: grows to share its row (How Casespace works on Home | First visit) instead of the fixed 171 */
/** noArrow: an explainer card with no arrow (Review | How a review works) */
export function ActionCard({ title, description, icon, onClick, forceHover, fill, noArrow, className }: ActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex flex-col items-start gap-3.5",
        fill ? "min-w-0 flex-1" : "w-[171px]",
        " rounded-card border border-grey-800 p-3.5 text-left cursor-pointer transition-[background-color,border-color,transform] duration-state ease-out active:scale-[0.99] motion-reduce:transition-colors",
        forceHover ? "bg-grey-900" : "bg-grey-950 hover:-translate-y-0.5 hover:border-grey-700 hover:bg-grey-900",
        className,
      )}
    >
      <span className="flex w-full items-start justify-between">
        <IconTile icon={icon} />
        {!noArrow && <ArrowRight size={16} className="text-grey-300 transition-transform duration-hover ease-out group-hover:translate-x-0.5" />}
      </span>
      <span className="flex w-full flex-col gap-3">
        <span className="text-body-l font-semibold text-grey-100">{title}</span>
        <span className="text-body-m text-grey-300">{description}</span>
      </span>
    </button>
  );
}

/*
  Recent Item (346:183084) | 264 wide, pl 8, pr 14, py 12, 12px gap, radius 12, grey-800 border
  Default grey-950 | Variant2 (hover) grey-900 | title Label L grey-100, meta Body M grey-300, arrow right
*/
type RecentItemProps = { title: string; meta: string; icon?: ReactNode; onClick?: () => void; forceHover?: boolean; className?: string };

export function RecentItem({ title, meta, icon, onClick, forceHover, className }: RecentItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-[264px] items-center gap-3 rounded-card border border-grey-800 py-3 pl-2 pr-3.5 text-left cursor-pointer transition-colors duration-hover ease-out",
        forceHover ? "bg-grey-900" : "bg-grey-950 hover:bg-grey-900",
        className,
      )}
    >
      <IconTile icon={icon} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-label-l text-grey-100">{title}</span>
        <span className="truncate text-body-m text-grey-300">{meta}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-grey-400" />
    </button>
  );
}

/*
  Project Card (500:4353) | 300 wide, grey-950 fill, grey-700 border, radius 14, pt 10, px 10, pb 16, 14px gap
  Cover 160 high (radius 10) | body px 6, 10px gap: title H5 grey-000, Tags, status (yellow alert + Label M grey-200), 4 stage dots
  Hover: border grey-600 (Guidelines 7)
*/
export type ProjectStage = { label: string; state: StageState };

type ProjectCardProps = {
  title: string;
  tags: string[];
  status?: string;
  stages: ProjectStage[];
  coverSrc?: string;
  onOpen?: () => void;
  className?: string;
};

export function ProjectCard({ title, tags, status, stages, coverSrc, onOpen, className }: ProjectCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-[300px] flex-col items-start gap-3.5 overflow-hidden rounded-tile border border-grey-700 bg-grey-950 px-2.5 pb-4 pt-2.5 text-left cursor-pointer transition-colors duration-hover ease-out hover:border-grey-600",
        className,
      )}
    >
      <ImageSlot src={coverSrc} className="h-40 w-full rounded-field" />
      <span className="flex w-full flex-col gap-2.5 overflow-hidden px-1.5">
        <span className="text-h5 text-grey-000">{title}</span>
        <span className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </span>
        {status && (
          <span className="flex items-center gap-1.5">
            <CircleAlert size={16} className="shrink-0 text-yellow-400" />
            <span className="truncate text-label-m text-grey-200">{status}</span>
          </span>
        )}
        <span className="flex flex-wrap gap-3">
          {stages.map((s) => (
            <Stage key={s.label} state={s.state} label={s.label} />
          ))}
        </span>
      </span>
    </button>
  );
}

/*
  Import Card (504:4355) | 300 x 308, dashed grey-700 border, radius 14, plus + Label M grey-400
*/
export function ImportCard({ label = "Import another project", onClick, className }: { label?: string; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-[308px] w-[300px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-tile border border-dashed border-grey-700 text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:border-grey-600 hover:text-grey-200",
        className,
      )}
    >
      <Plus size={16} />
      <span className="text-label-m">{label}</span>
    </button>
  );
}

/*
  Gap Banner (573:5649) | grey-900 fill, yellow-400 border, p 16, radius 10
  Title row: alert + H6 grey-200, 10px gap | gaps indented 26, 6px apart, Label M grey-000 at 65% | Accent action on the right
*/
type GapBannerProps = { title: string; gaps: string[]; action?: string; onAction?: () => void; className?: string };

export function GapBanner({ title, gaps, action = "Fix gaps", onAction, className }: GapBannerProps) {
  return (
    <section className={cn("flex w-full items-start justify-between gap-4 rounded-field border border-yellow-400 bg-grey-900 p-4", className)}>
      <div className="flex flex-col gap-2 overflow-hidden">
        <h3 className="flex items-center gap-2.5 text-h6 text-grey-200">
          <CircleAlert size={16} className="shrink-0 text-yellow-400" />
          {title}
        </h3>
        <ul className="flex flex-col gap-1.5 pl-[26px]">
          {gaps.map((g) => (
            <li key={g} className="text-label-m text-grey-000/65">
              {g}
            </li>
          ))}
        </ul>
      </div>
      <Button variant="accent" onClick={onAction}>
        {action}
      </Button>
    </section>
  );
}
