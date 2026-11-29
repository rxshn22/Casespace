import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Sign-in buttons from the Figma Components section (Guidelines 4: "Button, Button 2 (auth buttons)")
  They sit outside the app's button hierarchy because they only live on Welcome and Login, before the app

  Button (215:3397) | OutlineButton
    0.8px grey-200 border, px 13, py 10, radius 10, 7px gap, 20px icon, Label M grey-200
    Hover: primary-400 fill and border, white label (asked for, Figma has no hover frame)
  Button 2 (237:2695) | ProviderButton
    274 wide, px 13, py 10, radius 10, 7px gap, 26px logo, Label M grey-200, centered
    busy: shows a spinner in place of the logo while the sign in popup is open | disabled: dimmed, no hover
    Fill grey-900, hover grey-800 with a grey-000 label (asked for: Figma's grey-950 fill sat too close to the Login card)
*/

type Base = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; busy?: boolean };

export function OutlineButton({ icon, className, children, type = "button", busy: _busy, ...rest }: Base) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center gap-[7px] overflow-hidden whitespace-nowrap rounded-field border-[0.8px] border-grey-200 px-[13px] py-2.5 text-label-m text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:border-primary-400 hover:bg-primary-400 hover:text-white [&_svg]:size-5 [&_svg]:shrink-0",
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function ProviderButton({ icon, className, children, type = "button", busy, ...rest }: Base) {
  return (
    <button
      type={type}
      aria-busy={busy || undefined}
      className={cn(
        "flex w-[274px] max-w-full items-center justify-center gap-[7px] overflow-hidden whitespace-nowrap rounded-field bg-grey-900 px-[13px] py-2.5 text-label-m text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-800 hover:text-grey-000 disabled:cursor-default disabled:hover:bg-grey-900 disabled:hover:text-grey-200 [&:disabled:not([aria-busy])]:opacity-50",
        className,
      )}
      {...rest}
    >
      {(icon || busy) && (
        <span className="flex size-[26px] shrink-0 items-center justify-center">
          {busy ? <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-grey-600 border-t-grey-200 motion-reduce:animate-none" /> : icon}
        </span>
      )}
      {children}
    </button>
  );
}
