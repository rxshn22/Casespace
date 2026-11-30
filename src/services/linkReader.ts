import { AI_PROXY, canSeeImages } from "./aiService";

/*
  linkReader | reads the Figma files and Google Drive files a student pastes into the AI conversation
  so the AI answers from what is really in them, never from the link text alone

  Figma: through the Casespace AI Worker, which holds the team's Figma token (the file must be shared with that
  Figma account, "Anyone with the link can view" or invited) | a token saved in AI settings is used instead when present
  Pulls the file name, pages, frames (screens) and every text layer, and through the Worker renders up to
  MAX_SCREENS screens as small JPGs so Gemini can see the design itself
  Google Drive and Docs links are not read: the student attaches the PDF instead (asked for), the AI says so
*/

export type LinkKind = "figma" | "drive";
export type FoundLink = { kind: LinkKind; url: string; id: string; nodeId?: string };

export type LinkRead =
  | {
      ok: true;
      kind: LinkKind;
      url: string;
      name: string;
      text: string;
      pages?: number;
      frames?: string[];
      images?: { name: string; uri: string }[];
      /** Figma: every top level frame with its own text, so a project can keep only the frames picked */
      screens?: FigmaScreen[];
      fileKey?: string;
    }
  | { ok: false; kind: LinkKind; url: string; error: LinkError; message: string };

export type LinkError = "needs-figma-token" | "upload-instead" | "no-access" | "not-found" | "unreadable" | "network";

const FIGMA_KEY = "casespace:figma";
const MAX_CHARS = 60_000;
/** screens rendered as images per Figma file | each costs model input, keep the pilot inside the free tier */
export const MAX_SCREENS = 10;

/* ---------- tokens ---------- */

