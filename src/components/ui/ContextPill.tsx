import { useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, Plus, Search } from "lucide-react";
import { cn } from "../../lib/cn";
import { FigmaLogo, GoogleDriveLogo } from "../icons/BrandIcons";
import { useOutsideClose } from "./Menu";

/*
  Dropdown panel shared by Project Dropdown (1827:30006) and Source Dropdown (1827:30045)
  grey-900 fill, grey-700 border, 4px padding, 2px gap, radius 10, shadow-dropdown, 240 wide
*/
function DropdownPanel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div role="listbox" aria-label={title} className={cn("flex w-60 flex-col gap-0.5 rounded-field border border-grey-700 bg-grey-900 p-1 shadow-dropdown", className)}>
      <div className="pb-1.5 pl-2.5 pt-2">
        <span className="text-overline-s uppercase text-grey-400">{title}</span>
      </div>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="h-px w-full shrink-0 bg-grey-700" />;
}

/* Action Row | "+ New project", "+ Connect a source": 16px plus, Label M grey-300 */
function ActionRow({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[34px] w-full shrink-0 items-center gap-2 rounded-chip px-2.5 text-left text-label-m text-grey-300 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-800 hover:text-grey-000"
    >
      <Plus size={16} strokeWidth={1.75} className="shrink-0" />
      {label}
    </button>
  );
}

/*
  Source Item (1827:29983) | 34 high, px 10, radius 6, optional 16px logo, Label M
  Default: grey-200 label | Hover: grey-800 fill, grey-000 label | Selected: primary-tint-16 fill, grey-000 SemiBold label, check
*/
type SourceItemProps = {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  forceHover?: boolean;
  onSelect?: () => void;
  className?: string;
};

export function SourceItem({ label, icon, selected, forceHover, onSelect, className }: SourceItemProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={!!selected}
      onClick={onSelect}
      className={cn(
        "flex h-[34px] w-full shrink-0 items-center justify-between rounded-chip px-2.5 text-left text-label-m cursor-pointer transition-colors duration-hover ease-out",
        selected
          ? "bg-primary-tint-16 font-semibold text-grey-000"
          : forceHover
            ? "bg-grey-800 text-grey-000"
            : "text-grey-200 hover:bg-grey-800 hover:text-grey-000",
        className,
      )}
    >
      <span className="flex items-center gap-2 overflow-hidden">
        {icon && <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      {selected && <Check size={16} strokeWidth={1.75} className="shrink-0 text-primary-200" />}
    </button>
  );
}

/* Menu row used inside the Project Dropdown, same look as Menu Item */
function ProjectRow({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={cn(
        "flex h-[34px] w-full shrink-0 items-center justify-between overflow-hidden rounded-chip px-2.5 text-left text-label-m cursor-pointer transition-colors duration-hover ease-out",
        selected ? "bg-primary-tint-16 text-grey-000" : "text-grey-100 hover:bg-grey-800",
      )}
    >
      <span className="truncate">{label}</span>
      {selected && <Check size={16} strokeWidth={1.75} className="shrink-0 text-primary-200" />}
    </button>
  );
}

export const PROJECT_OPTIONS = ["Student commute app", "Campus library app", "Food bank volunteer app"] as const;
export const SOURCE_OPTIONS = ["Figma", "Google Drive"] as const;
export type SourceOption = (typeof SOURCE_OPTIONS)[number];

export function sourceIcon(source: string | null, size = 16) {
  if (source === "Figma") return <FigmaLogo size={size} />;
  if (source === "Google Drive") return <GoogleDriveLogo size={size} />;
  return null;
}

/*
  Project Dropdown (1827:30006) | PROJECTS overline, search box, None + projects, divider, + New project
  Search box: grey-800 fill, grey-700 border, 32 high, px 10, radius 6, 16px icon, Label M grey-400
*/
type ProjectDropdownProps = {
  projects?: readonly string[];
  value: string | null;
  onChange: (value: string | null) => void;
  onNewProject?: () => void;
  className?: string;
};

