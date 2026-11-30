import type { ReactNode } from "react";
import { Frame, Image } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Tag, type TagTone } from "../ui/Chips";
import { Checkbox, Radio } from "../ui/Controls";

/*
  Connection Card (1259:15029) | grey-950, grey-800 border, p 14, radius 10, 330 wide, 69 high, 12px gap
  36px grey-800 icon tile, name Label L SemiBold grey-000, description Label M grey-400
  Default: Neutral Connect button | Connected: Success Connected tag | Selected: primary-400 border + Connected tag
*/
export type ConnectionState = "Default" | "Connected" | "Selected";

type ConnectionCardProps = {
  name: string;
  description: string;
  icon?: ReactNode;
  state?: ConnectionState;
  onConnect?: () => void;
  onSelect?: () => void;
  /** picked into the rail while not connected yet (Selected is for connected cards) */
  selected?: boolean;
  className?: string;
};

export function ConnectionCard({ name, description, icon, state = "Default", onConnect, onSelect, selected, className }: ConnectionCardProps) {
  const connected = state !== "Default";
  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex h-[69px] w-[330px] max-w-full items-center gap-3 rounded-field border bg-grey-950 p-3.5 transition-colors duration-hover ease-out",
        state === "Selected" || selected ? "border-primary-400" : "border-grey-800",
        onSelect && state !== "Selected" && !selected && "cursor-pointer hover:border-grey-700",
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-control bg-grey-800 text-grey-200 [&_svg]:size-4">{icon ?? <Frame />}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-label-l font-semibold text-grey-000">{name}</span>
        <span className="truncate text-label-m text-grey-400">{description}</span>
      </div>
      {connected ? (
        <Tag tone="Success">Connected</Tag>
      ) : (
        <Button
          variant="neutral"
          onClick={(e) => {
            e.stopPropagation();
            onConnect?.();
          }}
        >
          Connect
        </Button>
      )}
    </div>
  );
}

/*
  Device Mockup | the laptop and phone frame from Caption Card (1373:20601)
  Screens stay empty, the real screens come in through laptopSrc and phoneSrc
*/
export function DeviceMockup({ laptopSrc, phoneSrc, className }: { laptopSrc?: string; phoneSrc?: string; className?: string }) {
  return (
    <div className={cn("relative h-[92px] w-[132px] shrink-0 overflow-hidden rounded-control border border-grey-800 bg-grey-975", className)}>
      <div className="absolute left-[9px] top-3 h-[66px] w-[112px]">
        <div className="absolute left-1 top-0.5 h-14 w-[88px] overflow-hidden rounded-[2px] border-[0.4px] border-grey-700 bg-grey-900">
          <div className="absolute left-0.5 top-0.5 h-[51.2px] w-[83.2px] overflow-hidden rounded-[0.8px] bg-grey-950">
            {laptopSrc && <img src={laptopSrc} alt="" className="size-full object-cover object-top" />}
          </div>
        </div>
        <div className="absolute left-0 top-[58px] h-[2.4px] w-24 rounded-[1.2px] bg-grey-700" />
        <div className="absolute left-[88px] top-[18px] h-[47.2px] w-[23.2px] overflow-hidden rounded-[3.6px] border-[0.4px] border-grey-700 bg-grey-900">
          <div className="absolute left-px top-px h-[44.4px] w-[20.4px] overflow-hidden rounded-[2.4px] bg-grey-950">
            {phoneSrc && <img src={phoneSrc} alt="" className="size-full object-cover object-top" />}
          </div>
        </div>
      </div>
    </div>
  );
}

/*
  Caption Card (1362:18916) | grey-950, grey-800 border, p 16, radius 12, 720 wide, 16px gap
  132 x 92 device mockup | title H5 grey-000 | caption Body M | source Label XS grey-400 | Accent actions, 8px gap
  Written: caption grey-100, Shorten + Rewrite | Empty: placeholder line grey-400, Write caption
*/
type CaptionCardProps = {
  title: string;
  caption?: string;
  source?: string;
  onShorten?: () => void;
  onRewrite?: () => void;
  onWrite?: () => void;
  laptopSrc?: string;
  phoneSrc?: string;
  className?: string;
};

