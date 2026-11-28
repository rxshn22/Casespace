import { Check } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Checkbox (353:3119) | 16px, radius 4
  Checked: grey-000 fill with a 12px grey-950 tick | Unchecked: 1.25px grey-600 border
*/
type CheckboxProps = {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  className?: string;
  disabled?: boolean;
};

export function Checkbox({ checked, onChange, label, className, disabled }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center rounded-xs cursor-pointer transition-colors duration-hover ease-out disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-grey-000 text-grey-950" : "border-[1.25px] border-grey-600 hover:border-grey-500",
        className,
      )}
    >
      {checked && <Check size={12} strokeWidth={2.5} />}
    </button>
  );
}

/*
  Radio (1344:6) | 20px circle
  Selected: primary-400 ring, primary-tint-16 fill | Not selected: grey-600 ring
*/
type RadioProps = {
  selected: boolean;
  onSelect?: () => void;
  label?: string;
  className?: string;
  disabled?: boolean;
};

export function Radio({ selected, onSelect, label, className, disabled }: RadioProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "inline-flex size-5 shrink-0 rounded-full border-[1.5px] cursor-pointer transition-colors duration-hover ease-out disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-primary-400 bg-primary-tint-16" : "border-grey-600 hover:border-grey-500",
        className,
      )}
    />
  );
}

/*
  Toggle (1265:15044) | 34 x 20 track, 16px knob
  On: primary-400 track, white knob on the right | Off: grey-700 track, grey-500 knob on the left
*/
type ToggleProps = {
  on: boolean;
  onChange?: (on: boolean) => void;
  label?: string;
  className?: string;
  disabled?: boolean;
};

export function Toggle({ on, onChange, label, className, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!on)}
      className={cn(
        "relative inline-flex h-5 w-[34px] shrink-0 items-center rounded-full cursor-pointer transition-colors duration-state ease-out disabled:cursor-not-allowed disabled:opacity-50",
        on ? "bg-primary-400" : "bg-grey-700",
        className,
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 size-4 rounded-full transition-transform duration-state ease-out",
          on ? "translate-x-3.5 bg-white" : "translate-x-0 bg-grey-500",
        )}
      />
    </button>
  );
}

/*
  Toggle Row (1270:15046) | 36 high, label Label M grey-100 on the left, Toggle on the right
*/
type ToggleRowProps = {
  label: string;
  on: boolean;
  onChange?: (on: boolean) => void;
  className?: string;
};

export function ToggleRow({ label, on, onChange, className }: ToggleRowProps) {
  return (
    <div className={cn("flex h-9 w-full items-center justify-between gap-3", className)}>
      <span className="text-label-m text-grey-100">{label}</span>
      <Toggle on={on} onChange={onChange} label={label} />
    </div>
  );
}
