import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { INTEGRATIONS, NEW_PROJECT_STAGES } from "../data/integrations";
import type {
  CaseStudy,
  StyleKit,
  ShortVersion,
  RecoverSession,
  SiteSettings,
  ProjectVisuals,
  CaseStudyVersion,
  ChatTurn,
  Connection,
  ConnectionId,
  ContributionPart,
  Conversation,
  Decision,
  FileSource,
  OnboardingAnswers,
  Ownership,
  Project,
  ProjectFile,
  ReasonSuggestion,
  Review,
  Teammate,
  TimelineColumnId,
  User,
} from "../data/types";
import { clearFiles, deleteFile, fileMeta, saveFile } from "../services/fileStore";

/*
  App store (Guidelines.md section 6)
  Starts EMPTY: every project, file, decision, teammate and review comes from what the user does
  One reducer in React context, saved to localStorage so work carries across screens and reloads
  One store per signed-in account: main.tsx passes the account's storage key (casespace:store:<uid>)
  and remounts the provider when the account changes | signed out, nothing is saved
  (file contents live in IndexedDB through services/fileStore, the store keeps their metadata)
  Bump STORE_VERSION when the state shape changes: old saves are dropped instead of crashing the app
*/

const STORE_VERSION = 3;

/** where one account's store lives in localStorage */
export const storeKeyFor = (uid: string) => `casespace:store:${uid}`;

export type AppState = {
  version: number;
  /** the profile onboarding fills in (name, plan) | null until onboarding is done, which is how Login picks Onboarding or Home */
  user: User | null;
  /** what the user answered in onboarding, kept as they go so a reload or Back picks up where they were */
  onboarding: OnboardingAnswers;
  projects: Project[];
  files: ProjectFile[];
  decisions: Decision[];
  suggestions: ReasonSuggestion[];
  contributions: Record<string, ContributionPart[]>;
  teammates: Record<string, Teammate[]>;
  roleLines: Record<string, string>;
  connections: Connection[];
  reviews: Review[];
  conversations: Conversation[];
  /** the case study the writer made for each project, Short and Long */
  caseStudies: Record<string, CaseStudy>;
  /** picked screens, mockup style and captions per project */
  visuals: Record<string, ProjectVisuals>;
  /** the student's portfolio site | null until they first open Publish */
  site: SiteSettings | null;
  /** the Recover a decision flow in progress | null when none is open */
  recover: RecoverSession | null;
  /** short versions saved to projects, newest first */
  shortVersions: ShortVersion[];
  /** Community templates the student saved */
  savedTemplates: string[];
  /** null until the student saves their style kit */
  styleKit: StyleKit | null;
};

export function initialState(): AppState {
  return {
    version: STORE_VERSION,
    user: null,
    onboarding: {},
    projects: [],
    files: [],
    decisions: [],
    suggestions: [],
    contributions: {},
    teammates: {},
    roleLines: {},
    connections: structuredClone(INTEGRATIONS),
    reviews: [],
    conversations: [],
    caseStudies: {},
    visuals: {},
    site: null,
    recover: null,
    shortVersions: [],
    savedTemplates: [],
    styleKit: null,
  };
}

export const DEFAULT_VISUALS: ProjectVisuals = { picked: [], style: "Laptop and phone", generated: false, exportSize: "Web | 1600 px", captions: {} };

export const DEFAULT_SITE: SiteSettings = { slug: "you", template: "Catalogue", headline: "", include: {}, lengths: {} };

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
const now = () => new Date().toISOString();

