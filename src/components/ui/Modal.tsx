import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Modal | shared wrapper, built from Teammate Modal (709:7386)
  Panel: grey-900 fill, grey-700 border, radius 14 (Figma wins over the 16 in Guidelines), shadow-modal
         pt 24, px 24, pb 20, 16px gap, 460 wide by default (Guidelines range 420 to 520)
  Header: title H4 grey-200 + subtitle Label M grey-000 at 60%, 4px gap | 16px close x top right
  Actions: right aligned, 8px gap, 4px top padding | Danger Cancel left of Primary
  Scrim: bg-scrim, click closes | Esc closes | focus moves in, Tab stays inside, focus returns on close
*/

type ModalPanelProps = {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  actions?: ReactNode;
  children?: ReactNode;
  width?: number;
  className?: string;
  titleId?: string;
  descriptionId?: string;
};

/** The panel on its own, so it can be shown inline on the components page */
export function ModalPanel({ title, subtitle, onClose, actions, children, width = 460, className, titleId, descriptionId }: ModalPanelProps) {
  return (
    <div
      className={cn("flex max-w-full flex-col gap-4 overflow-hidden rounded-tile border border-grey-700 bg-grey-900 px-6 pt-6 pb-5 shadow-modal", className)}
      style={{ width }}
    >
      <header className="flex w-full items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={titleId} className="text-h4 text-grey-200">
            {title}
          </h2>
          {subtitle && (
            <p id={descriptionId} className="text-label-m text-grey-000/60">
              {subtitle}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-4 shrink-0 items-center justify-center text-grey-300 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000"
          >
            <X size={16} />
          </button>
        )}
      </header>
      {children}
      {actions && <footer className="flex w-full items-start justify-end gap-2 pt-1">{actions}</footer>}
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = Omit<ModalPanelProps, "titleId" | "descriptionId" | "onClose"> & {
  open: boolean;
  onClose: () => void;
};

export function Modal({ open, onClose, ...panel }: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const restore = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const first = dialog?.querySelector<HTMLElement>("input, textarea, select") ?? dialog?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (restore?.isConnected) restore.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 animate-dissolve motion-reduce:animate-none" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={panel.subtitle ? descriptionId : undefined}>
        <ModalPanel {...panel} onClose={onClose} titleId={titleId} descriptionId={descriptionId} />
      </div>
    </div>,
    document.body,
  );
}
