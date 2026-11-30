import { extractText } from "./fileStore";

/*
  linkReader | reads the Figma files and Google Drive files a student pastes into the AI conversation
  so the AI answers from what is really in them, never from the link text alone

  Figma: REST API with the student's own personal access token (Figma settings | Security | Personal access tokens,
  scope file_content:read) | kept in this browser's localStorage, sent only to api.figma.com
  Pulls the file name, pages, frames (screens) and every text layer
  Google Drive: an access token from "Connect Google Drive" (services/firebase.ts connectGoogleDrive), this tab only
  Docs export as text, Sheets as CSV, Slides as text, PDFs and Word files are downloaded and read like uploads
*/

export type LinkKind = "figma" | "drive";
export type FoundLink = { kind: LinkKind; url: string; id: string; nodeId?: string };

export type LinkRead =
  | { ok: true; kind: LinkKind; url: string; name: string; text: string; pages?: number; frames?: string[] }
  | { ok: false; kind: LinkKind; url: string; error: LinkError; message: string };

export type LinkError = "needs-figma-token" | "needs-drive" | "no-access" | "not-found" | "unreadable" | "network";

const FIGMA_KEY = "casespace:figma";
const DRIVE_KEY = "casespace:drive";
const MAX_CHARS = 60_000;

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

type DriveSession = { token: string; email: string | null; expires: number };

export function getDriveSession(): DriveSession | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(DRIVE_KEY) ?? "null") as DriveSession | null;
    return s && s.expires > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export async function connectDrive(): Promise<DriveSession> {
  const { connectGoogleDrive } = await import("./firebase");
  const { token, email } = await connectGoogleDrive();
  // Google access tokens last an hour, renew a few minutes early
  const session = { token, email, expires: Date.now() + 55 * 60_000 };
  try {
    sessionStorage.setItem(DRIVE_KEY, JSON.stringify(session));
  } catch {
    // kept in memory by the caller
  }
  return session;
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

/* ---------- reading ---------- */

const failed = (link: FoundLink, error: LinkError, message: string): LinkRead => ({ ok: false, kind: link.kind, url: link.url, error, message });

export function readLink(link: FoundLink, driveToken?: string): Promise<LinkRead> {
  return link.kind === "figma" ? readFigma(link) : readDrive(link, driveToken ?? getDriveSession()?.token);
}

type FigmaNode = { name?: string; type?: string; characters?: string; children?: FigmaNode[] };

async function readFigma(link: FoundLink): Promise<LinkRead> {
  const token = getFigmaToken();
  if (!token) return failed(link, "needs-figma-token", "Add your Figma token so Casespace can read this file");
  const headers = { "X-Figma-Token": token };
  try {
    const url = link.nodeId
      ? `https://api.figma.com/v1/files/${link.id}/nodes?ids=${encodeURIComponent(link.nodeId)}`
      : `https://api.figma.com/v1/files/${link.id}`;
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 401) return failed(link, "no-access", "Figma did not accept the token for this file | Check the token or ask for access");
    if (res.status === 404) return failed(link, "not-found", "Figma could not find this file");
    if (!res.ok) return failed(link, "unreadable", "Figma did not send this file back | Try again");
    const json = (await res.json()) as { name?: string; document?: FigmaNode; nodes?: Record<string, { document?: FigmaNode }> };

    const roots: FigmaNode[] = json.document ? [json.document] : Object.values(json.nodes ?? {}).map((n) => n.document).filter((d) => d !== undefined);
    const lines: string[] = [];
    const frames: string[] = [];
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
        lines.push(`SCREEN | ${node.name}${page ? ` | page ${page}` : ""}`);
      }
      if (node.type === "TEXT" && node.characters?.trim()) {
        const t = node.characters.replace(/\s+/g, " ").trim();
        lines.push(`  ${t}`);
        size += t.length;
      }
      node.children?.forEach((c) => walk(c, depth + 1, page));
    };
    for (const r of roots) {
      if (r.type === "DOCUMENT") r.children?.forEach((c) => walk(c, 0));
      else walk(r, 0);
    }
    const name = json.name ?? roots[0]?.name ?? "Figma file";
    return { ok: true, kind: "figma", url: link.url, name, text: lines.join("\n").slice(0, MAX_CHARS), pages, frames };
  } catch {
    return failed(link, "network", "Could not reach Figma from this browser | Try again");
  }
}

const EXPORTS: Record<string, string> = {
  "application/vnd.google-apps.document": "text/plain",
  "application/vnd.google-apps.presentation": "text/plain",
  "application/vnd.google-apps.spreadsheet": "text/csv",
};

async function readDrive(link: FoundLink, token?: string): Promise<LinkRead> {
  if (!token) return failed(link, "needs-drive", "Connect Google Drive so Casespace can read this file");
  const headers = { Authorization: `Bearer ${token}` };
  const api = `https://www.googleapis.com/drive/v3/files/${link.id}`;
  try {
    const meta = await fetch(`${api}?fields=name,mimeType&supportsAllDrives=true`, { headers });
    if (meta.status === 401) return failed(link, "needs-drive", "Your Google Drive connection ran out | Connect it again");
    if (meta.status === 403) return failed(link, "no-access", "This Google account cannot open the file | Ask for access or connect another account");
    if (meta.status === 404) return failed(link, "not-found", "Google Drive could not find this file for this account");
    if (!meta.ok) return failed(link, "unreadable", "Google Drive did not send this file back | Try again");
    const { name, mimeType } = (await meta.json()) as { name: string; mimeType: string };

    const exportAs = EXPORTS[mimeType];
    if (exportAs) {
      const res = await fetch(`${api}/export?mimeType=${encodeURIComponent(exportAs)}`, { headers });
      if (!res.ok) return failed(link, "unreadable", `Could not export ${name} as text`);
      return { ok: true, kind: "drive", url: link.url, name, text: (await res.text()).slice(0, MAX_CHARS) };
    }
    if (mimeType.startsWith("application/vnd.google-apps")) return failed(link, "unreadable", `${name} is a kind of Google file Casespace cannot read yet`);

    const res = await fetch(`${api}?alt=media&supportsAllDrives=true`, { headers });
    if (!res.ok) return failed(link, "unreadable", `Could not download ${name}`);
    const file = new File([await res.blob()], name, { type: mimeType });
    const out = await extractText(file);
    if (out.status !== "ready" || !out.text) return failed(link, "unreadable", `${name} has no text Casespace can read | Upload a PDF, Word or text file`);
    return { ok: true, kind: "drive", url: link.url, name, text: out.text.slice(0, MAX_CHARS), pages: out.pages };
  } catch {
    return failed(link, "network", "Could not reach Google Drive | Try again");
  }
}