export type Action =
  | { type: "user/set"; user: User }
  | { type: "user/clear" }
  | { type: "onboarding/answer"; answers: Partial<OnboardingAnswers> }
  | { type: "project/create"; project: Project }
  | { type: "project/update"; id: string; patch: Partial<Project> }
  | { type: "project/delete"; id: string }
  | { type: "project/publish"; id: string; siteUrl?: string }
  | { type: "file/add"; file: ProjectFile }
  | { type: "file/update"; id: string; patch: Partial<ProjectFile> }
  | { type: "file/remove"; id: string }
  | { type: "decision/add"; decision: Decision }
  | { type: "decision/update"; id: string; patch: Partial<Decision> }
  | { type: "decision/remove"; id: string }
  | { type: "suggestion/add"; suggestion: ReasonSuggestion }
  | { type: "suggestion/accept"; id: string; reason?: string }
  | { type: "suggestion/reject"; id: string }
  | { type: "teammate/add"; projectId: string; teammate: Teammate }
  | { type: "teammate/remove"; projectId: string; name: string }
  | { type: "contribution/setParts"; projectId: string; parts: ContributionPart[] }
  | { type: "contribution/set"; projectId: string; part: string; owner: Ownership; teammate?: string }
  | { type: "roleLine/set"; projectId: string; line: string }
  | { type: "connection/set"; id: ConnectionId; connected: boolean }
  | { type: "connection/connect"; id: ConnectionId; permissions?: { label: string; on: boolean }[] }
  | { type: "connection/permission"; id: ConnectionId; label: string; on: boolean }
  | { type: "review/add"; review: Review }
  | { type: "review/update"; id: string; patch: Partial<Review> }
  | { type: "review/feedback"; id: string; suggestionId: string; value: "applied" | "dismissed" | null }
  | { type: "conversation/add"; conversation: Conversation }
  | { type: "conversation/append"; id: string; turn: ChatTurn }
  | { type: "caseStudy/set"; projectId: string; length: "Short" | "Long"; version: CaseStudyVersion }
  | { type: "visuals/set"; projectId: string; patch: Partial<ProjectVisuals> }
  | { type: "site/set"; patch: Partial<SiteSettings> }
  | { type: "recover/set"; session: RecoverSession | null }
  | { type: "shortVersion/add"; item: ShortVersion }
  | { type: "template/save"; id: string; saved: boolean }
  | { type: "styleKit/set"; kit: StyleKit }
  | { type: "reset" }
  | { type: "hydrate"; state: AppState };

