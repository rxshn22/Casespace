import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CircleCheck, Mic, MicOff } from "lucide-react";
import { EvidenceCard, SuggestionCard, SummaryCard } from "../../components/content/Decisions";
import { Button } from "../../components/ui/Button";
import { projectPath } from "../../app/paths";
import { cn } from "../../lib/cn";
import { buildContext } from "../../services/context";
import { getFileBlob, getFileText } from "../../services/fileStore";
import { framePreviews, parseFigmaText } from "../../services/linkReader";
import { askAboutScreen, type ScreenAsk } from "../../services/recover";
import { newId, useProject, useProjectDecisions, useProjectFiles, useStore } from "../../store/AppStore";
import type { Decision } from "../../data/types";

/*
  Recover decisions (610:6686) and Decisions complete (628:6723) | Project Shell, Decisions highlighted
  Content (pt 36, px 32, pb 24, 20 gap): "Recover decisions" H2 grey-200, "Screen <n> of <total>" Label L grey-400,
  220 wide progress bar top right | canvas grey-900, grey-800 border, radius 10 with the screen and its caption |
  filmstrip of 84 x 60 thumbs (done = green check, current = 1.5 primary-400 border)
  Question Panel 400 wide (pt 32, px 24, pb 24, 16 gap): "Question" label, the question H4 grey-200,
  answer box (grey-900, radius 10, 112 high) with mic, "Evidence found in your files", Evidence Card, Suggestion Card,
  footer Skip (Neutral) | Save to decision log (Primary)
  Screens are the user's own: frames from the Figma files in the project (rendered through the Worker) and uploaded images
  The question, evidence and suggested reason come from the live AI for each screen, never scripted
*/

type Screen = { key: string; name: string; text: string; fileKey?: string; frameId?: string; fileId?: string };
type Ask = { status: "loading" | "ready" | "error"; data?: ScreenAsk; message?: string };

