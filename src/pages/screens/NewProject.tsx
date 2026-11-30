import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { findCommunity } from "../../data/community";
import { Tag } from "../../components/ui/Chips";
import { Cloud, Image as ImageIcon, Link2, StickyNote } from "lucide-react";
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
  Dropzone with Browse files (Accent) | link row: Paste a Figma file link, Connect (Neutral), Google Drive (Neutral)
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

  return (
    <div className="-mt-3 flex flex-col gap-[22px] px-2 pb-2">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-s text-grey-400">
        <button type="button" onClick={() => navigate("/projects")} className="cursor-pointer transition-colors duration-hover ease-out hover:text-grey-100">
          Projects
        </button>
        <span>/</span>
        <span>New project</span>
      </nav>

      <div className="flex flex-col gap-1.5">
        <h1 className="text-h2 text-grey-200">Bring your project together</h1>
        <p className="text-body-l text-grey-400">Add everything you have | We’ll sort it into stages for you</p>
        {template && <Tag className="mt-2 self-start">{template.kind}: {template.name}</Tag>}
      </div>

      <div className="flex items-end gap-3.5">
        <TextField label="Project name" icon={false} placeholder="Name your project" value={name} onChange={(e) => setName(e.target.value)} containerClassName="min-w-0 flex-1" autoFocus />
        <TextField label="Semester" icon={false} placeholder="Fall 2025" value={term} onChange={(e) => setTerm(e.target.value)} containerClassName="w-[200px]! shrink-0" />
        <div className="flex flex-col gap-2">
          <span className="text-label-s text-grey-400">Type</span>
          <SegmentedControl label="Type" options={PROJECT_TYPES} value={type} onChange={setType} />
        </div>
      </div>

      <Dropzone onFiles={addFiles} accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" />

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <TextField
            aria-label="Figma file link"
            placeholder="Paste a Figma file link"
            icon={<Link2 size={16} />}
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
          <Button variant="neutral" icon={<Cloud />} onClick={() => setLinkNote("Casespace does not open Google Drive | Download the file as a PDF and drop it above")}>
            Google Drive
          </Button>
        </div>
        {linkNote && <span className="text-label-s text-yellow-400">{linkNote}</span>}
      </div>

      {items.length > 0 && (
        <div className="flex w-full flex-col rounded-card border border-grey-700 bg-grey-950 p-1">
          {items.map((i) => (
            <FileRow
              key={i.id}
              name={i.name}
              meta={i.meta}
              progress={i.progress}
              icon={i.kind === "figma" ? <FigmaLogo /> : i.file?.type.startsWith("image/") ? <ImageIcon /> : <StickyNote />}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-4">
        {tried && missing && <span className="text-label-s text-yellow-400">{missing}</span>}
        <Button variant="primary" onClick={start}>
          Sort my project
        </Button>
      </div>
    </div>
  );
}
