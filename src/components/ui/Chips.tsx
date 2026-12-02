import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Option Chip (259:1632) and Option Chip 2 (281:3058) | px 10, py 6, radius 8, Label L, 4px gap
  Option Chip:   Default grey-700 fill, grey-300 label | Hover grey-000 label | Selected primary-tint-16 fill, primary-tint-40 border, grey-000 label
  Option Chip 2: same, with a 16px tool logo before the label | Selected grey-000 fill, grey-950 label (as drawn in Figma)
  Optional 12px remove x after the label | tone "light": a chip the user typed (Onboarding Prompt Selected state 259:1853),
  grey-000 fill with a grey-950 label, like Option Chip 2 selected
*/
type OptionChipProps = {
  label: string;
  selected?: boolean;
  onToggle?: () => void;
  /** 16px logo before the label, turns it into Option Chip 2 */
  icon?: ReactNode;
  onRemove?: () => void;
  forceHover?: boolean;
  tone?: "light";
  className?: string;
};

export function OptionChip({ label, selected, onToggle, icon, onRemove, forceHover, tone, className }: OptionChipProps) {
  const isTool = !!icon || tone === "light";
  return (
    <span
      className={cn(
        "relative inline-flex items-center gap-1 whitespace-nowrap rounded-control border px-2.5 py-1.5 text-label-l transition-colors duration-hover ease-out",
        selected
          ? isTool
            ? "bg-grey-000 border-transparent text-grey-950"
            : "bg-primary-tint-16 border-primary-tint-40 text-grey-000"
          : cn("bg-grey-700 border-transparent", forceHover ? "bg-grey-600 text-grey-000" : "text-grey-300 hover:bg-grey-600 hover:text-grey-000"),
        className,
      )}
    >
      {/* the whole chip is the hit area (the button's ::after covers it), so hovering anywhere lights the box */}
      <button type="button" aria-pressed={!!selected} onClick={onToggle} className="inline-flex items-center gap-1 cursor-pointer after:absolute after:inset-0 after:rounded-control after:content-['']">
        {icon && <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span>}
        {label}
      </button>
      {onRemove && (
        <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className="relative z-10 flex size-3 shrink-0 items-center justify-center cursor-pointer opacity-70 hover:opacity-100">
          <X size={12} strokeWidth={2} />
        </button>
      )}
    </span>
  );
}

/*
  Tag (379:2860) | px 8, py 3, fully round, Label XXS SemiBold
  Neutral: grey-700 fill, grey-300 text | Warning and Impact: grey-700 fill, yellow-400 text | Success: green-700 fill, green-300 text
*/
export type TagTone = "Neutral" | "Warning" | "Impact" | "Success";

export function Tag({ tone = "Neutral", children, className }: { tone?: TagTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-start whitespace-nowrap rounded-full px-2 py-[3px] text-label-xxs",
        tone === "Success" ? "bg-green-700 text-green-300" : "bg-grey-700",
        tone === "Neutral" && "text-grey-300",
        (tone === "Warning" || tone === "Impact") && "text-yellow-400",
        className,
      )}
    >
      {children}
    </span>
  );
}

/*
  Count (565:5583) | px 7, py 2, fully round, Label XS
  Default: grey-700 fill, grey-000 text at 70% | Success: green-700 fill, green-200 text | Warning: yellow-700 fill, yellow-200 text
*/
export type CountTone = "Default" | "Success" | "Warning";

export function Count({ tone = "Default", children, className }: { tone?: CountTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-start whitespace-nowrap rounded-full px-[7px] py-0.5 text-label-xs",
        tone === "Default" && "bg-grey-700 text-grey-000/70",
        tone === "Success" && "bg-green-700 text-green-200",
        tone === "Warning" && "bg-yellow-700 text-yellow-200",
        className,
      )}
    >
      {children}
    </span>
  );
}

/*
  Person Chip (640:6912) | 26px grey-700 avatar with the initial (Label XXS SemiBold, 80%) + name (Label S, 85%), 8px gap
*/
export function PersonChip({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex size-[26px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-grey-700">
        <span className="text-label-xxs text-grey-000 opacity-80">{name.charAt(0).toUpperCase()}</span>
      </span>
      <span className="whitespace-nowrap text-label-s text-grey-000 opacity-85">{name}</span>
    </span>
  );
}

/*
  Follow-up Chip (1101:10779) | grey-800 fill, px 10, py 6, radius 6, Label S grey-300
  Figma has no hover frame, hover lifts the label to grey-000
*/
export function FollowUpChip({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-chip bg-grey-800 px-2.5 py-1.5 text-label-s text-grey-300 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000",
        className,
      )}
    >
      {children}
    </button>
  );
}
