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
    /*
      polish (asked for, same design): a soft blue and pink aurora drifts behind the greeting, the name picks up the brand
      gradient, the Welcome glow runs along the bottom of the screen, blocks rise in one after
      another and the cards lift on hover | all still with reduced motion
    */
    <div className="relative -m-10 flex min-h-[calc(100vh-8px)] flex-col items-center overflow-hidden px-20 pt-[160px] pb-40">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[460px] overflow-hidden"
        style={{ maskImage: "linear-gradient(to bottom, transparent 0%, black 35%, black 55%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 35%, black 55%, transparent 100%)" }}
      >
        <div className="absolute left-1/2 top-[40px] h-[260px] w-[520px] -translate-x-[70%] rounded-full bg-secondary-400 opacity-[0.10] blur-[90px] animate-glow-drift-right motion-reduce:animate-none" />
        <div className="absolute left-1/2 top-[70px] h-[240px] w-[560px] -translate-x-[20%] rounded-full bg-primary-400 opacity-[0.12] blur-[90px] animate-glow-drift-left motion-reduce:animate-none" />
      </div>

      {/* the Welcome glow along the bottom of the screen (asked for): pink drifting right, blue drifting left, their tops
          rising out of the bottom edge | same drift, sway and pulse as the Welcome prompt glow */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden">
        <div className="absolute bottom-[-56px] left-[8%] h-24 w-[46%] animate-glow-drift-right motion-reduce:animate-none">
          <div className="size-full rounded-full bg-secondary-400 opacity-70 blur-[48px] animate-glow-pulse-pink motion-reduce:animate-none" />
        </div>
        <div className="absolute bottom-[-56px] right-[8%] h-24 w-[46%] animate-glow-drift-left motion-reduce:animate-none">
          <div className="size-full rounded-full bg-primary-400 opacity-60 blur-[48px] animate-glow-pulse-blue motion-reduce:animate-none" />
        </div>
      </div>

      <div className="relative flex w-full max-w-[720px] flex-col items-center">
        <h1 className="text-center text-h2 text-grey-200 animate-rise motion-reduce:animate-none">
          {greeting()}
          {name && (
            <>
              {", "}
              <span className="bg-gradient-to-r from-primary-200 via-grey-000 to-secondary-200 bg-clip-text text-transparent">{name}</span>
            </>
          )}
        </h1>
        <p className="mt-3 text-center text-body-xl text-grey-300 animate-rise motion-reduce:animate-none" style={{ animationDelay: "70ms" }}>
          What are you working on today?
        </p>

        <div className="relative mt-8 w-full animate-rise motion-reduce:animate-none" style={{ animationDelay: "140ms" }}>
          <ChatComposer
          className="relative shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)]"
          placeholder={firstVisit ? "Describe a class project, paste a Figma link, or drop files here" : "Describe a project, paste a link, or drop files here"}
          projects={projects.map((p) => p.title)}
          onNewProject={() => navigate("/projects/new")}
          onConnect={() => navigate("/connections")}
          onSend={send}
          />
        </div>

        {firstVisit ? (
          <>
            <section aria-labelledby="how-it-works" className="mt-10 flex w-full flex-col gap-5 rounded-tile border border-grey-800 bg-grey-900 p-6 animate-rise motion-reduce:animate-none" style={{ animationDelay: "210ms" }}>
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
            <div className="mt-6 grid w-full grid-cols-4 gap-3 animate-rise motion-reduce:animate-none" style={{ animationDelay: "210ms" }}>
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