export default function RecoverDecisions() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const decisions = useProjectDecisions(id);
  const { state, dispatch } = useStore();
  const [screens, setScreens] = useState<Screen[] | null>(null);
  const [index, setIndex] = useState(0);
  const [images, setImages] = useState<Record<string, string>>({});
  const [asks, setAsks] = useState<Record<string, Ask>>({});
  const [answer, setAnswer] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [suggestion, setSuggestion] = useState<"open" | "editing" | "rejected">("open");
  const [finished, setFinished] = useState(false);
  const started = useRef(false);

  /* the project's screens: Figma frames from saved Figma files, then uploaded images */
  const fileSig = files.map((f) => `${f.id}:${f.text}`).join(",");
  useEffect(() => {
    let live = true;
    void (async () => {
      const out: Screen[] = [];
      for (const f of files.filter((x) => x.source === "figma")) {
        const text = await getFileText(f.id).catch(() => null);
        if (!text) continue;
        const parsed = parseFigmaText(text);
        for (const s of parsed.screens) out.push({ key: `${f.id}:${s.id}`, name: s.name, text: s.text, fileKey: parsed.fileKey, frameId: /:/.test(s.id) ? s.id : undefined });
      }
      for (const f of files.filter((x) => x.mime.startsWith("image/"))) out.push({ key: f.id, name: f.name.replace(/\.[a-z0-9]+$/i, ""), text: "", fileId: f.id });
      if (live) setScreens(out);
    })();
    return () => {
      live = false;
    };
    // files change shape only when fileSig does
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileSig]);

  const reasonFor = (s: Screen) => decisions.find((d) => d.screen === s.name);
  const isDone = (s: Screen) => Boolean(reasonFor(s)?.reason.trim());

  /* start at the first screen without a reason */
  useEffect(() => {
    if (!screens || started.current) return;
    started.current = true;
    const first = screens.findIndex((s) => !isDone(s));
    if (first === -1 && screens.length) setFinished(true);
    else setIndex(Math.max(0, first));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screens]);

  /* images: uploaded screens from the browser, Figma frames rendered through the Worker */
  useEffect(() => {
    if (!screens) return;
    let live = true;
    const made: string[] = [];
    void (async () => {
      for (const s of screens.filter((x) => x.fileId)) {
        const blob = await getFileBlob(s.fileId!).catch(() => null);
        if (!blob || !live) continue;
        const url = URL.createObjectURL(blob);
        made.push(url);
        setImages((m) => ({ ...m, [s.key]: url }));
      }
      const byFile = new Map<string, Screen[]>();
      for (const s of screens.filter((x) => x.fileKey && x.frameId)) byFile.set(s.fileKey!, [...(byFile.get(s.fileKey!) ?? []), s]);
      for (const [fileKey, list] of byFile) {
        const uris = await framePreviews(fileKey, list.slice(0, 40).map((s) => ({ id: s.frameId!, name: s.name })), 0.5).catch(() => ({}) as Record<string, string>);
        if (!live) return;
        setImages((m) => ({ ...m, ...Object.fromEntries(list.filter((s) => uris[s.frameId!]).map((s) => [s.key, uris[s.frameId!]])) }));
      }
    })();
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [screens]);

  const screen = screens?.[index];

  /* ask the AI about the current screen once its image (if any) is in */
  const imageReady = !screen || !(screen.fileKey && screen.frameId) || images[screen.key] !== undefined;
  const ask = screen ? asks[screen.key] : undefined;
  useEffect(() => {
    if (!screen || ask || finished) return;
    const key = screen.key;
    const controller = new AbortController();
    // give the render a moment, then ask without it rather than wait forever
    const wait = window.setTimeout(() => void run(), imageReady ? 0 : 2500);
    async function run() {
      setAsks((a) => ({ ...a, [key]: { status: "loading" } }));
      const ctx = await buildContext(state, { projectId: id, budget: 16_000 });
      const image = images[key]?.startsWith("data:") ? images[key] : undefined;
      const r = await askAboutScreen({ name: screen!.name, text: screen!.text, image }, ctx.text, controller.signal);
      if (controller.signal.aborted) return;
      setAsks((a) => ({ ...a, [key]: r.ok ? { status: "ready", data: r.data } : { status: "error", message: r.message } }));
    }
    return () => {
      window.clearTimeout(wait);
      controller.abort();
      setAsks((a) => (a[key]?.status === "loading" ? Object.fromEntries(Object.entries(a).filter(([k]) => k !== key)) : a));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen?.key, imageReady, finished]);

  /* each screen starts with its saved reason, if any */
  useEffect(() => {
    setAnswer(screen ? (reasonFor(screen)?.reason ?? "") : "");
    setAccepted(false);
    setSuggestion("open");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen?.key]);

  const doneCount = screens ? screens.filter(isDone).length : 0;
  const counts = useMemo(() => {
    const names = new Set((screens ?? []).map((s) => s.name));
    const mine = decisions.filter((d) => names.has(d.screen));
    return {
      confirmed: mine.filter((d) => d.status === "Confirmed" && d.reason.trim()).length,
      ai: mine.filter((d) => d.status === "AI accepted" && d.reason.trim()).length,
      missing: (screens ?? []).filter((s) => !isDone(s)).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screens, decisions]);

  if (!project) return null;

  const next = () => {
    if (!screens) return;
    if (index + 1 >= screens.length) setFinished(true);
    else setIndex(index + 1);
  };

  const record = (reason: string, status: Decision["status"]) => {
    if (!screen) return;
    const a = ask?.data;
    const existing = reasonFor(screen);
    const evidence = a?.evidence ? { evidence: a.evidence.source, quoteSource: a.evidence.source, quote: a.evidence.quote } : {};
    if (existing) dispatch({ type: "decision/update", id: existing.id, patch: { reason, status, aiSuggested: status === "AI accepted", ...(reason ? evidence : {}) } });
    else
      dispatch({
        type: "decision/add",
        decision: {
          id: newId("d"),
          projectId: id,
          number: decisions.reduce((m, d) => Math.max(m, d.number), 0) + 1,
          screen: screen.name,
          decision: a?.decision ?? screen.name,
          reason,
          evidence: a?.evidence?.source ?? "",
          status,
          aiSuggested: status === "AI accepted",
          ...(reason ? evidence : {}),
        },
      });
  };

  const save = () => {
    const reason = answer.trim();
    if (!reason) return;
    // unchanged from the suggestion counts as an accepted AI suggestion, anything the student wrote is theirs
    const fromAi = accepted && ask?.data?.reason && reason === ask.data.reason;
    record(reason, fromAi ? "AI accepted" : "Confirmed");
    next();
  };

  const skip = () => {
    if (screen && !isDone(screen) && !reasonFor(screen)) record("", "Needs evidence");
    next();
  };

  /* ---------- states ---------- */

  if (screens === null) return <div className="min-h-[calc(100vh-88px)]" aria-busy="true" />;

  if (screens.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-88px)] flex-col items-center justify-center gap-3 text-center">
        <h1 className="text-h3 text-grey-200">No screens to go through yet</h1>
        <p className="text-body-l text-grey-400">Add your Figma file or screenshots of your screens | Then we ask about each one</p>
        <Button variant="primary" className="mt-2" onClick={() => navigate("/start-from-figma")}>
          Add screens from Figma
        </Button>
      </div>
    );
  }

  if (finished) {
    const all = counts.missing === 0;
    return (
      <div className="flex min-h-[calc(100vh-88px)] items-center justify-center">
        <SummaryCard
          title={all ? "Every screen has a reason" : "Decisions recovered"}
          subtitle={`${doneCount} of ${screens.length} screens done | Here’s what you recovered`}
          rows={[
            { label: "Confirmed by you", count: counts.confirmed, tone: "Success" },
            { label: "AI suggestions you accepted", count: counts.ai },
            { label: "Still need evidence", count: counts.missing, tone: "Warning" },
          ]}
          actions={
            <>
              {!all && (
                <Button
                  variant="quiet"
                  onClick={() => {
                    setFinished(false);
                    setIndex(Math.max(0, screens.findIndex((s) => !isDone(s))));
                  }}
                >
                  Go back to skipped
                </Button>
              )}
              <Button variant="accent" onClick={() => navigate("/decision-log")}>
                Open decision log
              </Button>
              <Button variant="primary" onClick={() => navigate(projectPath(id, "contribution"))}>
                Tag who did what
              </Button>
            </>
          }
        />
      </div>
    );
  }

  const a = ask?.data;
  const image = screen ? images[screen.key] : undefined;

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-5 px-8 pb-6 pt-9">
        <div className="flex items-end justify-between gap-6 pb-1.5">
          <div className="flex flex-col gap-1">
            <h1 className="text-h2 text-grey-200">Recover decisions</h1>
            <p className="text-label-l text-grey-400">
              Screen {index + 1} of {screens.length}
            </p>
          </div>
          <div className="h-1 w-[220px] overflow-hidden rounded-[2px] bg-grey-700" role="progressbar" aria-label="Screens done" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={screens.length}>
            <div className="h-full rounded-[2px] bg-primary-400 transition-[width] duration-state ease-out" style={{ width: `${(doneCount / screens.length) * 100}%` }} />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3.5 overflow-hidden rounded-field border border-grey-800 bg-grey-900 p-6">
          {image ? (
            <img src={image} alt={screen?.name} className="min-h-0 max-w-full flex-1 rounded-card object-contain" />
          ) : (
            <div className="flex max-h-full w-[320px] max-w-full flex-col gap-2 overflow-y-auto rounded-[26px] border border-grey-700 bg-grey-800 p-5">
              <span className="text-label-s text-grey-400">{screen?.fileKey ? "Loading the screen" : "Text on this screen"}</span>
              <p className="whitespace-pre-line text-body-s text-grey-100">{screen?.text.trim() || "No text on this screen"}</p>
            </div>
          )}
          <span className="text-label-s text-grey-000/55">{screen?.name}</span>
        </div>

        <div className="flex shrink-0 gap-2.5 overflow-x-auto pb-1">
          {screens.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${s.name}${isDone(s) ? ", done" : ""}`}
              aria-current={i === index}
              className={cn(
                "relative h-[60px] w-[84px] shrink-0 overflow-hidden rounded-chip bg-grey-800 cursor-pointer transition-colors duration-hover ease-out",
                i === index ? "border-[1.5px] border-primary-400" : "border border-grey-700 hover:border-grey-600",
              )}
            >
              {images[s.key] ? (
                <img src={images[s.key]} alt="" className="absolute inset-0 size-full object-cover object-top" />
              ) : (
                <span className="absolute inset-x-1.5 top-1.5 line-clamp-3 text-left text-micro-l text-grey-300">{s.name}</span>
              )}
              {isDone(s) && <CircleCheck size={16} className="absolute right-1 top-1 rounded-full bg-grey-950 text-green-300" />}
            </button>
          ))}
        </div>
      </div>

      <aside className="flex w-[400px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-grey-800 px-6 pb-6 pt-8">
        <div className="flex flex-col gap-2.5">
          <span className="text-label-s text-grey-000/55">Question</span>
          <h2 className="text-h4 text-grey-200">
            {a?.question ?? (ask?.status === "error" ? `What did you decide on ${screen?.name}, and why?` : <span className="text-grey-500">Looking at this screen</span>)}
          </h2>
        </div>

        <AnswerBox value={answer} onChange={(v) => setAnswer(v)} />

        {ask?.status === "error" && (
          <div className="flex flex-col items-start gap-2">
            <span className="text-label-s text-yellow-400">{ask.message}</span>
            <Button variant="quiet" onClick={() => screen && setAsks((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== screen.key)))}>
              Try again
            </Button>
          </div>
        )}

        {ask?.status === "loading" && <span className="text-label-s text-grey-400">Reading your files for evidence</span>}

        {a?.evidence && (
          <>
            <span className="text-label-s text-grey-000/55">Evidence found in your files</span>
            <EvidenceCard className="w-full" source={a.evidence.source} quote={`“${a.evidence.quote}”`} />
          </>
        )}
        {a && !a.evidence && <span className="text-label-s text-grey-400">No evidence for this one in your files | Your own words count</span>}

        {a?.reason && suggestion !== "rejected" && (
          <SuggestionCard
            className="w-full"
            reason={a.reason}
            onAccept={() => {
              setAnswer(a.reason!);
              setAccepted(true);
            }}
            onEdit={() => {
              setAnswer(a.reason!);
              setAccepted(false);
              setSuggestion("editing");
            }}
            onReject={() => setSuggestion("rejected")}
            footer={
              accepted && answer === a.reason ? (
                <span className="text-label-s text-green-300">Added to your answer | Save to keep it</span>
              ) : suggestion === "editing" ? (
                <span className="text-label-s text-grey-300">In your answer above | Change it as you like</span>
              ) : undefined
            }
          />
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <Button variant="neutral" onClick={skip}>
            Skip
          </Button>
          <Button variant="primary" onClick={save} disabled={!answer.trim()}>
            Save to decision log
          </Button>
        </div>
      </aside>
    </div>
  );
}

/* Answer box (606:6604) | grey-900, grey-700 border, radius 10, p 14, 112 high, Body L, mic bottom right
   The mic dictates into the box with the browser's speech recognition where it exists */
type Recognition = { start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; continuous: boolean; interimResults: boolean; lang: string };

function AnswerBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const base = useRef("");
  const Speech = (window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;

  useEffect(() => () => rec.current?.stop(), []);

  const toggle = () => {
    if (!Speech) return;
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new Speech();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language || "en-US";
    base.current = value ? `${value.trim()} ` : "";
    r.onresult = (e) => {
      const said = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join("");
      onChange(base.current + said);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };

  return (
    <div className="flex h-[112px] w-full flex-col justify-between rounded-field border border-grey-700 bg-grey-900 p-3.5 transition-colors duration-hover ease-out focus-within:border-grey-600">
      <textarea
        aria-label="Your reasoning"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type or talk through your reasoning"
        className="min-h-0 w-full flex-1 resize-none bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-000/40"
      />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggle}
          disabled={!Speech}
          aria-pressed={listening}
          aria-label={!Speech ? "Talking is not supported in this browser" : listening ? "Stop listening" : "Talk through your reasoning"}
          title={!Speech ? "Talking is not supported in this browser" : undefined}
          className={cn("flex cursor-pointer text-grey-300 transition-colors duration-hover ease-out hover:text-grey-000 disabled:cursor-not-allowed disabled:opacity-40", listening && "text-secondary-400 motion-safe:animate-pulse")}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
      </div>
    </div>
  );
}
