import { cn } from "../../lib/cn";

/*
  Logo (182:754) | 22px O mark
  Word Logo (182:761) | "casespace" in Neonderthaw, Logo M, grey-100
  System Logo (182:764) | O mark + word, 8px gap
*/
export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" className={cn("shrink-0 text-grey-100", className)} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M11 1.5C5.8 1.5 2 5.6 2 11s3.8 9.5 9 9.5 9-4.1 9-9.5-3.8-9.5-9-9.5Zm0 4.6c-2.4 0-4 2.2-4 4.9s1.6 4.9 4 4.9 4-2.2 4-4.9-1.6-4.9-4-4.9Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SystemLogo({ className, collapsed }: { className?: string; collapsed?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", className)} aria-label="casespace">
      <LogoMark />
      {!collapsed && <span className="font-logo text-logo-m leading-[0.4] text-grey-100">casespace</span>}
    </span>
  );
}
