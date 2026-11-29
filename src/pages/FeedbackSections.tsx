import { useEffect, useMemo, useState, type ReactNode } from "react";
import { SquareArrowOutUpRight, Trash2 } from "lucide-react";
import {
  AddTeammate,
  CaptionCard,
  ConnectionCard,
  ContributionRow,
  DecisionDetailPanel,
  DecisionTable,
  DestinationOption,
  EvidenceCard,
  EvidenceRow,
  ExplorationCard,
  FeedbackItem,
  FixItem,
  HighlightSentence,
  OutcomeMetric,
  PageRow,
  PreviewCard,
  QuestionBlock,
  RationaleSection,
  ReadinessRow,
  ReadingCard,
  RoleLine,
  ScoreCard,
  ShareMeter,
  SiteTemplateCard,
  SourceCard,
  SuggestionCard,
  SummaryCard,
  TeammateModal,
  TradeOffCard,
  type ConnectionState,
  type Decision,
  type Ownership,
} from "../components/content";
import { Button, Modal, ModalPanel, TextField } from "../components/ui";
import { FigmaLogo, GoogleDriveLogo, GoogleLogo, OutlookLogo } from "../components/icons/BrandIcons";
import { OutlineButton, ProviderButton } from "../components/ui/AuthButtons";
import { PromptGlow, PromptInput } from "../components/content/Prompt";
import { DotBackground } from "../components/brand/DotBackground";
import { Section, Spec } from "./LayoutSections";

/* ---------- helpers ---------- */

function Variant({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-label-xs text-grey-500">{label}</span>
      {children}
    </div>
  );
}

/* ---------- sample content (from the Figma frames) ---------- */

const DECISIONS: Decision[] = [
  {
    id: "d7",
    number: 7,
    screen: "Verification",
    decision: "Show who else is in the car",
    title: "Show who else is in the car before pickup",
    reason: "Riders, especially women, wanted to know who else would be in the car before pickup",
    evidence: "Interviews page 4",
    status: "Confirmed",
    quoteSource: "Interview notes.pdf, page 4",
    quote: "“I’d feel safer if I knew who else was getting in the car”",
    saved: "Oct 21",
    usedIn: "Student commute app, Key decisions",
    aiSuggested: true,
  },
  {
    id: "d3",
    number: 3,
    screen: "Ride request",
    decision: "Default to shared rides",
    reason: "Most students ride with classmates",
    evidence: "Survey Q8",
    status: "Confirmed",
    quoteSource: "Survey results.csv, Q8",
    quote: "“I usually split a ride with people from my class”",
    saved: "Oct 18",
    usedIn: "Student commute app, Process",
  },
  {
    id: "d9",
    number: 9,
    screen: "Winter mode",
    decision: "Add indoor pickup points",
    reason: "Waiting outside in winter was a top complaint",
    evidence: "Interviews page 9",
    status: "AI accepted",
    quoteSource: "Interview notes.pdf, page 9",
    quote: "“Standing outside at 7am in January is the worst part”",
    saved: "Oct 22",
    usedIn: "Student commute app, Key decisions",
  },
  {
    id: "d11",
    number: 11,
    screen: "Driver match",
    decision: "Match by class schedule",
    reason: "No reason recorded yet",
    evidence: "None",
    status: "Needs evidence",
  },
  {
    id: "d12",
    number: 12,
    screen: "Payments",
    decision: "Split cost automatically",
    reason: "Splitting cash caused friction",
    evidence: "Survey Q12",
    status: "Confirmed",
    quoteSource: "Survey results.csv, Q12",
    quote: "“Someone always forgets to pay me back”",
    saved: "Oct 24",
    usedIn: "Student commute app, Outcome",
  },
];

const FEEDBACK = [
  {
    category: "Structure",
    title: "Lead with the problem, not the process",
    body: "Your first section jumps into wireframes | Open with who rides the bus and what kept going wrong",
  },
  {
    category: "Role",
    title: "Say what you did in the first lines",
    body: "Your role isn't stated until paragraph 4 | Move it to the top",
  },
];

const READING_STEPS = ["Found 7 sections and 12 images", "Checking how clearly your role comes across", "Matching decisions to evidence"];

