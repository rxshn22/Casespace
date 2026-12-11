import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, Quote, RotateCcw, X } from "lucide-react";
import type { DocChange, ReviewChatTurn } from "../../data/types";
import { AssistantMessage, TypingDots } from "../../components/content/Chat";
import { cn } from "../../lib/cn";

/*
  Version B chat | right side of Review a case study
  The first answer is the one go fix: what held the case study back, then every change numbered with the reason,
  click a change to see it in the doc, Undo puts that part back
  Below: talk to it, or highlight text in the doc and Ask about this to point it at that part
  Composer in the AI chat box colours (grey-900, 0.8 border), the quote chip above the text, send on Enter
*/

type Props = {
  turns: ReviewChatTurn[];
  thinking: boolean;
  /** change number shown in the doc badge, by change id */
  numbers: Map<string, number>;
  focus: string | null;
  onClearFocus: () => void;
  onSend: (text: string) => void;
  onShow: (c: DocChange) => void;
  onUndo: (c: DocChange) => void;
  className?: string;
};

const STARTERS = ["Make my role clearer", "Tighten the intro", "What is still weak?"];

export function ReviewChat({ turns, thinking, numbers, focus, onClearFocus, onSend, onShow, onUndo, className }: Props) {
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [turns.length, thinking]);
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);

  const send = (t = text) => {
    const v = t.trim();
    if (!v || thinking) return;
    onSend(v);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <aside className={cn("flex min-h-0 flex-col rounded-card border border-grey-800 bg-grey-975", className)}>
      <div ref={list} className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pb-4 pt-5">
        {turns.map((t) =>
          t.role === "user" ? (
            <div key={t.id} className="flex flex-col items-end gap-1.5 animate-rise motion-reduce:animate-none">
              {t.focus && (
                <span className="flex max-w-[85%] items-start gap-1.5 rounded-field border border-grey-800 px-2.5 py-1.5 text-label-s text-grey-400">
                  <Quote size={12} className="mt-0.5 shrink-0" />
                  <span className="line-clamp-2">{t.focus}</span>
                </span>
              )}
              <p className="max-w-[85%] rounded-field bg-grey-800 px-3.5 py-2.5 text-body-m text-grey-100">{t.text}</p>
            </div>
          ) : (
            <AssistantMessage key={t.id} className="animate-rise motion-reduce:animate-none">
              <p className={cn("whitespace-pre-line text-body-m", t.failed ? "text-grey-400" : "text-grey-100")}>{t.text}</p>
              {!!t.changes?.length && (
                <div className="flex flex-col gap-2">
                  <span className="text-label-s text-grey-400">
                    {t.changes.length} {t.changes.length === 1 ? "change" : "changes"} in your doc | click one to see it
                  </span>
                  {t.changes.map((c) => (
                    <div
                      key={c.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => !c.undone && onShow(c)}
                      onKeyDown={(e) => e.key === "Enter" && !c.undone && onShow(c)}
                      className={cn(
                        "group flex items-start gap-2.5 rounded-field border border-grey-800 bg-grey-950 p-3 transition-colors duration-hover",
                        c.undone ? "opacity-50" : "cursor-pointer hover:border-grey-600",
                      )}
                    >
                      <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-label-xxs", c.undone ? "bg-grey-700 text-grey-400" : "bg-green-300 text-grey-950")}>
                        {numbers.get(c.id) ?? "·"}
                      </span>
                      <span className={cn("min-w-0 flex-1 text-body-s", c.undone ? "text-grey-500 line-through" : "text-grey-200")}>{c.why || "Rewrote this part"}</span>
                      {!c.undone && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUndo(c);
                          }}
                          className="flex shrink-0 items-center gap-1 text-label-s text-grey-400 cursor-pointer transition-colors duration-hover hover:text-grey-000"
                        >
                          <RotateCcw size={12} /> Undo
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </AssistantMessage>
          ),
        )}
        {thinking && (
          <AssistantMessage>
            <TypingDots />
          </AssistantMessage>
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-grey-800 p-4">
        {!thinking && turns.length <= 1 && (
          <div className="flex flex-wrap gap-1.5">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-grey-700 px-3 py-1.5 text-label-s text-grey-300 cursor-pointer transition-colors duration-hover hover:border-grey-500 hover:text-grey-000">
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2 rounded-panel border-[0.8px] border-grey-700 bg-grey-900 p-3 transition-colors duration-hover focus-within:border-grey-500">
          {focus && (
            <span className="flex items-start gap-1.5 rounded-field bg-grey-800 px-2.5 py-1.5 text-label-s text-grey-300">
              <Quote size={12} className="mt-0.5 shrink-0" />
              <span className="line-clamp-2 min-w-0 flex-1">{focus}</span>
              <button type="button" aria-label="Remove highlighted text" onClick={onClearFocus} className="shrink-0 text-grey-400 cursor-pointer hover:text-grey-000">
                <X size={12} />
              </button>
            </span>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={input}
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
              placeholder={focus ? "What should change here?" : "Ask for a change, or highlight text in your doc"}
              className="min-h-11 flex-1 resize-none bg-transparent text-body-m text-grey-000 outline-none placeholder:text-grey-500"
            />
            <button
              type="button"
              aria-label="Send"
              onClick={() => send()}
              disabled={!text.trim() || thinking}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-400 text-white cursor-pointer transition-[background-color,transform] duration-hover hover:bg-primary-300 active:scale-95 disabled:cursor-default disabled:bg-grey-700 disabled:text-grey-400"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
