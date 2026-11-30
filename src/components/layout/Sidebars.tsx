import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Columns3,
  FileSearch,
  Folder,
  Globe,
  House,
  Image,
  Palette,
  Send,
  Share2,
  Signpost,
  Users,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { SystemLogo } from "../brand/Logo";
import { NavItem } from "../ui/NavItem";
import { NewProjectButton } from "../ui/ActionButtons";
import { MenuItem, useOutsideClose } from "../ui/Menu";

/* ---------- shared pieces ---------- */

/** Sidebar frame | 224 wide (72 when collapsed), grey-975, px 20, py 25 */
function SidebarFrame({ collapsed, children, className }: { collapsed?: boolean; children: ReactNode; className?: string }) {
  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col overflow-y-auto bg-grey-975 py-[25px] transition-[width] duration-state ease-out",
        collapsed ? "w-[72px] items-center px-3" : "w-56 px-5",
        className,
      )}
    >
      {children}
    </aside>
  );
}

function Overline({ children, collapsed }: { children: string; collapsed?: boolean }) {
  if (collapsed) return <span className="mx-auto block h-px w-6 bg-grey-700" aria-hidden="true" />;
  return <span className="px-2 text-overline-s uppercase text-grey-400">{children}</span>;
}

/** Back link | 16px arrow + Label M grey-200 */
export function BackLink({ label, onClick, collapsed }: { label: string; onClick?: () => void; collapsed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={collapsed ? label : undefined}
      className="flex items-center gap-1.5 overflow-hidden text-label-m text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000"
    >
      <ArrowLeft size={16} className="shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );
}

/*
  Profile Pic (304:4634) | 40px circle, grey-900 fill, 2px grey-700 border, 32px picture inside
  The picture is user data: empty until a src comes in, then shows the initial as a fallback
*/
export function ProfilePic({ name, src, className }: { name: string; src?: string; className?: string }) {
  return (
    <span className={cn("relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-grey-700 bg-grey-900", className)}>
      {src ? (
        <img src={src} alt="" className="size-8 rounded-full object-cover" />
      ) : (
        <span className="text-label-s text-grey-300">{name.charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}

/* ---------- Sidebar 2 | main sidebar (304:4729) ---------- */

export type MainNavKey =
  | "home"
  | "projects"
  | "community"
  | "connections"
  | "portfolio"
  | "review"
  | "decision-log"
  | "style-kit";

export const DASHBOARD_NAV: { key: MainNavKey; label: string; icon: ReactNode }[] = [
  { key: "home", label: "Home", icon: <House /> },
  { key: "projects", label: "Projects", icon: <Folder /> },
  { key: "community", label: "Community", icon: <Users /> },
  { key: "connections", label: "Connections", icon: <Share2 /> },
  { key: "portfolio", label: "Portfolio site", icon: <Globe /> },
];

export const LIBRARY_NAV: { key: MainNavKey; label: string; icon: ReactNode }[] = [
  { key: "review", label: "Review a case study", icon: <FileSearch /> },
  { key: "decision-log", label: "Decision Log", icon: <Signpost /> },
  { key: "style-kit", label: "Style kit", icon: <Palette /> },
];

type MainSidebarProps = {
  active: MainNavKey;
  onNavigate?: (key: MainNavKey) => void;
  onNewProject?: () => void;
  onLogOut?: () => void;
  /** Opens the AI settings dialog from the avatar menu (Guidelines 6) */
  onOpenAiSettings?: () => void;
  user?: { name: string; plan: string; avatarSrc?: string };
  collapsed?: boolean;
  className?: string;
};

/*
  Logo, 55px down to "+ New Project", 36px to the nav
  DASHBOARD and LIBRARY groups 32px apart, overline 10px above 40px items with a 4px gap
  Bottom: avatar 40, name Label M grey-200, plan Label XS grey-400, Log out
*/
/** shown until someone signs in | the app passes the signed-in user from the store */
const GUEST = { name: "Guest", plan: "Signed out" };

export function MainSidebar({ active, onNavigate, onNewProject, onLogOut, onOpenAiSettings, user = GUEST, collapsed, className }: MainSidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useOutsideClose<HTMLDivElement>(menuOpen, () => setMenuOpen(false));
  const avatarRef = useRef<HTMLButtonElement>(null);
  /* closes the menu and puts focus back on the avatar, so a dialog opened from it returns focus there */
  const pick = (fn?: () => void) => {
    setMenuOpen(false);
    avatarRef.current?.focus();
    fn?.();
  };
  const group = (items: typeof DASHBOARD_NAV) => (
    <div className="flex w-full flex-col gap-1">
      {items.map((n) =>
        collapsed ? (
          <button
            key={n.key}
            type="button"
            aria-label={n.label}
            title={n.label}
            aria-current={active === n.key ? "page" : undefined}
            onClick={() => onNavigate?.(n.key)}
            className={cn(
              "flex size-10 items-center justify-center rounded-field border cursor-pointer transition-colors duration-hover ease-out [&_svg]:size-[18px]",
              active === n.key ? "bg-primary-tint-16 border-primary-tint-40 text-primary-200" : "border-transparent text-grey-200 hover:bg-grey-950",
            )}
          >
            {n.icon}
          </button>
        ) : (
          <NavItem key={n.key} icon={n.icon} label={n.label} selected={active === n.key} onClick={() => onNavigate?.(n.key)} />
        ),
      )}
    </div>
  );

  return (
    <SidebarFrame collapsed={collapsed} className={cn("justify-between", className)}>
      <div className="flex w-full flex-col">
        <SystemLogo collapsed={collapsed} className={collapsed ? "mx-auto" : "pl-0.5"} />
        <div className="mt-8 flex w-full flex-col gap-9">
          {collapsed ? (
            <button
              type="button"
              aria-label="New Project"
              title="New Project"
              onClick={onNewProject}
              className="mx-auto flex size-10 items-center justify-center rounded-field bg-grey-950 text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-800"
            >
              <span className="flex size-[23px] items-center justify-center rounded-control bg-grey-700 text-label-m">+</span>
            </button>
          ) : (
            <NewProjectButton className="h-[38px] w-full" onClick={onNewProject} />
          )}
          <nav aria-label="Main" className="flex w-full flex-col gap-8">
            <div className="flex w-full flex-col gap-2.5">
              <Overline collapsed={collapsed}>Dashboard</Overline>
              {group(DASHBOARD_NAV)}
            </div>
            <div className="flex w-full flex-col gap-3">
              <Overline collapsed={collapsed}>Library</Overline>
              {group(LIBRARY_NAV)}
            </div>
          </nav>
        </div>
      </div>

      <div className={cn("mt-8 flex w-full items-center", collapsed ? "flex-col gap-3" : "justify-between gap-2")}>
        {/* Avatar menu | opens above the avatar, Esc or an outside click closes it */}
        <div ref={menuRef} className={cn("relative min-w-0", !collapsed && "flex-1")}>
          <button
            ref={avatarRef}
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`${user.name} menu`}
            onClick={() => setMenuOpen((o) => !o)}
            className="flex w-full min-w-0 items-center gap-[7px] rounded-field text-left cursor-pointer"
          >
            <ProfilePic name={user.name} src={user.avatarSrc} />
            {!collapsed && (
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-label-m text-grey-200">{user.name}</span>
                <span className="truncate whitespace-nowrap text-label-xs text-grey-400">{user.plan}</span>
              </span>
            )}
          </button>
          {menuOpen && (
            <div role="menu" className="absolute bottom-full left-0 z-30 mb-2 flex w-[180px] flex-col rounded-control border border-grey-700 bg-grey-900 p-1 shadow-menu">
              <MenuItem
                role="menuitem"
                label="AI settings"
                onSelect={() => pick(onOpenAiSettings)}
              />
              {collapsed && (
                <MenuItem
                  role="menuitem"
                  label="Log out"
                  onSelect={() => pick(onLogOut)}
                />
              )}
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            type="button"
            onClick={onLogOut}
            className="shrink-0 rounded-control bg-grey-700 px-2.5 py-1.5 text-label-s text-grey-300 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-000 hover:text-grey-950"
          >
            Log out
          </button>
        )}
      </div>
    </SidebarFrame>
  );
}

/* ---------- Project Sidebar (579:5727) ---------- */

export type ProjectNavKey = "timeline" | "decisions" | "contribution" | "case-study" | "visuals" | "publish";

export const PROJECT_NAV: { key: ProjectNavKey; label: string; icon: ReactNode }[] = [
  { key: "timeline", label: "Timeline", icon: <Columns3 /> },
  { key: "decisions", label: "Decisions", icon: <Signpost /> },
  { key: "contribution", label: "Contribution", icon: <Users /> },
  { key: "case-study", label: "Case study", icon: <FileSearch /> },
  { key: "visuals", label: "Visuals", icon: <Image /> },
  { key: "publish", label: "Publish", icon: <Send /> },
];

type ProjectSidebarProps = {
  projectName: string;
  active: ProjectNavKey;
  onNavigate?: (key: ProjectNavKey) => void;
  onBack?: () => void;
  collapsed?: boolean;
  className?: string;
};

/*
  Logo, 28px gap, "← All projects" + project name (H5 grey-200) 10px apart, 28px gap, nav items 4px apart
  Project Nav Item (577:5661): same look as Button 4 with a 10px icon gap
*/
export function ProjectSidebar({ projectName, active, onNavigate, onBack, collapsed, className }: ProjectSidebarProps) {
  return (
    <SidebarFrame collapsed={collapsed} className={cn("gap-7", className)}>
      <SystemLogo collapsed={collapsed} className={collapsed ? "mx-auto" : undefined} />
      <div className="flex w-full flex-col gap-2.5 overflow-hidden">
        <BackLink label="All projects" onClick={onBack} collapsed={collapsed} />
        {!collapsed && <span className="text-h5 text-grey-200">{projectName}</span>}
      </div>
      <nav aria-label="Project" className="flex w-full flex-col gap-1">
        {PROJECT_NAV.map((n) =>
          collapsed ? (
            <button
              key={n.key}
              type="button"
              aria-label={n.label}
              title={n.label}
              aria-current={active === n.key ? "page" : undefined}
              onClick={() => onNavigate?.(n.key)}
              className={cn(
                "flex size-10 items-center justify-center rounded-field border cursor-pointer transition-colors duration-hover ease-out [&_svg]:size-[18px]",
                active === n.key ? "bg-primary-tint-16 border-primary-tint-40 text-primary-200" : "border-transparent text-grey-200 hover:bg-grey-950",
              )}
            >
              {n.icon}
            </button>
          ) : (
            <NavItem key={n.key} className="gap-2.5" icon={n.icon} label={n.label} selected={active === n.key} onClick={() => onNavigate?.(n.key)} />
          ),
        )}
      </nav>
    </SidebarFrame>
  );
}

/* ---------- Outline Sidebar (735:7913) ---------- */

export const OUTLINE_SECTIONS = ["Overview", "Problem", "Research", "Key decisions", "My role", "Solution", "Outcome"] as const;

type OutlineSidebarProps = {
  projectName: string;
  sections: readonly string[];
  active: string;
  onSelect?: (section: string) => void;
  onAddSection?: () => void;
  onBack?: () => void;
  className?: string;
};

/*
  Logo, 24px gaps, "← Student commute app", OUTLINE overline (grey-000 at 55%), outline items 4px apart
  Outline Item (719:7892): px 12, py 9, radius 8, Label M grey-200 | Selected primary tint, grey-000
*/
export function OutlineSidebar({ projectName, sections, active, onSelect, onAddSection, onBack, className }: OutlineSidebarProps) {
  const item = (label: string, selected: boolean, onClick?: () => void) => (
    <button
      key={label}
      type="button"
      aria-current={selected ? "true" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full items-center overflow-hidden rounded-control border px-3 py-[9px] text-left text-label-m cursor-pointer transition-colors duration-hover ease-out",
        selected ? "bg-primary-tint-16 border-primary-tint-40 text-grey-000" : "border-transparent text-grey-200 hover:bg-grey-950",
      )}
    >
      <span className="truncate">{label}</span>
    </button>
  );
  return (
    <SidebarFrame className={cn("gap-6", className)}>
      <SystemLogo />
      <BackLink label={projectName} onClick={onBack} />
      <nav aria-label="Outline" className="flex w-full flex-col gap-1">
        <span className="pb-1.5 text-overline-s uppercase text-grey-000/55">Outline</span>
        {sections.map((s) => item(s, s === active, () => onSelect?.(s)))}
        {item("+ Add section", false, onAddSection)}
      </nav>
    </SidebarFrame>
  );
}
