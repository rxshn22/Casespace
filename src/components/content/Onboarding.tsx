import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRight, CornerDownLeft, ExternalLink } from "lucide-react";
import { cn } from "../../lib/cn";
import { OptionChip } from "../ui/Chips";
import { SystemLogo } from "../brand/Logo";
import { RippleDots } from "../brand/RippleDots";
import {
  CanvaLogo,
  FigmaLogo,
  FramerLogo,
  GoogleDocsLogo,
  IllustratorLogo,
  PhotoshopLogo,
  SketchLogo,
} from "../icons/BrandIcons";
import { TOOLS, type ToolId } from "../../data/onboarding";

/*
  Onboarding components (Figma Onboarding section 244:1259)
  Left column: Question (264:2652) and the Onboarding Prompts (259:1825, 269:3293, 273:1331, 279:2260, 289:2711)
  Right: Portfolio Grid Bento (281:2849) with six cards that fill in as the user answers
  Every card shows only what the user gave: before an answer a card is dimmed with its Figma placeholder,
  skipping shows the card's skipped state, typing or picking updates it live
*/

/* ---------- tool logos ---------- */

export function ToolLogo({ id, size = 16, className }: { id: ToolId; size?: number; className?: string }) {
  const props = { size, className };
  switch (id) {
    case "figma":
      return <FigmaLogo {...props} />;
    case "canva":
      return <CanvaLogo {...props} />;
    case "sketch":
      return <SketchLogo {...props} />;
    case "photoshop":
      return <PhotoshopLogo {...props} />;
    case "illustrator":
      return <IllustratorLogo {...props} />;
    case "gdocs":
      return <GoogleDocsLogo {...props} />;
    case "framer":
      return <FramerLogo {...props} />;
  }
}

/* ---------- left column ---------- */

/*
  Question (264:2652) | the loader ring, then the question in Body XL grey-200 just under it
  Ring (.animation 264:2494, 3 steps, each holds 0.3s then smart-animates 0.6s ease-in-out): three grey-200 rings take
  turns growing from a dot to 24px, holding, then swelling to 32px as they fade, so one is always visible
  The ring's left edge lines up with the question text (asked for) | still single ring with reduced motion
*/
export function OnboardingQuestion({ text, id }: { text: string; id?: string }) {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden className="relative block size-6">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute inset-0 rounded-full border-[1.5px] border-grey-200 animate-question-ring motion-reduce:animate-none motion-reduce:[&:not(:first-child)]:hidden"
            style={{ animationDelay: `${-0.9 * i}s` }}
          />
        ))}
      </span>
      <p id={id} className="whitespace-pre-line text-body-xl text-grey-200">
        {text}
      </p>
    </div>
  );
}

/* Skip Button (259:1649) | grey-700, pl 8, pr 6, py 5, radius 8, Label XL grey-400 + 14px chevron */
function SkipButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-0.5 rounded-control bg-grey-700 py-[5px] pr-1.5 pl-2 text-label-xl text-grey-400 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000"
    >
      Skip
      <ChevronRight size={14} strokeWidth={2} />
    </button>
  );
}

/* Submit (259:1841) | 33.6 square, radius 9.6, 24px return icon | grey-700, primary-400 once there is an answer */
function SubmitButton({ ready, onClick, label }: { ready: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-[33.6px] items-center justify-center rounded-[9.6px] cursor-pointer transition-colors duration-hover ease-out",
        ready ? "bg-primary-400 text-white hover:bg-primary-300" : "bg-grey-700 text-grey-200",
      )}
    >
      <CornerDownLeft size={20} strokeWidth={1.75} />
    </button>
  );
}

/*
  Prompt shell | grey-900, radius 12, pt 14, pl 14, pr 12, pb 12
  Border: none at rest, grey-300 on hover, grey-100 while the user is typing (Typing state 259:1859)
*/
function PromptShell({ active, gap, onKeyDown, children, label }: { active: boolean; gap: 16 | 24; onKeyDown?: (e: KeyboardEvent) => void; children: ReactNode; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        "flex w-full flex-col justify-end rounded-card border-[0.8px] bg-grey-900 pt-3.5 pr-3 pb-3 pl-3.5 transition-colors duration-hover ease-out",
        gap === 16 ? "gap-4" : "gap-6",
        active ? "border-grey-100" : "border-transparent hover:border-grey-300",
      )}
    >
      {children}
    </div>
  );
}

const fieldText = "w-full resize-none bg-transparent pt-0.5 pl-0.5 text-label-xl text-grey-000 caret-grey-000 outline-none placeholder:text-grey-500";

