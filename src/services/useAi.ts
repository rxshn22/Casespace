import type { ReviewSuggestion } from "../data/types";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "../store/AppStore";
import * as ai from "./aiService";
import { buildContext, type ContextOptions } from "./context";
import { getFileText } from "./fileStore";

/*
  useAi | how screens call AI
  Every call carries the user's own context for the project (files, decisions, contributions, role)
  Results are { ok: true, text, data } or { ok: false, error, message }: show the message and a way to fix it,
  never a made up answer

  const { connected, chat, reviewFile } = useAi(projectId)
*/
export function useAi(projectId?: string) {
  const { state } = useStore();
  const connected = useAiConnected();

  return useMemo(() => {
    const ctx = async (opts: Omit<ContextOptions, "projectId"> = {}) => (await buildContext(state, { projectId, ...opts })).text;
    return {
      connected,
      /** what the AI will see, for "Based on 4 files" lines and empty states */
      context: (opts?: Omit<ContextOptions, "projectId">) => buildContext(state, { projectId, ...opts }),
      chat: async (messages: ai.ChatMessage[], fileIds?: string[]) => ai.chat(messages, await ctx({ fileIds })),
      suggestReason: async (input: Parameters<typeof ai.suggestReason>[0], fileIds?: string[]) => ai.suggestReason(input, await ctx({ fileIds })),
      shortVersion: async (options: ai.ShortOptions) => ai.shortVersion(options, await ctx({ caseStudy: true })),
      /** a short version of a case study the student uploaded instead of a project */
      shortVersionFromText: (options: ai.ShortOptions, text: string) => ai.shortVersion(options, `UPLOADED CASE STUDY\n${text.slice(0, 20_000)}`),
      writeCaption: async (screen: string) => ai.writeCaption(screen, await ctx({ budget: 8000 })),
      rewrite: async (text: string, instruction: string) => ai.rewrite(text, instruction, await ctx({ budget: 6000 })),
      /** reviews an uploaded case study file by its id */
      reviewFile: async (fileId: string) => {
        const text = await getFileText(fileId);
        if (!text) return { ok: false as const, error: "bad-response" as const, message: "We could not read text from this file | Upload a PDF, Word or text file" };
        return ai.reviewCaseStudy(text);
      },
      /** previous: the earlier version's suggestions, for Upload new version */
      reviewText: (text: string, previous?: ReviewSuggestion[], images?: string[]) => ai.reviewCaseStudy(text, "", previous, images),
      applySuggestion: ai.applySuggestion,
      suggestionEdits: ai.suggestionEdits,
      fixWholeDoc: ai.fixWholeDoc,
      docChat: ai.docChat,
      rescoreDoc: ai.rescoreDoc,
      readLink: ai.readLink,
    };
  }, [state, projectId, connected]);
}

/** re-renders when the token is added or removed in AI settings */
export function useAiConnected() {
  const [connected, setConnected] = useState(() => ai.isConnected());
  useEffect(() => ai.onAiSettingsChange((s) => setConnected(ai.isConnected(s))), []);
  return connected;
}
