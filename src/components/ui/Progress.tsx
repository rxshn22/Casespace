import { CircleCheck, LoaderCircle } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Loader (149:439) | three outlined ellipses that blink one after another (Figma .animation 149:445, prototype data)
  Each eye: 8 x 3 in Figma, drawn here at 1.5x (12 x 4.5) in grey-200, the Welcome paragraph colour, as asked
  Blink: smart animate to 25% size in 150ms linear, back in 150ms, hold 1s | loop 1.3s
  Start offsets from the instances' first step: left 250ms, middle 500ms, right 750ms
*/
export function Loader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label || undefined} className={cn("inline-flex size-14 items-end justify-center gap-[5px] pb-[18px]", className)}>
      {[250, 500, 750].map((delay) => (
        // a true ellipse like the Figma layer (CSS rounded corners on a 12 x 4.5 box draw a pill instead)
        <svg
          key={delay}
          width="12"
          height="4.5"
          viewBox="0 0 12 4.5"
          fill="none"
          aria-hidden
          className="block overflow-visible text-grey-200 animate-loader-blink motion-reduce:animate-none"
          style={{ animationDelay: `${delay}ms` }}
        >
          <ellipse cx="6" cy="2.25" rx="5.4" ry="1.65" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      ))}
    </span>
  );
}

/*
  Progress Bar (259:1554) | 43 x 8, fully round
  Empty: grey-700 | Filled: primary-400
  Progress system (259:1564) | three bars with an 8px gap, used by onboarding
*/
export function ProgressBar({ filled, className }: { filled?: boolean; className?: string }) {
  return (
    <span
      className={cn("block h-2 w-[43px] overflow-hidden rounded-full transition-colors duration-state ease-out", filled ? "bg-primary-400" : "bg-grey-700", className)}
    />
  );
}

export function ProgressSystem({ filled, total = 3, className }: { filled: number; total?: number; className?: string }) {
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled} className={cn("flex gap-2", className)}>
      {Array.from({ length: total }, (_, i) => (
        <ProgressBar key={i} filled={i < filled} />
      ))}
    </div>
  );
}

/*
  Step Progress (392:2938) | "Question n of 6" Label S grey-400, 14px gap, six 36 x 4 bars with a 4px gap
  Done: primary-400 | Current: primary-tint-40 | To do: grey-700
*/
export function StepProgress({ current, total = 6, className }: { current: number; total?: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3.5", className)}>
      <span className="whitespace-nowrap text-label-s text-grey-400">
        Question {current} of {total}
      </span>
      <div role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current} className="flex items-start gap-1 overflow-hidden">
        {Array.from({ length: total }, (_, i) => {
          const step = i + 1;
          return (
            <span
              key={step}
              className={cn(
                "block h-1 w-9 rounded-full transition-colors duration-state ease-out",
                step < current ? "bg-primary-400" : step === current ? "bg-primary-tint-40" : "bg-grey-700",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

/*
  Stage (493:4334) | 7px dot + Label XS, 5px gap, used as the four stage dots on Project Card
  Done: green dot, grey-300 label | Current: grey-000 dot, grey-300 label | To do: grey-600 dot, grey-500 label
*/
export type StageState = "Done" | "Current" | "To do";

export function Stage({ state, label, className }: { state: StageState; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[5px] overflow-hidden", className)}>
      <span
        className={cn(
          "size-[7px] shrink-0 rounded-full",
          state === "Done" && "bg-green-300",
          state === "Current" && "bg-grey-000",
          state === "To do" && "bg-grey-600",
        )}
      />
      <span className={cn("whitespace-nowrap text-label-xs", state === "To do" ? "text-grey-500" : "text-grey-300")}>{label}</span>
    </span>
  );
}

/*
  Step Item (550:5272) | 16px icon + Label M, 10px gap, used in the Sorting Card
  Done: green check circle, grey-100 label | Working: spinning loader, grey-400 label
*/
export type StepItemState = "Done" | "Working";

export function StepItem({ state, label, className }: { state: StepItemState; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-start gap-2.5", className)}>
      {state === "Done" ? (
        <CircleCheck size={16} className="mt-0.5 shrink-0 text-green-300" />
      ) : (
        <LoaderCircle size={16} className="mt-0.5 shrink-0 animate-spin text-grey-400 motion-reduce:animate-none" />
      )}
      {/* long steps wrap onto a second line instead of being cut off */}
      <span className={cn("min-w-0 text-label-m", state === "Done" ? "text-grey-100" : "text-grey-400")}>{label}</span>
    </span>
  );
}
