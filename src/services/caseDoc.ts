/*
  caseDoc | the uploaded case study as an editable doc (Review a case study, versions A and B)
  A PDF is read page by page: big text becomes headings, body sized text becomes paragraphs, and what is left on the page
  (screens, photos, diagrams, the small text inside mockups) is cropped into an image under that page's text
  Links and pasted text become a doc without images
  Images live in IndexedDB (fileStore), the doc itself (text and image ids) lives with the review in the store
  The AI edits the doc with find and replace edits, each one checked against a single block so nothing else changes
  Export draws the doc as a clean PDF (jsPDF): title, headings, paragraphs and images, A4 portrait
*/
import { getFileBlob, putBlob } from "./fileStore";
import { newId } from "../store/AppStore";

import type { DocBlock } from "../data/types";
export type { DocBlock };
export type DocEdit = { find: string; replace: string; why?: string };

const bid = () => newId("b");

/* ---------- reading a PDF ---------- */

type Item = { str: string; x: number; y: number; w: number; size: number };
type Line = { text: string; x: number; y: number; right: number; size: number; items: Item[] };

/** page labels like COVER, MAPPING, SYSTEM in a corner | not part of the story */
const isLabel = (t: string) => /^[A-Z][A-Z\s&-]{1,16}$/.test(t.trim()) && t.trim().split(/\s+/).length <= 2;

export async function docFromPdf(file: File, onPage?: (page: number, total: number) => void): Promise<DocBlock[]> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;

  // 1 | every text run with its size, to find the body size across the whole file
  const pages: { items: Item[]; width: number; height: number }[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items: Item[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const size = Math.hypot(it.transform[0], it.transform[1]);
      // pdf y runs up from the bottom, flip it so y is the top of the line
      items.push({ str: it.str, x: it.transform[4], y: vp.height - it.transform[5] - size, w: it.width, size });
    }
    pages.push({ items, width: vp.width, height: vp.height });
  }
  const max = Math.max(1, ...pages.flatMap((p) => p.items.map((i) => i.size)));
  const weight = new Map<number, number>();
  // body text is the size with the most characters, ignoring the small text inside mockups and diagrams
  const floor = Math.max(max * 0.2, (pages[0]?.width ?? 600) * 0.011);
  for (const p of pages) for (const i of p.items) if (i.size >= floor) weight.set(Math.round(i.size), (weight.get(Math.round(i.size)) ?? 0) + i.str.length);
  const body = [...weight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 12;
  const minText = body * 0.86;
  const headingAt = body * 1.25;

  const blocks: DocBlock[] = [];
  for (let p = 0; p < pages.length; p++) {
    onPage?.(p + 1, pages.length);
    const { items, width, height } = pages[p];
    // page labels in the top corner (COVER, RESEARCH) are dropped and painted out, whatever their size
    const labels = items.filter((i) => i.y < height * 0.12 && isLabel(i.str));
    const story = items.filter((i) => i.size >= minText && !labels.includes(i));

    // 2 | runs on the same baseline and close together become one line
    const lines: Line[] = [];
    for (const it of [...story].sort((a, b) => a.y - b.y || a.x - b.x)) {
      const line = lines.find((l) => Math.abs(l.y - it.y) < it.size * 0.45 && Math.abs(l.size - it.size) < 1.5 && it.x - l.right < it.size * 2.2 && it.x >= l.x - 2);
      if (line) {
        line.text += (it.x - line.right > it.size * 0.15 && !line.text.endsWith(" ") && !it.str.startsWith(" ") ? " " : "") + it.str;
        line.right = Math.max(line.right, it.x + it.w);
        line.items.push(it);
      } else lines.push({ text: it.str, x: it.x, y: it.y, right: it.x + it.w, size: it.size, items: [it] });
    }

    // 3 | lines in the same column with small gaps become one paragraph | labels and arrows are dropped
    type Para = { kind: "heading" | "text" | "title"; text: string; x: number; y: number; bottom: number; size: number; items: Item[] };
    const paras: Para[] = [];
    const hidden: Item[] = [...labels];
    for (const l of lines.sort((a, b) => a.y - b.y || a.x - b.x)) {
      const text = l.text.replace(/\s+/g, " ").trim();
      // "Original Affinity Diagram →" is a link in the deck, it does nothing in a doc
      if (!text || /[→↗]$/u.test(text) || /^[→↗•|]+$/u.test(text)) {
        hidden.push(...l.items);
        continue;
      }
      if (isLabel(text) && l.y < height * 0.12) {
        hidden.push(...l.items);
        continue;
      }
      // a big line that reads as a sentence, or the tagline on the cover, is a paragraph | a short big line is a heading
      const kind = l.size >= max * 0.8 && p === 0 ? "title" : l.size >= headingAt && text.length < 80 && !/[.!?]$/.test(text) && p > 0 ? "heading" : "text";
      const prev = [...paras].reverse().find((q) => Math.abs(q.x - l.x) < l.size * 1.5 && Math.abs(q.size - l.size) < 1.5 && l.y - q.bottom < l.size * 1.1 && l.y >= q.y);
      if (prev && prev.kind === kind) {
        prev.text = /-$/.test(prev.text) ? prev.text.slice(0, -1) + text : `${prev.text} ${text}`;
        prev.bottom = l.y + l.size;
        prev.items.push(...l.items);
      } else paras.push({ kind, text, x: l.x, y: l.y, bottom: l.y + l.size, size: l.size, items: l.items });
    }
    // reading order: top to bottom, a column on the left before one on the right when they start together
    paras.sort((a, b) => (Math.abs(a.y - b.y) < a.size * 2 ? a.x - b.x : a.y - b.y));
    // a big number under a short label is a stat ("Number of interviews 5"), keep them together
    for (let i = paras.length - 1; i > 0; i--) {
      const q = paras[i];
      const label = paras[i - 1];
      if (/^[\d.,%:/x+\s-]{1,8}$/.test(q.text) && label.text.length < 60) {
        label.text = `${label.text}: ${q.text}`;
        label.items.push(...q.items);
        paras.splice(i, 1);
      }
    }
    // the same short line twice on one page is a mockup label
    const seen = new Map<string, number>();
    for (const q of paras) seen.set(q.text, (seen.get(q.text) ?? 0) + 1);
    for (const q of paras.filter((q) => !(q.text.split(" ").length <= 4 && (seen.get(q.text) ?? 0) > 1)))
      blocks.push({ id: bid(), kind: q.kind === "title" && blocks.some((b) => b.kind === "title") ? "heading" : q.kind, text: q.text });

    // 4 | the page without the story text, cropped to what is left
    const page = await pdf.getPage(p + 1);
    const crop = await visualOf(page, width, height, [...paras.flatMap((q) => q.items), ...hidden]);
    if (crop) {
      const imageId = newId("img");
      await putBlob(imageId, crop.blob, `page ${p + 1}`);
      blocks.push({ id: bid(), kind: "image", text: `Visual from page ${p + 1}`, imageId, ratio: crop.ratio });
    }
  }
  await task.destroy();
  // the cover name is often drawn as a logo, not text | start with the file name so there is a title to edit
  if (!blocks.some((b) => b.kind === "title")) {
    const name = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
    blocks.unshift({ id: bid(), kind: "title", text: name || "Case study" });
  }
  // a deck often repeats the title on the last page, keep one
  return blocks.filter((b, i) => !(b.kind === "title" && blocks.findIndex((o) => o.kind === "title") !== i));
}

