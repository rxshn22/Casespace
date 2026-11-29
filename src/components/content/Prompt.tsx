import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { CornerDownLeft, Plus } from "lucide-react";
import { cn } from "../../lib/cn";

/*
  Prompt Glow (198:2166) | the pink to blue glow under a prompt box (Welcome, Onboarding)
  Two blurred 230 x 80 ellipses: pink (secondary-400) on the left, blue (primary-400) on the right
  Each drifts 200px sideways, sways 4deg and pulses over 24s, timings from Figma motion data
  The container clips them, so only their top edge glows under the box | still when reduced motion is on
*/
export function PromptGlow({ className }: { className?: string }) {
  const light = "absolute h-20 w-[230px] rounded-full blur-[20px]";
  const still = "motion-reduce:animate-none";
  return (
    <div aria-hidden className={cn("pointer-events-none overflow-hidden rounded-b-control", className)}>
      {/* Light 1 (198:2078) pink, starts on the left and drifts right */}
      <div className={cn("absolute left-[-33px] top-[101px] h-20 w-[230px] animate-glow-drift-right", still)}>
        <div className={cn("size-full animate-glow-sway", still)} style={{ transformOrigin: "86% 19.231%" }}>
          <div className={cn(light, "inset-0 bg-secondary-400 opacity-90 animate-glow-pulse-pink", still)} />
        </div>
      </div>
      {/* Light (198:2077) blue, starts on the right and drifts left */}
      <div className={cn("absolute left-[167px] top-[101px] h-20 w-[230px] animate-glow-drift-left", still)}>
        <div className={cn("size-full animate-glow-sway", still)} style={{ transformOrigin: "14% 19.231%" }}>
          <div className={cn(light, "inset-0 bg-primary-400 opacity-65 animate-glow-pulse-blue", still)} />
        </div>
      </div>
    </div>
  );
}

/*
  Prompt Input (182:776) | grey-900, p 14, radius 12, 118 high
  Text Body L, placeholder grey-400 | bottom row: 28px grey-700 Add (plus) left, 28px grey-700 Submit (enter) right, radius 8
  Enter submits, Shift+Enter adds a line (Guidelines 7: Enter submits composers)
*/
type PromptInputProps = {
  placeholder?: string;
  label?: string;
  onSubmit: (text: string) => void;
  onAdd?: () => void;
  className?: string;
};

export function PromptInput({ placeholder = "Start describing your case study", label = "Describe your case study", onSubmit, onAdd, className }: PromptInputProps) {
  const [text, setText] = useState("");
  const id = useId();

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    onSubmit(text.trim());
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const square =
    "flex size-7 shrink-0 items-center justify-center rounded-control bg-grey-700 text-grey-200 cursor-pointer transition-colors duration-hover ease-out hover:bg-grey-600 hover:text-grey-000 [&_svg]:size-5";

  return (
    <form onSubmit={submit} className={cn("flex h-[118px] flex-col justify-between rounded-card bg-grey-900 p-3.5", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={2}
        className="w-full flex-1 resize-none bg-transparent text-body-l text-grey-000 outline-none placeholder:text-grey-400"
      />
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Add files" onClick={onAdd} className={square}>
          <Plus strokeWidth={1.75} />
        </button>
        <button type="submit" aria-label="Send" className={square}>
          <CornerDownLeft strokeWidth={1.75} />
        </button>
      </div>
    </form>
  );
}
