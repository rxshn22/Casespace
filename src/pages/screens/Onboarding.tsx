import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { SystemLogo } from "../../components/brand/Logo";
import { PromptGlow } from "../../components/content/Prompt";
import {
  BentoDoodleStrip,
  BentoStudy,
  BentoWebsite,
  BentoWorkFields,
  BentoWorkspace,
  ChoicePrompt,
  OnboardingBento,
  OnboardingQuestion,
  OptionsPrompt,
  TextPrompt,
  ToolsPrompt,
  type WebsiteState,
} from "../../components/content/Onboarding";
import { ProgressSystem } from "../../components/ui/Progress";
import { ONBOARDING_STEPS, stepParam } from "../../app/paths";
import {
  DEFAULT_TEMPLATES,
  QUESTIONS,
  SECTIONS,
  STEP_SECTION,
  WORK_FIELDS,
  fieldsNote,
  firstName,
  hostOf,
  siteSlug,
  suggestTemplates,
  workspaceSuggestion,
} from "../../data/onboarding";
import type { Answer, OnboardingAnswers } from "../../data/types";
import { useAuth } from "../../services/auth";
import { useStore } from "../../store/AppStore";

/*
  Onboarding (Figma Onboarding 244:1259, 11 frames) | /#/onboarding/:step, steps 1 to 5 | full-bleed (Guidelines 3e)
  Left column 372 (as Welcome): logo, the 3-bar progress, section title and text, then the question and its prompt with the glow
    1 work fields (pick or type, Skip) | 2 what you study (text, Skip) | 3 portfolio website (yes or no, Skip) |
    4 workspace name (text, no Skip) | 5 tools (pick, Skip)
  Right: the bento, filled from the user's answers as they type and pick | Skip shows that card's skipped state
  Enter or the return button saves the answer to the store and moves on | the last step saves the profile
  (so the next sign in goes Home) and lands on Home | First visit
  The steps share one screen (ScreenFade keys onboarding as one route), so only the left column changes between them
*/

const valueOf = <T,>(a: Answer<T> | undefined): T | undefined => (a && !a.skipped ? a.value : undefined);
const GHOST_FIELDS = ["User research", "UI", "UX", "Motion Design"];

export default function Onboarding() {
  const step = stepParam(useParams().step, ONBOARDING_STEPS);
  if (!step) return <Navigate to="/onboarding/1" replace />;
  return <OnboardingFlow step={step} />;
}