/** renders the page, paints the story text out with the colour around it, and crops to the visuals left | null when little is left */
async function visualOf(page: import("pdfjs-dist").PDFPageProxy, width: number, height: number, covered: Item[]) {
  const scale = Math.min(2, 1400 / width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  await page.render({ canvas, canvasContext: ctx, viewport: page.getViewport({ scale }) }).promise;

  for (const it of covered) {
    const x = Math.max(0, Math.floor((it.x - 2) * scale));
    const y = Math.max(0, Math.floor((it.y - it.size * 0.25) * scale));
    const w = Math.ceil((it.w + 4) * scale);
    const h = Math.ceil(it.size * 1.5 * scale);
    const px = ctx.getImageData(Math.max(0, x - 3), Math.min(canvas.height - 1, y + 1), 1, 1).data;
    ctx.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`;
    ctx.fillRect(x, y, w, h);
  }

  // what counts as ink: far from the page colour, sampled in the corners
  const { data, width: W, height: H } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const corner = (cx: number, cy: number) => {
    const i = (cy * W + cx) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const bgs = [corner(2, 2), corner(W - 3, 2), corner(2, H - 3), corner(W - 3, H - 3)];
  const step = 2;
  const rows = new Array(H).fill(0);
  const cols = new Array(W).fill(0);
  for (let y = 0; y < H; y += step)
    for (let x = 0; x < W; x += step) {
      const i = (y * W + x) * 4;
      if (bgs.every((b) => Math.abs(data[i] - b[0]) + Math.abs(data[i + 1] - b[1]) + Math.abs(data[i + 2] - b[2]) > 24)) {
        rows[y]++;
        cols[x]++;
      }
    }
  // a row or column needs a little ink to count, so a stray mark does not stretch the crop
  const rowMin = (W / step) * 0.01;
  const colMin = (H / step) * 0.01;
  const top = rows.findIndex((v) => v > rowMin);
  const bottom = H - 1 - [...rows].reverse().findIndex((v) => v > rowMin);
  const left = cols.findIndex((v) => v > colMin);
  const right = W - 1 - [...cols].reverse().findIndex((v) => v > colMin);
  if (top < 0 || left < 0 || bottom <= top || right <= left) return null;
  const cw = right - left;
  const ch = bottom - top;
  if (cw * ch < W * H * 0.05 || ch < H * 0.12) return null;

  const pad = Math.round(12 * scale);
  const sx = Math.max(0, left - pad);
  const sy = Math.max(0, top - pad);
  const sw = Math.min(W - sx, cw + pad * 2);
  const sh = Math.min(H - sy, ch + pad * 2);
  const out = document.createElement("canvas");
  const k = Math.min(1, 1200 / sw);
  out.width = Math.round(sw * k);
  out.height = Math.round(sh * k);
  out.getContext("2d")!.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", 0.82));
  return blob ? { blob, ratio: out.height / out.width } : null;
}

/* ---------- text in and out ---------- */

const looksLikeHeading = (l: string) => l.length < 70 && l.split(/\s+/).length <= 9 && !/[.!?,;:]$/.test(l) && !/^[-*•]/.test(l);

/** a link or pasted text as a doc | markdown # headings are honoured, short lines without a full stop read as headings */
export function docFromText(text: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  const lines = text.replace(/\r/g, "").replace(/\[page \d+\]\s*/g, "\n").split("\n");
  for (const raw of lines) {
    const md = raw.match(/^(#{1,6})\s+(.*)$/);
    const line = (md ? md[2] : raw).trim();
    if (!line) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "text") (last as DocBlock & { closed?: boolean }).closed = true;
      continue;
    }
    const image = line.match(/^\[image:?\s*(.*)\]$/i);
    if (image) blocks.push({ id: bid(), kind: "image", text: image[1] || "Image" });
    else if (md || looksLikeHeading(line)) blocks.push({ id: bid(), kind: !blocks.length ? "title" : "heading", text: line });
    else {
      const last = blocks[blocks.length - 1] as (DocBlock & { closed?: boolean }) | undefined;
      if (last?.kind === "text" && !last.closed && !/[.!?:]$/.test(last.text)) last.text = `${last.text} ${line}`;
      else blocks.push({ id: bid(), kind: "text", text: line });
    }
  }
  return blocks.map(({ id, kind, text }) => ({ id, kind, text }));
}

/** what the AI reads | one block per paragraph, headings marked, images named so it knows where visuals sit */
export function docToText(blocks: DocBlock[]) {
  return blocks
    .map((b) => (b.kind === "title" ? `# ${b.text}` : b.kind === "heading" ? `## ${b.text}` : b.kind === "image" ? `[Image: ${b.text}]` : b.text))
    .join("\n\n");
}

const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** the block a short quote comes from, matched loosely (case, punctuation) */
export function blockWith(blocks: DocBlock[], quote: string) {
  const q = squash(quote);
  if (!q) return undefined;
  return blocks.find((b) => b.kind !== "image" && squash(b.text).includes(q));
}

/**
  Applies AI edits to the doc | each find must sit inside one block (markdown marks around it are ignored)
  A replace with blank lines or # lines adds new paragraphs and headings after the block
  Returns the new doc, the ids of blocks that changed and, per edit that landed, the block text before it
*/
export function applyEdits(blocks: DocBlock[], edits: DocEdit[]) {
  let out = blocks.map((b) => ({ ...b }));
  const changed: string[] = [];
  const landed: { edit: DocEdit; ids: string[]; before: DocBlock[] }[] = [];
  for (const e of edits) {
    const find = e.find.replace(/^#+\s*/, "").trim();
    if (!find) continue;
    // the block that is exactly this text first, then a paragraph that holds it, then any heading that holds it
    let at = out.findIndex((b) => b.kind !== "image" && b.text.trim() === find);
    if (at < 0) at = out.findIndex((b) => b.kind === "text" && b.text.includes(find));
    if (at < 0) at = out.findIndex((b) => b.kind !== "image" && b.text.includes(find));
    if (at < 0) at = out.findIndex((b) => b.kind !== "image" && squash(b.text).includes(squash(find)) && squash(find).length > 8);
    if (at < 0) continue;
    const b = out[at];
    const exact = b.text.includes(find);
    const replaced = exact ? b.text.replace(find, e.replace) : squash(b.text) === squash(find) ? e.replace : null;
    if (replaced === null) continue;
    // split the replacement into this block plus any new ones after it
    const parts = replaced
      .split(/\n\s*\n|\n(?=#)/)
      .map((s) => s.trim())
      .filter(Boolean);
    const first = (parts.shift() ?? "").replace(/^#+\s*/, "");
    const before = [{ ...b }];
    const added: DocBlock[] = parts.map((s) => {
      const h = s.match(/^#+\s*(.*)$/);
      return { id: bid(), kind: h ? "heading" : "text", text: (h ? h[1] : s).replace(/\n/g, " ") };
    });
    const now = first ? [{ ...b, text: first.replace(/\n/g, " ") }, ...added] : added;
    out = [...out.slice(0, at), ...now, ...out.slice(at + 1)];
    const ids = now.map((n) => n.id);
    changed.push(...ids);
    landed.push({ edit: e, ids, before });
  }
  return { blocks: out, changed: [...new Set(changed)], landed };
}

/** puts one change back: the blocks it rewrote as they were, the blocks it added removed */
export function undoChange(blocks: DocBlock[], change: { ids: string[]; before: DocBlock[] }) {
  const before = new Map(change.before.map((b) => [b.id, b]));
  return blocks.filter((b) => before.has(b.id) || !change.ids.includes(b.id)).map((b) => (before.has(b.id) ? { ...before.get(b.id)! } : b));
}

/**
  The doc's visuals for the AI to look at, in doc order | at most `max`, spread across the doc when there are more,
  shrunk to 640 wide JPEG so a request stays small
*/
export async function docImages(blocks: DocBlock[], max = 6): Promise<string[]> {
  const all = blocks.filter((b) => b.kind === "image" && b.imageId);
  const pick = all.length <= max ? all : Array.from({ length: max }, (_, i) => all[Math.round((i * (all.length - 1)) / (max - 1))]);
  const out: string[] = [];
  for (const b of pick) {
    const blob = await getFileBlob(b.imageId!).catch(() => null);
    if (!blob) continue;
    try {
      const bmp = await createImageBitmap(blob);
      const k = Math.min(1, 640 / bmp.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * k);
      canvas.height = Math.round(bmp.height * k);
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      out.push(canvas.toDataURL("image/jpeg", 0.7));
    } catch {
      /* an image that will not decode is skipped */
    }
  }
  return out;
}

/* ---------- export ---------- */

export async function imageUrl(imageId: string) {
  const blob = await getFileBlob(imageId).catch(() => null);
  return blob ? URL.createObjectURL(blob) : null;
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** A4 portrait, 56pt margins, Helvetica | title 26, headings 15, body 10.5 on 15.5 leading, images full width */
export async function exportDocPdf(blocks: DocBlock[], fileName: string) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 56;
  const inner = W - M * 2;
  let y = M;
  const room = (h: number) => {
    if (y + h > H - M) {
      pdf.addPage();
      y = M;
    }
  };
  const write = (text: string, size: number, style: "normal" | "bold", color: number, leading: number, after: number) => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(color);
    const lines = pdf.splitTextToSize(text.replace(/[^\x20-\x7E -ÿ–—‘’“”•]/g, (c) => (c === "→" ? "->" : "")), inner) as string[];
    for (const l of lines) {
      room(leading);
      pdf.text(l, M, y + size);
      y += leading;
    }
    y += after;
  };
  for (const b of blocks) {
    if (b.kind === "title") write(b.text, 26, "bold", 20, 32, 14);
    else if (b.kind === "heading") {
      y += 10;
      room(60);
      write(b.text, 15, "bold", 25, 20, 6);
    } else if (b.kind === "text") write(b.text, 10.5, "normal", 50, 15.5, 8);
    else if (b.imageId) {
      const blob = await getFileBlob(b.imageId).catch(() => null);
      if (!blob) continue;
      const h = Math.min(inner * (b.ratio ?? 0.6), H - M * 2);
      const w = h / (b.ratio ?? 0.6);
      room(h + 12);
      pdf.addImage(await toDataUrl(blob), "JPEG", M + (inner - w) / 2, y, w, h, undefined, "FAST");
      y += h + 16;
    }
  }
  pdf.save(`${fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[\\/:*?"<>|]+/g, "-")} revised.pdf`);
}
