import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Briefcase, Copy, ListChecks, MessageSquareText, RefreshCw, Sparkles } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button, MenuItem, OptionChip, SegmentedControl, SelectField, Tag } from "../../components/ui";
import { newId, useStore } from "../../store/AppStore";
import { useAi } from "../../services/useAi";
import { extractText } from "../../services/fileStore";
import type { ShortFormat } from "../../services/aiService";
import { CopyButton } from "./siteParts";

/*
  /#/short-version | App Shell, Home highlighted (Make a short version 479:3954, empty 1346:16821, Select project 1340:25779)
  From opens the project menu (the student's projects, then Upload a case study | Upload a PDF) | ?project=<id> preselects
  Length 150 | 300 | 500 words, Format and Tone are single select chips | Generate calls aiService.shortVersion through useAi
  (the project's files, decisions, role and the case study they wrote) or with the uploaded text
  Result card: format, word count, Ready | Copy (Copied), Regenerate, Save to project (kept in the store as shortVersions)
*/

const LENGTHS = ["150 words", "300 words", "500 words"] as const;
const FORMATS = ["Portfolio blurb", "LinkedIn post", "Resume bullets"] as const;
const TONES = ["Professional", "Conversational", "Playful"] as const;
const AI_FORMAT: Record<(typeof FORMATS)[number], ShortFormat> = { "Portfolio blurb": "Portfolio blurb", "LinkedIn post": "LinkedIn post", "Resume bullets": "Résumé bullets" };

type Source = { kind: "project"; id: string } | { kind: "upload"; name: string; text: string };
type Result = { status: "writing" } | { status: "ready"; text: string; format: string; saved?: boolean } | { status: "error"; message: string };

