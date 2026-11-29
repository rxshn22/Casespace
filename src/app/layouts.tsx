import { useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AppShell,
  EditorShell,
  OUTLINE_SECTIONS,
  PreviewTopBar,
  ProjectShell,
  type CaseStudyLength,
  type ProjectNavKey,
} from "../components/layout";
import { AiSettingsDialog } from "../components/ai/AiSettingsDialog";
import { useAuth } from "../services/auth";
import { useProject, useStore } from "../store/AppStore";
import { MAIN_NAV_PATHS, activeMainNav, projectPath } from "./paths";

/*
  Route layouts (Guidelines.md section 3)
  BareLayout     Welcome, Login, Onboarding (full-bleed, no sidebar)
  AppLayout      App Shell with the Main Sidebar
  ProjectLayout  Project Shell for one project
  EditorLayout   Editor Shell for the case study editor
  PreviewLayout  Preview top bar only
  Each fills the screen (h-screen) and fades the new screen in (animate-dissolve, Guidelines 7)
*/

/** fades a screen in when the route changes | onboarding steps stay one screen, so the bento never flashes between steps */
function ScreenFade() {
  const { pathname } = useLocation();
  const key = pathname.startsWith("/onboarding") ? "/onboarding" : pathname;
  return (
    <div key={key} className="animate-dissolve motion-reduce:animate-none">
      <Outlet />
    </div>
  );
}

export function BareLayout() {
  return (
    <div className="h-screen w-full overflow-y-auto bg-grey-975">
      <ScreenFade />
    </div>
  );
}

export function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { state } = useStore();
  const { signOut } = useAuth();
  const [aiOpen, setAiOpen] = useState(false);
  return (
    <div className="h-screen w-full">
      <AppShell
        active={activeMainNav(pathname)}
        user={state.user ? { name: state.user.name, plan: state.user.plan, avatarSrc: state.user.avatarSrc } : undefined}
        onNavigate={(key) => navigate(MAIN_NAV_PATHS[key])}
        onNewProject={() => navigate("/projects/new")}
        onLogOut={async () => {
          // signs out of Firebase and lands on Welcome | the account's profile, projects and files stay saved for its next sign in
          await signOut().catch(() => undefined);
          navigate("/welcome", { replace: true });
        }}
        onOpenAiSettings={() => setAiOpen(true)}
        contentKey={pathname}
      >
        <ScreenFade />
      </AppShell>
      <AiSettingsDialog open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

/**
  Signed in only: first-time visitors and anyone who logged out land on Welcome
  Wraps every app screen and Onboarding | Welcome, Login and /components stay open
*/
export function RequireSession() {
  const { status } = useAuth();
  // Firebase is still reading the saved account: hold a blank screen instead of bouncing a signed-in user to Welcome
  if (status === "loading") return <div aria-busy="true" className="h-screen w-full bg-grey-975" />;
  if (status === "signedOut") return <Navigate to="/welcome" replace />;
  return <Outlet />;
}

/** Sends unknown project ids back to Projects */
export function ProjectGuard() {
  const { id } = useParams();
  const project = useProject(id);
  if (!project) return <Navigate to="/projects" replace />;
  return <Outlet />;
}

export function ProjectLayout() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const active = (pathname.split("/")[3] ?? "timeline") as ProjectNavKey;
  if (!project) return null;
  return (
    <div className="h-screen w-full">
      <ProjectShell
        projectName={project.title}
        active={active}
        onNavigate={(key) => navigate(projectPath(id, key))}
        onBack={() => navigate("/projects")}
        contentKey={pathname}
      >
        <ScreenFade />
      </ProjectShell>
    </div>
  );
}

export function EditorLayout() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const navigate = useNavigate();
  const [section, setSection] = useState<string>("Overview");
  const [length, setLength] = useState<CaseStudyLength>("Short");
  if (!project) return null;
  return (
    <div className="h-screen w-full">
      <EditorShell
        projectName={project.title}
        sections={OUTLINE_SECTIONS}
        activeSection={section}
        onSelectSection={setSection}
        onBack={() => navigate(projectPath(id, "timeline"))}
        length={length}
        onLengthChange={setLength}
        onPreview={() => navigate(projectPath(id, "preview"))}
        // the Publish modal (Editor – Publish 1429:21058) opens here once the editor is built
        onPublish={() => navigate(projectPath(id, "publish"))}
      >
        <Outlet context={{ section, length }} />
      </EditorShell>
    </div>
  );
}

export function PreviewLayout() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  return (
    <div className="flex h-screen w-full flex-col bg-grey-975">
      <PreviewTopBar title="Preview: short version" onBack={() => navigate(projectPath(id, "case-study"))} onPublish={() => navigate(projectPath(id, "publish"))} />
      <div className="flex-1 overflow-y-auto">
        <ScreenFade />
      </div>
    </div>
  );
}