export function ProjectDropdown({ projects = PROJECT_OPTIONS, value, onChange, onNewProject, className }: ProjectDropdownProps) {
  const [query, setQuery] = useState("");
  const shown = projects.filter((p) => p.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <DropdownPanel title="Projects" className={className}>
      <label className="flex h-8 w-full shrink-0 items-center gap-2 overflow-hidden rounded-chip border border-grey-700 bg-grey-800 px-2.5">
        <Search size={16} className="shrink-0 text-grey-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects"
          aria-label="Search projects"
          className="min-w-0 flex-1 bg-transparent text-label-m text-grey-100 outline-none placeholder:text-grey-400"
        />
      </label>
      <div className="h-1 w-full shrink-0" />
      {!query && <ProjectRow label="None" selected={value === null} onSelect={() => onChange(null)} />}
      {shown.map((p) => (
        <ProjectRow key={p} label={p} selected={value === p} onSelect={() => onChange(p)} />
      ))}
      {shown.length === 0 && <p className="px-2.5 py-2 text-label-s text-grey-400">{projects.length === 0 ? "No projects yet" : "No matching projects"}</p>}
      <Divider />
      <ActionRow label="New project" onClick={onNewProject} />
    </DropdownPanel>
  );
}

/*
  Source Dropdown (1827:30045) | SOURCES overline, None, Figma, Google Drive, divider, + Connect a source
*/
type SourceDropdownProps = {
  value: string | null;
  onChange: (value: string | null) => void;
  onConnect?: () => void;
  className?: string;
};

export function SourceDropdown({ value, onChange, onConnect, className }: SourceDropdownProps) {
  return (
    <DropdownPanel title="Sources" className={className}>
      <SourceItem label="None" selected={value === null} onSelect={() => onChange(null)} />
      {SOURCE_OPTIONS.map((s) => (
        <SourceItem key={s} label={s} icon={sourceIcon(s)} selected={value === s} onSelect={() => onChange(s)} />
      ))}
      <Divider />
      <ActionRow label="Connect a source" onClick={onConnect} />
    </DropdownPanel>
  );
}

/*
  Context Pill (342:182904) | pl 10, pr 8, py 10, radius 10, 6px gap, Label M, 12px chevron
  Default: grey-700 fill | Hover: grey-600 fill | Open: primary-tint-16 fill, primary-tint-40 border, chevron up
  Label "Project: none" | "Source: none" in grey-300 when empty, grey-000 once a value is set
  Source values show their 14px logo before the label
  The dropdown opens BELOW the pill (44px from the top, aligned to its left edge)
*/
export type ContextPillType = "Project" | "Source";

type ContextPillProps = {
  type: ContextPillType;
  value: string | null;
  onChange: (value: string | null) => void;
  forceState?: "hover" | "open";
  onNewProject?: () => void;
  onConnect?: () => void;
  /** the user's projects for the Project dropdown | the showcase leaves it out to see the Figma names */
  projects?: readonly string[];
  className?: string;
};

export function ContextPill({ type, value, onChange, forceState, onNewProject, onConnect, projects, className }: ContextPillProps) {
  const [openState, setOpen] = useState(false);
  const open = forceState === "open" || openState;
  const close = () => setOpen(false);
  const ref = useOutsideClose<HTMLDivElement>(openState, close);
  const icon = type === "Source" && value && !open ? sourceIcon(value, 14) : null;

  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => forceState !== "open" && setOpen((o) => !o)}
        className={cn(
          "group inline-flex items-center gap-1.5 whitespace-nowrap rounded-field border py-2.5 pl-2.5 pr-2 text-label-m cursor-pointer transition-colors duration-hover ease-out",
          open
            ? "bg-primary-tint-16 border-primary-tint-40 text-grey-000"
            : cn(
                "border-transparent",
                forceState === "hover" ? "bg-grey-600 text-grey-000" : "bg-grey-700 hover:bg-grey-600",
                value || forceState === "hover" ? "text-grey-000" : "text-grey-300 hover:text-grey-000",
              ),
        )}
      >
        {icon && <span className="flex size-3.5 shrink-0 items-center justify-center">{icon}</span>}
        <span>
          {type}: {value ?? "none"}
        </span>
        {open ? <ChevronUp size={12} strokeWidth={2} className="shrink-0" /> : <ChevronDown size={12} strokeWidth={2} className="shrink-0" />}
      </button>
      {open && (
        <div className="absolute left-[-1px] top-11 z-30 animate-dissolve">
          {type === "Project" ? (
            <ProjectDropdown
              projects={projects}
              value={value}
              onChange={(v) => {
                onChange(v);
                close();
              }}
              onNewProject={onNewProject}
            />
          ) : (
            <SourceDropdown
              value={value}
              onChange={(v) => {
                onChange(v);
                close();
              }}
              onConnect={onConnect}
            />
          )}
        </div>
      )}
    </div>
  );
}
