import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy, RefreshCw } from "lucide-react";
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

  return (
    <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <button type="button" onClick={() => navigate("/")} className="mb-2 inline-flex w-fit items-center gap-1.5 text-label-m text-grey-300 cursor-pointer hover:text-grey-000">
          <ArrowLeft size={14} /> Home
        </button>
        <h1 className="text-h2 text-grey-200">Make a short version</h1>
        <p className="text-body-l text-grey-400">Turn a full case study into a blurb you can drop into a portfolio, post or résumé</p>
      </div>

      <div className="grid grid-cols-[380px_1fr] items-start gap-6">
        <section className="flex flex-col gap-5 rounded-card border border-grey-800 bg-grey-950 p-5">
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
            <span className="text-label-s text-grey-300">Length</span>
            <SegmentedControl options={LENGTHS} value={length} onChange={setLength} label="Length" className="self-start" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">Format</span>
            <div role="radiogroup" aria-label="Format" className="flex flex-wrap gap-2">
              {FORMATS.map((f) => (
                <OptionChip key={f} label={f} selected={format === f} onToggle={() => setFormat(f)} className="text-label-m" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">Tone</span>
            <div role="radiogroup" aria-label="Tone" className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <OptionChip key={t} label={t} selected={tone === t} onToggle={() => setTone(t)} className="text-label-m" />
              ))}
            </div>
          </div>
          <Button variant="primary" className="w-full" disabled={result?.status === "writing"} onClick={() => void generate()}>
            {result?.status === "writing" ? "Writing" : "Generate"}
          </Button>
          {note && (
            <p role="alert" className="-mt-2 text-label-s text-yellow-400">
              {note}
            </p>
          )}
        </section>

        <section className="flex min-h-[360px] flex-col gap-4 rounded-card border border-grey-800 bg-grey-950 p-5">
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
          <div className="flex flex-1 flex-col justify-center" aria-live="polite">
            {!result && <p className="text-center text-label-m text-grey-400">Pick a length, format and tone, then press Generate, your {format.toLowerCase()} shows up here</p>}
            {result?.status === "writing" && <p className="animate-pulse text-center text-label-m text-grey-400 motion-reduce:animate-none">Writing from {project ? `${project.title}’s files and decisions` : "your case study"}</p>}
            {result?.status === "error" && <p className="text-center text-label-m text-red-300">{result.message}</p>}
            {result?.status === "ready" && <p className="whitespace-pre-wrap text-body-m text-grey-100">{result.text}</p>}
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
