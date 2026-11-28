import { useEffect, useState, type ReactNode } from "react";
import { FileSearch, Signpost, Share2, Zap } from "lucide-react";
import {
  AppShell,
  EditorShell,
  EditorTopBar,
  MainSidebar,
  OUTLINE_SECTIONS,
  OutlineSidebar,
  PreviewTopBar,
  ProjectShell,
  ProjectSidebar,
  type CaseStudyLength,
  type MainNavKey,
  type ProjectNavKey,
} from "../components/layout";
import {
  ActionCard,
  ChatComposer,
  Dropzone,
  FileCard,
  FileRow,
  DropSlot,
  GapBanner,
  GapList,
  ImportCard,
  ProjectCard,
  ProjectCTA,
  RecentItem,
  SortingCard,
  SourceRow,
  StageColumn,
  UserMessage,
  type BoardFile,
} from "../components/content";
import { Button, Checkbox } from "../components/ui";
import { FigmaLogo, GoogleDriveLogo } from "../components/icons/BrandIcons";

/* ---------- shared page scaffolding (same look as the first sections) ---------- */

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="mb-4 text-overline-s uppercase text-grey-400">{title}</h2>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{children}</div>
    </section>
  );
}

export function Spec({ name, node, note, wide, children }: { name: string; node: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <article className={`flex min-w-0 flex-col gap-5 rounded-card border border-grey-700 bg-grey-900 p-6 ${wide ? "xl:col-span-2" : ""}`}>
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

/** A fixed-size window that holds a full-height layout */
function Frame({ height = 640, children }: { height?: number; children: ReactNode }) {
  return (
    <div className="w-full overflow-hidden rounded-field border border-grey-700" style={{ height }}>
      {children}
    </div>
  );
}

/* ---------- sample content (from the Figma frames) ---------- */

const SAMPLE_USER = { name: "Aaron", plan: "Free" };

const GAPS = ["5 screens have no research linked", "No notes from usability testing", "No final screen for “Driver match”"];

const INITIAL_BOARD: Record<string, BoardFile[]> = {
  research: [
    { id: "f1", name: "Interview transcripts.docx", meta: "Drive: 6 interviews" },
    { id: "f2", name: "Survey results.csv", meta: "Drive: 142 responses" },
  ],
  ideas: [{ id: "f3", name: "Competitor audit.pdf", meta: "Upload: 9 pages" }],
  design: [{ id: "f4", name: "Commute app v3", meta: "Figma: 18 frames" }],
};
const COLUMN_TITLES: Record<string, string> = { research: "Research", ideas: "Ideas", design: "Design" };

const SORT_STEPS = ["Read Final report.pdf, 30 pages", "Matched 6 interviews to the screens they mention", "Grouping 42 Figma frames into stages", "Looking for gaps"];

/* ---------- sections ---------- */

export const LAYOUT_SECTIONS = [
  { id: "sidebars", title: "Sidebars and top bars" },
  { id: "shells", title: "Layout shells" },
  { id: "chat", title: "AI and conversation" },
  { id: "projects", title: "Projects and files" },
] as const;

export function LayoutSections() {
  /* sidebars */
  const [mainNav, setMainNav] = useState<MainNavKey>("home");
  const [projectNav, setProjectNav] = useState<ProjectNavKey>("timeline");
  const [outline, setOutline] = useState("Key decisions");
  const [length, setLength] = useState<CaseStudyLength>("Short");
  /* shells */
  const [shellNav, setShellNav] = useState<MainNavKey>("projects");
  const [shellProjectNav, setShellProjectNav] = useState<ProjectNavKey>("timeline");
  const [shellSection, setShellSection] = useState("Key decisions");
  const [shellLength, setShellLength] = useState<CaseStudyLength>("Short");
  const [collapsed, setCollapsed] = useState(false);
  /* chat */
  const [sent, setSent] = useState<{ text: string; files: string[] }[]>([]);
  /* files */
  const [uploads, setUploads] = useState<{ name: string; progress: number; meta: string }[]>([
    { name: "Final report.pdf", progress: 100, meta: "30 pages" },
    { name: "Sketches.jpg", progress: 62, meta: "" },
  ]);
  const [board, setBoard] = useState(INITIAL_BOARD);
  const [dragging, setDragging] = useState<string | null>(null);
  const [sortTick, setSortTick] = useState(1);

  /* fake upload progress for files added in the dropzone */
  useEffect(() => {
    if (!uploads.some((u) => u.progress < 100)) return;
    const t = setInterval(() => setUploads((all) => all.map((u) => (u.progress < 100 ? { ...u, progress: Math.min(100, u.progress + 9), meta: u.meta || "Done" } : u))), 400);
    return () => clearInterval(t);
  }, [uploads]);

  /* sorting card ticks through its steps (Guidelines 7: about 2.5 s) */
  useEffect(() => {
    const t = setInterval(() => setSortTick((n) => (n >= SORT_STEPS.length ? 0 : n + 1)), 650);
    return () => clearInterval(t);
  }, []);

  const moveFile = (fileId: string, to: string) =>
    setBoard((b) => {
      const from = Object.keys(b).find((k) => b[k].some((f) => f.id === fileId));
      if (!from || from === to) return b;
      const file = b[from].find((f) => f.id === fileId)!;
      return { ...b, [from]: b[from].filter((f) => f.id !== fileId), [to]: [...b[to], file] };
    });

  return (
    <>
      {/* ---------------- Sidebars and top bars ---------------- */}
      <Section id="sidebars" title="Sidebars and top bars">
        <Spec name="Sidebars" node="304:4729 | 579:5727 | 735:7913" note="Main sidebar, Project Sidebar and Outline Sidebar | Click the items to move the selection" wide>
          <div className="flex flex-wrap gap-4">
            <Frame height={720}>
              <div className="flex h-full gap-px bg-grey-700">
                <MainSidebar active={mainNav} onNavigate={setMainNav} user={SAMPLE_USER} />
                <ProjectSidebar projectName="Student commute app" active={projectNav} onNavigate={setProjectNav} />
                <OutlineSidebar projectName="Student commute app" sections={OUTLINE_SECTIONS} active={outline} onSelect={setOutline} />
                <MainSidebar active={mainNav} onNavigate={setMainNav} user={SAMPLE_USER} collapsed />
                <div className="flex-1 bg-grey-975 p-6">
                  <p className="text-body-s text-grey-400">The fourth sidebar is the 72px collapsed version used below 1280 wide</p>
                </div>
              </div>
            </Frame>
          </div>
        </Spec>

        <Spec name="Editor Top Bar and Preview Top Bar" node="744:7927 | 804:8166" wide>
          <div className="flex flex-col gap-4 overflow-hidden rounded-field border border-grey-700 bg-grey-950">
            <EditorTopBar breadcrumb={["Student commute app", "Case study"]} length={length} onLengthChange={setLength} />
            <PreviewTopBar title={`Preview: ${length.toLowerCase()} version`} />
          </div>
        </Spec>
      </Section>

      {/* ---------------- Shells ---------------- */}
      <Section id="shells" title="Layout shells">
        <Spec
          name="App Shell"
          node="Guidelines 3a"
          note="Sidebar 224 on grey-975, content panel inset 4px, radius 16, grey-950 | Below 1280 wide the sidebar collapses to icons"
          wide
        >
          <div className="flex items-center gap-2">
            <Checkbox checked={collapsed} onChange={setCollapsed} label="Show the collapsed sidebar" />
            <span className="text-label-s text-grey-300">Show the collapsed sidebar</span>
          </div>
          <Frame height={860}>
            <AppShell active={shellNav} onNavigate={setShellNav} user={SAMPLE_USER} collapsed={collapsed}>
              <div className="flex flex-col gap-2">
                <h1 className="text-h2 text-grey-000">Your projects</h1>
                <p className="text-body-l text-grey-300">Pick up where you left off</p>
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <ProjectCard
                  title="Student commute app"
                  tags={["Team", "Fall 2025"]}
                  status="Needs reasons for 4 screens"
                  stages={[
                    { label: "Import", state: "Done" },
                    { label: "Decisions", state: "Current" },
                    { label: "Write", state: "To do" },
                    { label: "Publish", state: "To do" },
                  ]}
                />
                <ImportCard />
              </div>
            </AppShell>
          </Frame>
        </Spec>

        <Spec name="Project Shell" node="Guidelines 3b" note="Inside one project, the sidebar becomes the Project Sidebar" wide>
          <Frame>
            <ProjectShell projectName="Student commute app" active={shellProjectNav} onNavigate={setShellProjectNav} collapsed={collapsed}>
              <div className="flex flex-col gap-2">
                <h1 className="text-h2 text-grey-000">Project timeline</h1>
                <p className="text-body-l text-grey-300">We sorted 47 files into stages | Drag anything we got wrong</p>
              </div>
              <GapBanner className="mt-6" title="3 gaps found" gaps={GAPS} />
            </ProjectShell>
          </Frame>
        </Spec>

        <Spec name="Editor Shell" node="Guidelines 3c" note="Outline Sidebar, Editor Top Bar across the panel, article in the middle, 300 wide right rail" wide>
          <Frame>
            <EditorShell
              projectName="Student commute app"
              sections={OUTLINE_SECTIONS}
              activeSection={shellSection}
              onSelectSection={setShellSection}
              length={shellLength}
              onLengthChange={setShellLength}
              rail={
                <>
                  <span className="text-overline-s uppercase text-grey-400">Source for selected sentence</span>
                  <SourceRow label="Interview notes.pdf, page 4" icon={<FileSearch />} />
                  <SourceRow label="Decision log #3" icon={<Signpost />} />
                </>
              }
            >
              <article className="mx-auto flex max-w-[600px] flex-col gap-4">
                <h1 className="text-h1 text-grey-000">Student commute app</h1>
                <p className="text-label-xs text-grey-400">Team of 3 | Fall 2025 | {shellLength} version</p>
                <h2 className="mt-4 text-h3 text-grey-000">{shellSection}</h2>
                <p className="text-body-m text-grey-300">The article body goes here | Picking an outline item updates this heading</p>
              </article>
            </EditorShell>
          </Frame>
        </Spec>
      </Section>

      {/* ---------------- AI and conversation ---------------- */}
      <Section id="chat" title="AI and conversation">
        <Spec name="Chat Composer" node="342:182965" note="Type and press Enter, attach with the paperclip or drop files on it, pick a project and source" wide>
          <ChatComposer onSend={(m) => setSent((s) => [...s, { text: m.text || "Here are my files", files: m.files.map((f) => f.name) }])} />
          {sent.length > 0 && (
            <div className="flex max-w-[720px] flex-col gap-4">
              {sent.map((m, i) => (
                <UserMessage key={i} text={m.text} files={m.files} />
              ))}
            </div>
          )}
        </Spec>

        <Spec name="User Message" node="1098:10778">
          <UserMessage text="Here are my files | I can’t remember why we added passenger verification" files={["Figma: Commute app v3", "Final report.pdf", "Transcripts.docx"]} />
        </Spec>

        <Spec name="Gap List" node="1090:10756">
          <GapList gaps={GAPS} />
        </Spec>

        <Spec name="Source Row and Project CTA" node="1110:10786 | 1115:10790">
          <div className="flex flex-wrap items-start gap-8">
            <div className="flex flex-col gap-3">
              <SourceRow label="Figma: Commute app v3" icon={<FigmaLogo />} />
              <SourceRow label="Drive: Interview notes" icon={<GoogleDriveLogo />} />
              <SourceRow label="Final report.pdf" />
            </div>
            <ProjectCTA title="Make this a project?" body="Keep files, decisions and your role in one place" action="Create project" />
          </div>
        </Spec>

        <Spec name="Action Card and Recent Item" node="349:183165 | 346:183084" note="Right card in each pair shows the hover look">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              <ActionCard title="Start from Figma" description="Pull frames and notes into a project" icon={<Zap />} />
              <ActionCard title="Recover decisions" description="Find the why behind each screen" icon={<Signpost />} forceHover />
            </div>
            <div className="flex flex-wrap gap-3">
              <RecentItem title="Student commute app" meta="6 decisions to recover" />
              <RecentItem title="Cookie consent study" meta="Ready to publish" icon={<Share2 />} forceHover />
            </div>
          </div>
        </Spec>
      </Section>

      {/* ---------------- Projects and files ---------------- */}
      <Section id="projects" title="Projects and files">
        <Spec name="Project Card and Import Card" node="500:4353 | 504:4355" note="Cover images stay empty here, they come from the user's files" wide>
          <div className="flex flex-wrap gap-4">
            <ProjectCard
              title="Student commute app"
              tags={["Team", "Fall 2025"]}
              status="Needs reasons for 4 screens"
              stages={[
                { label: "Import", state: "Done" },
                { label: "Decisions", state: "Current" },
                { label: "Write", state: "To do" },
                { label: "Publish", state: "To do" },
              ]}
            />
            <ProjectCard
              title="Cookie consent study"
              tags={["Solo", "Spring 2025"]}
              stages={[
                { label: "Import", state: "Done" },
                { label: "Decisions", state: "Done" },
                { label: "Write", state: "Done" },
                { label: "Publish", state: "Current" },
              ]}
            />
            <ImportCard />
          </div>
        </Spec>

        <Spec name="Dropzone and File Row" node="530:4852 | 526:4847" note="Drop files or browse, each new file runs a short fake upload" wide>
          <Dropzone onFiles={(files) => setUploads((u) => [...u, ...files.map((f) => ({ name: f.name, progress: 0, meta: "" }))])} />
          <div className="flex max-w-[600px] flex-col">
            {uploads.map((u, i) => (
              <FileRow key={`${u.name}-${i}`} name={u.name} meta={u.meta} progress={u.progress} />
            ))}
          </div>
        </Spec>

        <Spec name="File Card and Drop Slot" node="564:5578 | 566:5584">
          <div className="flex flex-wrap gap-4">
            <div className="w-[304px]">
              <FileCard file={{ id: "a", name: "Interview transcripts.docx", meta: "Drive: 6 interviews" }} />
            </div>
            <div className="w-[304px]">
              <FileCard file={{ id: "b", name: "Interview transcripts.docx", meta: "Drive: 6 interviews" }} dragging />
            </div>
            <div className="w-[304px]">
              <DropSlot />
            </div>
          </div>
        </Spec>

        <Spec name="Sorting Card" node="556:5294" note="Steps tick over on a loop here">
          <SortingCard
            subtitle="47 files, this usually takes about a minute"
            progress={Math.round((sortTick / SORT_STEPS.length) * 100)}
            steps={SORT_STEPS.slice(0, Math.min(sortTick + 1, SORT_STEPS.length)).map((label, i) => ({ label, state: i < sortTick ? "Done" : "Working" }))}
            onCancel={() => setSortTick(0)}
          />
        </Spec>

        <Spec name="Stage Column" node="569:5640" note="Drag file cards between the columns, counts update" wide>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {Object.keys(board).map((col) => (
              <StageColumn
                key={col}
                id={col}
                title={COLUMN_TITLES[col]}
                files={board[col]}
                draggingId={dragging}
                onDragStartFile={setDragging}
                onDragEndFile={() => setDragging(null)}
                onMove={moveFile}
              />
            ))}
          </div>
          <div>
            <Button variant="text" onClick={() => setBoard(INITIAL_BOARD)}>
              Reset the board
            </Button>
          </div>
        </Spec>

        <Spec name="Gap Banner" node="573:5649" wide>
          <GapBanner title="3 gaps found" gaps={GAPS} />
        </Spec>
      </Section>
    </>
  );
}