const touch = (projects: Project[], id: string) => projects.map((p) => (p.id === id ? { ...p, updatedAt: now() } : p));
const omit = <T,>(rec: Record<string, T>, key: string) => {
  const next = { ...rec };
  delete next[key];
  return next;
};

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case "user/set":
      return { ...s, user: a.user };
    case "user/clear":
      return { ...s, user: null };
    case "onboarding/answer":
      return { ...s, onboarding: { ...s.onboarding, ...a.answers } };

    case "project/create":
      return { ...s, projects: [a.project, ...s.projects] };
    case "project/update":
      return { ...s, projects: s.projects.map((p) => (p.id === a.id ? { ...p, ...a.patch, updatedAt: now() } : p)) };
    case "project/delete":
      return {
        ...s,
        projects: s.projects.filter((p) => p.id !== a.id),
        files: s.files.filter((f) => f.projectId !== a.id),
        decisions: s.decisions.filter((d) => d.projectId !== a.id),
        suggestions: s.suggestions.filter((x) => x.projectId !== a.id),
        contributions: omit(s.contributions, a.id),
        teammates: omit(s.teammates, a.id),
        roleLines: omit(s.roleLines, a.id),
        conversations: s.conversations.filter((c) => c.projectId !== a.id),
        caseStudies: omit(s.caseStudies, a.id),
        visuals: omit(s.visuals, a.id),
        recover: s.recover?.projectId === a.id ? null : s.recover,
        shortVersions: s.shortVersions.filter((x) => x.projectId !== a.id),
      };
    case "project/publish":
      return {
        ...s,
        projects: s.projects.map((p) =>
          p.id === a.id
            ? { ...p, published: true, siteUrl: a.siteUrl ?? p.siteUrl, stages: p.stages.map((st) => ({ ...st, state: "Done" })), updatedAt: now() }
            : p,
        ),
      };

    case "file/add":
      return { ...s, files: [...s.files, a.file], projects: touch(s.projects, a.file.projectId) };
    case "file/update":
      return { ...s, files: s.files.map((f) => (f.id === a.id ? { ...f, ...a.patch } : f)) };
    case "file/remove":
      return { ...s, files: s.files.filter((f) => f.id !== a.id) };

    case "decision/add":
      return { ...s, decisions: [...s.decisions, a.decision], projects: touch(s.projects, a.decision.projectId) };
    case "decision/update":
      return { ...s, decisions: s.decisions.map((d) => (d.id === a.id ? { ...d, ...a.patch } : d)) };
    case "decision/remove":
      return { ...s, decisions: s.decisions.filter((d) => d.id !== a.id) };

    case "suggestion/add":
      return { ...s, suggestions: [...s.suggestions.filter((x) => x.decisionId !== a.suggestion.decisionId), a.suggestion] };
    case "suggestion/accept": {
      const sug = s.suggestions.find((x) => x.id === a.id);
      if (!sug) return s;
      return {
        ...s,
        suggestions: s.suggestions.filter((x) => x.id !== a.id),
        decisions: s.decisions.map((d) =>
          d.id === sug.decisionId ? { ...d, reason: a.reason ?? sug.reason, status: "AI accepted", aiSuggested: true } : d,
        ),
      };
    }
    case "suggestion/reject":
      return { ...s, suggestions: s.suggestions.filter((x) => x.id !== a.id) };

    case "teammate/add": {
      const list = s.teammates[a.projectId] ?? [];
      if (list.some((t) => t.name.toLowerCase() === a.teammate.name.toLowerCase())) return s;
      return { ...s, teammates: { ...s.teammates, [a.projectId]: [...list, a.teammate] } };
    }
    case "teammate/remove":
      return { ...s, teammates: { ...s.teammates, [a.projectId]: (s.teammates[a.projectId] ?? []).filter((t) => t.name !== a.name) } };
    case "contribution/setParts":
      return { ...s, contributions: { ...s.contributions, [a.projectId]: a.parts } };
    case "contribution/set":
      return {
        ...s,
        contributions: {
          ...s.contributions,
          [a.projectId]: (s.contributions[a.projectId] ?? []).map((c) =>
            c.part === a.part ? { ...c, owner: a.owner, teammate: a.owner === "Mine" ? undefined : (a.teammate ?? c.teammate) } : c,
          ),
        },
      };
    case "roleLine/set":
      return { ...s, roleLines: { ...s.roleLines, [a.projectId]: a.line } };

    case "connection/set":
      return { ...s, connections: s.connections.map((c) => (c.id === a.id ? { ...c, connected: a.connected, connectedAt: a.connected ? c.connectedAt : undefined } : c)) };
    case "connection/connect":
      return {
        ...s,
        connections: s.connections.map((c) => (c.id === a.id ? { ...c, connected: true, connectedAt: new Date().toISOString(), permissions: a.permissions ?? c.permissions } : c)),
      };
    case "connection/permission":
      return {
        ...s,
        connections: s.connections.map((c) =>
          c.id === a.id ? { ...c, permissions: c.permissions?.map((p) => (p.label === a.label ? { ...p, on: a.on } : p)) } : c,
        ),
      };

    case "review/add":
      return { ...s, reviews: [a.review, ...s.reviews] };
    case "review/update":
      return { ...s, reviews: s.reviews.map((r) => (r.id === a.id ? { ...r, ...a.patch } : r)) };
    case "review/feedback":
      return {
        ...s,
        reviews: s.reviews.map((r) => {
          if (r.id !== a.id) return r;
          const feedback = { ...r.feedback };
          if (a.value) feedback[a.suggestionId] = a.value;
          else delete feedback[a.suggestionId];
          return { ...r, feedback };
        }),
      };

    case "conversation/add":
      return { ...s, conversations: [a.conversation, ...s.conversations] };
    case "conversation/append":
      return { ...s, conversations: s.conversations.map((c) => (c.id === a.id ? { ...c, turns: [...c.turns, a.turn] } : c)) };

    case "caseStudy/set":
      return {
        ...s,
        projects: touch(s.projects, a.projectId),
        caseStudies: { ...s.caseStudies, [a.projectId]: { ...s.caseStudies[a.projectId], [a.length]: a.version } },
      };

    case "visuals/set":
      return { ...s, visuals: { ...s.visuals, [a.projectId]: { ...DEFAULT_VISUALS, ...s.visuals[a.projectId], ...a.patch } } };

    case "site/set":
      return { ...s, site: { ...DEFAULT_SITE, ...s.site, ...a.patch } };

    case "recover/set":
      return { ...s, recover: a.session };

    case "shortVersion/add":
      return { ...s, shortVersions: [a.item, ...s.shortVersions], projects: touch(s.projects, a.item.projectId) };

    case "template/save":
      return { ...s, savedTemplates: a.saved ? [...new Set([...s.savedTemplates, a.id])] : s.savedTemplates.filter((x) => x !== a.id) };

    case "styleKit/set":
      return { ...s, styleKit: a.kit };

    case "reset":
      return initialState();
    case "hydrate":
      return a.state;
  }
}

/* ---------- persistence ---------- */

