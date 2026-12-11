/*
  fileStore | the user's uploaded files and the text pulled out of them, kept in this browser (IndexedDB)
  localStorage holds only ~5 MB, so the store keeps file metadata and this keeps the files themselves
  The extracted text is what aiService reads as context, so answers come from the user's own research

  Text extraction
  - .txt .md .csv .tsv .json and other text/* files: read as is
  - .pdf: pdfjs-dist, page by page (loaded only when a PDF is uploaded)
  - .docx: mammoth raw text (loaded only when a Word file is uploaded)
  - images and other binaries: kept, marked "unsupported" for text (a vision model can read them later)
*/

const DB_NAME = "casespace-files";
const DB_VERSION = 1;
const STORE = "files";
/** per file, enough for a long report while keeping prompts and storage reasonable */
export const MAX_TEXT_CHARS = 200_000;

type StoredFile = { id: string; blob: Blob; name: string; text: string | null; pages?: number };

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const req = fn(d.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

/* ---------- extraction ---------- */

const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|rtf|html?)$/i;

export type ExtractResult = { status: "ready" | "unsupported" | "failed"; text: string | null; pages?: number };

export async function extractText(file: File): Promise<ExtractResult> {
  const name = file.name.toLowerCase();
  try {
    if (file.type.startsWith("text/") || TEXT_EXT.test(name) || file.type === "application/json") {
      return { status: "ready", text: clip(await file.text()) };
    }
    if (file.type === "application/pdf" || name.endsWith(".pdf")) {
      const { text, pages } = await pdfText(file);
      return { status: "ready", text: clip(text), pages };
    }
    if (name.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const mammoth = await import("mammoth");
      const out = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return { status: "ready", text: clip(out.value) };
    }
    return { status: "unsupported", text: null };
  } catch (err) {
    if (import.meta.env.DEV) console.warn("[fileStore] could not read", file.name, err);
    return { status: "failed", text: null };
  }
}

async function pdfText(file: File) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const parts: string[] = [];
  let total = 0;
  for (let i = 1; i <= doc.numPages && total < MAX_TEXT_CHARS; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line = content.items.map((it) => ("str" in it ? it.str : "")).join(" ");
    parts.push(`[page ${i}] ${line}`);
    total += line.length;
  }
  const pages = doc.numPages;
  await task.destroy();
  return { text: parts.join("\n"), pages };
}

const clip = (t: string) => (t.length > MAX_TEXT_CHARS ? t.slice(0, MAX_TEXT_CHARS) : t).replace(/\u0000/g, "");

/* ---------- public API ---------- */

/** Saves the file and its text | returns the text status for the store's ProjectFile */
export async function saveFile(id: string, file: File): Promise<ExtractResult> {
  const result = await extractText(file);
  await tx("readwrite", (s) => s.put({ id, blob: file, name: file.name, text: result.text, pages: result.pages } satisfies StoredFile));
  return result;
}

/** Keeps the file without reading its text yet, for uploads made before sign in (Welcome prompt) */
export async function stashFile(id: string, file: File): Promise<void> {
  await tx("readwrite", (s) => s.put({ id, blob: file, name: file.name, text: null } satisfies StoredFile));
}

export async function getFileText(id: string): Promise<string | null> {
  const row = await tx<StoredFile | undefined>("readonly", (s) => s.get(id));
  return row?.text ?? null;
}

export async function getFileBlob(id: string): Promise<Blob | null> {
  const row = await tx<StoredFile | undefined>("readonly", (s) => s.get(id));
  return row?.blob ?? null;
}

export function deleteFile(id: string) {
  return tx("readwrite", (s) => s.delete(id));
}

export function clearFiles() {
  return tx("readwrite", (s) => s.clear());
}

/** "Upload | 9 pages" style line for File Cards | Guidelines: join metadata with " | " */
export function fileMeta(source: string, file: File, pages?: number) {
  const size = file.size >= 1_000_000 ? `${(file.size / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1000))} KB`;
  return [source, pages ? `${pages} ${pages === 1 ? "page" : "pages"}` : size].join(" | ");
}

/** Keeps a blob the app made (a cropped page image in a review doc) | read it back with getFileBlob */
export async function putBlob(id: string, blob: Blob, name: string): Promise<void> {
  await tx("readwrite", (s) => s.put({ id, blob, name, text: null } satisfies StoredFile));
}