function OnboardingFlow({ step }: { step: number }) {
  const navigate = useNavigate();
  const { account } = useAuth();
  const { state, dispatch } = useStore();
  const saved = state.onboarding;

  /* drafts start from what was saved, so Back shows the earlier answer */
  const [fields, setFields] = useState<string[]>(valueOf(saved.fields) ?? []);
  const [study, setStudy] = useState(valueOf(saved.study) ?? "");
  const [hasSite, setHasSite] = useState<boolean | null>(valueOf(saved.website)?.has ?? null);
  const [url, setUrl] = useState(valueOf(saved.website)?.url ?? "");
  const [workspace, setWorkspace] = useState(saved.workspace ?? "");
  const [tools, setTools] = useState<string[]>(valueOf(saved.tools) ?? []);

  const first = firstName(account?.name) || firstName(account?.email?.split("@")[0]);
  const suggestion = workspaceSuggestion(first);
  const initial = (first || workspace || suggestion).charAt(0).toUpperCase();

  const save = (answers: Partial<OnboardingAnswers>) => dispatch({ type: "onboarding/answer", answers });
  const next = () => navigate(`/onboarding/${step + 1}`);
  const finish = (answers: Partial<OnboardingAnswers>) => {
    save(answers);
    const name = workspace.trim() || saved.workspace || suggestion;
    dispatch({
      type: "user/set",
      user: {
        id: account?.uid ?? "guest",
        // no name from the account (Outlook guest): the sidebar shows the workspace, the greeting goes without a name
        name: first || name,
        fullName: account?.name ?? undefined,
        email: account?.email ?? undefined,
        plan: "Free",
        avatarSrc: account?.photoUrl ?? undefined,
        workspace: name,
      },
    });
    navigate("/home/first-visit", { replace: true });
  };
  const skip = (answers: Partial<OnboardingAnswers>) => (step === ONBOARDING_STEPS ? finish(answers) : (save(answers), next()));

  /* ---------- what each card shows: the draft for the current step, the saved answer for the rest ---------- */

  const savedFields = step === 1 ? undefined : saved.fields;
  const fieldList = step === 1 ? fields : (valueOf(savedFields) ?? []);
  const fieldsStage = step !== 1 && savedFields?.skipped ? "skipped" : step !== 1 && savedFields ? "answered" : "picking";
  const fieldsNoteText =
    fieldsStage === "skipped" ? "Skipped for now, add your fields anytime from settings" : fieldList.length ? fieldsNote(fieldList) : "Pick a few on the left, or type your own";

  const studyText = step === 2 ? study.trim() : (valueOf(saved.study) ?? "");
  const studyStage = step === 2 ? "asking" : saved.study?.skipped ? "skipped" : saved.study ? "answered" : "waiting";
  const templates = studyStage === "waiting" && fieldList.length === 0 ? DEFAULT_TEMPLATES : suggestTemplates(fieldList, studyText);

  const site = step === 3 ? (hasSite === null ? undefined : { has: hasSite, url: url.trim() || undefined }) : valueOf(saved.website);
  const websiteState: WebsiteState = !site
    ? { kind: "empty" }
    : site.has
      ? site.url
        ? { kind: "linked", host: hostOf(site.url) }
        : { kind: "has" }
      : { kind: "starter", host: `${siteSlug(first)}.casespace.site` };

  const workspaceName = step === 4 ? workspace.trim() || suggestion : saved.workspace;
  const workspaceStage = step === 4 ? (workspace.trim() ? "named" : "naming") : saved.workspace ? "named" : "waiting";

  const toolList = step === 5 ? tools : (valueOf(saved.tools) ?? []);

  /* ---------- the prompt for this step ---------- */

  let prompt;
  switch (step) {
    case 1:
      prompt = (
        <OptionsPrompt
          autoFocus
          options={WORK_FIELDS}
          value={fields}
          onChange={setFields}
          onSkip={() => skip({ fields: { skipped: true } })}
          onSubmit={(list) => {
            if (!list.length) return;
            save({ fields: { skipped: false, value: list } });
            next();
          }}
        />
      );
      break;
    case 2:
      prompt = (
        <TextPrompt
          autoFocus
          label="What do you study"
          placeholder={"Type to add your own\nExample: HCI, Graphic Design etc"}
          value={study}
          onChange={setStudy}
          ready={study.trim().length > 0}
          onSkip={() => skip({ study: { skipped: true } })}
          onSubmit={() => {
            if (!study.trim()) return;
            save({ study: { skipped: false, value: study.trim() } });
            next();
          }}
        />
      );
      break;
    case 3:
      prompt = (
        <ChoicePrompt
          autoFocus
          value={hasSite}
          url={url}
          onChange={setHasSite}
          onUrl={setUrl}
          onSkip={() => skip({ website: { skipped: true } })}
          onSubmit={() => {
            if (hasSite === null) return;
            save({ website: { skipped: false, value: { has: hasSite, url: hasSite ? url.trim() || undefined : undefined } } });
            next();
          }}
        />
      );
      break;
    case 4:
      prompt = (
        <TextPrompt
          autoFocus
          label="Name your workspace"
          placeholder={`Type to add your own\nExample: ${first ? `${first}’s Design Hub` : "My Design Hub"}`}
          value={workspace}
          onChange={setWorkspace}
          ready
          onSubmit={() => {
            const name = workspace.trim() || suggestion;
            setWorkspace(name);
            save({ workspace: name });
            next();
          }}
        />
      );
      break;
    default:
      prompt = (
        <ToolsPrompt
          autoFocus
          value={tools}
          onChange={setTools}
          onSkip={() => skip({ tools: { skipped: true } })}
          onSubmit={() => {
            if (!tools.length) return;
            finish({ tools: { skipped: false, value: tools } });
          }}
        />
      );
  }

  const section = SECTIONS[STEP_SECTION[step]];
  const questionId = `onboarding-q${step}`;

  return (
    <div className="flex h-screen w-full gap-0 bg-grey-975 p-1">
      {/* Sidebar 1 (253:1780) | 372 wide, pt 28, px 4, pb 4 */}
      <aside className="flex w-[372px] shrink-0 flex-col items-center justify-between gap-8 overflow-y-auto overflow-x-hidden rounded-control bg-grey-975 px-1 pt-7 pb-1">
        <div className="flex w-[312px] flex-col gap-[72px]">
          <SystemLogo />
          <div className="flex flex-col gap-8">
            <ProgressSystem filled={section.bars} />
            <div key={section.title} className="flex flex-col gap-4 animate-dissolve motion-reduce:animate-none">
              <h1 className="whitespace-pre-line text-h2 text-grey-200">{section.title}</h1>
              <p className="text-body-xl text-grey-200">
                {section.text.map((line, i) => (
                  <span key={i} className="block whitespace-nowrap">
                    {line}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>

        {/* Prompt space (269:2915) | the question 20px in, then the prompt with the glow under it */}
        <div key={step} className="flex w-full shrink-0 flex-col gap-4 animate-dissolve motion-reduce:animate-none">
          <div className="px-[30px]">
            <OnboardingQuestion id={questionId} text={QUESTIONS[step]} />
          </div>
          <div className="relative flex flex-col px-3.5 pt-[21px] pb-4">
            <PromptGlow className="absolute inset-x-0 bottom-0 h-[148px]" />
            <div className="relative">{prompt}</div>
          </div>
        </div>
      </aside>

      <OnboardingBento
        className="flex-1"
        current={(["fields", "study", "website", "workspace", "strip"] as const)[step - 1]}
        open={{
          fields: fieldsStage !== "skipped" && fieldList.length > 0,
          study: studyStage !== "skipped" && studyStage !== "waiting" && studyText.length > 0,
          website: !!site,
          workspace: workspaceStage === "named",
          strip: toolList.length > 0,
        }}
        website={<BentoWebsite state={websiteState} />}
        workspace={
          <BentoWorkspace
            initial={initial}
            photo={account?.photoUrl ?? undefined}
            name={workspaceName ?? "Your\nworkspace"}
            stage={workspaceStage}
            counts={{ caseStudies: state.projects.length, drafts: 0, website: site ? 1 : 0, assets: state.files.length }}
          />
        }
        study={<BentoStudy initial={initial} photo={account?.photoUrl ?? undefined} stage={studyStage} text={studyText} templates={templates} />}
        fields={<BentoWorkFields fields={fieldList} stage={fieldsStage} note={fieldsNoteText} ghosts={GHOST_FIELDS} />}
        strip={<BentoDoodleStrip picking={step === 5} tools={toolList} />}
      />
    </div>
  );
}
