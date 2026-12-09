import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { findCommunity } from "../../data/community";
import { Tag } from "../../components/ui/Chips";
import { ArrowRight, Check, Image as ImageIcon, StickyNote } from "lucide-react";
import { cn } from "../../lib/cn";
import { Dropzone, FileRow } from "../../components/content/Files";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Fields";
import { SegmentedControl } from "../../components/ui/Segments";
import { FigmaLogo } from "../../components/icons/BrandIcons";
import { findLinks, readLink } from "../../services/linkReader";
import { newId } from "../../store/AppStore";
import { PROJECT_TYPES, missingFor, useSetupItems, useSortProject, type ProjectType } from "./projectSetup";

/*
  New project (610:6680) and New project – Sorting (610:6682) | App Shell, Projects highlighted
  Content: pt 28, px 48, 22 gap | "Projects / New project" Label S grey-400 | "Bring your project together" H2 grey-200,
  "Add everything you have | We'll sort it into stages for you" Body L grey-400
  Details row (14 gap, bottom aligned): Project name (fills), Semester (200), Type: Solo | Team project segment
  Dropzone with Browse files (Accent) | link row: Paste a Figma file link, Connect (Neutral)
  Files list: grey-950, grey-700 border, radius 12, p 4, File Rows (uploads show a short upload bar first, asked for)
  Footer: Sort my project (Primary) right | Sorting: services in ./projectSetup (shared with Start from Figma)
*/

