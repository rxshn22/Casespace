import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

/*
  Button hierarchy (Guidelines.md section 2), built from Figma:
  Primary Button 372:2622 | Secondary Button 372:2639 (Default, Hover, Danger, Quiet, Quiet Hover, Accent)

  variant    Figma variant                look
  primary    Primary Button               primary-400 fill, white SemiBold, hover primary-300
  accent     Secondary Button / Accent    secondary-400 fill, white text
  neutral    Secondary Button / Default   grey-800 fill, grey-700 border, grey-000 text | Hover: grey-700 fill, grey-600 border
  danger     Secondary Button / Danger    red-400 fill, white text
  quiet      Secondary Button / Quiet     grey-700 fill, grey-300 text | Quiet Hover: grey-000 fill, grey-950 text
  text       Text link                    grey-300 text, no fill
*/

export type ButtonVariant = "primary" | "accent" | "neutral" | "danger" | "quiet" | "text";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  /** 16px icon shown before the label, takes the label color */
  icon?: ReactNode;
  /** Force the hover look, for previews */
  forceHover?: boolean;
};

const base =
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-field text-label-m transition-colors duration-hover ease-out cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

/* layout never changes between states | colors: rest + CSS hover, or the forced hover colors on their own */
const variants: Record<ButtonVariant, { layout: string; rest: string; forced: string }> = {
  primary: {
    layout: "font-semibold px-4 py-2.5",
    rest: "bg-primary-400 text-white hover:bg-primary-300",
    forced: "bg-primary-300 text-white",
  },
  accent: {
    // Figma has no Accent hover frame, so hover uses the lighter secondary step, same pattern as Primary
    layout: "pl-3 pr-3.5 py-2.5",
    rest: "bg-secondary-400 text-white hover:bg-secondary-300",
    forced: "bg-secondary-300 text-white",
  },
  neutral: {
    layout: "border pl-3 pr-3.5 py-2.5",
    rest: "bg-grey-800 border-grey-700 text-grey-000 hover:bg-grey-700 hover:border-grey-600",
    forced: "bg-grey-700 border-grey-600 text-grey-000",
  },
  danger: {
    // Figma has no Danger hover frame, so hover uses the lighter red step
    layout: "pl-3 pr-3.5 py-2.5",
    rest: "bg-red-400 text-white hover:bg-red-300",
    forced: "bg-red-300 text-white",
  },
  quiet: {
    layout: "pl-3 pr-3.5 py-2.5",
    rest: "bg-grey-700 text-grey-300 hover:bg-grey-000 hover:text-grey-950",
    forced: "bg-grey-000 text-grey-950",
  },
  text: {
    layout: "px-0 py-2.5",
    rest: "text-grey-300 hover:text-grey-000",
    forced: "text-grey-000",
  },
};

export function Button({ variant = "neutral", icon, forceHover, className, children, type = "button", ...rest }: ButtonProps) {
  const v = variants[variant];
  return (
    <button type={type} className={cn(base, v.layout, forceHover ? v.forced : v.rest, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

/** Figma "Primary Button" (372:2622) */
export function PrimaryButton(props: Omit<ButtonProps, "variant">) {
  return <Button {...props} variant="primary" />;
}

export type SecondaryButtonState = "Default" | "Hover" | "Danger" | "Quiet" | "Quiet Hover" | "Accent";

/** Figma "Secondary Button" (372:2639) with its six variants as one prop */
export function SecondaryButton({ state = "Default", ...props }: Omit<ButtonProps, "variant" | "forceHover"> & { state?: SecondaryButtonState }) {
  const map: Record<SecondaryButtonState, { variant: ButtonVariant; forceHover?: boolean }> = {
    Default: { variant: "neutral" },
    Hover: { variant: "neutral", forceHover: true },
    Danger: { variant: "danger" },
    Quiet: { variant: "quiet" },
    "Quiet Hover": { variant: "quiet", forceHover: true },
    Accent: { variant: "accent" },
  };
  return <Button {...props} {...map[state]} />;
}
