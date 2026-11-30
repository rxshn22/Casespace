import type { AppState } from "../store/AppStore";
import { getFileText } from "./fileStore";

/*
  Builds the context block sent with every AI call, only from the user's own data:
  the project they described, their files (extracted text), decisions, contributions and role line
  Files the user picked (fileIds) are read first, then the rest, until the character budget runs out
*/

export type ContextOptions = {
  projectId?: string;
  /** files to read first, e.g. the ones attached to a chat message */
  fileIds?: string[];
  /** read only these files, not the rest of the project */
  onlyFiles?: boolean;
  /** total characters of file text to include | an 8B model has a big window but long prompts get slow */
  budget?: number;
  /** add the case study the student already wrote (Long, else Short), for short versions */
  caseStudy?: boolean;
};

export type BuiltContext = {
  text: string;
  /** files whose text went into the prompt */
  filesRead: string[];
  /** files the AI could not read (images, failed or still extracting) */
  filesSkipped: string[];
  /** true when there is nothing from the user to ground the answer in */
  empty: boolean;
};

const DEFAULT_BUDGET = 24_000;

export async function buildContext(state: AppState, opts: ContextOptions = {}): Promise<BuiltContext> {
  const budget = opts.budget ?? DEFAULT_BUDGET;
  const parts: string[] = [];
  const project = opts.projectId ? state.projects.find((p) => p.id === opts.projectId) : undefined;

  if (state.user) parts.push(`STUDENT | ${state.user.fullName ?? state.user.name}`);

  if (project) {
    parts.push(`PROJECT | ${project.title} | ${project.kind}${project.term ? ` | ${project.term}` : ""}`);
    if (project.summary) parts.push(`ABOUT | ${project.summary}`);

    const role = state.roleLines[project.id];
    if (role) parts.push(`ROLE | ${role}`);

    const contributions = state.contributions[project.id] ?? [];
    if (contributions.length) {
      parts.push(
        "WHO DID WHAT\n" +
          contributions.map((c) => `${c.part} | ${c.owner === "Teammate’s" ? `${c.teammate ?? "a teammate"}` : c.owner}`).join("\n"),
      );
    }

    const teammates = state.teammates[project.id] ?? [];
    if (teammates.length) parts.push("TEAMMATES\n" + teammates.map((t) => [t.name, t.work].filter(Boolean).join(" | ")).join("\n"));

    const decisions = state.decisions.filter((d) => d.projectId === project.id).sort((a, b) => a.number - b.number);
    if (decisions.length) {
      parts.push(
        "DECISIONS\n" +
          decisions
            .map((d) => `#${d.number} ${d.screen} | ${d.decision} | reason: ${d.reason || "none yet"} | evidence: ${d.evidence || "none"} | ${d.status}`)
            .join("\n"),
      );
    }
  }

  if (project && opts.caseStudy) {
    const v = state.caseStudies[project.id]?.Long ?? state.caseStudies[project.id]?.Short;
    if (v) {
      const body = v.sections
        .map((s) => [s.name, ...s.sentences.map((x) => x.text).filter((t) => !/^to add:/i.test(t))].join("\n"))
        .join("\n\n");
      parts.push(`CASE STUDY THE STUDENT WROTE | ${v.title}${v.subtitle ? ` | ${v.subtitle}` : ""}\n${body.slice(0, 8000)}`);
    }
  }

  // files: picked ones first, then the rest of the project
  const projectFiles = project ? state.files.filter((f) => f.projectId === project.id) : [];
  const picked = (opts.fileIds ?? []).map((id) => state.files.find((f) => f.id === id)).filter((f) => f !== undefined);
  const ordered = opts.onlyFiles ? picked : [...picked, ...projectFiles.filter((f) => !opts.fileIds?.includes(f.id))];

  const filesRead: string[] = [];
  const filesSkipped: string[] = [];
  let left = budget;

  if (ordered.length) parts.push("FILES\n" + ordered.map((f) => `${f.name}${f.meta ? ` | ${f.meta}` : ""}`).join("\n"));

  for (const f of ordered) {
    if (left <= 500) {
      filesSkipped.push(f.name);
      continue;
    }
    if (f.text !== "ready") {
      filesSkipped.push(f.name);
      continue;
    }
    const text = await getFileText(f.id).catch(() => null);
    if (!text) {
      filesSkipped.push(f.name);
      continue;
    }
    // share what is left fairly between the files still to read
    const remaining = ordered.length - filesRead.length - filesSkipped.length;
    const share = Math.max(1500, Math.floor(left / Math.max(1, remaining)));
    const excerpt = text.length > share ? `${text.slice(0, share)}\n[cut, ${text.length - share} more characters]` : text;
    parts.push(`FILE TEXT | ${f.name}\n${excerpt}`);
    filesRead.push(f.name);
    left -= excerpt.length;
  }

  const empty = !project?.summary && filesRead.length === 0 && !state.decisions.some((d) => d.projectId === project?.id);
  return { text: parts.join("\n\n"), filesRead, filesSkipped, empty };
}
