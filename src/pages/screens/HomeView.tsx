import { useNavigate } from "react-router-dom";
import { ArrowDownToLine, FileSearch, Folder, RefreshCw, Signpost, Sparkles, SquarePen } from "lucide-react";
import { ChatComposer, type ComposerMessage } from "../../components/content/Chat";
import { ActionCard, RecentItem } from "../../components/content/Cards";
import { Button } from "../../components/ui/Button";
import { projectPath } from "../../app/paths";
import { handOff, modeFor } from "../../services/composerHandoff";
import { useStore } from "../../store/AppStore";

/*
  Home (289:3757) and Home | First visit (1337:14067) | App Shell, Home highlighted
  Centred 720 column: greeting (H2 grey-200), "What are you working on today?", Chat Composer with Project and Source pills
  Home: "Continue where you left off" with the most recent project (only when there is one), then 4 Action Cards
  First visit: "How Casespace works" card with 3 Action Cards, then New project (Primary) and Start from Figma (Accent)
  Sending opens the AI conversation for what was asked (services/composerHandoff: files | review | short)
  Type one step up from the frame where it read small (asked for): subtitle Body XL, section label Label L
*/

export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const icon = (Icon: typeof Folder) => <Icon size={18} strokeWidth={1.75} />;

export function HomeView({ firstVisit }: { firstVisit?: boolean }) {
  const navigate = useNavigate();
  const { state } = useStore();
  // the greeting uses the person's first name only, never the workspace name a guest's profile falls back to
  const name = state.user && state.user.name !== state.user.workspace ? state.user.name : undefined;

  const projects = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const recent = projects[0];
  const toRecover = recent ? state.decisions.filter((d) => d.projectId === recent.id && !d.reason.trim()).length : 0;
  const recentFiles = recent ? state.files.filter((f) => f.projectId === recent.id).length : 0;
  const recentMeta = !recent
    ? ""
    : toRecover > 0
      ? `${toRecover} ${toRecover === 1 ? "decision" : "decisions"} to recover`
      : `${recentFiles} ${recentFiles === 1 ? "file" : "files"}`;

  const send = (message: ComposerMessage) => {
    handOff(message);
    navigate(`/ai/${modeFor(message.text)}`);
  };

  return (
    <div className="flex min-h-full flex-col items-center px-10 pt-[120px] pb-16">
      <div className="flex w-full max-w-[720px] flex-col items-center">
        <h1 className="text-center text-h2 text-grey-200">{name ? `${greeting()}, ${name}` : greeting()}</h1>
        <p className="mt-3 text-center text-body-xl text-grey-300">What are you working on today?</p>

        <ChatComposer
          className="mt-8"
          placeholder={firstVisit ? "Describe a class project, paste a Figma link, or drop files here" : "Describe a project, paste a link, or drop files here"}
          projects={projects.map((p) => p.title)}
          onNewProject={() => navigate("/projects/new")}
          onConnect={() => navigate("/connections")}
          onSend={send}
        />

        {firstVisit ? (
          <>
            <section aria-labelledby="how-it-works" className="mt-10 flex w-full flex-col gap-5 rounded-tile border border-grey-800 bg-grey-900 p-6">
              <h2 id="how-it-works" className="text-h4 text-grey-100">
                How Casespace works
              </h2>
              <div className="flex gap-3">
                <ActionCard fill icon={icon(ArrowDownToLine)} title="Add your files" description="Bring in Figma links, notes and research from the class" onClick={() => navigate("/projects/new")} />
                <ActionCard fill icon={icon(Signpost)} title="Recover decisions" description="Answer a few questions about why you made each choice" onClick={() => navigate("/recover")} />
                <ActionCard
                  fill
                  icon={icon(Sparkles)}
                  title="Write and publish"
                  description="Shape the case study, then share it to your portfolio"
                  onClick={() => navigate(recent ? projectPath(recent.id, "case-study") : "/projects/new")}
                />
              </div>
            </section>
            <div className="mt-10 flex gap-3">
              <Button variant="primary" onClick={() => navigate("/projects/new")}>
                New project
              </Button>
              <Button variant="accent" icon={<RefreshCw size={16} strokeWidth={2} />} onClick={() => navigate("/start-from-figma")}>
                Start from Figma
              </Button>
            </div>
          </>
        ) : (
          <>
            {recent && (
              <section aria-labelledby="continue" className="mt-10 flex w-full flex-col gap-3">
                <h2 id="continue" className="text-label-l text-grey-300">
                  Continue where you left off
                </h2>
                <RecentItem icon={icon(Folder)} title={recent.title} meta={recentMeta} onClick={() => navigate(projectPath(recent.id, toRecover > 0 ? "decisions" : "timeline"))} />
              </section>
            )}
            <div className="mt-6 grid w-full grid-cols-4 gap-3">
              <ActionCard fill icon={icon(ArrowDownToLine)} title="Start from Figma" description="Pull your frames and notes into a new project" onClick={() => navigate("/start-from-figma")} />
              <ActionCard fill icon={icon(Signpost)} title="Recover decisions" description="Guided questions from your files to recover why you made each choice" onClick={() => navigate("/recover")} />
              <ActionCard fill icon={icon(FileSearch)} title="Review a case study" description="Paste a link or a doc and get suggestions on it" onClick={() => navigate("/review")} />
              <ActionCard fill icon={icon(SquarePen)} title="Share a quick version" description="Turn a case study into a LinkedIn post, résumé bullets or a portfolio blurb" onClick={() => navigate("/short-version")} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
