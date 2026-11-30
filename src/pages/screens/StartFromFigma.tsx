import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Image as ImageIcon, Link2, RefreshCw, StickyNote } from "lucide-react";
import { Dropzone, FileRow } from "../../components/content/Files";
import { Button } from "../../components/ui/Button";
import { Checkbox } from "../../components/ui/Controls";
import { TextField } from "../../components/ui/Fields";
import { SegmentedControl } from "../../components/ui/Segments";
import { FigmaLogo } from "../../components/icons/BrandIcons";
import { cn } from "../../lib/cn";
import { figmaHeader, findLinks, frameThumbnails, readLink, screenLine, type FigmaScreen } from "../../services/linkReader";
import { PROJECT_TYPES, missingFor, useSetupItems, useSortProject, type ProjectType, type SetupItem } from "./projectSetup";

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

  return (
    <div className="-mt-3 flex min-h-[calc(100vh-88px)] flex-col gap-[22px] px-2">
      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={() => navigate("/")} className="flex w-fit items-center gap-1.5 text-label-s text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-100">
          <ArrowLeft size={16} />
          Home
        </button>
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-grey-200">Bring your project together</h1>
          <p className="text-label-l text-grey-400">Add everything you have | We’ll sort it into stages for you</p>
        </div>
      </div>

      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-[18px]">
          <div className="flex items-end gap-3.5">
            <TextField label="Project name" icon={false} placeholder="Name your project" value={name} onChange={(e) => setName(e.target.value)} containerClassName="min-w-0 flex-1" />
            <TextField label="Semester" icon={false} placeholder="Fall 2025" value={term} onChange={(e) => setTerm(e.target.value)} containerClassName="w-[200px]! shrink-0" />
            <div className="flex flex-col gap-2">
              <span className="text-label-s text-grey-400">Type</span>
              <SegmentedControl label="Type" options={PROJECT_TYPES} value={type} onChange={setType} />
            </div>
          </div>

          <section className="flex w-full flex-col gap-4 rounded-panel border border-grey-700 bg-grey-950 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex min-w-0 items-center gap-2 text-h5 text-grey-200">
                <FigmaLogo size={16} />
                <span className="truncate">{file ? `Figma | ${file.name}` : "Figma"}</span>
              </h2>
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

            {!file ? (
              <div className="flex flex-col gap-2">
                <p className="text-label-l font-semibold text-grey-200">Paste your Figma file link | We’ll show its frames so you can pick</p>
                <div className="flex items-center gap-2">
                  <TextField
                    aria-label="Figma file link"
                    placeholder="Paste a Figma file link"
                    icon={<Link2 size={16} />}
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
                <span className="text-label-xs text-grey-500">Share the file first: in Figma, Share and set Anyone with the link can view</span>
              </div>
            ) : file.screens.length === 0 ? (
              <p className="text-body-l text-grey-400">No frames on this file’s pages | Add frames in Figma or paste another file</p>
            ) : (
              <>
                <p className="text-label-l font-semibold text-grey-200">
                  {file.screens.length} {file.screens.length === 1 ? "frame" : "frames"} found | Pick the ones that belong to this project
                </p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-3 gap-y-3.5">
                  {file.screens.map((s) => {
                    const on = picked.has(s.id);
                    return (
                      <div key={s.id} className="flex min-w-0 flex-col gap-2.5">
                        {/* the whole preview toggles with a click, the checkbox is the keyboard control */}
                        <div
                          onClick={() => toggle(s.id)}
                          className={cn(
                            "relative h-40 w-full overflow-hidden rounded-field bg-grey-900 cursor-pointer transition-colors duration-hover ease-out",
                            on ? "border-[1.5px] border-primary-400" : "border border-grey-700 hover:border-grey-600",
                          )}
                        >
                          {thumbs[s.id] && <img src={thumbs[s.id]} alt="" className="absolute inset-0 size-full object-cover object-top" />}
                          <span className="absolute left-2 top-2 flex rounded-xs bg-grey-950/70" onClick={(e) => e.stopPropagation()}>
                            <Checkbox checked={on} onChange={() => toggle(s.id)} label={s.name} />
                          </span>
                        </div>
                        <span className="truncate text-label-s text-grey-100">{s.name}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-label-m font-semibold text-grey-100">
                  {picked.size} {picked.size === 1 ? "frame" : "frames"} selected
                </p>
              </>
            )}
          </section>
        </div>

        <div className="flex w-[528px] max-w-[45%] shrink-0 flex-col gap-3.5">
          <Dropzone onFiles={addFiles} accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" />
          <p className="text-label-s font-semibold uppercase text-grey-400">Added so far | {items.length}</p>
          {items.length > 0 ? (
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
          ) : (
            <p className="text-body-s text-grey-500">Frames you pick and files you drop show up here</p>
          )}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-4 pb-2">
        <p className="text-label-s text-grey-500">Next: Sorting, then your project timeline and decisions</p>
        <div className="flex items-center gap-4">
          {tried && missing && <span className="text-label-s text-yellow-400">{missing}</span>}
          <Button variant="primary" onClick={start}>
            Sort my project
          </Button>
        </div>
      </div>
    </div>
  );
}
