import { useState, type ReactNode } from "react";
import { Folder, Home, RefreshCw, Users } from "lucide-react";
import {
  Button,
  Checkbox,
  ColorSwatch,
  ContextPill,
  Count,
  FollowUpChip,
  FontMenu,
  IconButton,
  Loader,
  MenuItem,
  NavItem,
  NewProjectButton,
  OptionChip,
  PersonChip,
  PrimaryButton,
  ProgressBar,
  ProgressSystem,
  ProjectDropdown,
  Radio,
  SearchField,
  SecondaryButton,
  Segment,
  SegmentedControl,
  SelectField,
  SendButton,
  SourceDropdown,
  SourceItem,
  Stage,
  StepItem,
  StepProgress,
  TabItem,
  Tag,
  TextField,
  Toggle,
  ToggleRow,
  FONT_OPTIONS,
  type SecondaryButtonState,
} from "../components/ui";
import { FigmaLogo } from "../components/icons/BrandIcons";
import { LAYOUT_SECTIONS, LayoutSections } from "./LayoutSections";
import { FEEDBACK_SECTIONS, FeedbackSections } from "./FeedbackSections";
import { ONBOARDING_SECTIONS, OnboardingSections } from "./OnboardingSections";

/* ---------- page scaffolding ---------- */

const SECTIONS = [
  { id: "buttons", title: "Buttons" },
  { id: "controls", title: "Controls" },
  { id: "menus", title: "Select and menus" },
  { id: "inputs", title: "Inputs and chips" },
  { id: "context", title: "Context pills" },
  { id: "progress", title: "Progress and loading" },
  ...LAYOUT_SECTIONS,
  ...FEEDBACK_SECTIONS,
  ...ONBOARDING_SECTIONS,
] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="mb-4 text-overline-s uppercase text-grey-400">{title}</h2>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{children}</div>
    </section>
  );
}

function Spec({ name, node, note, wide, children }: { name: string; node: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <article className={`flex flex-col gap-5 rounded-card border border-grey-700 bg-grey-900 p-6 ${wide ? "xl:col-span-2" : ""}`}>
      <header className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-h5 text-grey-000">{name}</h3>
          <span className="text-label-xs text-grey-500">Figma {node}</span>
        </div>
        {note && <p className="text-body-s text-grey-300">{note}</p>}
      </header>
      {children}
    </article>
  );
}

