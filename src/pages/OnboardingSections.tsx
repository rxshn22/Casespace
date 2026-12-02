import { useState } from "react";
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
} from "../components/content/Onboarding";
import { ProgressSystem } from "../components/ui/Progress";
import { ONBOARDING_SAMPLE as S } from "../data/sample";
import { WORK_FIELDS, fieldsNote, suggestTemplates } from "../data/onboarding";
import { Section, Spec } from "./LayoutSections";

/* /components | Onboarding (Figma 244:1259) with Sam's sample answers from step 4b */

export const ONBOARDING_SECTIONS = [{ id: "onboarding", title: "Onboarding" }] as const;

export function OnboardingSections() {
  const [fields, setFields] = useState<string[]>(S.fields);
  const [study, setStudy] = useState(S.study);
  const [has, setHas] = useState<boolean | null>(true);
  const [url, setUrl] = useState(S.site);
  const [tools, setTools] = useState<string[]>(S.tools);
  const [sent, setSent] = useState<string | null>(null);
  const done = (what: string) => () => setSent(what);

  return (
    <Section id="onboarding" title="Onboarding">
      <Spec name="Progress system and Question" node="259:1564 | 264:2652" note="Steps 1 to 3 fill one bar, step 4 two, step 5 three | question in Body XL under a 42px ring">
        <ProgressSystem filled={2} />
        <OnboardingQuestion text={"What best describes your\nwork in design?"} />
      </Spec>

      <Spec name="Onboarding Prompt" node="259:1825" note="Presets in primary tint, your own typed ones grey-000 with x | Enter adds what you typed, Enter again or return moves on | border grey-100 while typing">
        <div className="w-[336px] max-w-full">
          <OptionsPrompt options={WORK_FIELDS} value={fields} onChange={setFields} onSubmit={(l) => setSent(`Fields | ${l.join(", ")}`)} onSkip={done("Skipped fields")} />
        </div>
        {sent && <span className="text-body-s text-grey-300">{sent}</span>}
      </Spec>

      <Spec name="Onboarding Prompt 2 and 4" node="269:3293 | 279:2260" note="One line, placeholder on two lines | 4 has no Skip">
        <div className="w-[336px] max-w-full">
          <TextPrompt label="What do you study" placeholder={"Type to add your own\nExample: HCI, Graphic Design etc"} value={study} onChange={setStudy} ready={!!study.trim()} onSubmit={done(`Study | ${study}`)} onSkip={done("Skipped study")} />
        </div>
      </Spec>

      <Spec name="Onboarding Prompt 3" node="273:1331" note="Yes or No in primary tint | Yes adds a link field (not in Figma) so the website card shows the user's real site">
        <div className="w-[336px] max-w-full">
          <ChoicePrompt value={has} url={url} onChange={setHas} onUrl={setUrl} onSubmit={done(`Website | ${has ? url || "yes" : "starter"}`)} onSkip={done("Skipped website")} />
        </div>
      </Spec>

      <Spec name="Onboarding Prompt 5" node="289:2711" note="Option Chip 2 with tool logos, picked ones grey-000">
        <div className="w-[336px] max-w-full">
          <ToolsPrompt value={tools} onChange={setTools} onSubmit={done(`Tools | ${tools.join(", ")}`)} onSkip={done("Skipped tools")} />
        </div>
      </Spec>

      <Spec
        name="Portfolio Grid Bento"
        node="281:2849"
        wide
        note="Fills in from the answers above | website: empty, linked, has, starter | workspace: waiting, naming, named | study: waiting, asking, answered, skipped | fields: picking, answered, skipped | strip: tools at step 5"
      >
        <div className="h-[860px] w-full overflow-hidden rounded-field bg-grey-975">
          <OnboardingBento
            current="strip"
            open={{ fields: true, study: true, website: true, workspace: true, strip: true }}
            website={<BentoWebsite state={has === null ? { kind: "empty" } : has ? (url ? { kind: "linked", host: url } : { kind: "has" }) : { kind: "starter", host: "sam.casespace.site" }} />}
            workspace={<BentoWorkspace initial="S" name={S.workspace} stage="named" counts={{ caseStudies: 0, drafts: 0, website: 1, assets: 0 }} />}
            study={<BentoStudy initial="S" stage={study.trim() ? "answered" : "skipped"} text={study} templates={suggestTemplates(fields, study)} />}
            fields={<BentoWorkFields fields={fields} stage={fields.length ? "answered" : "skipped"} note={fields.length ? fieldsNote(fields) : "Skipped for now, add your fields anytime from settings"} ghosts={["User research", "UI", "UX", "Motion Design"]} />}
            strip={<BentoDoodleStrip picking tools={tools} />}
          />
        </div>
      </Spec>
    </Section>
  );
}
