import type { ExportSize, MockupStyle, VisualCaption } from "../data/types";
import { streamMessages, systemPrompt, type AiResult } from "./aiService";
import { quoteIsReal } from "./conversation";

/*
  Visuals (1364:31877, ready 1364:32574, captions 1364:32086)
  Captions: the live AI writes one caption per screen from the screen image and the student's files and decisions
            the source line shows only when its quote is in the files word for word
  Mockups:  drawn on a canvas in the browser, the real screen inside a laptop and or phone frame on a dark background
            1600 px wide (Web), 3200 px (Web 2x), or one A4 page per mockup in a PDF built here with no library
*/

/* ---------- captions ---------- */

const CAPTION_RULES = `Write one caption for this screen of the student's project
Under 18 words: what the user can do on the screen and why it matters to them | plain words, no period at the end
Only what the screen and the context show | never invent numbers, quotes or results
Reply with one JSON object and nothing else, no code fence:
{"caption":"...","source":"the file name and page it comes from, for example Interview notes.pdf p4, or Decision log #3","quote":"words copied exactly from that file or decision that back the caption"}
source and quote are null when nothing in the context backs the caption`;

function json(raw: string): Record<string, unknown> | null {
  const a = raw.indexOf("{");
  const b = raw.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(raw.slice(a, b + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^[“"']+|[”"']+$/g, "")
        .replace(/\s*(\.\.\.|…|\.)$/u, "")
        .slice(0, max)
    : "";

/** Write caption, Shorten and Rewrite | instruction is empty for a new caption */
export async function captionScreen(
  input: { screen: string; image?: string; current?: VisualCaption; instruction?: string },
  context: string,
  signal?: AbortSignal,
): Promise<AiResult<VisualCaption>> {
  const image = input.image?.startsWith("data:") ? input.image : undefined;
  const user = [
    `SCREEN | ${input.screen}`,
    image ? "The screen image is attached" : "No image, go by the screen name and the context",
    input.current ? `NOW | ${input.current.text}` : "",
    input.instruction ? `DO THIS | ${input.instruction}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const r = await streamMessages(
    [
      { role: "system", content: systemPrompt(context, CAPTION_RULES) },
      { role: "user", content: user, images: image ? [image] : undefined },
    ],
    () => undefined,
    { maxTokens: 400, signal, temperature: 0.4 },
  );
  if (!r.ok) return r;
  const o = json(r.text);
  const text = o ? str(o.caption, 220) : "";
  if (!text) return { ok: false, error: "bad-response", message: "The caption came back in a shape we could not read | Try again" };
  const quote = o ? str(o.quote, 300) : "";
  const label = o ? str(o.source, 100) : "";
  const decision = /decision log #?\d+/i.test(label) && /DECISIONS/.test(context);
  // a source stands only when its quote is really in the files, or it names a decision in the log
  const backed = label && (decision || (quote && quoteIsReal(quote, context)));
  return { ok: true, text, data: { text, source: backed ? label : input.current?.source } };
}

export const CAPTION_INSTRUCTIONS = {
  Shorten: "Make it shorter, under 10 words, keep what matters most",
  Rewrite: "Write it a different way that a hiring manager reads faster | keep it true",
} as const;

/* ---------- mockups ---------- */

const C = { bg: "#0F0F11", body: "#1A1A1D", edge: "#2B2B30", screen: "#09090B" };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** the screen fills the slot, cropped from the top so headers stay in view */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = C.screen;
  ctx.fillRect(x, y, w, h);
  ctx.drawImage(img, sx, 0, sw, sh, x, y, w, h);
  ctx.restore();
}

function device(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, line: number) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = C.body;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = C.edge;
  ctx.stroke();
}

function laptop(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, u: number) {
  const h = w * 0.64;
  const bezel = 14 * u;
  device(ctx, x, y, w, h, 18 * u, 2 * u);
  drawCover(ctx, img, x + bezel, y + bezel, w - bezel * 2, h - bezel * 2, 6 * u);
  // the base
  roundRect(ctx, x - w * 0.05, y + h, w * 1.1, 16 * u, 8 * u);
  ctx.fillStyle = C.edge;
  ctx.fill();
}

function phone(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, u: number) {
  const h = w * 2.05;
  const bezel = 9 * u;
  device(ctx, x, y, w, h, 34 * u, 2 * u);
  drawCover(ctx, img, x + bezel, y + bezel, w - bezel * 2, h - bezel * 2, 26 * u);
}

/** one mockup as a canvas | width 1600 or 3200, 16:10 */
export async function renderMockup(src: string, style: MockupStyle, width = 1600): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const W = width;
  const H = Math.round(width * 0.625);
  const u = W / 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  if (style === "Laptop only") {
    const w = W * 0.66;
    laptop(ctx, img, (W - w) / 2, (H - w * 0.64 - 16 * u) / 2, w, u);
  } else if (style === "Phone only") {
    const w = H * 0.78 / 2.05;
    phone(ctx, img, (W - w) / 2, H * 0.11, w, u);
  } else {
    const lw = W * 0.56;
    const lx = W * 0.16;
    const ly = H * 0.17;
    laptop(ctx, img, lx, ly, lw, u);
    const pw = W * 0.15;
    phone(ctx, img, lx + lw - pw * 0.35, ly + lw * 0.64 + 16 * u - pw * 2.05 + H * 0.06, pw, u);
  }
  return canvas;
}

/* ---------- export ---------- */

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), type, quality));

const fileName = (s: string) => s.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "mockup";

/** A4 landscape pages, one JPEG mockup centred on each | a minimal PDF written by hand */
async function pdf(canvases: HTMLCanvasElement[]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (chunk: Uint8Array | string) => {
    const bytes = typeof chunk === "string" ? enc.encode(chunk) : chunk;
    parts.push(bytes);
    size += bytes.length;
  };
  const obj = (n: number, body: (Uint8Array | string)[]) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };
  const PW = 842;
  const PH = 595;
  const M = 36;
  push("%PDF-1.4\n");
  const pageIds = canvases.map((_, i) => 3 + i * 3);
  obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  obj(2, [`<< /Type /Pages /Kids [${pageIds.map((p) => `${p} 0 R`).join(" ")}] /Count ${canvases.length} >>`]);
  for (let i = 0; i < canvases.length; i++) {
    const c = canvases[i];
    const jpeg = new Uint8Array(await (await toBlob(c, "image/jpeg", 0.9)).arrayBuffer());
    const [page, content, image] = [3 + i * 3, 4 + i * 3, 5 + i * 3];
    const scale = Math.min((PW - M * 2) / c.width, (PH - M * 2) / c.height);
    const w = c.width * scale;
    const h = c.height * scale;
    const draw = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((PW - w) / 2).toFixed(2)} ${((PH - h) / 2).toFixed(2)} cm /Im${i} Do Q`;
    obj(page, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${image} 0 R >> >> /Contents ${content} 0 R >>`]);
    obj(content, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
    obj(image, [`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream"]);
  }
  const count = 3 + canvases.length * 3;
  const xref = size;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

/** Export: PNGs at 1600 or 3200 wide, or one PDF with an A4 page per mockup */
export async function exportMockups(items: { name: string; src: string }[], style: MockupStyle, size: ExportSize, project: string) {
  if (size === "PDF | A4") {
    const canvases = await Promise.all(items.map((x) => renderMockup(x.src, style, 1600)));
    download(await pdf(canvases), `${fileName(project)}-mockups.pdf`);
    return;
  }
  const width = size === "Web | 2x" ? 3200 : 1600;
  for (const x of items) {
    const canvas = await renderMockup(x.src, style, width);
    download(await toBlob(canvas, "image/png"), `${fileName(x.name)}${width === 3200 ? "@2x" : ""}.png`);
    // browsers drop downloads fired in the same tick
    await new Promise((r) => window.setTimeout(r, 250));
  }
}