export function CaptionCard({ title, caption, source, onShorten, onRewrite, onWrite, laptopSrc, phoneSrc, className }: CaptionCardProps) {
  const written = !!caption;
  return (
    <div className={cn("flex w-[720px] max-w-full items-start gap-4 rounded-card border border-grey-800 bg-grey-950 p-4", className)}>
      <DeviceMockup laptopSrc={laptopSrc} phoneSrc={phoneSrc} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h4 className="text-h5 text-grey-000">{title}</h4>
        <p className={cn("text-body-m", written ? "text-grey-100" : "text-grey-400")}>
          {written ? caption : "No caption yet, we will write one from your files and decision log"}
        </p>
        {written && source && <span className="text-label-xs text-grey-400">{source}</span>}
        <div className="flex gap-2">
          {written ? (
            <>
              <Button variant="accent" onClick={onShorten}>
                Shorten
              </Button>
              <Button variant="accent" onClick={onRewrite}>
                Rewrite
              </Button>
            </>
          ) : (
            <Button variant="accent" onClick={onWrite}>
              Write caption
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/*
  Page Row (1363:19364) | 40 high, px 14, py 10, bottom border grey-800, 640 wide, 12px gap
  Checkbox + Label M grey-000 + optional Neutral tag | Included: checked | Excluded: unchecked
*/
type PageRowProps = { label: string; included: boolean; onToggle?: (included: boolean) => void; tag?: string; tagTone?: TagTone; className?: string };

export function PageRow({ label, included, onToggle, tag, tagTone, className }: PageRowProps) {
  return (
    <label className={cn("flex h-10 w-[640px] max-w-full items-center gap-3 border-b border-grey-800 px-3.5 py-2.5 cursor-pointer", className)}>
      <Checkbox checked={included} onChange={onToggle} label={label} />
      <span className="truncate text-label-m text-grey-000">{label}</span>
      {tag && <Tag tone={tagTone}>{tag}</Tag>}
    </label>
  );
}

/*
  Readiness Row (1377:20857) | grey-900, 46 high, px 14, py 8, radius 8, 800 wide
  Body S grey-100 line + Accent action on the right
*/
type ReadinessRowProps = { children: ReactNode; action?: string; onAction?: () => void; className?: string };

export function ReadinessRow({ children, action = "Fix now", onAction, className }: ReadinessRowProps) {
  return (
    <div className={cn("flex min-h-[46px] w-[800px] max-w-full items-center justify-between gap-3 rounded-control bg-grey-900 px-3.5 py-2", className)}>
      <span className="min-w-0 text-body-s text-grey-100">{children}</span>
      {action && (
        <Button variant="accent" onClick={onAction}>
          {action}
        </Button>
      )}
    </div>
  );
}

/*
  Destination Option (1420:21036) | grey-950, px 16, py 14, radius 10, 472 wide, 60 high, 12px gap
  20px radio, title Label M grey-000, detail Label S grey-400
  Default: grey-700 border | Selected: primary-400 border
*/
type DestinationOptionProps = { title: string; detail?: string; selected?: boolean; onSelect?: () => void; className?: string };

export function DestinationOption({ title, detail, selected, onSelect, className }: DestinationOptionProps) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex min-h-[60px] w-[472px] max-w-full items-center gap-3 rounded-field border bg-grey-950 px-4 py-3.5 cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-primary-400" : "border-grey-700 hover:border-grey-600",
        className,
      )}
    >
      <span onClick={(e) => e.stopPropagation()} className="flex">
        <Radio selected={!!selected} onSelect={onSelect} label={title} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-label-m text-grey-000">{title}</span>
        {detail && <span className="truncate text-label-s text-grey-400">{detail}</span>}
      </div>
    </div>
  );
}

/*
  Site Template Card (1434:21225) | grey-950, pt 12, px 12, pb 16, radius 14, 440 wide, 14px gap
  200 high grey-900 preview (radius 10) with a wireframe of the site | name H5 grey-000, description Label M grey-300
  Default: grey-800 border | Selected: 1.5px primary-400 border + Neutral Selected tag
*/
/** layout: the wireframe in the preview | grid (default), stack (big rows) or list (lines) */
type SiteTemplateCardProps = { name: string; description: string; selected?: boolean; onSelect?: () => void; layout?: "grid" | "stack" | "list"; className?: string };