function Actions({ onSkip, onSubmit, ready }: { onSkip?: () => void; onSubmit: () => void; ready: boolean }) {
  return (
    <div className={cn("flex w-full items-center", onSkip ? "justify-between" : "justify-end")}>
      {onSkip && <SkipButton onClick={onSkip} />}
      <SubmitButton ready={ready} onClick={onSubmit} label="Next" />
    </div>
  );
}

const Header = () => <p className="text-label-s text-grey-300">Select options</p>;

/*
  Onboarding Prompt (259:1825) | pick work fields, or type your own
  Picked presets: primary tint | your own: grey-000 chip with a remove x (Selected state)
  Enter in the field adds what you typed as a chip | Enter with an empty field, or the return button, moves on
*/
export function OptionsPrompt({
  options,
  value,
  onChange,
  onSubmit,
  onSkip,
  autoFocus,
}: {
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  /** called with the final list, including anything still typed in the field */
  onSubmit: (list: string[]) => void;
  onSkip: () => void;
  autoFocus?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  const has = (o: string) => value.some((v) => v.toLowerCase() === o.toLowerCase());
  const toggle = (o: string) => onChange(has(o) ? value.filter((v) => v.toLowerCase() !== o.toLowerCase()) : [...value, o]);
  const custom = value.filter((v) => !options.some((o) => o.toLowerCase() === v.toLowerCase()));
  const withDraft = () => {
    const t = draft.trim();
    return t && !has(t) ? [...value, t] : value;
  };
  const addDraft = () => {
    if (!draft.trim()) return false;
    onChange(withDraft());
    setDraft("");
    return true;
  };
  const submit = () => {
    const list = withDraft();
    if (draft.trim()) {
      onChange(list);
      setDraft("");
    }
    onSubmit(list);
  };

  return (
    <PromptShell label="Select options" gap={16} active={draft.length > 0}>
      <Header />
      <div className="flex w-full flex-wrap gap-1.5">
        {options.map((o) => (
          <OptionChip key={o} label={o} selected={has(o)} onToggle={() => toggle(o)} />
        ))}
        {custom.map((c) => (
          <OptionChip key={c} label={c} selected tone="light" onToggle={() => toggle(c)} onRemove={() => toggle(c)} />
        ))}
      </div>
      <input
        ref={input}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (!addDraft()) onSubmit(value);
        }}
        placeholder="Type to add your own"
        aria-label="Add your own"
        className={fieldText}
      />
      <Actions onSkip={onSkip} onSubmit={submit} ready={value.length > 0 || draft.trim().length > 0} />
    </PromptShell>
  );
}

/*
  Onboarding Prompt 2 and 4 (269:3293, 279:2260) | one line of text, placeholder on two lines
  Prompt 4 has no Skip | an empty field with a suggestion (prompt 4) submits the suggestion
*/
export function TextPrompt({
  value,
  onChange,
  onSubmit,
  onSkip,
  placeholder,
  label,
  ready,
  autoFocus,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onSkip?: () => void;
  placeholder: string;
  label: string;
  ready: boolean;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <PromptShell label={label} gap={24} active={value.length > 0}>
      <textarea
        ref={ref}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, ""))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        className={cn(fieldText, "h-10")}
      />
      <Actions onSkip={onSkip} onSubmit={onSubmit} ready={ready} />
    </PromptShell>
  );
}

/*
  Onboarding Prompt 3 (273:1331) | Yes, I do | No, I have to start, picked one in primary tint
  Yes also opens a link field (not in Figma: the frame shows a linked site, so the link has to come from the user)
*/
export function ChoicePrompt({
  value,
  url,
  onChange,
  onUrl,
  onSubmit,
  onSkip,
  autoFocus,
}: {
  value: boolean | null;
  url: string;
  onChange: (has: boolean) => void;
  onUrl: (url: string) => void;
  onSubmit: () => void;
  onSkip: () => void;
  autoFocus?: boolean;
}) {
  const yes = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) yes.current?.focus();
  }, [autoFocus]);
  const picked = useRef(false);
  useEffect(() => {
    // focus the link field when the user picks Yes, not when the prompt opens with Yes already saved
    if (value === true && picked.current) link.current?.focus();
  }, [value]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && value !== null && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      onSubmit();
    }
  };
  const chip = (has: boolean, label: string, ref?: React.Ref<HTMLButtonElement>) => (
    <button
      ref={ref}
      type="button"
      aria-pressed={value === has}
      onClick={() => {
        picked.current = true;
        onChange(has);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && value === has) {
          e.preventDefault();
          onSubmit();
        }
      }}
      className={cn(
        "rounded-control border px-2.5 py-1.5 text-label-l cursor-pointer transition-colors duration-hover ease-out",
        value === has ? "border-primary-tint-40 bg-primary-tint-16 text-grey-000" : "border-transparent bg-grey-700 text-grey-300 hover:text-grey-000",
      )}
    >
      {label}
    </button>
  );
  return (
    <PromptShell label="Do you have a portfolio website" gap={16} active={url.length > 0} onKeyDown={onKeyDown}>
      <Header />
      <div className="flex flex-wrap gap-1.5">
        {chip(true, "Yes, I do", yes)}
        {chip(false, "No, I have to start")}
      </div>
      {value === true && (
        <input
          ref={link}
          value={url}
          onChange={(e) => onUrl(e.target.value)}
          placeholder="Paste your website link"
          aria-label="Your website link"
          inputMode="url"
          className={fieldText}
        />
      )}
      <Actions onSkip={onSkip} onSubmit={onSubmit} ready={value !== null} />
    </PromptShell>
  );
}