export default function NewProject() {
  const navigate = useNavigate();
  const template = findCommunity(useSearchParams()[0].get("template") ?? undefined);
  const [name, setName] = useState("");
  const [term, setTerm] = useState("");
  const [type, setType] = useState<ProjectType>("Solo");
  const { items, setItems, patch, addFiles } = useSetupItems();
  const sort = useSortProject();
  const [link, setLink] = useState("");
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [tried, setTried] = useState(false);

  const connectFigma = async () => {
    const found = findLinks(link).find((l) => l.kind === "figma");
    if (!found) {
      setLinkNote("Paste a link to a Figma file, it starts with figma.com/design");
      return;
    }
    setLinkNote(null);
    setConnecting(true);
    const id = newId("u");
    setItems((all) => [...all, { id, name: "Figma file", kind: "figma", meta: "Reading", progress: 30 }]);
    const r = await readLink(found);
    setConnecting(false);
    if (r.ok) {
      patch(id, { name: `Figma: ${r.name}`, meta: r.frames?.length ? `${r.frames.length} frames` : `${r.pages ?? 0} pages`, progress: 100, text: r.text, frames: r.frames?.length });
      setLink("");
    } else {
      setItems((all) => all.filter((i) => i.id !== id));
      setLinkNote(r.message);
    }
  };

  const missing = missingFor(name, items);
  const start = () => {
    setTried(true);
    if (!missing) sort.start({ name, term, type, items });
  };

  if (sort.view) return sort.view;

  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });

  return (
    /*
      layout (cleaned up, asked for): one centred column up to 800 wide | rhythm: 24 between cards, 24 card padding, 24 from a card title to its content,
      content indented 40 so it lines up with the title text, the number centred on the title line
      breadcrumb, heading | 1 Project details card (name, semester and type in one row) | 2 Add your work card (dropzone,
      "or" divider, Figma link with Connect, the files added) | footer: what is in, Sort my project
      Google Drive button removed (Casespace does not open Drive, PDFs go in the dropzone)
    */
    <div className="flex justify-center px-2 pb-10">
      <div className="flex w-full max-w-[800px] flex-col gap-6">
        <div {...rise(0)} className={cn("flex flex-col gap-4 pb-2", rise(0).className)}>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-s text-grey-400">
            <button type="button" onClick={() => navigate("/projects")} className="cursor-pointer transition-colors duration-hover ease-out hover:text-grey-100">
              Projects
            </button>
            <span className="text-grey-600">/</span>
            <span className="text-grey-200">New project</span>
          </nav>
          <div className="flex flex-col gap-2">
            <h1 className="text-h2 text-grey-200">Bring your project together</h1>
            <p className="text-body-l text-grey-400">Add everything you have | We’ll sort it into stages for you</p>
            {template && <Tag className="mt-1 self-start">{template.kind}: {template.name}</Tag>}
          </div>
        </div>

        <section {...rise(1)} aria-labelledby="np-details" className={cn("flex flex-col gap-6 rounded-panel border border-grey-800 bg-grey-950 p-6", rise(1).className)}>
          <StepTitle n={1} id="np-details" title="Project details" done={!!name.trim()} note="Name it the way you’d title the case study" />
          <div className="flex items-start gap-4 pl-10">
            <TextField label="Project name" icon={false} placeholder="Name your project" value={name} onChange={(e) => setName(e.target.value)} containerClassName="min-w-0 flex-1" autoFocus />
            <TextField label="Semester" icon={false} placeholder="Fall 2025" value={term} onChange={(e) => setTerm(e.target.value)} containerClassName="w-[160px]! shrink-0" />
            <div className="flex flex-col gap-2">
              <span className="text-label-s text-grey-400">Type</span>
              <SegmentedControl label="Type" options={PROJECT_TYPES} value={type} onChange={setType} />
            </div>
          </div>
        </section>

        <section {...rise(2)} aria-labelledby="np-work" className={cn("flex flex-col gap-6 rounded-panel border border-grey-800 bg-grey-950 p-6", rise(2).className)}>
          <StepTitle n={2} id="np-work" title="Add your work" done={items.length > 0} note="Notes, research, slides, screens and your Figma file" />
          <div className="flex flex-col gap-5 pl-10">
          <Dropzone onFiles={addFiles} accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" />

          <div className="flex items-center gap-3 text-label-s text-grey-500">
            <span className="h-px flex-1 bg-grey-800" />
            or bring in your Figma file
            <span className="h-px flex-1 bg-grey-800" />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <TextField
                aria-label="Figma file link"
                placeholder="Paste a Figma file link"
                icon={<FigmaLogo />}
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  setLinkNote(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && link.trim()) void connectFigma();
                }}
                containerClassName="min-w-0 flex-1"
              />
              <Button variant="neutral" onClick={() => void connectFigma()} disabled={!link.trim() || connecting}>
                {connecting ? "Connecting" : "Connect"}
              </Button>
            </div>
            {linkNote && <span className="text-label-s text-yellow-400">{linkNote}</span>}
          </div>

          {items.length > 0 && (
            <div className="flex w-full flex-col rounded-card border border-grey-800 bg-grey-975 p-1">
              {items.map((i) => (
                <div key={i.id} className="animate-rise motion-reduce:animate-none">
                  <FileRow
                    name={i.name}
                    meta={i.meta}
                    progress={i.progress}
                    icon={i.kind === "figma" ? <FigmaLogo /> : i.file?.type.startsWith("image/") ? <ImageIcon /> : <StickyNote />}
                  />
                </div>
              ))}
            </div>
          )}
          </div>
        </section>

        <div {...rise(3)} className={cn("flex items-center justify-between gap-4", rise(3).className)}>
          <span className={cn("text-label-s", tried && missing ? "text-yellow-400" : "text-grey-500")}>
            {tried && missing ? missing : items.length ? `${items.length} ${items.length === 1 ? "item" : "items"} ready to sort` : "Add a name and at least one file to sort"}
          </span>
          <Button variant="primary" onClick={start} className="group transition-transform active:scale-[0.97]">
            Sort my project
            <ArrowRight size={16} aria-hidden className="transition-transform duration-state group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* a numbered section title: the number turns into a blue check once the section has what it needs */
function StepTitle({ n, id, title, done, note }: { n: number; id: string; title: string; done: boolean; note?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full border text-label-s tabular-nums transition-colors duration-state",
            done ? "border-primary-400 bg-primary-400 text-white" : "border-grey-700 text-grey-300",
          )}
        >
          {done ? <Check size={14} strokeWidth={2.5} /> : n}
        </span>
        <h2 id={id} className="text-h5 text-grey-100">
          {title}
        </h2>
      </div>
      {note && <p className="pl-10 text-label-s text-grey-500">{note}</p>}
    </div>
  );
}