function load(key: string | null): AppState {
  if (!key) return initialState();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return initialState();
    const saved = JSON.parse(raw) as Partial<AppState>;
    if (saved.version !== STORE_VERSION) return initialState();
    return { ...initialState(), ...saved };
  } catch {
    return initialState();
  }
}

function save(key: string | null, state: AppState) {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // private mode or full storage: the app still works for this visit
  }
}

/* ---------- context ---------- */

type Store = { state: AppState; dispatch: (a: Action) => void };
const StoreContext = createContext<Store | null>(null);

/** storageKey: the signed-in account's key (storeKeyFor) or null when signed out | remount (key prop) to switch accounts */
export function AppStoreProvider({ storageKey, children }: { storageKey: string | null; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, storageKey, load);

  useEffect(() => save(storageKey, state), [storageKey, state]);

  // keep two open tabs in step
  useEffect(() => {
    if (!storageKey) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey) dispatch({ type: "hydrate", state: load(storageKey) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [storageKey]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <AppStoreProvider>");
  return ctx;
}

/* ---------- selectors ---------- */

export function useProject(id: string | undefined) {
  const { state } = useStore();
  return state.projects.find((p) => p.id === id);
}

export function useProjectFiles(projectId: string | undefined) {
  const { state } = useStore();
  return useMemo(() => state.files.filter((f) => f.projectId === projectId), [state.files, projectId]);
}

export function useProjectDecisions(projectId: string | undefined) {
  const { state } = useStore();
  return useMemo(() => state.decisions.filter((d) => d.projectId === projectId).sort((a, b) => a.number - b.number), [state.decisions, projectId]);
}

/** Every decision with its project title, for the Decision log */
export function useAllDecisions() {
  const { state } = useStore();
  return useMemo(() => {
    const titles = new Map(state.projects.map((p) => [p.id, p.title]));
    return state.decisions.map((d) => ({ ...d, projectTitle: titles.get(d.projectId) ?? "" }));
  }, [state.projects, state.decisions]);
}

/* ---------- actions with side effects (files in IndexedDB) ---------- */

export function useStoreActions() {
  const { state, dispatch } = useStore();
  return useMemo(
    () => ({
      createProject(input: { title: string; kind: Project["kind"]; term?: string; summary?: string }) {
        const t = now();
        const project: Project = {
          id: newId("p"),
          title: input.title.trim(),
          kind: input.kind,
          term: input.term?.trim() || undefined,
          summary: input.summary?.trim() || undefined,
          stages: NEW_PROJECT_STAGES.map((s) => ({ ...s })),
          published: false,
          createdAt: t,
          updatedAt: t,
        };
        dispatch({ type: "project/create", project });
        return project;
      },

      /** Saves uploads to this browser and pulls their text out for AI context */
      async addFiles(projectId: string, files: File[], source: FileSource = "upload", column?: TimelineColumnId) {
        const label = source === "upload" ? "Upload" : (state.connections.find((c) => c.id === source)?.name ?? source);
        const added: ProjectFile[] = [];
        for (const file of files) {
          const id = newId("f");
          const meta: ProjectFile = {
            id,
            projectId,
            name: file.name,
            mime: file.type || "application/octet-stream",
            size: file.size,
            source,
            column,
            text: "pending",
            meta: fileMeta(label, file),
            addedAt: now(),
          };
          dispatch({ type: "file/add", file: meta });
          added.push(meta);
          // extraction runs after the file shows in the UI, so big PDFs do not block the upload row
          saveFile(id, file)
            .then((r) => dispatch({ type: "file/update", id, patch: { text: r.status, meta: fileMeta(label, file, r.pages) } }))
            .catch(() => dispatch({ type: "file/update", id, patch: { text: "failed" } }));
        }
        return added;
      },

      async removeFile(id: string) {
        dispatch({ type: "file/remove", id });
        await deleteFile(id).catch(() => undefined);
      },

      async deleteProject(id: string) {
        const ids = state.files.filter((f) => f.projectId === id).map((f) => f.id);
        dispatch({ type: "project/delete", id });
        await Promise.all(ids.map((f) => deleteFile(f).catch(() => undefined)));
      },

      /** Clears everything on this device: the store and every saved file */
      async resetAll() {
        dispatch({ type: "reset" });
        await clearFiles().catch(() => undefined);
      },
    }),
    [state.connections, state.files, dispatch],
  );
}

