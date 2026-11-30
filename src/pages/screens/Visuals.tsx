import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { CaptionCard, DestinationOption } from "../../components/content/Publish";
import { Button, OptionChip, TabItem } from "../../components/ui";
import { cn } from "../../lib/cn";
import { projectPath } from "../../app/paths";
import type { ExportSize, MockupStyle, VisualCaption } from "../../data/types";
import { DEFAULT_VISUALS, useProject, useProjectFiles, useStore } from "../../store/AppStore";
import { buildContext } from "../../services/context";
import { CAPTION_INSTRUCTIONS, captionScreen, exportMockups, renderMockup } from "../../services/visuals";
import { useScreenImages, type ScreenImage } from "./useScreenImages";

/*
  /#/projects/:id/visuals | Project Shell (Mockups 1364:31877, Mockups ready 1364:32574, Captions 1364:32086)
  Mockups:  PICK SCREENS grid (the project's own uploaded images and Figma frames) with checkboxes, MOCKUP STYLE chips,
            Generate mockups draws them in the browser (services/visuals) and shows the ready state:
            "<n> mockups ready", Regenerate, Next, write captions, and the Export panel (sizes + Export <n> images)
  Captions: a Caption Card per picked screen (every screen when none are picked) | Write caption, Shorten and Rewrite
            call the live AI with the screen image | CAPTIONS counter and bar follow | Write all captions fills the empty ones
  ?tab=captions opens the Captions tab
*/

const STYLES: MockupStyle[] = ["Laptop and phone", "Laptop only", "Phone only"];
const SIZES: ExportSize[] = ["Web | 1600 px", "Web | 2x", "PDF | A4"];

function ScreenTile({ screen, picked, onToggle }: { screen: ScreenImage; picked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={picked}
      aria-label={screen.name}
      title={screen.name}
      onClick={onToggle}
      className={cn(
        "relative aspect-[3/2] w-full overflow-hidden rounded-control border bg-grey-900 cursor-pointer transition-colors duration-hover ease-out",
        picked ? "border-primary-400" : "border-grey-800 hover:border-grey-600",
      )}
    >
      {screen.src ? (
        <img src={screen.src} alt="" className="size-full object-cover object-top" />
      ) : (
        <span className="flex size-full animate-pulse items-center justify-center px-1.5 text-center text-micro-l text-grey-500 motion-reduce:animate-none">{screen.name}</span>
      )}
      <span
        aria-hidden
        className={cn(
          "absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-xs",
          picked ? "bg-grey-000 text-grey-950" : "border-[1.25px] border-grey-600 bg-grey-950/60",
        )}
      >
        {picked && <Check size={12} strokeWidth={2.5} />}
      </span>
    </button>
  );
}

/** the empty device outline before mockups are made */
function EmptyStage({ note }: { note: string }) {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative h-[230px] w-[460px] max-w-full">
        <div className="absolute left-0 top-0 h-[210px] w-[360px] rounded-[10px] border border-grey-700 bg-grey-950 p-2">
          <div className="size-full rounded-[4px] bg-grey-975" />
        </div>
        <div className="absolute left-[-12px] top-[212px] h-2 w-[384px] rounded-full bg-grey-800" />
        <div className="absolute left-[340px] top-[66px] h-[190px] w-[94px] rounded-[16px] border border-grey-700 bg-grey-950 p-1.5">
          <div className="size-full rounded-[11px] bg-grey-975" />
        </div>
      </div>
      <p className="pt-6 text-label-m text-grey-400">{note}</p>
    </div>
  );
}

