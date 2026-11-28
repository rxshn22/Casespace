import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Link2, Search } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Text Field (372:2656) | 360 wide, 66 high with label
  Label: Label XS grey-400, 8px above the box
  Box: grey-950 fill, grey-700 border, px 12, py 10, radius 10, optional 16px icon, Label M text
  Default: placeholder grey-500 | Focused: grey-600 border, text grey-100
*/
type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label?: string;
  icon?: ReactNode | false;
  /** Force the focused look, for previews */
  forceFocus?: boolean;
  containerClassName?: string;
};

export function TextField({ label, icon, forceFocus, containerClassName, className, id, ...rest }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const iconNode = icon === false ? null : (icon ?? <Link2 size={16} />);
  return (
    <div className={cn("flex w-[360px] flex-col gap-2", containerClassName)}>
      {label && (
        <label htmlFor={inputId} className="text-label-xs text-grey-400">
          {label}
        </label>
      )}
      <div
        className={cn(
          "flex w-full items-center gap-2 overflow-hidden rounded-field border bg-grey-950 px-3 py-2.5 transition-colors duration-hover ease-out",
          forceFocus ? "border-grey-600" : "border-grey-700 focus-within:border-grey-600",
        )}
      >
        {iconNode && <span className="flex shrink-0 text-grey-400 [&_svg]:size-4">{iconNode}</span>}
        <input
          id={inputId}
          className={cn("min-w-0 flex-1 bg-transparent text-label-m text-grey-100 outline-none placeholder:text-grey-500", className)}
          {...rest}
        />
      </div>
    </div>
  );
}

/*
  Search Field (507:4358) | 320 wide, 40 high, grey-950 fill, grey-700 border, px 12, radius 10
  16px search icon, Label S placeholder grey-500
*/
type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { containerClassName?: string };

export function SearchField({ containerClassName, className, placeholder = "Search projects", ...rest }: SearchFieldProps) {
  return (
    <label
      className={cn(
        "flex h-10 w-[320px] items-center gap-2 overflow-hidden rounded-field border border-grey-700 bg-grey-950 px-3 transition-colors duration-hover ease-out focus-within:border-grey-600",
        containerClassName,
      )}
    >
      <Search size={16} className="shrink-0 text-grey-400" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        className={cn("min-w-0 flex-1 bg-transparent text-label-s text-grey-100 outline-none placeholder:text-grey-500 [&::-webkit-search-cancel-button]:hidden", className)}
        {...rest}
      />
    </label>
  );
}
