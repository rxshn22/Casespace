import { cn } from "../../lib/cn";

/*
  Segment (436:3886) | px 12, py 6, radius 8, Label S
  Selected: primary-tint-16 fill, primary-tint-40 border, grey-000 label | Default: grey-400 label
*/
type SegmentProps = {
  label: string;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
};

export function Segment({ label, selected, onSelect, className }: SegmentProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={!!selected}
      onClick={onSelect}
      className={cn(
        "inline-flex items-center justify-center overflow-hidden whitespace-nowrap rounded-control border px-3 py-1.5 text-label-s cursor-pointer transition-colors duration-hover ease-out",
        selected ? "bg-primary-tint-16 border-primary-tint-40 text-grey-000" : "border-transparent text-grey-400 hover:text-grey-200",
        className,
      )}
    >
      {label}
    </button>
  );
}

/*
  Segmented Control (441:3891) | grey-950 fill, grey-700 border, 3px padding, 2px gap, radius 10
*/
type SegmentedControlProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  className?: string;
};

export function SegmentedControl<T extends string>({ options, value, onChange, label, className }: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex items-center gap-0.5 overflow-hidden rounded-field border border-grey-700 bg-grey-950 p-[3px]", className)}
    >
      {options.map((o) => (
        <Segment key={o} label={o} selected={o === value} onSelect={() => onChange(o)} />
      ))}
    </div>
  );
}

/*
  Tab Item (1153:11580) | label Label M + count Label XS grey-400, 10px gap to a 2px underline
  Selected: grey-000 label, primary-400 underline | Default: grey-300 label, no underline
*/
type TabItemProps = {
  label: string;
  count?: number | string;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
};

export function TabItem({ label, count, selected, onSelect, className }: TabItemProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={!!selected}
      onClick={onSelect}
      className={cn("group inline-flex flex-col items-start gap-2.5 px-0.5 cursor-pointer", className)}
    >
      <span className="flex items-baseline gap-1.5 whitespace-nowrap">
        <span
          className={cn(
            "text-label-m transition-colors duration-hover ease-out",
            selected ? "text-grey-000" : "text-grey-300 group-hover:text-grey-100",
          )}
        >
          {label}
        </span>
        {count !== undefined && <span className="text-label-xs text-grey-400">{count}</span>}
      </span>
      <span className={cn("h-0.5 w-full transition-colors duration-state ease-out", selected ? "bg-primary-400" : "bg-transparent")} />
    </button>
  );
}
