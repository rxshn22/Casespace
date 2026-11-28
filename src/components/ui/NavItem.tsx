import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Button 4 (304:4473) | sidebar nav item, 40 high, 18px icon, Label M, radius 10
  Figma variants:
    Variant3  grey-975 fill (same as the sidebar, the resting look)
    Default   grey-950 fill (hover)
    Variant2  primary-tint-16 fill, primary-tint-40 border, primary-200 icon, grey-000 label (selected)
*/

export type NavItemState = "rest" | "hover" | "selected";

type NavItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: ReactNode;
  label: string;
  selected?: boolean;
  /** Force a look for previews */
  forceState?: NavItemState;
};

export function NavItem({ icon, label, selected, forceState, className, ...rest }: NavItemProps) {
  const state: NavItemState = forceState ?? (selected ? "selected" : "rest");
  return (
    <button
      type="button"
      aria-current={state === "selected" ? "page" : undefined}
      className={cn(
        "flex h-10 w-full items-center gap-2 overflow-hidden rounded-field border px-[13px] text-left text-label-m cursor-pointer transition-colors duration-hover ease-out",
        state === "selected" && "bg-primary-tint-16 border-primary-tint-40 text-grey-000",
        state === "hover" && "bg-grey-950 border-transparent text-grey-200",
        state === "rest" && "bg-grey-975 border-transparent text-grey-200 hover:bg-grey-950",
        className,
      )}
      {...rest}
    >
      <span className={cn("flex size-[18px] shrink-0 items-center justify-center [&_svg]:size-[18px]", state === "selected" ? "text-primary-200" : "text-grey-200")}>
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}