/* Onboarding Prompt 5 (289:2711) | tool chips with their logo (Option Chip 2), picked ones grey-000 */
export function ToolsPrompt({
  value,
  onChange,
  onSubmit,
  onSkip,
  autoFocus,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  onSubmit: () => void;
  onSkip: () => void;
  autoFocus?: boolean;
}) {
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (autoFocus) first.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [autoFocus]);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <PromptShell
      label="Select the tools you use"
      gap={16}
      active={false}
      onKeyDown={(e) => {
        // Space or a click picks a tool, Enter moves on
        if (e.key === "Enter") {
          e.preventDefault();
          onSubmit();
        }
      }}
    >
      <Header />
      <div ref={first} className="flex flex-wrap gap-1.5">
        {TOOLS.map((t) => (
          <OptionChip
            key={t.id}
            label={t.label}
            icon={<ToolLogo id={t.id} className={value.includes(t.id) ? "text-grey-950" : "text-white"} />}
            selected={value.includes(t.id)}
            onToggle={() => toggle(t.id)}
          />
        ))}
      </div>
      <Actions onSkip={onSkip} onSubmit={onSubmit} ready={value.length > 0} />
    </PromptShell>
  );
}

/* ---------- bento ---------- */

/*
  each card: grey-975 (same as the empty slots, asked for), grey-800 border, radius 10, 24px padding, an H4 grey-200 title on top (asked for, the label was too small) | fades in when it appears
  the answers sit on the same rippling dot grid as the waiting slot (asked for), so a filled card keeps that texture
*/
function Card({ className, children, label, title }: { className?: string; children: ReactNode; label: string; title?: string }) {
  return (
    <section
      aria-label={label}
      className={cn(
        "relative flex min-h-0 min-w-0 flex-col gap-5 overflow-hidden rounded-field border border-grey-800 p-6 [&>*:not([data-ripple])]:relative",
        "bg-grey-975",
        className,
      )}
    >
      <RippleDots className="absolute inset-0" />
      {title !== undefined && <p className="text-h4 text-grey-200">{title}</p>}
      {children}
    </section>
  );
}

const fade = "transition-opacity duration-state ease-out";

