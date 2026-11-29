import { cn } from "../../lib/cn";

/*
  Logo (182:754, mark 182:755) | 22 x 22, grey-200 | the path is exported from Figma, not redrawn
  Word Logo (182:761) | "casespace" in Neonderthaw 34px, tracking -4%, grey-100, line height normal,
    set in a 109 x 10 box with the text centered vertically, so the swashes spill past the box like in Figma
  System Logo (182:764) | 136 x 22: mark, 8px gap, word box at the top of the row
  The Login frame uses the System Logo at 25px (size="lg"): mark 25, gap 9, same 34px word
  Optical offset (asked for, sits lower than Figma): the word drops 1px at md and 2px at lg
  It lives in WordLogo so every logo gets it, set it here and nowhere else
*/
const MARK_PATH =
  "M7.381 4.80142C6.1622 6.2369 5.3757 8.36097 5.3207 10.7413V11.2583C5.3768 13.6398 6.1633 15.7606 7.3799 17.1982C8.9573 19.2464 11.3025 20.5466 13.9249 20.5466C15.4945 20.543 17.0278 20.0737 18.3304 19.198C16.1835 21.1276 13.3606 22.13 10.4775 21.9865C7.65371 21.8527 4.98987 20.6368 3.0389 18.591C1.08792 16.5452 -0.000337796 13.8267 7.86516e-08 10.9998C7.86516e-08 4.92352 4.9258 0 11 0H11.0407C13.7323 0.00722077 16.3272 1.004 18.3315 2.80056C17.027 1.92612 15.4931 1.45692 13.9227 1.45198C11.3025 1.45198 8.9573 2.75326 7.3777 4.80142H7.3799H7.381ZM22 10.9998C22.002 12.548 21.6761 14.0791 21.0438 15.4923C20.4115 16.9055 19.4871 18.1688 18.3315 19.1991C15.51 20.5741 12.881 19.6127 12.0098 19.0121C14.7818 18.4027 16.8751 15.0522 16.8751 10.9998C16.8751 6.94639 14.7818 3.59694 12.0098 2.98865C12.8799 2.38916 15.51 1.42668 18.3315 2.80056C19.4872 3.83074 20.4117 5.09402 21.044 6.50725C21.6763 7.92048 22.0021 9.4516 22 10.9998Z";

export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" className={cn("shrink-0 text-grey-200", className)} aria-hidden="true">
      <path d={MARK_PATH} fill="currentColor" />
    </svg>
  );
}

const WORD_OFFSET = { md: "mt-px", lg: "mt-[2px]" } as const;

export function WordLogo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span aria-hidden className={cn("flex h-2.5 w-[109px] shrink-0 items-center", WORD_OFFSET[size], className)}>
      <span className="whitespace-nowrap font-logo text-logo-m leading-normal text-grey-100">casespace</span>
    </span>
  );
}

type SystemLogoProps = { className?: string; collapsed?: boolean; size?: "md" | "lg" };

export function SystemLogo({ className, collapsed, size = "md" }: SystemLogoProps) {
  const lg = size === "lg";
  return (
    <span role="img" aria-label="casespace" className={cn("flex w-fit shrink-0 items-start", lg ? "h-[25px] gap-[9px]" : "h-[22px] gap-2", className)}>
      <LogoMark size={lg ? 25 : 22} />
      {!collapsed && <WordLogo size={size} />}
    </span>
  );
}
