import { deleteFile, getFileBlob, stashFile } from "./fileStore";

/*
  What someone types and attaches on Welcome before they have an account
  The text and the file list live in this browser tab (sessionStorage), the files themselves in IndexedDB
  (fileStore), so nothing is lost on the way through Login and Onboarding
  The first composer after sign in takes it once (takePendingPrompt) | it is the user's own content, never sample text
*/
const KEY = "casespace:pending-prompt";

type Saved = { text: string; files: { id: string; name: string; type: string; size: number }[] };
export type PendingPrompt = { text: string; files: File[] };

export async function savePendingPrompt(text: string, files: File[] = []) {
  const saved: Saved = { text: text.trim(), files: [] };
  for (const file of files) {
    const id = `pending_${crypto.randomUUID().slice(0, 8)}`;
    try {
      await stashFile(id, file);
      saved.files.push({ id, name: file.name, type: file.type, size: file.size });
    } catch {
      // IndexedDB blocked (private mode): the text still carries over
    }
  }
  if (!saved.text && saved.files.length === 0) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // storage blocked: nothing to carry over
  }
}

/** returns the saved prompt and files once, then clears them */
export async function takePendingPrompt(): Promise<PendingPrompt | null> {
  let saved: Saved | null = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    saved = raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
  if (!saved) return null;
  const files: File[] = [];
  for (const f of saved.files ?? []) {
    const blob = await getFileBlob(f.id).catch(() => null);
    if (blob) files.push(new File([blob], f.name, { type: f.type }));
    await deleteFile(f.id).catch(() => undefined);
  }
  return { text: saved.text ?? "", files };
}