const EXPLORATIONS = [
  { id: "e1", title: "Map with bottom sheet", meta: "Version 3 | Explorations page" },
  { id: "e2", title: "List of next stops", meta: "Version 4 | Explorations page" },
  { id: "e3", title: "Split map and list", meta: "Version 2 | Explorations page" },
];

const EVIDENCE = [
  { id: "v1", name: "Usability test | Round 2", meta: "Drive | Oct 9 | 4 of 5 riders missed their stop on the map", match: "Strong match" },
  { id: "v2", name: "Rider interviews", meta: "Drive | Sep 28 | 3 riders said the pin was too small to tap", match: "Strong match" },
];

const PARTS = ["Research plan", "User interviews", "Research synthesis", "Wireframes", "Prototyping", "Visual design"];
const INITIAL_OWNERS: Record<string, Ownership> = {
  "Research plan": "Mine",
  "User interviews": "Mine",
  "Research synthesis": "Shared",
  Wireframes: "Mine",
  Prototyping: "Shared",
  "Visual design": "Teammate’s",
};

/* ---------- sections ---------- */

export const FEEDBACK_SECTIONS = [
  { id: "decisions", title: "Decision log" },
  { id: "review", title: "Review and feedback" },
  { id: "story", title: "Story building" },
  { id: "publish", title: "Publish" },
  { id: "team", title: "Team and modals" },
  { id: "welcome", title: "Welcome and login" },
] as const;

