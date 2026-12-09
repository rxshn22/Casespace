import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Image as ImageIcon, Link2, RefreshCw, StickyNote } from "lucide-react";
import { Dropzone, FileRow } from "../../components/content/Files";
import { Button } from "../../components/ui/Button";
import { Checkbox } from "../../components/ui/Controls";
import { TextField } from "../../components/ui/Fields";
import { SegmentedControl } from "../../components/ui/Segments";
import { FigmaLogo } from "../../components/icons/BrandIcons";
import { cn } from "../../lib/cn";
import { figmaHeader, findLinks, frameThumbnails, readLink, screenLine, type FigmaScreen } from "../../services/linkReader";
import { PROJECT_TYPES, StepTitle, missingFor, useSetupItems, useSortProject, type ProjectType, type SetupItem } from "./projectSetup";

/*
  Start from Figma (374:2615) | App Shell, Home highlighted
  Content: pt 28, px 48, 22 gap | Screen Header: "← Home", "Bring your project together" H2 grey-200,
  "Add everything you have | We'll sort it into stages for you" Label L grey-400
  Body, 24 gap: Left (fills) = details row (Project name, Semester 200, Type segment) + Figma card
    Figma card: grey-950, grey-700 border, radius 16, p 20, 16 gap | "Figma | <file>" H5 grey-200 + Select all (Neutral)
    "<n> frames found | Pick the ones that belong to this project" Label L SemiBold grey-200
    Frames: 182.5 wide, 14 row gap, 12 column gap | preview 160 high grey-900, radius 10, grey-700 border,
    picked = 1.5 primary-400 border | Checkbox top left 8.5 | name Label S grey-100 | "<n> frames selected" Label M SemiBold
  Right (528) = Dropzone, "ADDED SO FAR | n" Label S SemiBold grey-400, files list
  Action bar at the bottom: "Next: Sorting, then your project timeline and decisions" Label S grey-500 + Sort my project (Primary)
  Frames come from the user's Figma file through the Casespace AI Worker, with real thumbnails | before a link the card asks for one
*/

type FigmaFile = { name: string; fileKey: string; screens: FigmaScreen[] };