export default function ShortVersion() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const [params] = useSearchParams();
  const projects = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const start = params.get("project");
  const [source, setSource] = useState<Source | null>(start && projects.some((p) => p.id === start) ? { kind: "project", id: start } : null);
  const [length, setLength] = useState<(typeof LENGTHS)[number]>("150 words");
  const [format, setFormat] = useState<(typeof FORMATS)[number]>("Portfolio blurb");
  const [tone, setTone] = useState<(typeof TONES)[number]>("Professional");
  const [result, setResult] = useState<Result | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const ai = useAi(source?.kind === "project" ? source.id : undefined);

  const project = source?.kind === "project" ? projects.find((p) => p.id === source.id) : undefined;
  const label = project ? project.title : source?.kind === "upload" ? `Upload | ${source.name}` : "Choose a project or upload";
  const words = Number(length.split(" ")[0]);

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    setNote(null);
    const r = await extractText(file);
    if (r.status !== "ready" || !r.text?.trim()) return setNote("We could not read text from this file | Upload a PDF, Word or text file");
    setSource({ kind: "upload", name: file.name, text: r.text });
    setResult(null);
  };

  const generate = async () => {
    if (!source) return setNote("Choose a project or upload a case study first");
    setNote(null);
    setResult({ status: "writing" });
    const options = { length: words > 200 ? ("Long" as const) : ("Short" as const), words, format: AI_FORMAT[format], tone };
    const r = source.kind === "project" ? await ai.shortVersion(options) : await ai.shortVersionFromText(options, source.text);
    setResult(r.ok ? { status: "ready", text: r.data, format } : { status: "error", message: r.message });
  };

  const save = () => {
    if (result?.status !== "ready" || !project) return;
    dispatch({ type: "shortVersion/add", item: { id: newId("sv"), projectId: project.id, format: result.format, words, tone, text: result.text, savedAt: new Date().toISOString() } });
    setResult({ ...result, saved: true });
  };

  const count = result?.status === "ready" ? result.text.split(/\s+/).filter(Boolean).length : 0;

  const rise = (n: number) => ({ className: "animate-rise motion-reduce:animate-none", style: { animationDelay: `${n * 70}ms` } });
  const FORMAT_INFO: Record<(typeof FORMATS)[number], { icon: typeof Briefcase; note: string }> = {
    "Portfolio blurb": { icon: Briefcase, note: "A short intro for the project card" },
    "LinkedIn post": { icon: MessageSquareText, note: "A post that tells the story" },
    "Resume bullets": { icon: ListChecks, note: "Impact lines for your résumé" },
  };

  return (
    /*
      layout (cleaned up, asked for): header like the other tools, 32 under it | left 400 settings card (sticky):
      From, Format as three tiles with an icon and a line, Length, Tone, Generate | right: the result, with a calm empty
      state (icon, what it will make, sample lines) and a shimmer while it writes
    */
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-8 pb-10">
      <div {...rise(0)} className={cn("flex flex-col gap-2", rise(0).className)}>
        <button type="button" onClick={() => navigate("/")} className="mb-3 inline-flex w-fit items-center gap-1.5 text-label-m text-grey-300 cursor-pointer hover:text-grey-000">
          <ArrowLeft size={14} /> Home
        </button>
        <h1 className="text-h2 text-grey-200">Make a short version</h1>
        <p className="text-body-l text-grey-400">Turn a full case study into a blurb you can drop into a portfolio, post or résumé</p>
      </div>

      <div className="grid grid-cols-[400px_1fr] items-start gap-6">
        <section {...rise(1)} className={cn("sticky top-0 flex flex-col gap-6 rounded-panel border border-grey-800 bg-grey-950 p-6", rise(1).className)}>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">From</span>
            <SelectField
              label="From"
              options={[]}
              value={label}
              onChange={() => undefined}
              className="w-full"
              renderMenu={(close) => (
                <div role="listbox" className="flex w-full flex-col overflow-hidden rounded-control border border-grey-700 bg-grey-900 p-1 shadow-menu">
                  {projects.map((p) => (
                    <MenuItem
                      key={p.id}
                      label={p.title}
                      selected={project?.id === p.id}
                      onSelect={() => {
                        setSource({ kind: "project", id: p.id });
                        setResult(null);
                        close();
                      }}
                    />
                  ))}
                  {projects.length > 0 && <span className="my-1 h-px bg-grey-700" />}
                  {["Upload a case study", "Upload a PDF"].map((u) => (
                    <MenuItem
                      key={u}
                      label={u}
                      role="menuitem"
                      onSelect={() => {
                        close();
                        if (upload.current) {
                          upload.current.accept = u === "Upload a PDF" ? ".pdf" : ".pdf,.docx,.txt,.md";
                          upload.current.click();
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            />
            <input ref={upload} type="file" hidden onChange={(e) => void onUpload(e.target.files?.[0])} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">Format</span>
            <div role="radiogroup" aria-label="Format" className="flex flex-col gap-2">
              {FORMATS.map((f) => {
                const on = format === f;
                const Icon = FORMAT_INFO[f].icon;
                return (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setFormat(f)}
                    className={cn(
                      "flex items-center gap-3 rounded-field border px-3 py-2.5 text-left cursor-pointer transition-[border-color,background-color] duration-state ease-out",
                      on ? "border-primary-400 bg-primary-tint-16" : "border-grey-800 hover:border-grey-700 hover:bg-grey-900",
                    )}
                  >
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-control transition-colors", on ? "bg-primary-400 text-white" : "bg-grey-800 text-grey-300")}>
                      <Icon size={16} strokeWidth={1.75} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className={cn("text-label-m", on ? "text-grey-000" : "text-grey-200")}>{f}</span>
                      <span className="truncate text-label-xs text-grey-500">{FORMAT_INFO[f].note}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">Length</span>
            <SegmentedControl options={LENGTHS} value={length} onChange={setLength} label="Length" className="w-full [&>*]:flex-1" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">Tone</span>
            <div role="radiogroup" aria-label="Tone" className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <OptionChip key={t} label={t} selected={tone === t} onToggle={() => setTone(t)} className="text-label-m" />
              ))}
            </div>
          </div>
          <Button variant="primary" icon={<Sparkles />} className="w-full transition-transform active:scale-[0.98]" disabled={result?.status === "writing"} onClick={() => void generate()}>
            {result?.status === "writing" ? "Writing" : `Generate ${format.toLowerCase()}`}
          </Button>
          {note && (
            <p role="alert" className="-mt-2 text-label-s text-yellow-400">
              {note}
            </p>
          )}
        </section>

        <section {...rise(2)} className={cn("flex min-h-[520px] flex-col gap-5 rounded-panel border border-grey-800 bg-grey-950 p-6", rise(2).className)}>
          <header className="flex items-center justify-between gap-3 border-b border-grey-800 pb-4">
            {result?.status === "ready" ? (
              <span className="flex items-baseline gap-2">
                <span className="text-h5 text-grey-000">{result.format}</span>
                <span className="text-label-s text-grey-400">{count} words</span>
              </span>
            ) : (
              <span className="text-h5 text-grey-000">Your short version</span>
            )}
            {result?.status === "ready" && <Tag tone="Success">{result.saved ? "Saved" : "Ready"}</Tag>}
          </header>
          <div className="flex flex-1 flex-col justify-center py-4" aria-live="polite">
            {!result && (
              <div className="mx-auto flex max-w-[380px] flex-col items-center gap-4 text-center">
                <span className="flex size-12 items-center justify-center rounded-field border border-grey-800 bg-grey-900 text-grey-300">
                  {(() => {
                    const Icon = FORMAT_INFO[format].icon;
                    return <Icon size={22} strokeWidth={1.5} />;
                  })()}
                </span>
                <div className="flex flex-col gap-1.5">
                  <p className="text-h5 text-grey-100">Your {format.toLowerCase()} shows up here</p>
                  <p className="text-body-m text-grey-400">{source ? `From ${label} | ${length}, ${tone.toLowerCase()}` : "Choose a project or upload a case study, then press Generate"}</p>
                </div>
                <div aria-hidden className="mt-2 flex w-full flex-col gap-2 opacity-60">
                  {["w-full", "w-11/12", "w-4/5", "w-2/3"].map((w) => (
                    <span key={w} className={cn("h-2.5 rounded-full bg-grey-800", w)} />
                  ))}
                </div>
              </div>
            )}
            {result?.status === "writing" && (
              <div className="flex w-full flex-col gap-3">
                <p className="text-label-m text-grey-400">Writing from {project ? `${project.title}’s files and decisions` : "your case study"}</p>
                {["w-full", "w-11/12", "w-full", "w-4/5", "w-10/12", "w-2/3"].map((w, k) => (
                  <span key={k} className={cn("h-3 animate-pulse rounded-full bg-grey-800 motion-reduce:animate-none", w)} style={{ animationDelay: `${k * 120}ms` }} />
                ))}
              </div>
            )}
            {result?.status === "error" && <p className="text-center text-label-m text-red-300">{result.message}</p>}
            {result?.status === "ready" && <p className="whitespace-pre-wrap text-body-l leading-relaxed text-grey-100 animate-rise motion-reduce:animate-none">{result.text}</p>}
          </div>
          {result?.status === "ready" && (
            <footer className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <CopyButton text={result.text} label="Copy" icon={<Copy />} />
                <Button variant="accent" icon={<RefreshCw />} onClick={() => void generate()}>
                  Regenerate
                </Button>
              </div>
              <Button variant="primary" disabled={!project || result.saved} title={project ? undefined : "Pick a project in From to save it there"} onClick={save}>
                {result.saved ? `Saved to ${project?.title}` : "Save to project"}
              </Button>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
}
