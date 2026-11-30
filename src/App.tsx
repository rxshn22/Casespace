import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import {
  AppLayout,
  BareLayout,
  EditorLayout,
  PreviewLayout,
  ProjectGuard,
  ProjectLayout,
  RequireSession,
} from "./app/layouts";

/*
  Routes (Guidelines.md section 5) | HashRouter in main.tsx, so URLs are /#/... and work on GitHub Pages
  No session (first visit or after Log out): every app screen lands on Welcome | Welcome, Login and /components are open
  Shell per route (Guidelines 3):
  - Welcome, Login, Onboarding: full-bleed, no sidebar
  - everything under the Main Sidebar: App Shell
  - /projects/:id/... : Project Shell, except case-study (Editor Shell) and preview (top bar only)
  Each screen loads on its own (lazy), so the first visit only downloads what it shows
*/

const s = {
  Welcome: lazy(() => import("./pages/screens/Welcome")),
  Login: lazy(() => import("./pages/screens/Login")),
  Onboarding: lazy(() => import("./pages/screens/Onboarding")),
  Home: lazy(() => import("./pages/screens/Home")),
  HomeFirstVisit: lazy(() => import("./pages/screens/HomeFirstVisit")),
  AiConversation: lazy(() => import("./pages/screens/AiConversation")),
  StartFromFigma: lazy(() => import("./pages/screens/StartFromFigma")),
  Projects: lazy(() => import("./pages/screens/Projects")),
  NewProject: lazy(() => import("./pages/screens/NewProject")),
  ProjectTimeline: lazy(() => import("./pages/screens/ProjectTimeline")),
  RecoverDecisions: lazy(() => import("./pages/screens/RecoverDecisions")),
  Contribution: lazy(() => import("./pages/screens/Contribution")),
  CaseStudyEditor: lazy(() => import("./pages/screens/CaseStudyEditor")),
  Preview: lazy(() => import("./pages/screens/Preview")),
  Visuals: lazy(() => import("./pages/screens/Visuals")),
  Publish: lazy(() => import("./pages/screens/Publish")),
  RecoverStart: lazy(() => import("./pages/screens/RecoverStart")),
  RecoverQuestion: lazy(() => import("./pages/screens/RecoverQuestion")),
  RecoverRationale: lazy(() => import("./pages/screens/RecoverRationale")),
  DecisionLog: lazy(() => import("./pages/screens/DecisionLog")),
  ReviewStart: lazy(() => import("./pages/screens/ReviewStart")),
  Review: lazy(() => import("./pages/screens/Review")),
  ShortVersion: lazy(() => import("./pages/screens/ShortVersion")),
  Community: lazy(() => import("./pages/screens/Community")),
  TemplateDetails: lazy(() => import("./pages/screens/TemplateDetails")),
  Connections: lazy(() => import("./pages/screens/Connections")),
  PortfolioTemplates: lazy(() => import("./pages/screens/PortfolioTemplates")),
  PortfolioSite: lazy(() => import("./pages/screens/PortfolioSite")),
  StyleKit: lazy(() => import("./pages/screens/StyleKit")),
  SiteFull: lazy(() => import("./pages/screens/SiteFull")),
  /* component library with sample data, for checking against Figma */
  Components: lazy(() => import("./pages/ComponentsPage")),
};

export default function App() {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-grey-975" />}>
      <Routes>
        {/* full-bleed, open to everyone */}
        <Route element={<BareLayout />}>
          <Route path="welcome" element={<s.Welcome />} />
          <Route path="login" element={<s.Login />} />
        </Route>

        {/* everything below needs a session: no session lands on Welcome */}
        <Route element={<RequireSession />}>
          <Route element={<BareLayout />}>
            <Route
              path="onboarding"
              element={<Navigate to="/onboarding/1" replace />}
            />
            <Route path="onboarding/:step" element={<s.Onboarding />} />
            {/* the portfolio site full page, opened by View site */}
            <Route path="site" element={<s.SiteFull />} />
          </Route>

          {/* App Shell */}
          <Route element={<AppLayout />}>
            <Route index element={<s.Home />} />
            <Route path="home" element={<Navigate to="/" replace />} />
            <Route path="home/first-visit" element={<s.HomeFirstVisit />} />
            <Route path="ai" element={<Navigate to="/ai/files" replace />} />
            <Route path="ai/:mode" element={<s.AiConversation />} />
            <Route path="start-from-figma" element={<s.StartFromFigma />} />
            <Route path="projects" element={<s.Projects />} />
            <Route path="projects/new" element={<s.NewProject />} />
            <Route path="recover" element={<s.RecoverStart />} />
            <Route
              path="recover/q"
              element={<Navigate to="/recover/q/1" replace />}
            />
            <Route path="recover/q/:n" element={<s.RecoverQuestion />} />
            <Route path="recover/rationale" element={<s.RecoverRationale />} />
            <Route path="decision-log" element={<s.DecisionLog />} />
            <Route path="review" element={<s.ReviewStart />} />
            <Route path="review/:id" element={<s.Review />} />
            <Route path="short-version" element={<s.ShortVersion />} />
            <Route path="community" element={<s.Community />} />
            <Route
              path="community/:templateId"
              element={<s.TemplateDetails />}
            />
            <Route path="connections" element={<s.Connections />} />
            <Route path="portfolio" element={<s.PortfolioTemplates />} />
            <Route path="portfolio/site" element={<s.PortfolioSite />} />
            <Route path="style-kit" element={<s.StyleKit />} />
          </Route>

          {/* one project | unknown ids go back to Projects */}
          <Route path="projects/:id" element={<ProjectGuard />}>
            <Route index element={<Navigate to="timeline" replace />} />
            <Route element={<ProjectLayout />}>
              <Route path="timeline" element={<s.ProjectTimeline />} />
              <Route path="decisions" element={<s.RecoverDecisions />} />
              <Route path="contribution" element={<s.Contribution />} />
              <Route path="visuals" element={<s.Visuals />} />
              <Route path="publish" element={<s.Publish />} />
            </Route>
            <Route element={<EditorLayout />}>
              <Route path="case-study" element={<s.CaseStudyEditor />} />
            </Route>
            <Route element={<PreviewLayout />}>
              <Route path="preview" element={<s.Preview />} />
            </Route>
          </Route>
        </Route>

        <Route path="components" element={<s.Components />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