export default function StartFromFigma() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [term, setTerm] = useState("");
  const [type, setType] = useState<ProjectType>("Solo");
  const { items: uploads, addFiles } = useSetupItems();
  const sort = useSortProject();
  const [link, setLink] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<FigmaFile | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [tried, setTried] = useState(false);

  const connect = async () => {
    const found = findLinks(link).find((l) => l.kind === "figma");
    if (!found) {
      setNote("Paste a link to a Figma file, it starts with figma.com/design");
      return;
    }
    setNote(null);
    setLoading(true);
    const r = await readLink({ ...found, nodeId: undefined });
    setLoading(false);
    if (!r.ok) {
      setNote(r.message);
      return;
    }
    const screens = r.screens ?? [];
    setFile({ name: r.name, fileKey: r.fileKey ?? found.id, screens });
    setPicked(new Set(screens.map((s) => s.id)));
    setName((n) => n || r.name);
    setLink("");
    setThumbs({});
    // thumbnails arrive after the frames, the grid works without them
    void frameThumbnails(r.fileKey ?? found.id, screens.slice(0, 40)).then((list) => setThumbs(Object.fromEntries(list.map((t) => [t.id, t.uri]))));
  };

  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allPicked = Boolean(file && file.screens.length && picked.size === file.screens.length);

  /* what goes into the project: the frames picked from the file, then the uploads */
  const items = useMemo<SetupItem[]>(() => {
    const out: SetupItem[] = [];
    if (file && picked.size) {
      const kept = file.screens.filter((s) => picked.has(s.id));
      out.push({
        id: `figma-${file.fileKey}`,
        name: `Figma: ${file.name}`,
        kind: "figma",
        meta: `${kept.length} ${kept.length === 1 ? "frame" : "frames"}`,
        progress: 100,
        frames: kept.length,
        text: [figmaHeader(file.fileKey, file.name), ...kept.map((s) => `${screenLine(s)}\n${s.text}`)].join("\n"),
      });
    }
    return [...out, ...uploads];
  }, [file, picked, uploads]);

  const missing = missingFor(name, items);
  const start = () => {
    setTried(true);
    if (!missing) sort.start({ name, term, type, items });
  };

  if (sort.view) return sort.view;

  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });
  const card = "flex flex-col gap-6 rounded-panel border border-grey-800 bg-grey-950 p-6";

  return (
    /*
      layout (cleaned up like New project, asked for): one centred column up to 880 wide | 24 between cards
      back to Home, heading | 1 Project details | 2 Pick your Figma frames (link and Connect, then the frames grid) |
      3 Add other files (dropzone, what is added so far) | footer: what happens next, Sort my project
      card content is indented 40 so it lines up with the title text; step numbers turn into blue checks when done
    */
    <div className="flex justify-center px-2 pb-10">
      <div className="flex w-full max-w-[880px] flex-col gap-6">
        <div {...rise(0)} className={cn("flex flex-col gap-4 pb-2", rise(0).className)}>
          <button type="button" onClick={() => navigate("/")} className="flex w-fit items-center gap-1.5 text-label-s text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-100">
            <ArrowLeft size={16} />
            Home
          </button>
          <div className="flex flex-col gap-2">
            <h1 className="text-h2 text-grey-200">Bring your project together</h1>
            <p className="text-body-l text-grey-400">Start from your Figma file | We’ll sort everything into stages for you</p>
          </div>
        </div>

        <section {...rise(1)} aria-labelledby="sf-details" className={cn(card, rise(1).className)}>
          <StepTitle n={1} id="sf-details" title="Project details" done={!!name.trim()} note="Name it the way you’d title the case study" />
          <div className="flex items-start gap-4 pl-10">
            <TextField label="Project name" icon={false} placeholder="Name your project" value={name} onChange={(e) => setName(e.target.value)} containerClassName="min-w-0 flex-1" />
            <TextField label="Semester" icon={false} placeholder="Fall 2025" value={term} onChange={(e) => setTerm(e.target.value)} containerClassName="w-[160px]! shrink-0" />
            <div className="flex flex-col gap-2">
              <span className="text-label-s text-grey-400">Type</span>
              <SegmentedControl label="Type" options={PROJECT_TYPES} value={type} onChange={setType} />
            </div>
          </div>
        </section>

        <section {...rise(2)} aria-labelledby="sf-figma" className={cn(card, rise(2).className)}>
          <div className="flex items-start justify-between gap-3">
            <StepTitle
              n={2}
              id="sf-figma"
              title={file ? file.name : "Pick your Figma frames"}
              done={picked.size > 0}
              note={file ? `${file.screens.length} ${file.screens.length === 1 ? "frame" : "frames"} found | ${picked.size} selected` : "Paste your file link | We’ll show its frames so you can pick"}
            />
            {file && (
              <div className="flex shrink-0 gap-2">
                <Button variant="text" onClick={() => setFile(null)}>
                  Change file
                </Button>
                <Button variant="neutral" icon={<RefreshCw />} onClick={() => setPicked(allPicked ? new Set() : new Set(file.screens.map((s) => s.id)))}>
                  {allPicked ? "Clear all" : "Select all"}
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 pl-10">
            {!file ? (
              <>
                <div className="flex items-center gap-2">
                  <TextField
                    aria-label="Figma file link"
                    placeholder="Paste a Figma file link"
                    icon={<FigmaLogo />}
                    value={link}
                    onChange={(e) => {
                      setLink(e.target.value);
                      setNote(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && link.trim()) void connect();
                    }}
                    containerClassName="min-w-0 flex-1"
                    autoFocus
                  />
                  <Button variant="neutral" onClick={() => void connect()} disabled={!link.trim() || loading}>
                    {loading ? "Reading" : "Connect"}
                  </Button>
                </div>
                {note && <span className="text-label-s text-yellow-400">{note}</span>}
                <span className="flex items-center gap-1.5 text-label-xs text-grey-500">
                  <Link2 size={12} aria-hidden />
                  Share the file first: in Figma, Share and set Anyone with the link can view
                </span>
              </>
            ) : file.screens.length === 0 ? (
              <p className="text-body-m text-grey-400">No frames on this file’s pages | Add frames in Figma or paste another file</p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-3 gap-y-4">
                {file.screens.map((s, k) => {
                  const on = picked.has(s.id);
                  return (
                    <div key={s.id} className="flex min-w-0 flex-col gap-2 animate-rise motion-reduce:animate-none" style={{ animationDelay: `${Math.min(k, 12) * 40}ms` }}>
                      {/* the whole preview toggles with a click, the checkbox is the keyboard control */}
                      <div
                        onClick={() => toggle(s.id)}
                        className={cn(
                          "relative h-36 w-full overflow-hidden rounded-field bg-grey-900 cursor-pointer transition-[border-color,box-shadow,transform] duration-state ease-out hover:-translate-y-0.5",
                          on ? "border-[1.5px] border-primary-400 shadow-[0_0_0_3px_var(--primary-tint-16)]" : "border border-grey-700 hover:border-grey-600",
                        )}
                      >
                        {thumbs[s.id] && <img src={thumbs[s.id]} alt="" className="absolute inset-0 size-full object-cover object-top" />}
                        <span className="absolute left-2 top-2 flex rounded-xs bg-grey-950/70" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={on} onChange={() => toggle(s.id)} label={s.name} />
                        </span>
                      </div>
                      <span className={cn("truncate text-label-s", on ? "text-grey-000" : "text-grey-300")}>{s.name}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section {...rise(3)} aria-labelledby="sf-files" className={cn(card, rise(3).className)}>
          <StepTitle n={3} id="sf-files" title="Add other files" done={uploads.length > 0} note="Optional | Notes, research, slides and images from the class" />
          <div className="flex flex-col gap-4 pl-10">
            <Dropzone onFiles={addFiles} accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" />
            {items.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-label-s text-grey-400">Added so far | {items.length}</p>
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
              </div>
            )}
          </div>
        </section>

        <div {...rise(4)} className={cn("flex items-center justify-between gap-4", rise(4).className)}>
          <span className={cn("text-label-s", tried && missing ? "text-yellow-400" : "text-grey-500")}>
            {tried && missing ? missing : "Next: Sorting, then your project timeline and decisions"}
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
