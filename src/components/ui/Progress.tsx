import { CircleCheck, LoaderCircle } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Loader (149:439) | 48px box, three 8px primary-400 dots across a 32px area, each bouncing in its own 8 x 20 frame
*/
export function Loader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex size-12 items-end justify-center gap-1 pb-4", className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="block h-1 w-2 rounded-full border border-primary-400 animate-loader-bounce motion-reduce:animate-none"
          style={{ animationDelay: `${i * 150}ms` }}
        />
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
    <span className={cn("inline-flex items-center gap-2.5 overflow-hidden", className)}>
      {state === "Done" ? (
        <CircleCheck size={16} className="shrink-0 text-green-300" />
      ) : (
        <LoaderCircle size={16} className="shrink-0 animate-spin text-grey-400 motion-reduce:animate-none" />
      )}
      <span className={cn("whitespace-nowrap text-label-m", state === "Done" ? "text-grey-100" : "text-grey-400")}>{label}</span>
    </span>
  );
}