export function SiteTemplateCard({ name, description, selected, onSelect, layout = "grid", className }: SiteTemplateCardProps) {
  return (
    <button
      type="button"
      aria-pressed={!!selected}
      onClick={onSelect}
      className={cn(
        "flex w-[440px] max-w-full flex-col gap-3.5 rounded-tile bg-grey-950 text-left cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-[1.5px] border-primary-400 px-[11.5px] pt-[11.5px] pb-[15.5px]" : "border border-grey-800 px-3 pt-3 pb-4 hover:border-grey-700",
        className,
      )}
    >
      <div className="relative h-[200px] w-full shrink-0 overflow-hidden rounded-field bg-grey-900">
        <span className="absolute left-5 top-[18px] h-1.5 w-[60px] rounded-[2px] bg-grey-100" />
        <span className="absolute right-5 top-[18px] h-[5px] w-16 rounded-[2px] bg-grey-600" />
        <span className="absolute left-5 top-10 h-2.5 w-[220px] max-w-[60%] rounded-[2px] bg-grey-000" />
        <span className="absolute left-5 top-14 h-[5px] w-[150px] rounded-[2px] bg-grey-600" />
        {layout === "grid" && (
          <span className="absolute inset-x-5 top-[78px] grid h-[100px] grid-cols-3 gap-2.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="rounded-chip bg-grey-700" />
            ))}
          </span>
        )}
        {layout === "stack" && (
          <span className="absolute inset-x-5 top-[78px] grid h-[100px] grid-cols-[1fr_1.4fr] gap-3">
            <span className="flex flex-col gap-2 pt-2">
              <span className="h-2 w-4/5 rounded-[2px] bg-grey-300" />
              <span className="h-[5px] w-3/5 rounded-[2px] bg-grey-600" />
              <span className="h-[5px] w-full rounded-[2px] bg-grey-700" />
              <span className="h-[5px] w-4/5 rounded-[2px] bg-grey-700" />
            </span>
            <span className="rounded-chip bg-grey-700" />
          </span>
        )}
        {layout === "list" && (
          <span className="absolute inset-x-5 top-[78px] flex flex-col">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex items-center justify-between border-b border-grey-700 py-2">
                <span className="h-2 w-2/5 rounded-[2px] bg-grey-300" />
                <span className="h-[5px] w-1/5 rounded-[2px] bg-grey-600" />
              </span>
            ))}
          </span>
        )}
      </div>
      <span className="flex w-full flex-col gap-1.5 px-1.5 pt-0.5 pb-1">
        <span className="flex w-full items-center justify-between gap-3">
          <span className="text-h5 text-grey-000">{name}</span>
          {selected && <Tag>Selected</Tag>}
        </span>
        <span className="text-label-m text-grey-300">{description}</span>
      </span>
    </button>
  );
}

/*
  Preview Card (1037:9999) | the case study as visitors see it, on a light grey-000 card
  p 28, radius 14, 520 wide, 18px gap | 32px yellow-400 avatar (radius 6, Label XXS grey-900) + name Label M grey-900
  220 high grey-100 cover (radius 10) with a 22px image icon | title H4 grey-900 | body Body M grey-600
  CTA: yellow-400 fill, px 16, py 10, radius 10, Label M SemiBold grey-900
*/
type PreviewCardProps = {
  author: string;
  title: string;
  body: string;
  cta?: string;
  coverSrc?: string;
  onOpen?: () => void;
  className?: string;
};

export function PreviewCard({ author, title, body, cta = "Read case study", coverSrc, onOpen, className }: PreviewCardProps) {
  const initials = author
    .split(" ")
    .map((p) => p.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className={cn("flex w-[520px] max-w-full flex-col items-start gap-[18px] overflow-hidden rounded-tile bg-grey-000 p-7", className)}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-chip bg-yellow-400 text-label-xxs text-grey-900">{initials}</span>
        <span className="text-label-m text-grey-900">{author}</span>
      </div>
      <div className="relative flex h-[220px] w-full items-center justify-center overflow-hidden rounded-field bg-grey-100 text-grey-600">
        {coverSrc ? <img src={coverSrc} alt="" className="absolute inset-0 size-full object-cover" /> : <Image size={22} aria-hidden />}
      </div>
      <h3 className="text-h4 text-grey-900">{title}</h3>
      <p className="text-body-m text-grey-600">{body}</p>
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex items-center justify-center rounded-field bg-yellow-400 px-4 py-2.5 text-label-m font-semibold text-grey-900 cursor-pointer transition-colors duration-hover ease-out hover:bg-yellow-300"
      >
        {cta}
      </button>
    </div>
  );
}