export function FeedbackSections() {
  /* decisions */
  const [decisions, setDecisions] = useState(DECISIONS);
  const [selectedId, setSelectedId] = useState<string>("d7");
  const [editing, setEditing] = useState(false);
  const [suggestion, setSuggestion] = useState<"open" | "accepted" | "rejected">("open");
  const selected = decisions.find((d) => d.id === selectedId) ?? decisions[0];

  /* review */
  const [applied, setApplied] = useState<Record<number, boolean>>({ 2: true });
  const [dismissed, setDismissed] = useState<Record<number, boolean>>({});
  const [readStep, setReadStep] = useState(1);
  useEffect(() => {
    const t = window.setInterval(() => setReadStep((s) => (s >= READING_STEPS.length ? 0 : s + 1)), 1400);
    return () => window.clearInterval(t);
  }, []);

  /* story */
  const [explore, setExplore] = useState<Record<string, boolean>>({ e1: true });
  const [evidencePick, setEvidencePick] = useState<Record<string, boolean>>({ v1: true });
  const [gained, setGained] = useState(["Faster to scan", "Works on small screens", "Stop names easy to read"]);
  const [gaveUp, setGaveUp] = useState(["Seeing where stops are", "Nearby context at a glance"]);

  /* publish */
  const [connections, setConnections] = useState<Record<string, ConnectionState>>({ figma: "Selected", drive: "Connected", notion: "Default" });
  const [pages, setPages] = useState<Record<string, boolean>>({ short: true, long: false, process: true });
  const [destination, setDestination] = useState("site");
  const [template, setTemplate] = useState("catalogue");

  /* team */
  const [owners, setOwners] = useState(INITIAL_OWNERS);
  const [teammates, setTeammates] = useState<string[]>(["Priya S"]);
  const [teamOpen, setTeamOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  const shares = useMemo(() => {
    const values = Object.values(owners);
    const count = (o: Ownership) => values.filter((v) => v === o).length;
    return { mine: count("Mine"), shared: count("Shared"), theirs: count("Teammate’s"), total: values.length };
  }, [owners]);
  const [promptSent, setPromptSent] = useState<string | null>(null);
  const parts = (n: number) => `${n} ${n === 1 ? "part" : "parts"}`;

  return (
    <>
      {/* ---------- Decision log ---------- */}
      <Section id="decisions" title="Decision log">
        <Spec name="Evidence Card" node="597:6288" note="A quote linked to a decision | source + Linked tag">
          <EvidenceCard source="Interview notes.pdf, page 4" quote="“I’d feel safer if I knew who else was getting in the car”" />
        </Spec>

        <Spec name="Suggestion Card" node="600:6297" note="AI suggested reason | Accept, Edit or Reject">
          {suggestion === "open" ? (
            <SuggestionCard
              reason="Riders felt safer knowing who they would ride with"
              onAccept={() => setSuggestion("accepted")}
              onEdit={() => setSuggestion("accepted")}
              onReject={() => setSuggestion("rejected")}
            />
          ) : (
            <div className="flex flex-col items-start gap-3">
              <span className="text-body-s text-grey-300">{suggestion === "accepted" ? "Accepted | the reason was saved to the decision" : "Rejected | the suggestion was removed"}</span>
              <Button variant="neutral" onClick={() => setSuggestion("open")}>
                Show it again
              </Button>
            </div>
          )}
        </Spec>

        <Spec name="Summary Card" node="619:6705" note="Shown when every screen has a reason" wide>
          <SummaryCard
            title="Every screen has a reason"
            subtitle="18 of 18 screens done | Here’s what you recovered"
            rows={[
              { label: "Confirmed by you", count: 12, tone: "Success" },
              { label: "AI suggestions you accepted", count: 4, tone: "Default" },
              { label: "Still need evidence", count: 2, tone: "Warning" },
            ]}
            actions={
              <>
                <Button variant="accent">Open decision log</Button>
                <Button variant="primary">Tag who did what</Button>
              </>
            }
          />
        </Spec>

        <Spec name="Decision Table with Decision Row" node="851:8317" note="Click a row to show it in the detail panel below | selected row: grey-800 fill, primary-400 border" wide>
          <DecisionTable
            decisions={decisions}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              setEditing(false);
            }}
          />
        </Spec>

        <Spec name="Decision Detail Panel | live" node="870:8341" note="Follows the selected row | Edit switches to the Editing state, Save changes updates the table">
          <DecisionDetailPanel
            decision={selected}
            editing={editing}
            onEdit={() => setEditing(true)}
            onCancel={() => setEditing(false)}
            onSave={(reason) => {
              setDecisions((list) => list.map((d) => (d.id === selected.id ? { ...d, reason } : d)));
              setEditing(false);
            }}
            className="min-h-[640px]"
          />
        </Spec>

        <Spec name="Decision Detail Panel | Editing" node="870:8341" note="Reason becomes an input, Add evidence appears, Used in hides | Danger Cancel + Primary Save changes">
          <DecisionDetailPanel decision={DECISIONS[0]} editing className="min-h-[640px]" />
        </Spec>
      </Section>

      {/* ---------- Review and feedback ---------- */}
      <Section id="review" title="Review and feedback">
        <Spec name="Score Card" node="934:9309" note="Weak = Warning | Okay = Neutral | Strong = Success">
          <ScoreCard
            scores={[
              { label: "Your role", level: "Weak" },
              { label: "Reasoning behind decisions", level: "Weak" },
              { label: "Process", level: "Okay" },
              { label: "Visuals", level: "Strong" },
              { label: "Results", level: "Weak" },
            ]}
          />
        </Spec>

        <Spec name="Reading Card" node="958:9336" note="Steps finish one by one, then the loop restarts">
          <ReadingCard steps={READING_STEPS.map((label, i) => ({ label, state: i < readStep ? "Done" : "Working" }))} />
        </Spec>

        <Spec name="Fix Item" node="940:9314" wide>
          <FixItem action="Tag contribution">Your role isn't stated until paragraph 4 | Move it to the top</FixItem>
        </Spec>

        <Spec name="Feedback Item" node="407:3444" note="Apply suggestion moves it to the Applied state | Dismiss hides it" wide>
          <div className="flex flex-wrap gap-4">
            {FEEDBACK.map((f, i) =>
              dismissed[i + 1] ? (
                <div key={f.title} className="flex w-[460px] max-w-full flex-col items-start gap-3 rounded-card border border-dashed border-grey-700 p-4">
                  <span className="text-body-s text-grey-400">Dismissed | {f.title}</span>
                  <Button variant="neutral" onClick={() => setDismissed((d) => ({ ...d, [i + 1]: false }))}>
                    Bring it back
                  </Button>
                </div>
              ) : (
                <FeedbackItem
                  key={f.title}
                  number={i + 1}
                  {...f}
                  applied={!!applied[i + 1]}
                  onApply={() => setApplied((a) => ({ ...a, [i + 1]: true }))}
                  onDismiss={() => setDismissed((d) => ({ ...d, [i + 1]: true }))}
                />
              ),
            )}
          </div>
          {applied[1] && applied[2] && (
            <Button variant="neutral" className="self-start" onClick={() => setApplied({})}>
              Reset
            </Button>
          )}
        </Spec>

        <Spec name="Highlight Sentence" node="751:7931" note="The sentence in the draft that a source backs up">
          <HighlightSentence>We added passenger verification because riders said they felt safer knowing who else was in the car</HighlightSentence>
        </Spec>

        <Spec name="Source Card" node="756:7933">
          <SourceCard source="Interview notes.pdf, page 4" excerpt="“I’d feel safer if I knew who else was getting in the car” Rider 3" />
        </Spec>
      </Section>

      {/* ---------- Story building ---------- */}
      <Section id="story" title="Story building">
        <Spec name="Exploration Card" node="1153:11411" note="Click a card to select it | Selected: 1.5px primary-400 border + checked" wide>
          <div className="flex flex-wrap gap-4">
            {EXPLORATIONS.map((e) => (
              <ExplorationCard key={e.id} title={e.title} meta={e.meta} selected={!!explore[e.id]} onToggle={() => setExplore((s) => ({ ...s, [e.id]: !s[e.id] }))} />
            ))}
          </div>
        </Spec>

        <Spec name="Evidence Row" node="1153:11447" note="Selected: grey-900 fill, grey-600 border, checked" wide>
          <div className="flex flex-col gap-2">
            {EVIDENCE.map((e) => (
              <EvidenceRow
                key={e.id}
                name={e.name}
                meta={e.meta}
                match={e.match}
                selected={!!evidencePick[e.id]}
                onToggle={() => setEvidencePick((s) => ({ ...s, [e.id]: !s[e.id] }))}
              />
            ))}
          </div>
        </Spec>

        <Spec name="Trade-off Card" node="1153:11525" note="Chips can be removed with their x" wide>
          <TradeOffCard
            gained={gained}
            gaveUp={gaveUp}
            onRemoveGained={(i) => setGained((g) => g.filter((x) => x !== i))}
            onRemoveGaveUp={(i) => setGaveUp((g) => g.filter((x) => x !== i))}
          />
        </Spec>

        <Spec name="Outcome Metric" node="1153:11553" note="Found | Empty, dashed, asks for numbers">
          <div className="flex flex-wrap gap-4">
            <Variant label="Found">
              <OutcomeMetric label="Time to find your stop" before="14s" after="6s" change="57% faster" source="From Usability test, round 2" />
            </Variant>
            <Variant label="Empty">
              <OutcomeMetric label="Riders who found the right stop" onAdd={() => undefined} />
            </Variant>
          </div>
        </Spec>

        <Spec name="Question Block" node="1153:11868">
          <QuestionBlock
            source="Found in Drive"
            question="What problem were you trying to solve on the home screen?"
            hint="Two of your interview notes mention the old map view | Pick what fits or answer in your own words"
          />
        </Spec>

        <Spec name="Rationale Section" node="1153:11605" wide>
          <RationaleSection
            label="Context"
            body="Riders kept missing their stop because the map made them hunt for a small pin while the bus was moving"
            source="From your answer to question 1 | Rider interviews"
          />
        </Spec>
      </Section>

      {/* ---------- Publish ---------- */}
      <Section id="publish" title="Publish">
        <Spec name="Connection Card" node="1259:15029" note="Default: Connect | Connected | Selected | Connect turns it Connected, click a connected card to select it">
          <div className="flex flex-col gap-3">
            {(
              [
                ["figma", "Figma", "Frames, version history", <FigmaLogo key="f" />],
                ["drive", "Google Drive", "Docs, slides, research notes", <GoogleDriveLogo key="d" />],
                ["notion", "Notion", "Pages, project notes", undefined],
              ] as const
            ).map(([key, name, description, icon]) => (
              <ConnectionCard
                key={key}
                name={name}
                description={description}
                icon={icon}
                state={connections[key]}
                onConnect={() => setConnections((c) => ({ ...c, [key]: "Connected" }))}
                onSelect={() =>
                  setConnections((c) => {
                    const next: Record<string, ConnectionState> = {};
                    for (const k of Object.keys(c)) next[k] = c[k] === "Default" ? "Default" : k === key ? "Selected" : "Connected";
                    return next;
                  })
                }
              />
            ))}
          </div>
        </Spec>

        <Spec name="Destination Option" node="1420:21036" note="Radio group | Selected: primary-400 border">
          <div role="radiogroup" aria-label="Where to publish" className="flex flex-col gap-3">
            <DestinationOption title="Add to my portfolio site" detail="casespace.site/aaron/commute-app" selected={destination === "site"} onSelect={() => setDestination("site")} />
            <DestinationOption title="Share a private link" detail="Anyone with the link can view" selected={destination === "link"} onSelect={() => setDestination("link")} />
            <DestinationOption title="Download as PDF" detail="For applications and print" selected={destination === "pdf"} onSelect={() => setDestination("pdf")} />
          </div>
        </Spec>

        <Spec name="Caption Card" node="1362:18916" note="Written | Empty | the device screens stay empty until real frames come in" wide>
          <div className="flex flex-col gap-4">
            <CaptionCard
              title="See your bus live"
              caption="Riders see where the next bus is, so they leave the dorm at the right time"
              source="Source | Interview notes p4"
            />
            <CaptionCard title="Save your stops" />
          </div>
        </Spec>

        <Spec name="Page Row" node="1363:19364" note="Included: checked | Excluded: unchecked">
          <div className="flex flex-col">
            <PageRow label="Student commute app | Short version" tag="New" included={pages.short} onToggle={(v) => setPages((p) => ({ ...p, short: v }))} />
            <PageRow label="Student commute app | Long version" included={pages.long} onToggle={(v) => setPages((p) => ({ ...p, long: v }))} />
            <PageRow label="Campus library app" included={pages.process} onToggle={(v) => setPages((p) => ({ ...p, process: v }))} />
          </div>
        </Spec>

        <Spec name="Readiness Row" node="1377:20857">
          <div className="flex flex-col gap-2">
            <ReadinessRow>Decisions | 2 decisions still need evidence</ReadinessRow>
            <ReadinessRow action="Add numbers">Outcome | 1 metric has no before and after</ReadinessRow>
          </div>
        </Spec>

        <Spec name="Site Template Card" node="1434:21225" note="Click to select | Selected: 1.5px primary-400 border + Selected tag" wide>
          <div className="flex flex-wrap gap-4">
            <SiteTemplateCard name="Catalogue" description="Grid of projects, visual first" selected={template === "catalogue"} onSelect={() => setTemplate("catalogue")} />
            <SiteTemplateCard name="Journal" description="One long page, story first" selected={template === "journal"} onSelect={() => setTemplate("journal")} />
          </div>
        </Spec>

        <Spec name="Preview Card" node="1037:9999" note="How the case study shows on the published site | light card on purpose">
          <PreviewCard
            author="Aaron Lee"
            title="Getting students to their stop on time"
            body="A semester-long redesign of the campus transit app, from interviews to a list view that cut missed stops by 80%"
          />
        </Spec>
      </Section>

      {/* ---------- Team and modals ---------- */}
      <Section id="team" title="Team and modals">
        <Spec name="Add Teammate" node="643:6913" note="Opens the Teammate Modal">
          <div className="flex flex-wrap items-center gap-2">
            {teammates.map((t) => (
              <span key={t} className="rounded-chip bg-grey-800 px-2.5 py-1.5 text-label-s text-grey-200">
                {t}
              </span>
            ))}
            <AddTeammate onClick={() => setTeamOpen(true)} />
          </div>
        </Spec>

        <Spec name="Role Line" node="662:6926" note="Written from the contribution rows">
          <RoleLine>Team of 3 | I led the user interviews and wireframes, and shared research synthesis and prototyping</RoleLine>
        </Spec>

        <Spec name="Contribution Row" node="650:6924" note="Owner Toggle is a Segmented Control | changes update the share meters" wide>
          <div className="flex flex-col">
            {PARTS.map((p) => (
              <ContributionRow key={p} part={p} owner="Teammate A" value={owners[p]} onChange={(v) => setOwners((o) => ({ ...o, [p]: v }))} />
            ))}
          </div>
        </Spec>

        <Spec name="Share Meter" node="658:6925" note="Secondary-400 fill on a 4px grey-700 track">
          <div className="flex flex-col gap-4">
            <ShareMeter label="Mine" value={parts(shares.mine)} share={shares.mine / shares.total} />
            <ShareMeter label="Shared" value={parts(shares.shared)} share={shares.shared / shares.total} />
            <ShareMeter label="Teammate’s" value={parts(shares.theirs)} share={shares.theirs / shares.total} />
          </div>
        </Spec>

        <Spec name="Modal" node="shared" note="Scrim, Esc and scrim click close, focus stays inside and returns on close | Danger Cancel left of Primary">
          <div className="flex flex-col items-start gap-3">
            <span className="text-body-s text-grey-300">{removed ? "Removed | Interview transcripts.docx" : "Interview transcripts.docx is linked to 3 decisions"}</span>
            <div className="flex gap-2">
              <Button variant="neutral" icon={<Trash2 />} onClick={() => setConfirmOpen(true)} disabled={removed}>
                Remove file
              </Button>
              {removed && (
                <Button variant="quiet" onClick={() => setRemoved(false)}>
                  Undo
                </Button>
              )}
            </div>
          </div>
        </Spec>

        <Spec name="Teammate Modal" node="709:7386" note="Static panel | use Add teammate above for the live modal" wide>
          <ModalPanel
            title="Add a teammate"
            subtitle="We’ll credit them in your case study"
            onClose={() => undefined}
            actions={
              <>
                <Button variant="danger">Cancel</Button>
                <Button variant="primary">Add teammate</Button>
              </>
            }
          >
            <div className="flex w-full flex-col gap-4">
              <TextField label="Name" icon={false} placeholder="for example Priya S" containerClassName="w-full" />
              <TextField label="What they worked on" icon={false} placeholder="for example Visual design, usability testing" containerClassName="w-full" />
              <TextField label="Email (optional)" icon={false} placeholder="We’ll send them a link to the case study" containerClassName="w-full" />
            </div>
          </ModalPanel>
        </Spec>
      </Section>

      {/* ---------- Welcome and login ---------- */}
      <Section id="welcome" title="Welcome and login">
        <Spec name="Button | Sign in" node="215:3397" note="0.8px grey-200 border, 20px icon | hover: primary-400 fill, white label">
          <OutlineButton icon={<SquareArrowOutUpRight strokeWidth={1.5} />} className="self-start">
            Sign in / Sign up
          </OutlineButton>
        </Spec>

        <Spec name="Button 2 | Sign in providers" node="237:2695" note="grey-950 fill, 274 wide, 26px logo | hover fills grey-900">
          <div className="flex flex-col gap-3">
            <ProviderButton icon={<GoogleLogo size={20} />}>Continue with Google</ProviderButton>
            <ProviderButton icon={<OutlookLogo size={22} />}>Continue with Outlook</ProviderButton>
          </div>
        </Spec>

        <Spec name="Prompt Input with Prompt Glow" node="182:776 | 198:2166" note="Border on hover and once filled | Enter turns blue with text or a file | + or drop to attach files | Shift+Enter adds a line">
          <div className="relative h-[201px] w-[364px] max-w-full overflow-hidden rounded-control bg-grey-975">
            <PromptGlow className="absolute inset-x-0 bottom-0 h-[148px]" />
            <PromptInput
              className="absolute inset-x-3.5 bottom-4"
              onSubmit={({ text, files }) => setPromptSent([text, ...files.map((f) => f.name)].filter(Boolean).join(" | "))}
            />
          </div>
          {promptSent && <span className="text-body-s text-grey-300">Sent | {promptSent}</span>}
        </Spec>

        <Spec name="Dot Background" node="244:1049" note="10px grey dot grid | rings of primary-400 dots blink on a 12s loop">
          <DotBackground className="h-[260px] w-full rounded-field" />
        </Spec>
      </Section>

      <TeammateModal
        open={teamOpen}
        onClose={() => setTeamOpen(false)}
        onAdd={(t) => {
          setTeammates((list) => [...list, t.name]);
          setTeamOpen(false);
        }}
      />
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Remove this file"
        subtitle="3 decisions will lose their evidence"
        actions={
          <>
            <Button variant="danger" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setRemoved(true);
                setConfirmOpen(false);
              }}
            >
              Remove file
            </Button>
          </>
        }
      />
    </>
  );
}