export default function Visuals() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "captions" ? "captions" : "mockups";
  const v = state.visuals[id] ?? DEFAULT_VISUALS;
  const set = (patch: Partial<typeof v>) => dispatch({ type: "visuals/set", projectId: id, patch });

  const { screens, ready } = useScreenImages(files);
  const [mockups, setMockups] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [writingAll, setWritingAll] = useState(false);
  const stopAll = useRef(false);
  // the latest captions, so a Write all run never drops one written a moment before
  const captionsRef = useRef<Record<string, VisualCaption>>(v.captions);
  captionsRef.current = v.captions;

  // picks that still exist, in the order of the grid
  const picked = useMemo(() => screens.filter((s) => v.picked.includes(s.name)), [screens, v.picked]);
  const pickSig = picked.map((s) => `${s.name}:${s.src ? 1 : 0}`).join("|");

  /* first visit: every screen starts picked, up to 4 */
  useEffect(() => {
    if (!ready || state.visuals[id] || !screens.length) return;
    set({ picked: screens.slice(0, 4).map((s) => s.name) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, screens.length]);

  /* mockups: drawn again when the picks, the style or the images change */
  const generate = async () => {
    const list = picked.filter((s) => s.src);
    setRendering(true);
    const out: Record<string, string> = {};
    for (const s of list) {
      try {
        out[s.name] = (await renderMockup(s.src!, v.style, 1600)).toDataURL("image/jpeg", 0.88);
      } catch {
        // a screen that will not load is left out and counted below
      }
    }
    setMockups(out);
    setCurrent(0);
    setRendering(false);
    if (!v.generated) set({ generated: true });
  };
  useEffect(() => {
    if (v.generated && picked.length) void generate();
    if (v.generated && !picked.length) setMockups({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickSig, v.style, v.generated]);

  if (!project) return null;

  const toggle = (name: string) => set({ picked: v.picked.includes(name) ? v.picked.filter((n) => n !== name) : [...v.picked, name] });
  const made = picked.filter((s) => mockups[s.name]);
  const waiting = picked.filter((s) => !s.src).length;
  const isReady = v.generated && made.length > 0;

  /* ---------- captions ---------- */
  const captionScreens = picked.length ? picked : screens;
  const written = captionScreens.filter((s) => v.captions[s.name]?.text).length;

  const caption = async (s: ScreenImage, instruction?: string, label = "Writing") => {
    setBusy((b) => ({ ...b, [s.name]: label }));
    setNote(null);
    const ctx = await buildContext(state, { projectId: id, budget: 16_000 });
    const r = await captionScreen({ screen: s.name, image: s.src, current: v.captions[s.name], instruction }, ctx.text);
    setBusy((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== s.name)));
    if (!r.ok) {
      setNote(r.message);
      return false;
    }
    captionsRef.current = { ...captionsRef.current, [s.name]: r.data };
    dispatch({ type: "visuals/set", projectId: id, patch: { captions: captionsRef.current } });
    return true;
  };

  const writeAll = async () => {
    setWritingAll(true);
    stopAll.current = false;
    for (const s of captionScreens.filter((x) => !v.captions[x.name]?.text)) {
      if (stopAll.current) break;
      if (!(await caption(s))) break;
    }
    setWritingAll(false);
  };

  const setTab = (t: "mockups" | "captions") => {
    const p = new URLSearchParams(params);
    if (t === "captions") p.set("tab", "captions");
    else p.delete("tab");
    setParams(p, { replace: true });
  };

  const doExport = async () => {
    setExporting(true);
    setNote(null);
    try {
      await exportMockups(made.map((s) => ({ name: s.name, src: s.src! })), v.style, v.exportSize, project.title);
    } catch {
      setNote("Export did not finish | Try again");
    }
    setExporting(false);
  };

  const shown = made[Math.min(current, made.length - 1)];

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-8 pb-6 pt-6">
        <div className="flex flex-col gap-1">
          <button type="button" aria-label="Back to case study" onClick={() => navigate(projectPath(id, "case-study"))} className="mb-2 w-fit text-grey-300 cursor-pointer hover:text-grey-000">
            <ArrowLeft size={16} />
          </button>
          <h1 className="text-h2 text-grey-200">Visuals</h1>
          <p className="text-body-l text-grey-400">Turn rushed screens and renders into portfolio-ready images</p>
        </div>
        <div role="tablist" className="flex gap-6">
          <TabItem label="Mockups" count={isReady ? made.length : picked.length} selected={tab === "mockups"} onSelect={() => setTab("mockups")} />
          <TabItem label="Captions" count={captionScreens.length} selected={tab === "captions"} onSelect={() => setTab("captions")} />
        </div>

        {tab === "mockups" && (
          <div className="flex min-h-0 flex-1 gap-5">
            <div className="flex w-[180px] shrink-0 flex-col gap-2.5">
              <span className="text-overline-s uppercase text-grey-000/55">Pick screens ({picked.length})</span>
              {screens.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {screens.map((s) => (
                    <ScreenTile key={s.name} screen={s} picked={v.picked.includes(s.name)} onToggle={() => toggle(s.name)} />
                  ))}
                </div>
              ) : (
                <p className="text-body-s text-grey-400">{ready ? "No screens yet | Add your Figma file or upload screen images on the timeline" : "Loading your screens"}</p>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="pr-1 text-overline-s uppercase text-grey-000/55">Mockup style</span>
                {STYLES.map((s) => (
                  <OptionChip key={s} label={s} selected={v.style === s} onToggle={() => set({ style: s })} className="text-label-m" />
                ))}
              </div>
              {isReady && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-label-l text-grey-000">
                    {rendering ? "Placing your screens" : `${made.length} ${made.length === 1 ? "mockup" : "mockups"} ready`}
                    {waiting > 0 && <span className="text-grey-400"> | {waiting} still loading</span>}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="accent" onClick={() => void generate()} disabled={rendering}>
                      Regenerate
                    </Button>
                    <Button variant="primary" onClick={() => setTab("captions")}>
                      Next, write captions
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex min-h-[360px] flex-1 flex-col items-center justify-center gap-3 overflow-hidden rounded-card border border-grey-800 p-6">
                {isReady && shown ? (
                  <>
                    <img src={mockups[shown.name]} alt={`${shown.name} mockup`} className="min-h-0 max-w-full flex-1 rounded-field object-contain" />
                    {made.length > 1 && (
                      <div className="flex max-w-full gap-2 overflow-x-auto pt-1">
                        {made.map((s, i) => (
                          <button
                            key={s.name}
                            type="button"
                            aria-label={`Show ${s.name}`}
                            aria-pressed={s === shown}
                            onClick={() => setCurrent(i)}
                            className={cn("h-12 w-[77px] shrink-0 overflow-hidden rounded-control border cursor-pointer", s === shown ? "border-primary-400" : "border-grey-800 hover:border-grey-600")}
                          >
                            <img src={mockups[s.name]} alt="" className="size-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <EmptyStage note={rendering ? "Placing your screens" : picked.length ? `${picked.length} ${picked.length === 1 ? "screen" : "screens"} picked | Generate mockups places them` : "Pick screens to place here"} />
                )}
              </div>
              {!isReady && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-label-s text-grey-300">Dark background | 1600 px</span>
                  <Button variant="primary" disabled={!picked.some((s) => s.src) || rendering} onClick={() => void generate()}>
                    Generate mockups
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "captions" && (
          <div className="flex max-w-[870px] flex-col gap-3">
            {captionScreens.length === 0 && <p className="text-body-m text-grey-400">No screens yet | Add your Figma file or upload screen images, then pick them on Mockups</p>}
            {captionScreens.map((s) => {
              const c = v.captions[s.name];
              const doing = busy[s.name];
              return (
                <div key={s.name} className={cn(doing && "animate-pulse motion-reduce:animate-none")}>
                  <CaptionCard
                    className="w-full"
                    title={s.name}
                    caption={doing ? `${doing} the caption` : c?.text}
                    source={c?.source ? `Source | ${c.source}` : undefined}
                    laptopSrc={s.src}
                    phoneSrc={s.src}
                    onWrite={() => !doing && void caption(s)}
                    onShorten={() => !doing && void caption(s, CAPTION_INSTRUCTIONS.Shorten, "Shortening")}
                    onRewrite={() => !doing && void caption(s, CAPTION_INSTRUCTIONS.Rewrite, "Rewriting")}
                  />
                </div>
              );
            })}
          </div>
        )}
        {note && (
          <p role="alert" className="text-label-s text-red-300">
            {note}
          </p>
        )}
      </div>

      {tab === "mockups" && isReady && (
        <aside className="flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto px-5 pb-6 pt-9">
          <h2 className="text-label-l text-grey-000">Export</h2>
          <span className="text-overline-s uppercase text-grey-000/55">Export sizes</span>
          <div role="radiogroup" aria-label="Export sizes" className="flex flex-col gap-2.5">
            {SIZES.map((s) => (
              <DestinationOption key={s} title={s} selected={v.exportSize === s} onSelect={() => set({ exportSize: s })} className="min-h-[44px]! w-full py-2.5" />
            ))}
          </div>
          <Button variant="accent" className="mt-auto w-full" disabled={exporting || rendering} onClick={() => void doExport()}>
            {exporting ? "Exporting" : v.exportSize === "PDF | A4" ? `Export ${made.length === 1 ? "1 page" : `${made.length} pages`} as PDF` : `Export ${made.length} ${made.length === 1 ? "image" : "images"}`}
          </Button>
        </aside>
      )}

      {tab === "captions" && (
        <aside className="flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto px-5 pb-6 pt-9">
          <span className="text-overline-s uppercase text-grey-000/55">Captions</span>
          <span className="text-label-l text-grey-000">
            {written} of {captionScreens.length} written
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-grey-700">
            <div className="h-full rounded-full bg-primary-400 transition-[width] duration-state ease-out" style={{ width: `${captionScreens.length ? (written / captionScreens.length) * 100 : 0}%` }} />
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <p className="text-label-s text-grey-400">Captions use only your files and decision log</p>
            <Button
              variant="primary"
              className="w-full"
              disabled={!writingAll && written === captionScreens.length}
              onClick={() => (writingAll ? (stopAll.current = true) : void writeAll())}
            >
              {writingAll ? "Stop writing" : written === captionScreens.length && captionScreens.length ? "All captions written" : "Write all captions"}
            </Button>
          </div>
        </aside>
      )}
    </div>
  );
}
