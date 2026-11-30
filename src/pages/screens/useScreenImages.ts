import { useEffect, useState } from "react";
import type { ProjectFile } from "../../data/types";
import { getFileBlob, getFileText } from "../../services/fileStore";
import { framePreviews, parseFigmaText } from "../../services/linkReader";

/*
  The project's screens with their images, for the case study editor and Preview
  Uploaded images first (object URLs), then Figma frames rendered through the Worker (data URIs)
  names: known as soon as the files are read, so the writer can pick visuals before the images arrive
*/

export type ScreenImage = { name: string; src?: string };

const MAX_FRAMES = 12;

export function useScreenImages(files: ProjectFile[]) {
  const [screens, setScreens] = useState<ScreenImage[]>([]);
  const [ready, setReady] = useState(false);
  const sig = files.map((f) => `${f.id}:${f.text}`).join(",");

  useEffect(() => {
    let live = true;
    const made: string[] = [];
    setReady(false);
    void (async () => {
      const uploads = files.filter((f) => f.mime.startsWith("image/"));
      const figma: { name: string; fileKey: string; frameId: string }[] = [];
      for (const f of files.filter((x) => x.source === "figma")) {
        const text = await getFileText(f.id).catch(() => null);
        if (!text) continue;
        const parsed = parseFigmaText(text);
        for (const s of parsed.screens) if (parsed.fileKey && /:/.test(s.id)) figma.push({ name: s.name, fileKey: parsed.fileKey, frameId: s.id });
      }
      const list: ScreenImage[] = [...uploads.map((f) => ({ name: f.name.replace(/\.[a-z0-9]+$/i, "") })), ...figma.slice(0, MAX_FRAMES).map((s) => ({ name: s.name }))];
      if (!live) return;
      setScreens(list);
      setReady(true);

      for (const f of uploads) {
        const blob = await getFileBlob(f.id).catch(() => null);
        if (!blob || !live) continue;
        const url = URL.createObjectURL(blob);
        made.push(url);
        const name = f.name.replace(/\.[a-z0-9]+$/i, "");
        setScreens((all) => all.map((s) => (s.name === name ? { ...s, src: url } : s)));
      }
      const byFile = new Map<string, typeof figma>();
      for (const s of figma.slice(0, MAX_FRAMES)) byFile.set(s.fileKey, [...(byFile.get(s.fileKey) ?? []), s]);
      for (const [fileKey, frames] of byFile) {
        const uris = await framePreviews(fileKey, frames.map((s) => ({ id: s.frameId, name: s.name })), 0.5).catch(() => ({}) as Record<string, string>);
        if (!live) return;
        setScreens((all) => all.map((s) => {
          const frame = frames.find((x) => x.name === s.name);
          return frame && uris[frame.frameId] ? { ...s, src: uris[frame.frameId] } : s;
        }));
      }
    })();
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
    // files change shape only when sig does
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return { screens, ready };
}

/** object URL for one saved file (the project's cover), revoked when the screen goes away */
export function useFileUrl(id: string | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let made: string | undefined;
    let live = true;
    getFileBlob(id)
      .then((blob) => {
        if (!live || !blob) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(undefined);
    };
  }, [id]);
  return url;
}
