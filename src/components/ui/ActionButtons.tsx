import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowUp, Plus } from "lucide-react";
import { cn } from "../../lib/cn";

type Base = ButtonHTMLAttributes<HTMLButtonElement> & { forceHover?: boolean };

/*
  Button 3 (289:3739) | "+ New Project" at the top of the sidebar
  Default: grey-950 fill, grey-200 label | Variant2 (hover): grey-800 fill, grey-700 border, grey-000 label
  Plus sits in a 23px grey-700 tile
*/
export function NewProjectButton({ forceHover, className, children = "New Project", ...rest }: Base) {
  return (
    <button
      type="button"
      className={cn(
        "group inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-field border px-[13px] py-2.5 text-label-m cursor-pointer transition-colors duration-hover ease-out",
        forceHover
          ? "bg-grey-800 border-grey-700 text-grey-000"
          : "bg-grey-950 border-transparent text-grey-200 hover:bg-grey-800 hover:border-grey-700 hover:text-grey-000",
        className,
      )}
      {...rest}
    >
      <span className="flex size-[23px] shrink-0 items-center justify-center rounded-control bg-grey-700">
        <Plus size={16} strokeWidth={1.75} />
      </span>
      {children}
    </button>
  );
}

/*
  Icon Button (182:1030) | 28px square, grey-700 fill, radius 8, 20px icon
  Hover brightens the icon (grey-300 to grey-000)
*/
export function IconButton({ forceHover, className, children, "aria-label": ariaLabel = "Add", ...rest }: Base & { children?: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-control bg-grey-700 cursor-pointer transition-colors duration-hover ease-out",
        forceHover ? "text-grey-000" : "text-grey-300 hover:text-grey-000",
        className,
      )}
      {...rest}
    >
      {children ?? <Plus size={20} strokeWidth={1.75} />}
    </button>
  );
}

/*
  Send Button (342:182941) | 34px primary-400 circle, white 16px arrow up, hover primary-300
*/
export function SendButton({ forceHover, className, "aria-label": ariaLabel = "Send", ...rest }: Base) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex size-[34px] shrink-0 items-center justify-center rounded-full text-white cursor-pointer transition-colors duration-hover ease-out disabled:cursor-not-allowed disabled:opacity-50",
        forceHover ? "bg-primary-300" : "bg-primary-400 hover:bg-primary-300",
        className,
      )}
      {...rest}
    >
      <ArrowUp size={16} strokeWidth={2} />
    </button>
  );
}