/* Bento Avatar (1500:21915) | round, grey-600 to grey-900 at 135deg, grey-700 border, the initial (glow removed, asked for) */
function BentoAvatar({ initial, photo, className }: { initial: string; photo?: string; className?: string }) {
  // the account photo when there is one (Google), falling back to the initial if it fails to load
  const [broken, setBroken] = useState(false);
  return (
    <span
      aria-hidden
      className={cn("flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-grey-700 text-h5 text-grey-000", className)}
      style={{ backgroundImage: "linear-gradient(135deg, var(--grey-600) 0%, var(--grey-900) 71.4%)" }}
    >
      {photo && !broken ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="size-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );
}

/*
  Workspace folder art | original collage posters (asked for, in the spirit of a festival poster): torn paper shapes,
  bold flat colour, stripes, a checkerboard patch, outlined frames and a pen-tool curve with its anchor handles,
  all with a speckled print grain | toned down (asked for): 45% over the dark card, colour at 60% | SVG that crops to fill the tile, one composition per folder
*/
function FolderArt({ kind }: { kind: string }) {
  const id = kind.replace(/\s/g, "");
  const c = {
    blue: "#33529A",
    purple: "#5B2A6E",
    red: "#E2432C",
    orange: "#F07A2E",
    mustard: "var(--yellow-400)",
    green: "#3F8A4A",
    white: "#F6F2EA",
    ink: "#141418",
  };
  const torn = `url(#torn-${id})`;
  // a pen-tool curve with two anchors and their handles, like a selected path in a design tool
  const pen = (d: string, a: [number, number][], h: [number, number, number, number][]) => (
    <g fill="none" stroke={c.ink} strokeWidth="0.7" opacity="0.85">
      <path d={d} />
      {h.map(([x1, y1, x2, y2], k) => (
        <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="0.5" />
      ))}
      {a.map(([x, y], k) => (
        <rect key={k} x={x - 2} y={y - 2} width="4" height="4" fill={c.white} />
      ))}
    </g>
  );
  const art: Record<string, ReactNode> = {
    "Case studies": (
      <>
        <rect width="100" height="140" fill={c.blue} />
        <rect x="-20" y="-10" width="80" height="60" fill={`url(#stripes-${id})`} transform="rotate(-20)" />
        <path d="M-10 70 L110 52 L110 150 L-10 150 Z" fill={c.red} filter={torn} />
        <path d="M40 30 C 60 20, 84 32, 90 58 L 70 66 C 66 50, 56 44, 44 48 Z" fill={c.orange} filter={torn} />
        <path d="M14 96 h 40 v 10 h -40 z M14 112 h 26 v 10 h -26 z" fill={c.white} />
        {pen("M20 70 C 40 40, 70 90, 88 60", [[20, 70], [88, 60]], [[20, 70, 36, 50], [88, 60, 76, 82]])}
      </>
    ),
    Drafts: (
      <>
        <rect width="100" height="140" fill={c.purple} />
        <rect x="0" y="0" width="140" height="70" fill={`url(#stripes-${id})`} transform="rotate(30 0 0)" />
        <path d="M-10 84 C 30 70, 60 96, 110 76 L110 150 L-10 150 Z" fill={c.orange} filter={torn} />
        <rect x="58" y="96" width="50" height="50" fill={`url(#check-${id})`} filter={torn} />
        <g fill="none" stroke={c.mustard} strokeWidth="1.4">
          <rect x="52" y="10" width="40" height="30" transform="rotate(14 72 25)" />
          <rect x="56" y="14" width="40" height="30" transform="rotate(22 76 29)" stroke={c.red} />
        </g>
        {pen("M14 118 C 24 96, 46 128, 56 104", [[14, 118], [56, 104]], [[14, 118, 22, 98], [56, 104, 48, 124]])}
      </>
    ),
    Website: (
      <>
        <rect width="100" height="140" fill={c.red} />
        <path d="M-10 -10 L80 -10 C 70 30, 30 40, -10 50 Z" fill={c.blue} filter={torn} />
        <path d="M50 80 L110 70 L110 150 L60 150 Z" fill={`url(#check-${id})`} filter={torn} />
        <g fill="none" strokeWidth="1.4">
          <rect x="18" y="56" width="46" height="34" rx="2" stroke={c.white} />
          <line x1="18" y1="63" x2="64" y2="63" stroke={c.white} />
          <rect x="24" y="62" width="46" height="34" rx="2" stroke={c.mustard} transform="rotate(-8 47 79)" />
        </g>
        <circle cx="22" cy="59.5" r="1.2" fill={c.white} />
        <circle cx="26" cy="59.5" r="1.2" fill={c.white} />
        {pen("M10 116 C 30 100, 40 132, 62 110", [[10, 116], [62, 110]], [[10, 116, 24, 98], [62, 110, 52, 126]])}
      </>
    ),
    Assets: (
      <>
        <rect width="100" height="140" fill={c.green} />
        <rect width="100" height="140" fill={`url(#check-${id})`} opacity="0.35" />
        <path d="M-10 60 C 20 40, 50 70, 110 44 L110 110 C 70 120, 30 96, -10 118 Z" fill={c.red} filter={torn} />
        <circle cx="34" cy="30" r="16" fill={c.white} />
        <path d="M62 14 L90 40 L58 44 Z" fill={c.mustard} />
        <rect x="58" y="94" width="34" height="34" fill={c.purple} transform="rotate(10 75 111)" filter={torn} />
        <path d="M12 126 q 6 -10 12 0 t 12 0 t 12 0" fill="none" stroke={c.ink} strokeWidth="2.5" strokeLinecap="round" />
        {pen("M30 84 C 44 64, 64 96, 80 74", [[30, 84], [80, 74]], [[30, 84, 38, 66], [80, 74, 70, 92]])}
      </>
    ),
  };
  return (
    <svg aria-hidden viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-45 saturate-[0.6]">
      <defs>
        {/* torn paper: the edge is roughened by noise */}
        <filter id={`torn-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed={id.length} />
          <feDisplacementMap in="SourceGraphic" scale="4.5" />
        </filter>
        {/* print grain: dark specks scattered over everything */}
        <filter id={`grain-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed={id.length + 3} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 5.2" />
        </filter>
        <pattern id={`stripes-${id}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="transparent" />
          <rect width="7" height="16" fill={c.mustard} />
        </pattern>
        <pattern id={`check-${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill={c.green} />
          <rect width="5" height="5" fill="#2F6E39" />
          <rect x="5" y="5" width="5" height="5" fill="#2F6E39" />
        </pattern>
      </defs>
      {art[kind]}
      <rect width="100" height="140" filter={`url(#grain-${id})`} opacity="0.3" />
    </svg>
  );
}

/* Bento Brand (1517:22141) | the 55px logo centred, the blue to pink glow off the top right | no longer in onboarding */
export function BentoBrand({ className }: { className?: string }) {
  return (
    <Card label="Casespace" className={cn("items-center justify-center", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute top-[-111px] left-[48.6%] h-[220px] w-[420px] rounded-full opacity-70 blur-[40px]"
        style={{ backgroundImage: "linear-gradient(90deg, var(--primary-400) 14%, var(--secondary-400) 86%)" }}
      />
      <SystemLogo size="xl" className="relative" />
    </Card>
  );
}

export type WebsiteState =
  | { kind: "empty" }
  | { kind: "linked"; host: string }
  | { kind: "has" }
  | { kind: "starter"; host: string };

/*
  Bento Website (1510:21984) | "Your website" Label M grey-400, a browser with three dots, the address and three thumbs
  Empty or skipped: yourportfolio.com, browser at 70% | Yes with a link: green "Linked" badge, their address (favicon, opens the site)
  and a live screenshot of the site in the browser (SitePreview)
  No: white "Starter template" badge, <name>.casespace.site and "+ Case study 1"
*/
export function BentoWebsite({ state, className }: { state: WebsiteState; className?: string }) {
  const dim = state.kind === "empty";
  const host = state.kind === "linked" || state.kind === "starter" ? state.host : "yourportfolio.com";
  // wait until they stop typing before asking for a preview of the address
  const [previewHost, setPreviewHost] = useState<string | null>(null);
  useEffect(() => {
    if (state.kind !== "linked" || !/^[^\s/]+\.[a-z]{2,}$/i.test(state.host)) {
      setPreviewHost(null);
      return;
    }
    const t = window.setTimeout(() => setPreviewHost(state.host), 700);
    return () => window.clearTimeout(t);
  }, [state]);
  return (
    <Card label="Your website" className={cn("!gap-3.5 !pt-5", className)}>
      <div className="flex h-[26px] items-center gap-2.5">
        <p className="flex-1 text-h4 text-grey-200">Your website</p>
        {state.kind === "linked" && <span className="whitespace-pre rounded-full bg-green-700 px-2.5 py-[5px] text-label-xs text-green-200">{"✓  Linked"}</span>}
        {state.kind === "starter" && <span className="whitespace-pre rounded-full bg-grey-000 px-2.5 py-[5px] text-label-xs text-grey-975">{"✦  Starter template"}</span>}
      </div>
      {/* the browser: smaller while it is a skeleton (80% x 78%), growing to fill the card once it shows their site (asked for) */}
      <div className="flex min-h-0 flex-1 items-end justify-center">
      <div className={cn("flex min-h-0 flex-col gap-2.5 rounded-tile border border-grey-800 bg-grey-950 px-3 pt-2.5 transition-[width,height] duration-state ease-out", previewHost ? "h-full w-full" : "h-[78%] w-[80%]", fade, dim && "opacity-70")}>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} aria-hidden className="size-2 rounded-full bg-grey-700" />
          ))}
          <span aria-hidden className="w-1.5" />
          {previewHost ? (
            <a
              href={`https://${previewHost}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 items-center gap-1.5 rounded-control bg-grey-900 px-3 py-1.5 text-label-xs text-grey-000 transition-colors duration-hover hover:bg-grey-800"
            >
              <img src={`https://www.google.com/s2/favicons?domain=${previewHost}&sz=32`} alt="" onError={(e) => (e.currentTarget.style.display = "none")} className="size-3.5 shrink-0 rounded-[3px]" />
              <span className="truncate">{previewHost}</span>
              <ExternalLink aria-hidden className="size-3 shrink-0 text-grey-400" />
            </a>
          ) : (
            <span className="truncate rounded-control bg-grey-900 px-3 py-1.5 text-label-xs text-grey-000">{host}</span>
          )}
        </div>
        {previewHost ? (
          <SitePreview key={previewHost} host={previewHost} />
        ) : (
          <div className="flex min-h-0 flex-1 gap-2 pb-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-1 flex-col justify-end overflow-hidden rounded-control border border-grey-700 bg-gradient-to-b from-grey-700 to-grey-950 px-2.5 pb-2">
                {state.kind === "starter" && i === 0 && <span className="whitespace-pre text-label-xs text-grey-000">{"+  Case study 1"}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </Card>
  );
}

/*
  A live screenshot of the user's site (WordPress mShots, free, no key) | the service answers with a placeholder while it
  renders a new site, so the image is asked for again a few times | shimmer while loading, a calm note if it never comes
*/
function SitePreview({ host }: { host: string }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = `https://s.wordpress.com/mshots/v1/${encodeURIComponent(`https://${host}`)}?w=1280&h=800&r=${attempt}`;
  useEffect(() => {
    if (attempt >= 3) return;
    const t = window.setTimeout(() => setAttempt((a) => a + 1), attempt === 0 ? 4000 : 6000);
    return () => window.clearTimeout(t);
  }, [attempt]);
  return (
    <div className="relative mb-3 min-h-0 flex-1 overflow-hidden rounded-control border border-grey-700 bg-grey-900">
      {!loaded && !failed && <div aria-hidden className="absolute inset-0 animate-pulse bg-gradient-to-b from-grey-800 to-grey-900" />}
      {failed ? (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-label-m text-grey-400">We couldn’t load a preview, your link is saved</p>
      ) : (
        <img
          src={src}
          alt={`Preview of ${host}`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn("size-full object-cover object-top", fade, loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}

/*
  Bento Workspace (1513:21981) | label, avatar with the workspace name (H3), then the folders it will hold as a 2 x 2 of tiles, each with its own flat poster art (FolderArt)
  naming: name and avatar full, folders 35% | named: folders full | counts are real (website is 1 when they have or start one)
*/
export function BentoWorkspace({
  initial,
  photo,
  name,
  stage,
  counts,
  className,
}: {
  initial: string;
  photo?: string;
  name: string;
  stage: "waiting" | "naming" | "named";
  counts: { caseStudies: number; drafts: number; website: number; assets: number };
  className?: string;
}) {
  const folders: [string, number][] = [
    ["Case studies", counts.caseStudies],
    ["Drafts", counts.drafts],
    ["Website", counts.website],
    ["Assets", counts.assets],
  ];
  return (
    <Card label="Your workspace" title="Your workspace" className={className}>
      <div className={cn("flex min-w-0 items-center gap-3.5", fade, stage === "waiting" && "opacity-30")}>
        <BentoAvatar initial={initial} photo={photo} />
        <p className="min-w-0 truncate text-h3 text-grey-000">{name.replace(/\n/g, " ")}</p>
      </div>
      {/* the four folders as a 2 x 2 of tiles that fill the card: folder mark on top, name and count at the bottom */}
      <ul className={cn("grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2", fade, stage !== "named" && "opacity-35")}>
        {folders.map(([label, n]) => (
          <li key={label} className="relative flex min-h-0 flex-col justify-end overflow-hidden rounded-field p-2.5">
            <FolderArt kind={label} />
            {/* name and count on a solid ink tab so they read on any of the posters */}
            <span className="relative flex items-center justify-between gap-2 rounded-control bg-grey-975 px-3 py-2">
              <span className="text-label-m text-grey-000">{label}</span>
              <span className="text-h5 text-grey-000">{n}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/*
  Bento Study (1505:21926) | redesigned to match Work fields (asked for): the rippling dots fill the top, then at the bottom
  a small avatar + "I'm studying" line, what they study in H2 (live as they type), a thin rule, the templates we'll suggest as blue-tinted tags (highlighted, asked for)
  skipped: "A designer, still exploring" and a note instead of templates
*/
export function BentoStudy({
  initial,
  photo,
  stage,
  text,
  templates,
  className,
}: {
  initial: string;
  photo?: string;
  stage: "waiting" | "asking" | "answered" | "skipped";
  text: string;
  templates: string[];
  className?: string;
}) {
  const statement = stage === "skipped" ? "A designer, still exploring" : text || "What do you study";
  const placeholder = stage === "waiting" || (stage === "asking" && !text);
  return (
    <Card label="What you study" title="What you study" className={className}>
      <div className="min-h-0 flex-1" />
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <BentoAvatar initial={initial} photo={photo} className="!size-7 !text-label-s" />
          <span className="text-label-l text-grey-400">I’m studying</span>
        </div>
        <p className={cn("line-clamp-3 break-words text-h2", fade, placeholder ? "text-grey-500" : "text-grey-000")}>{statement}</p>
      </div>
      {stage === "skipped" ? (
        <p className="border-t border-grey-800 pt-4 text-body-m text-grey-400">Add your study later to get tailored templates</p>
      ) : (
        <div className="flex flex-col gap-2.5 border-t border-grey-800 pt-4">
          <p className="text-label-s text-grey-500">Templates we’ll suggest</p>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((t) => (
              <span key={t} className="rounded-control border border-primary-tint-40 bg-primary-tint-16 px-2.5 py-1.5 text-label-m text-grey-000">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/*
  Bento Work Fields (1493:21858) | redesigned (asked for), on grey-975 like the other cards: the rippling dots fill the top, the picked fields sit at the
  bottom as an index (01, 02 ... in grey-500, the field in H3, H4 from 4 fields, H5 from 6, a thin grey-800 rule between, past 6 a "+N more" row), the note under it
  Newest field at the bottom, each fades in | skipped: ghost rows at 35%
*/
export function BentoWorkFields({
  fields,
  stage,
  note,
  ghosts,
  className,
}: {
  fields: string[];
  stage: "picking" | "answered" | "skipped";
  note: string;
  ghosts: string[];
  className?: string;
}) {
  const all = stage === "skipped" ? ghosts : fields;
  // the list tightens as it grows so it never cuts off: up to 3 big rows, 4 to 5 medium, then small, and past 6 a "+N more" row
  const MAX = 6;
  const rows = all.length > MAX ? all.slice(0, MAX - 1) : all;
  const more = all.length - rows.length;
  const size = all.length <= 3 ? "text-h3 py-3" : all.length <= 5 ? "text-h4 py-2.5" : "text-h5 py-2";
  return (
    <Card label="Your work fields" title="Your work fields" className={className}>
      <div className="min-h-0 flex-1" />
      <ol className={cn("flex min-h-0 shrink-0 flex-col", stage === "skipped" && "opacity-35")}>
        {rows.map((f, i) => (
          <li key={f} className={cn("flex items-baseline gap-4 border-t border-grey-800 first:border-t-0 animate-dissolve motion-reduce:animate-none", size.split(" ")[1])}>
            <span className="w-5 shrink-0 text-label-s tabular-nums text-grey-500">{String(i + 1).padStart(2, "0")}</span>
            <span className={cn("min-w-0 flex-1 truncate text-grey-000", size.split(" ")[0])}>{f}</span>
            <span aria-hidden className="size-1.5 shrink-0 self-center rounded-full bg-primary-400" />
          </li>
        ))}
        {more > 0 && (
          <li className="flex items-baseline gap-4 border-t border-grey-800 py-2">
            <span className="w-5 shrink-0" />
            <span className="text-label-l text-grey-400">+{more} more</span>
          </li>
        )}
      </ol>
      {note && <p className="border-t border-grey-800 pt-4 text-body-m text-grey-400">{note}</p>}
    </Card>
  );
}

/*
  Bento Doodle Strip (1516:22072) | redesigned (asked for) to match the other cards: on the card's rippling dots,
  left: "Your tools" title (H4 grey-200) with a count pill (blue tint once any are picked), and a line on what they are for
  with "the tools you use" in white
  right: the seven tools as 56px tiles with their name under them | picked: grey-900 fill, grey-600 border, full colour logo,
  a small blue dot | not picked: grey-800 border, logo greyscale at 30%
*/
/* shorter names under the tiles so none cut off */
const SHORT: Partial<Record<ToolId, string>> = { photoshop: "Photoshop", gdocs: "Docs" };

export function BentoDoodleStrip({ picking, tools, className }: { picking: boolean; tools: string[]; className?: string }) {
  const count = picking ? tools.length : 0;
  return (
    <Card label="Your tools" className={cn("!flex-row items-center !gap-8 !px-7 !py-5", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-center gap-2.5">
          <p className="text-h4 text-grey-200">Your tools</p>
          <span
            className={cn(
              "rounded-full px-2 py-[3px] text-label-xs tabular-nums transition-colors duration-state",
              count ? "border border-primary-tint-40 bg-primary-tint-16 text-grey-000" : "bg-grey-800 text-grey-400",
            )}
          >
            {count ? `${count} / ${TOOLS.length}` : "None yet"}
          </span>
        </div>
        <p className="max-w-[300px] text-body-l text-grey-400">
          Your AI agents will plug into <span className="text-grey-000">the tools you use</span>
        </p>
      </div>
      <ul className="flex shrink-0 gap-3">
        {TOOLS.map((t) => {
          const on = picking && tools.includes(t.id);
          return (
            <li key={t.id} aria-label={`${t.label}${on ? ", picked" : ""}`} className="flex w-16 flex-col items-center gap-1.5">
              <span
                className={cn(
                  "relative flex size-14 items-center justify-center rounded-tile border transition-colors duration-state ease-out",
                  on ? "border-grey-600 bg-grey-900" : "border-grey-800 bg-grey-975",
                )}
              >
                <ToolLogo id={t.id} size={26} className={cn("text-white transition-[opacity,filter] duration-state ease-out", !on && "opacity-30 grayscale")} />
                {on && <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary-400 animate-dissolve motion-reduce:animate-none" />}
              </span>
              <span className={cn("w-full truncate text-center text-label-xs", on ? "text-grey-200" : "text-grey-500")}>{SHORT[t.id] ?? t.label}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/*
  an empty slot: same size and radius as a card, a dashed outline with long dashes and wide gaps (SVG, 6 on 8)
  waiting slots: grey-800 outline, nothing inside | the slot for the current question: grey-700 outline and the dot grid
  with soft ripples spreading from its middle (RippleDots)
*/
function EmptySlot({ label, dots }: { label: string; dots: boolean }) {
  return (
    <div aria-label={`${label}, empty`} role="img" className="relative min-h-0 min-w-0 overflow-hidden rounded-field">
      {dots && <RippleDots className="absolute inset-0 animate-dissolve motion-reduce:animate-none" />}
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <rect
          x="0.5"
          y="0.5"
          rx="9.5"
          style={{ width: "calc(100% - 1px)", height: "calc(100% - 1px)" }}
          fill="none"
          strokeWidth="1"
          strokeDasharray="6 8"
          className={cn("transition-colors duration-state", dots ? "stroke-grey-700" : "stroke-grey-800")}
        />
      </svg>
    </div>
  );
}

/* a slot shows its card once the user has answered (picked, typed or chosen), fading in; until then, or if they skip, it stays an empty dot slot */
function Slot({ open, current, label, area, children }: { open: boolean; current: boolean; label: string; area: string; children: ReactNode }) {
  return (
    <div className={cn("grid min-h-0 min-w-0", area)}>
      {open ? <div key="card" className="grid min-h-0 min-w-0 animate-dissolve motion-reduce:animate-none">{children}</div> : <EmptySlot label={label} dots={current} />}
    </div>
  );
}

/*
  Portfolio Grid Bento (rearranged, asked for) | no brand card | 3 columns, 3 rows, 8px gaps, 4px padding
  Row 1: Work fields (step 1) | Study (step 2) | Workspace (step 4) tall on the right over rows 1 and 2
  Row 2: Website (step 3) across the first two columns | Row 3: tools strip (step 5) across
  Every slot starts empty and dashed | the slot for the current question shows rippling dots |
  it fills in once the user answers, a skipped step goes back to empty
*/
export function OnboardingBento({
  open,
  current,
  website,
  workspace,
  study,
  fields,
  strip,
  className,
}: Record<"website" | "workspace" | "study" | "fields" | "strip", ReactNode> & { current: "website" | "workspace" | "study" | "fields" | "strip"; open: Record<"website" | "workspace" | "study" | "fields" | "strip", boolean>; className?: string }) {
  return (
    <div
      className={cn("grid h-full min-w-0 gap-2 p-1", className)}
      style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)", gridTemplateRows: "minmax(0,1fr) minmax(0,1fr) minmax(0,150px)" }}
    >
      <Slot open={open.fields} current={current === "fields"} label="Your work fields" area="col-start-1 row-start-1">{fields}</Slot>
      <Slot open={open.study} current={current === "study"} label="What you study" area="col-start-2 row-start-1">{study}</Slot>
      <Slot open={open.website} current={current === "website"} label="Your website" area="col-span-2 col-start-1 row-start-2">{website}</Slot>
      <Slot open={open.workspace} current={current === "workspace"} label="Your workspace" area="col-start-3 row-span-2 row-start-1">{workspace}</Slot>
      <Slot open={open.strip} current={current === "strip"} label="Your tools" area="col-span-3 row-start-3">{strip}</Slot>
    </div>
  );
}