function Variant({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-label-xs text-grey-500">{label}</span>
      {children}
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-6">{children}</div>;
}

/* ---------- page ---------- */

const SECONDARY_STATES: SecondaryButtonState[] = ["Default", "Hover", "Danger", "Quiet", "Quiet Hover", "Accent"];
const WORD_OPTIONS = ["150 words", "300 words", "500 words"] as const;
const SWATCHES = [
  { label: "Yellow 400", color: "var(--yellow-400)" },
  { label: "Primary 400", color: "var(--primary-400)" },
  { label: "Secondary 400", color: "var(--secondary-400)" },
  { label: "Green 300", color: "var(--green-300)" },
];

export default function ComponentsPage() {
  const [checks, setChecks] = useState({ a: true, b: false });
  const [radio, setRadio] = useState("a");
  const [toggles, setToggles] = useState({ a: true, b: false, row1: true, row2: false });
  const [words, setWords] = useState<(typeof WORD_OPTIONS)[number]>("150 words");
  const [tab, setTab] = useState("Templates");
  const [font, setFont] = useState("Fraunces");
  const [menuFont, setMenuFont] = useState("Fraunces");
  const [swatch, setSwatch] = useState(0);
  const [chips, setChips] = useState<Record<string, boolean>>({ UI: true, UX: false, Motion: false });
  const [tools, setTools] = useState<Record<string, boolean>>({ Figma: true, Framer: false });
  const [project, setProject] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [dropProject, setDropProject] = useState<string | null>("Student commute app");
  const [dropSource, setDropSource] = useState<string | null>("Figma");
  const [question, setQuestion] = useState(2);
  const [nav, setNav] = useState("Home");

  return (
    <div className="min-h-screen bg-grey-975 p-1">
      <div className="mx-auto flex min-h-[calc(100vh-8px)] max-w-[1452px] gap-0 rounded-panel bg-grey-950">
        {/* left index */}
        <aside className="sticky top-1 hidden h-[calc(100vh-8px)] w-56 shrink-0 flex-col gap-6 border-r border-grey-700 p-5 lg:flex">
          <div className="flex items-center gap-2">
            <span className="flex size-[22px] items-center justify-center rounded-full border-2 border-primary-400" aria-hidden="true" />
            <span className="font-logo text-logo-m text-grey-000">casespace</span>
          </div>
          <nav className="flex flex-col gap-1">
            <span className="mb-1 text-overline-s uppercase text-grey-500">Components</span>
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#/components`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-control px-2 py-1.5 text-label-m text-grey-300 transition-colors duration-hover ease-out hover:bg-grey-900 hover:text-grey-000">
                {s.title}
              </a>
            ))}
          </nav>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-10 p-10">
          <header className="flex flex-col gap-2">
            <h1 className="text-h2 text-grey-000">Component library</h1>
            <p className="text-body-l text-grey-300">Every component from the Figma Components section, built on the Casespace tokens | Hover, click and type to try the states</p>
          </header>

          {/* ---------------- Buttons ---------------- */}
          <Section id="buttons" title="Buttons">
            <Spec name="Primary Button" node="372:2622" note="The one main action per view | primary-400 fill, hover primary-300">
              <Row>
                <Variant label="Default">
                  <PrimaryButton>Create project</PrimaryButton>
                </Variant>
                <Variant label="Hover">
                  <PrimaryButton forceHover>Create project</PrimaryButton>
                </Variant>
              </Row>
            </Spec>

            <Spec name="Secondary Button" node="372:2639" note="Neutral for utility, Accent for the next forward action, Danger for Cancel and Reject, Quiet for Edit and Log out">
              <Row>
                {SECONDARY_STATES.map((s) => (
                  <Variant key={s} label={s}>
                    <SecondaryButton state={s} icon={<RefreshCw />}>
                      Button
                    </SecondaryButton>
                  </Variant>
                ))}
              </Row>
            </Spec>

            <Spec name="Button hierarchy" node="Guidelines 2" note="All six roles together, as they read in a modal or footer" wide>
              <Row>
                <Button variant="primary">Publish</Button>
                <Button variant="accent">Preview</Button>
                <Button variant="neutral">Skip</Button>
                <Button variant="danger">Cancel</Button>
                <Button variant="quiet">Edit</Button>
                <Button variant="text">Dismiss</Button>
              </Row>
            </Spec>

            <Spec name="Button 3" node="289:3739" note="New Project button at the top of the sidebar">
              <Row>
                <Variant label="Default">
                  <NewProjectButton />
                </Variant>
                <Variant label="Hover">
                  <NewProjectButton forceHover />
                </Variant>
              </Row>
            </Spec>

            <Spec name="Button 4 | Nav item" node="304:4473" note="40 high, 18px icon | Selected uses the primary tint">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="Default">
                    <NavItem className="w-44" icon={<Home />} label="Page" forceState="rest" />
                  </Variant>
                  <Variant label="Hover">
                    <NavItem className="w-44" icon={<Home />} label="Page" forceState="hover" />
                  </Variant>
                  <Variant label="Selected">
                    <NavItem className="w-44" icon={<Home />} label="Page" forceState="selected" />
                  </Variant>
                </Row>
                <Variant label="Try it">
                  <div className="flex w-56 flex-col gap-1 rounded-card bg-grey-975 p-2">
                    {[
                      { label: "Home", icon: <Home /> },
                      { label: "Projects", icon: <Folder /> },
                      { label: "Community", icon: <Users /> },
                    ].map((n) => (
                      <NavItem key={n.label} icon={n.icon} label={n.label} selected={nav === n.label} onClick={() => setNav(n.label)} />
                    ))}
                  </div>
                </Variant>
              </div>
            </Spec>

            <Spec name="Icon Button and Send Button" node="182:1030 | 342:182941">
              <Row>
                <Variant label="Icon Button">
                  <IconButton />
                </Variant>
                <Variant label="Icon Button hover">
                  <IconButton forceHover />
                </Variant>
                <Variant label="Send">
                  <SendButton />
                </Variant>
                <Variant label="Send hover">
                  <SendButton forceHover />
                </Variant>
              </Row>
            </Spec>
          </Section>

          {/* ---------------- Controls ---------------- */}
          <Section id="controls" title="Controls">
            <Spec name="Checkbox and Radio" node="353:3119 | 1344:6">
              <Row>
                <Variant label="Checked">
                  <Checkbox checked={checks.a} onChange={(v) => setChecks((c) => ({ ...c, a: v }))} label="Checkbox A" />
                </Variant>
                <Variant label="Unchecked">
                  <Checkbox checked={checks.b} onChange={(v) => setChecks((c) => ({ ...c, b: v }))} label="Checkbox B" />
                </Variant>
                <Variant label="Selected">
                  <Radio selected={radio === "a"} onSelect={() => setRadio("a")} label="Radio A" />
                </Variant>
                <Variant label="Not selected">
                  <Radio selected={radio === "b"} onSelect={() => setRadio("b")} label="Radio B" />
                </Variant>
              </Row>
            </Spec>

            <Spec name="Toggle and Toggle Row" node="1265:15044 | 1270:15046">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="On">
                    <Toggle on={toggles.a} onChange={(v) => setToggles((t) => ({ ...t, a: v }))} label="Toggle A" />
                  </Variant>
                  <Variant label="Off">
                    <Toggle on={toggles.b} onChange={(v) => setToggles((t) => ({ ...t, b: v }))} label="Toggle B" />
                  </Variant>
                </Row>
                <div className="w-[332px]">
                  <ToggleRow label="Read files you choose" on={toggles.row1} onChange={(v) => setToggles((t) => ({ ...t, row1: v }))} />
                  <ToggleRow label="Write back comments" on={toggles.row2} onChange={(v) => setToggles((t) => ({ ...t, row2: v }))} />
                </div>
              </div>
            </Spec>

            <Spec name="Segment and Segmented Control" node="436:3886 | 441:3891">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="Selected">
                    <Segment label="150 words" selected />
                  </Variant>
                  <Variant label="Default">
                    <Segment label="300 words" />
                  </Variant>
                </Row>
                <Variant label="Segmented Control">
                  <SegmentedControl label="Length" options={WORD_OPTIONS} value={words} onChange={setWords} />
                </Variant>
              </div>
            </Spec>

            <Spec name="Tab Item" node="1153:11580">
              <div className="flex gap-6" role="tablist">
                {[
                  { label: "Templates", count: 248 },
                  { label: "Layouts", count: 96 },
                  { label: "Case studies", count: 41 },
                  { label: "Saved" },
                ].map((t) => (
                  <TabItem key={t.label} label={t.label} count={t.count} selected={tab === t.label} onSelect={() => setTab(t.label)} />
                ))}
              </div>
            </Spec>
          </Section>

          {/* ---------------- Select and menus ---------------- */}
          <Section id="menus" title="Select and menus">
            <Spec name="Select Field" node="1001:9969" note="Click to open the menu, Esc or click outside to close">
              <div className="flex flex-col gap-4">
                <Variant label="Try it">
                  <SelectField label="Heading font" options={FONT_OPTIONS} value={font} onChange={setFont} />
                </Variant>
              </div>
            </Spec>

            <Spec name="Menu Item" node="1016:9972">
              <div className="flex w-[310px] flex-col gap-2">
                <Variant label="Default">
                  <MenuItem label="Instrument Sans" />
                </Variant>
                <Variant label="Hover">
                  <MenuItem label="Instrument Sans" forceHover />
                </Variant>
                <Variant label="Selected">
                  <MenuItem label="Instrument Sans" selected />
                </Variant>
              </div>
            </Spec>

            <Spec name="Font Menu" node="1026:9990">
              <FontMenu value={menuFont} onChange={setMenuFont} />
            </Spec>

            <Spec name="Color Swatch" node="1007:9971" note="The swatch color comes from the style kit">
              <div role="radiogroup" aria-label="Accent colour" className="flex gap-3">
                {SWATCHES.map((s, i) => (
                  <ColorSwatch key={s.label} label={s.label} color={s.color} selected={swatch === i} onSelect={() => setSwatch(i)} />
                ))}
              </div>
            </Spec>
          </Section>

          {/* ---------------- Inputs and chips ---------------- */}
          <Section id="inputs" title="Inputs and chips">
            <Spec name="Text Field" node="372:2656">
              <div className="flex flex-col gap-4">
                <Variant label="Default">
                  <TextField label="Figma link" placeholder="Paste a Figma link" />
                </Variant>
                <Variant label="Focused">
                  <TextField label="Figma link" defaultValue="figma.com/design/commute-app-v3" forceFocus />
                </Variant>
              </div>
            </Spec>

            <Spec name="Search Field" node="507:4358">
              <SearchField />
            </Spec>

            <Spec name="Option Chip and Option Chip 2" node="259:1632 | 281:3058" note="Click to select, the x removes a chip">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="Default">
                    <OptionChip label="Option" />
                  </Variant>
                  <Variant label="Hover">
                    <OptionChip label="Option" forceHover />
                  </Variant>
                  <Variant label="Selected">
                    <OptionChip label="Option" selected />
                  </Variant>
                </Row>
                <Variant label="Try it">
                  <div className="flex flex-wrap gap-2">
                    {Object.keys(chips).map((k) => (
                      <OptionChip key={k} label={k} selected={chips[k]} onToggle={() => setChips((c) => ({ ...c, [k]: !c[k] }))} />
                    ))}
                    {Object.keys(tools).map((k) => (
                      <OptionChip
                        key={k}
                        label={k}
                        icon={<FigmaLogo size={16} />}
                        selected={tools[k]}
                        onToggle={() => setTools((c) => ({ ...c, [k]: !c[k] }))}
                        onRemove={() => setTools((c) => { const n = { ...c }; delete n[k]; return n; })}
                      />
                    ))}
                  </div>
                </Variant>
              </div>
            </Spec>

            <Spec name="Tag and Count" node="379:2860 | 565:5583">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="Neutral">
                    <Tag>Tag</Tag>
                  </Variant>
                  <Variant label="Warning">
                    <Tag tone="Warning">Structure</Tag>
                  </Variant>
                  <Variant label="Impact">
                    <Tag tone="Impact">Impact</Tag>
                  </Variant>
                  <Variant label="Success">
                    <Tag tone="Success">Applied</Tag>
                  </Variant>
                </Row>
                <Row>
                  <Variant label="Count">
                    <Count>14</Count>
                  </Variant>
                  <Variant label="Success">
                    <Count tone="Success">14</Count>
                  </Variant>
                  <Variant label="Warning">
                    <Count tone="Warning">14</Count>
                  </Variant>
                </Row>
              </div>
            </Spec>

            <Spec name="Person Chip and Follow-up Chip" node="640:6912 | 1101:10779">
              <div className="flex flex-col gap-4">
                <Row>
                  <PersonChip name="You" />
                  <PersonChip name="Teammate A" />
                  <PersonChip name="Teammate B" />
                </Row>
                <Row>
                  <FollowUpChip>Create a project from these files</FollowUpChip>
                  <FollowUpChip>Tag my contribution</FollowUpChip>
                </Row>
              </div>
            </Spec>
          </Section>

          {/* ---------------- Context pills ---------------- */}
          <Section id="context" title="Context pills">
            <Spec name="Context Pill" node="342:182904" note="Click a pill, the dropdown opens below it | Pick a value to see the filled state" wide>
              <div className="flex flex-col gap-6">
                <Row>
                  <Variant label="Project | Default">
                    <ContextPill type="Project" value={null} onChange={() => {}} />
                  </Variant>
                  <Variant label="Project | Hover">
                    <ContextPill type="Project" value={null} onChange={() => {}} forceState="hover" />
                  </Variant>
                  <Variant label="Project | Value">
                    <ContextPill type="Project" value="Student commute app" onChange={() => {}} />
                  </Variant>
                  <Variant label="Source | Default">
                    <ContextPill type="Source" value={null} onChange={() => {}} />
                  </Variant>
                  <Variant label="Source | Figma">
                    <ContextPill type="Source" value="Figma" onChange={() => {}} />
                  </Variant>
                  <Variant label="Source | Google Drive">
                    <ContextPill type="Source" value="Google Drive" onChange={() => {}} />
                  </Variant>
                </Row>
                <Variant label="Try it">
                  <div className="flex min-h-[300px] items-start gap-2">
                    <ContextPill type="Project" value={project} onChange={setProject} />
                    <ContextPill type="Source" value={source} onChange={setSource} />
                  </div>
                </Variant>
              </div>
            </Spec>

            <Spec name="Project Dropdown" node="1827:30006" note="Search filters the list">
              <ProjectDropdown value={dropProject} onChange={setDropProject} />
            </Spec>

            <Spec name="Source Dropdown and Source Item" node="1827:30045 | 1827:29983">
              <div className="flex flex-wrap items-start gap-6">
                <SourceDropdown value={dropSource} onChange={setDropSource} />
                <div className="flex w-[232px] flex-col gap-2">
                  <Variant label="Default">
                    <SourceItem label="Figma" icon={<FigmaLogo />} />
                  </Variant>
                  <Variant label="Hover">
                    <SourceItem label="Figma" icon={<FigmaLogo />} forceHover />
                  </Variant>
                  <Variant label="Selected">
                    <SourceItem label="Figma" icon={<FigmaLogo />} selected />
                  </Variant>
                </div>
              </div>
            </Spec>
          </Section>

          {/* ---------------- Progress and loading ---------------- */}
          <Section id="progress" title="Progress and loading">
            <Spec name="Loader" node="149:439">
              <Loader />
            </Spec>

            <Spec name="Progress Bar" node="259:1554 | 259:1564" note="Single bar and the three-bar onboarding system">
              <div className="flex flex-col gap-4">
                <Row>
                  <Variant label="Empty">
                    <ProgressBar />
                  </Variant>
                  <Variant label="Filled">
                    <ProgressBar filled />
                  </Variant>
                </Row>
                <Variant label="Progress system | step 2 of 3">
                  <ProgressSystem filled={2} />
                </Variant>
              </div>
            </Spec>

            <Spec name="Step Progress" node="392:2938" note="Use the buttons to move through the six questions">
              <div className="flex flex-col gap-4">
                <StepProgress current={question} />
                <div className="flex gap-2">
                  <Button variant="neutral" disabled={question === 1} onClick={() => setQuestion((q) => Math.max(1, q - 1))}>
                    Previous
                  </Button>
                  <Button variant="primary" disabled={question === 6} onClick={() => setQuestion((q) => Math.min(6, q + 1))}>
                    Save & next
                  </Button>
                </div>
              </div>
            </Spec>

            <Spec name="Stage and Step Item" node="493:4334 | 550:5272">
              <div className="flex flex-col gap-4">
                <Row>
                  <Stage state="Done" label="Import" />
                  <Stage state="Current" label="Decisions" />
                  <Stage state="To do" label="Write" />
                  <Stage state="To do" label="Publish" />
                </Row>
                <div className="flex flex-col gap-3">
                  <StepItem state="Done" label="Read Final report.pdf, 30 pages" />
                  <StepItem state="Working" label="Looking for gaps" />
                </div>
              </div>
            </Spec>
          </Section>

          <LayoutSections />
          <FeedbackSections />
          <OnboardingSections />
        </main>
      </div>
    </div>
  );
}
