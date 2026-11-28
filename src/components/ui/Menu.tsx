import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Menu Item (1016:9972) | 34 high, px 10, radius 6, Label M
  Default: grey-100 label | Hover: grey-800 fill | Selected: primary-tint-16 fill, grey-000 label, 16px check on the right
*/
type MenuItemProps = {
  label: string;
  selected?: boolean;
  onSelect?: () => void;
  forceHover?: boolean;
  className?: string;
  /** Optional font family for font pickers */
  fontFamily?: string;
  /** "menuitem" inside action menus (avatar menu), "option" inside a listbox */
  role?: "option" | "menuitem";
};

export function MenuItem({ label, selected, onSelect, forceHover, className, fontFamily, role = "option" }: MenuItemProps) {
  return (
    <button
      type="button"
      role={role}
      aria-selected={role === "option" ? !!selected : undefined}
      onClick={onSelect}
      className={cn(
        "flex h-[34px] w-full shrink-0 items-center justify-between overflow-hidden rounded-chip px-2.5 text-left text-label-m cursor-pointer transition-colors duration-hover ease-out",
        selected ? "bg-primary-tint-16 text-grey-000" : cn("text-grey-100", forceHover ? "bg-grey-800" : "hover:bg-grey-800"),
        className,
      )}
    >
      <span className="truncate" style={fontFamily ? { fontFamily } : undefined}>
        {label}
      </span>
      {selected && <Check size={16} strokeWidth={1.75} className="shrink-0 text-primary-200" />}
    </button>
  );
}

/*
  Font Menu (1026:9990) | menu panel: grey-900 fill, grey-700 border, 4px padding, radius 8, shadow-menu, 310 wide
*/
type MenuProps = {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Render each option in its own font (Font Menu) */
  previewFonts?: boolean;
};

export function Menu({ options, value, onChange, className, previewFonts }: MenuProps) {
  return (
    <div role="listbox" className={cn("flex w-[310px] flex-col overflow-hidden rounded-control border border-grey-700 bg-grey-900 p-1 shadow-menu", className)}>
      {options.map((o) => (
        <MenuItem key={o} label={o} selected={o === value} onSelect={() => onChange(o)} fontFamily={previewFonts ? `"${o}", var(--family-sans)` : undefined} />
      ))}
    </div>
  );
}

export const FONT_OPTIONS = ["Instrument Sans", "Inter", "Fraunces", "IBM Plex Sans", "DM Serif Display"] as const;

export function FontMenu(props: Omit<MenuProps, "options" | "previewFonts">) {
  return <Menu {...props} options={FONT_OPTIONS} />;
}

/*
  Select Field (1001:9969) | grey-900 fill, grey-700 border, 40 high, px 12, radius 8, 310 wide
  Value Label M grey-100, 16px chevron (down when closed, up when open). Opens a Menu below
*/
type SelectFieldProps = {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
  /** Keep the menu open, for previews */
  forceOpen?: boolean;
  renderMenu?: (close: () => void) => ReactNode;
};

export function SelectField({ options, value, onChange, label, className, forceOpen, renderMenu }: SelectFieldProps) {
  const [openState, setOpen] = useState(false);
  const open = forceOpen || openState;
  const ref = useOutsideClose<HTMLDivElement>(open && !forceOpen, () => setOpen(false));

  return (
    <div ref={ref} className={cn("relative w-[310px]", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => !forceOpen && setOpen((o) => !o)}
        className="flex h-10 w-full items-center justify-between overflow-hidden rounded-control border border-grey-700 bg-grey-900 px-3 text-left text-label-m text-grey-100 cursor-pointer transition-colors duration-hover ease-out hover:border-grey-600"
      >
        <span className="truncate">{value}</span>
        {open ? <ChevronUp size={16} className="shrink-0 text-grey-400" /> : <ChevronDown size={16} className="shrink-0 text-grey-400" />}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-full animate-dissolve">
          {renderMenu ? (
            renderMenu(() => setOpen(false))
          ) : (
            <Menu
              className="w-full"
              options={options}
              value={value}
              onChange={(v) => {
                onChange(v);
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** Close a popover on outside click or Esc (Guidelines 7: Esc closes menus) */
export function useOutsideClose<T extends HTMLElement>(active: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!active) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [active, onClose]);
  return ref;
}

/*
  Color Swatch (1007:9971) | 32px circle filled with the swatch color
  Selected: 2px primary-400 ring with a 2px gap
  The color itself is user data (style kit accent), so it comes in as a prop
*/
type ColorSwatchProps = {
  color: string;
  selected?: boolean;
  onSelect?: () => void;
  label?: string;
  className?: string;
};

export function ColorSwatch({ color, selected, onSelect, label, className }: ColorSwatchProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={!!selected}
      aria-label={label ?? color}
      onClick={onSelect}
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 cursor-pointer transition-colors duration-hover ease-out",
        selected ? "border-primary-400" : "border-transparent hover:border-grey-600",
        className,
      )}
    >
      <span className="size-6 rounded-full" style={{ backgroundColor: color }} />
    </button>
  );
}