export function getFigmaToken() {
  try {
    return localStorage.getItem(FIGMA_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveFigmaToken(token: string) {
  try {
    if (token.trim()) localStorage.setItem(FIGMA_KEY, token.trim());
    else localStorage.removeItem(FIGMA_KEY);
  } catch {
    // storage blocked: the token works for this visit only
  }
}

/* ---------- finding links ---------- */

const FIGMA_RE = /https?:\/\/(?:www\.)?figma\.com\/(?:design|file|proto|board)\/([A-Za-z0-9]{10,})[^\s)]*/g;
const DRIVE_RE = /https?:\/\/(?:docs|drive)\.google\.com\/[^\s)]+/g;

export function findLinks(text: string): FoundLink[] {
  const out: FoundLink[] = [];
  for (const m of text.matchAll(FIGMA_RE)) {
    const node = m[0].match(/node-id=([0-9]+[-:][0-9]+)/)?.[1]?.replace("-", ":");
    out.push({ kind: "figma", url: m[0], id: m[1], nodeId: node });
  }
  for (const m of text.matchAll(DRIVE_RE)) {
    const id = m[0].match(/\/d\/([A-Za-z0-9_-]{10,})/)?.[1] ?? m[0].match(/[?&]id=([A-Za-z0-9_-]{10,})/)?.[1];
    if (id) out.push({ kind: "drive", url: m[0], id });
  }
  return out.filter((l, i) => out.findIndex((o) => o.kind === l.kind && o.id === l.id) === i);
}

/** a readable name from a Figma link's slug, "ARTGR-5300-1--2026----User-Engagement" → "ARTGR 5300 1 2026 User Engagement" */
export function figmaNameFromUrl(url: string) {
  const slug = url.match(/figma\.com\/(?:design|file|proto|board)\/[A-Za-z0-9]+\/([^/?#\s]+)/)?.[1];
  if (!slug) return "Figma file";
  let name = slug;
  try {
    name = decodeURIComponent(slug);
  } catch {
    // keep the raw slug
  }
  return name.replace(/-+/g, " ").trim() || "Figma file";
}

/** the file's real name from Figma (through the Worker, a light depth=1 read) | null when it can't be read */
export async function figmaFileName(fileKey: string): Promise<string | null> {
  const token = getFigmaToken();
  const viaWorker = !token && AI_PROXY.length > 0;
  if (!token && !viaWorker) return null;
  try {
    const res = await fetch(`${viaWorker ? `${AI_PROXY}/figma` : "https://api.figma.com/v1"}/files/${fileKey}?depth=1`, { headers: viaWorker ? {} : { "X-Figma-Token": token } });
    if (!res.ok) return null;
    const json = (await res.json()) as { name?: string };
    return json.name?.trim() || null;
  } catch {
    return null;
  }
}

/* ---------- reading ---------- */

const failed = (link: FoundLink, error: LinkError, message: string): LinkRead => ({ ok: false, kind: link.kind, url: link.url, error, message });

export async function readLink(link: FoundLink): Promise<LinkRead> {
  if (link.kind === "drive") return failed(link, "upload-instead", "Casespace does not open Google links | Download it as a PDF and attach it here");
  return readFigma(link);
}

export type FigmaScreen = { id: string; name: string; page?: string; text: string };

type FigmaNode = { id?: string; name?: string; type?: string; characters?: string; children?: FigmaNode[] };

async function readFigma(link: FoundLink): Promise<LinkRead> {
  const token = getFigmaToken();
  const viaWorker = !token && AI_PROXY.length > 0;
  if (!token && !viaWorker) return failed(link, "needs-figma-token", "Add your Figma token so Casespace can read this file");
  const base = viaWorker ? `${AI_PROXY}/figma` : "https://api.figma.com/v1";
  const headers: Record<string, string> = viaWorker ? {} : { "X-Figma-Token": token };
  try {
    const url = link.nodeId ? `${base}/files/${link.id}/nodes?ids=${encodeURIComponent(link.nodeId)}` : `${base}/files/${link.id}`;
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 401)
      return failed(link, "no-access", viaWorker ? "Casespace cannot open this Figma file | In Figma, Share and set Anyone with the link can view" : "Figma did not accept the token for this file | Check the token or ask for access");
    if (res.status === 404) return failed(link, "not-found", "Figma could not find this file");
    if (!res.ok) return failed(link, "unreadable", "Figma did not send this file back | Try again");
    const json = (await res.json()) as { name?: string; document?: FigmaNode; nodes?: Record<string, { document?: FigmaNode }> };

    const roots: FigmaNode[] = json.document ? [json.document] : Object.values(json.nodes ?? {}).map((n) => n.document).filter((d) => d !== undefined);
    const lines: string[] = [];
    const frames: string[] = [];
    const frameIds: { id: string; name: string }[] = [];
    const screens: FigmaScreen[] = [];
    let current: FigmaScreen | null = null;
    let pages = 0;
    let size = 0;

    const walk = (node: FigmaNode, depth: number, page?: string) => {
      if (size > MAX_CHARS) return;
      if (node.type === "CANVAS") {
        pages += 1;
        lines.push(`PAGE | ${node.name}`);
        node.children?.forEach((c) => walk(c, 0, node.name));
        return;
      }
      // top level frames on a page are the screens
      if (depth === 0 && (node.type === "FRAME" || node.type === "COMPONENT" || node.type === "SECTION")) {
        frames.push(node.name ?? "Untitled");
        if (node.id) frameIds.push({ id: node.id, name: node.name ?? "Untitled" });
        current = { id: node.id ?? `${screens.length}`, name: node.name ?? "Untitled", page, text: "" };
        screens.push(current);
        lines.push(`SCREEN | ${node.name}${page ? ` | page ${page}` : ""}${node.id ? ` | id ${node.id}` : ""}`);
      }
      if (node.type === "TEXT" && node.characters?.trim()) {
        const t = node.characters.replace(/\s+/g, " ").trim();
        lines.push(`  ${t}`);
        size += t.length;
        if (current) current.text += `${t}\n`;
      }
      node.children?.forEach((c) => walk(c, depth + 1, page));
      if (depth === 0) current = null;
    };
    for (const r of roots) {
      if (r.type === "DOCUMENT") r.children?.forEach((c) => walk(c, 0));
      else walk(r, 0);
    }
    // a link to one frame: that frame is the screen
    if (!frameIds.length && link.nodeId && roots[0]) frameIds.push({ id: link.nodeId, name: roots[0].name ?? "Screen" });
    const name = json.name ?? roots[0]?.name ?? "Figma file";
    const images = viaWorker && canSeeImages() ? await renderScreens(link.id, frameIds.slice(0, MAX_SCREENS)) : [];
    // the header lets a saved copy find its frames again (Recover decisions renders them through the Worker)
    const text = `${figmaHeader(link.id, name)}\n${lines.join("\n")}`.slice(0, MAX_CHARS);
    return { ok: true, kind: "figma", url: link.url, name, text, pages, frames, images, screens, fileKey: link.id };
  } catch {
    return failed(link, "network", "Could not reach Figma from this browser | Try again");
  }
}

/* ---------- saved Figma text ---------- */

export const figmaHeader = (fileKey: string, name: string) => `FIGMA FILE | ${fileKey} | ${name}`;
export const screenLine = (s: { name: string; page?: string; id?: string }) => `SCREEN | ${s.name}${s.page ? ` | page ${s.page}` : ""}${s.id ? ` | id ${s.id}` : ""}`;

/** reads the screens back out of a saved Figma text file */
export function parseFigmaText(text: string): { fileKey?: string; screens: FigmaScreen[] } {
  const fileKey = text.match(/^FIGMA FILE \| ([A-Za-z0-9]+) \|/m)?.[1];
  const screens: FigmaScreen[] = [];
  let current: FigmaScreen | null = null;
  for (const line of text.split("\n")) {
    const m = line.match(/^SCREEN \| (.+?)(?: \| page (.+?))?(?: \| id ([0-9:;-]+))?$/);
    if (m) {
      current = { id: m[3] ?? `${screens.length}`, name: m[1], page: m[2], text: "" };
      screens.push(current);
    } else if (current && line.trim() && !line.startsWith("PAGE |") && !line.startsWith("FIGMA FILE")) {
      current.text += `${line.trim()}\n`;
    }
  }
  return { fileKey, screens };
}

/** renders frames as JPGs through the Worker | id to data URI, a frame that fails is left out */
export async function framePreviews(fileKey: string, screens: { id: string; name: string }[], scale = 0.5) {
  if (!AI_PROXY || getFigmaToken()) return {} as Record<string, string>;
  const list = await renderScreens(fileKey, screens, scale);
  return Object.fromEntries(list.map((x) => [x.id, x.uri]));
}

/** small thumbnails for picking frames (Start from Figma) | through the Worker only, an empty list otherwise */
export async function frameThumbnails(fileKey: string, screens: { id: string; name: string }[]) {
  if (!AI_PROXY || getFigmaToken()) return [];
  return renderScreens(fileKey, screens, 0.25);
}

/** renders screens as small JPGs through the Worker | a screen that fails is skipped, the text is still there */
async function renderScreens(fileKey: string, screens: { id: string; name: string }[], scale = 0.5) {
  if (!screens.length) return [];
  try {
    const ids = screens.map((s) => s.id).join(",");
    const res = await fetch(`${AI_PROXY}/figma/images/${fileKey}?ids=${encodeURIComponent(ids)}&format=jpg&scale=${scale}`);
    if (!res.ok) return [];
    const { images } = (await res.json()) as { images?: Record<string, string | null> };
    const out = await Promise.all(
      screens.map(async (s) => {
        const src = images?.[s.id];
        if (!src) return null;
        const img = await fetch(`${AI_PROXY}/figma-render?url=${encodeURIComponent(src)}`).catch(() => null);
        if (!img?.ok) return null;
        return { id: s.id, name: s.name, uri: await toDataUri(await img.blob()) };
      }),
    );
    return out.filter((x) => x !== null);
  } catch {
    return [];
  }
}

function toDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
