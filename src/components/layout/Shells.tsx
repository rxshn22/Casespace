import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { MainSidebar, OutlineSidebar, ProjectSidebar, type MainNavKey, type ProjectNavKey } from "./Sidebars";
import { EditorTopBar, type CaseStudyLength } from "./TopBars";

/*
  Layout shells (Guidelines.md section 3)
  Every shell fills its parent's height: wrap with h-screen on a route, or a fixed-height box in a preview

  App Shell (3a):     sidebar 224 on grey-975 | content panel inset 4px, radius 16, grey-950, scrolls on its own
  Project Shell (3b): same, with the Project Sidebar
  Editor Shell (3c):  Outline Sidebar | panel with the Editor Top Bar, the article, and a 300 wide right rail
  Below 1280 wide the main and project sidebars collapse to 72px icons (Guidelines 7)
*/

/** true when the viewport is narrower than 1280px */
export function useCollapsedSidebar(breakpoint = 1280) {
  const query = `(max-width: ${breakpoint - 1}px)`;
  const [collapsed, setCollapsed] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setCollapsed(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return collapsed;
}

/** Content panel | 4px gap around it, radius 16, grey-950 */
function ContentPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("m-1 flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel bg-grey-950", className)}>
      {children}
    </main>
  );
}

/* ---------- App Shell ---------- */

type AppShellProps = {
  active: MainNavKey;
  onNavigate?: (key: MainNavKey) => void;
  onNewProject?: () => void;
  onLogOut?: () => void;
  onOpenAiSettings?: () => void;
  user?: { name: string; plan: string; avatarSrc?: string };
  /** Changing this remounts the content, so each route starts scrolled to the top */
  contentKey?: string;
  /** Force the collapsed sidebar, for previews. Defaults to the viewport check */
  collapsed?: boolean;
  /** Inner padding of the panel: 24 to 40 per Guidelines */
  padded?: boolean;
  /** Right rail outside the panel, e.g. the AI conversation's "Found in your files" */
  rail?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function AppShell({ active, onNavigate, onNewProject, onLogOut, onOpenAiSettings, user, contentKey, collapsed, padded = true, rail, children, className }: AppShellProps) {
  const auto = useCollapsedSidebar();
  return (
    <div className={cn("flex h-full w-full overflow-hidden bg-grey-975", className)}>
      <MainSidebar
        active={active}
        onNavigate={onNavigate}
        onNewProject={onNewProject}
        onLogOut={onLogOut}
        onOpenAiSettings={onOpenAiSettings}
        user={user}
        collapsed={collapsed ?? auto}
      />
      <ContentPanel>
        <div key={contentKey} className={cn("flex-1 overflow-y-auto", padded && "p-10")}>
          {children}
        </div>
      </ContentPanel>
      {rail}
    </div>
  );
}

/* ---------- Project Shell ---------- */

type ProjectShellProps = {
  projectName: string;
  active: ProjectNavKey;
  onNavigate?: (key: ProjectNavKey) => void;
  onBack?: () => void;
  /** Changing this remounts the content, so each route starts scrolled to the top */
  contentKey?: string;
  collapsed?: boolean;
  padded?: boolean;
  children: ReactNode;
  className?: string;
};

export function ProjectShell({ projectName, active, onNavigate, onBack, contentKey, collapsed, padded = true, children, className }: ProjectShellProps) {
  const auto = useCollapsedSidebar();
  return (
    <div className={cn("flex h-full w-full overflow-hidden bg-grey-975", className)}>
      <ProjectSidebar projectName={projectName} active={active} onNavigate={onNavigate} onBack={onBack} collapsed={collapsed ?? auto} />
      <ContentPanel>
        <div key={contentKey} className={cn("flex-1 overflow-y-auto", padded && "p-10")}>
          {children}
        </div>
      </ContentPanel>
    </div>
  );
}

/* ---------- Editor Shell ---------- */

type EditorShellProps = {
  projectName: string;
  sections: readonly string[];
  activeSection: string;
  onSelectSection?: (section: string) => void;
  onAddSection?: () => void;
  onBack?: () => void;
  length: CaseStudyLength;
  onLengthChange: (value: CaseStudyLength) => void;
  onPreview?: () => void;
  onPublish?: () => void;
  /** Right rail, 300 wide: "Source for selected sentence" cards and the Writer box */
  rail?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function EditorShell({
  projectName,
  sections,
  activeSection,
  onSelectSection,
  onAddSection,
  onBack,
  length,
  onLengthChange,
  onPreview,
  onPublish,
  rail,
  children,
  className,
}: EditorShellProps) {
  return (
    <div className={cn("flex h-full w-full overflow-hidden bg-grey-975", className)}>
      <OutlineSidebar
        projectName={projectName}
        sections={sections}
        active={activeSection}
        onSelect={onSelectSection}
        onAddSection={onAddSection}
        onBack={onBack}
      />
      <ContentPanel>
        <EditorTopBar
          breadcrumb={[projectName, "Case study"]}
          length={length}
          onLengthChange={onLengthChange}
          onPreview={onPreview}
          onPublish={onPublish}
        />
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto px-10 py-8">{children}</div>
          {rail && <aside className="flex w-[300px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-grey-700 p-4">{rail}</aside>}
        </div>
      </ContentPanel>
    </div>
  );
}
