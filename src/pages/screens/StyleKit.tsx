import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import { Button, ColorSwatch, FontMenu, SegmentedControl, SelectField } from "../../components/ui";
import { cn } from "../../lib/cn";
import type { StyleKit as Kit } from "../../data/types";
import { useStore } from "../../store/AppStore";
import { deleteFile, stashFile } from "../../services/fileStore";
import { isGap } from "../../services/caseStudy";
import { ACCENTS, CORNERS, DEFAULT_KIT, isHex, kitStyle, loadFont, onColor, radiusFor } from "../../lib/styleKit";
import { useFileUrl } from "./useScreenImages";

/*
  /#/style-kit | App Shell, Style kit highlighted (Style kit 1040:9999, Font menu 1080:10526)
  Left panel: Logo or monogram (upload, kept in this browser), Heading font and Body font (Font Menu shows each font in itself),
  Accent colour swatches + hex field, Corners Sharp | Soft | Round, Save style kit
  Right: LIVE PREVIEW card from the student's own work (name, latest case study title, cover, first line) updating as they change it
  Saved in the store as `styleKit` | Preview and the portfolio site read it through kitStyle (src/lib/styleKit.ts)
*/

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "Y";

export default function StyleKit() {
  const { state, dispatch } = useStore();
  const saved = state.styleKit ?? DEFAULT_KIT;
  const [kit, setKit] = useState<Kit>(saved);
  const [hex, setHex] = useState(saved.accent);
  const [justSaved, setJustSaved] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);
  const logo = useFileUrl(kit.logoFileId);

  useEffect(() => {
    loadFont(kit.headingFont);
    loadFont(kit.bodyFont);
  }, [kit.headingFont, kit.bodyFont]);

  const set = (patch: Partial<Kit>) => {
    setKit((k) => ({ ...k, ...patch }));
    setJustSaved(false);
  };
  const dirty = JSON.stringify({ ...kit, savedAt: undefined }) !== JSON.stringify({ ...saved, savedAt: undefined });

  // the preview shows the student's own latest case study, or plain placeholders until there is one
  const name = state.user?.fullName ?? state.user?.name ?? "Your name";
  const latest = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).find((p) => state.caseStudies[p.id]?.Short || state.caseStudies[p.id]?.Long);
  const cs = latest ? (state.caseStudies[latest.id]?.Short ?? state.caseStudies[latest.id]?.Long) : undefined;
  const coverId = latest ? (latest.coverFileId ?? state.files.find((f) => f.projectId === latest.id && f.mime.startsWith("image/"))?.id) : undefined;
  const cover = useFileUrl(coverId);
  const body = cs ? (cs.subtitle || cs.sections.flatMap((s) => s.sentences).find((x) => !isGap(x.text))?.text) : undefined;
  const r = radiusFor(kit.corners);

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    // a new id per upload, so the preview picks up the new image
    const id = `style-kit-logo-${Date.now()}`;
    await stashFile(id, file);
    set({ logoFileId: id });
  };

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      {/* spacing: 32 padding on every side, 28 between fields, 40 under the heading, 8 from a label to its control */}
      <div className="flex w-[360px] shrink-0 flex-col gap-7 overflow-y-auto rounded-r-panel bg-grey-950 p-8">
        <div className="flex flex-col gap-2 pb-3">
          <h1 className="text-h2 text-grey-200">Your style kit</h1>
          <p className="text-body-l text-grey-400">
            Applied to every case study and template
            <br />
            <span className="text-grey-500">Change it any time</span>
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-label-s text-grey-300">Logo or monogram</span>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void onLogo(e.dataTransfer.files[0]);
            }}
            className="flex min-h-[64px] items-center justify-center gap-3 rounded-field border border-dashed border-grey-700 px-4 py-3"
          >
            {kit.logoFileId && logo ? (
              <>
                <img src={logo} alt="Your logo" className="size-10 rounded-control object-contain" />
                <Button
                  variant="text"
                  icon={<X />}
                  onClick={() => {
                    // the saved kit may still use it, so the file is only dropped once nothing points at it
                    if (kit.logoFileId && kit.logoFileId !== state.styleKit?.logoFileId) void deleteFile(kit.logoFileId).catch(() => undefined);
                    set({ logoFileId: undefined });
                  }}
                >
                  Remove
                </Button>
              </>
            ) : (
              <button type="button" onClick={() => logoInput.current?.click()} className="flex flex-col items-center gap-1.5 text-label-s text-grey-200 cursor-pointer hover:text-grey-000">
                <Upload size={14} />
                Drop an image or upload
              </button>
            )}
            <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden onChange={(e) => void onLogo(e.target.files?.[0])} />
          </div>
        </div>

        {(["headingFont", "bodyFont"] as const).map((key) => (
          <div key={key} className="flex flex-col gap-2">
            <span className="text-label-s text-grey-300">{key === "headingFont" ? "Heading font" : "Body font"}</span>
            <SelectField
              label={key === "headingFont" ? "Heading font" : "Body font"}
              options={[]}
              value={kit[key]}
              onChange={() => undefined}
              className="w-full"
              renderMenu={(close) => (
                <FontMenu
                  value={kit[key]}
                  className="w-full"
                  onChange={(v) => {
                    set({ [key]: v });
                    close();
                  }}
                />
              )}
            />
          </div>
        ))}

        <div className="flex flex-col gap-2">
          <span className="text-label-s text-grey-300">Accent colour</span>
          <div role="radiogroup" aria-label="Accent colour" className="flex items-center gap-2.5">
            {ACCENTS.map((c) => (
              <ColorSwatch
                key={c}
                color={c}
                selected={kit.accent.toLowerCase() === c.toLowerCase()}
                onSelect={() => {
                  set({ accent: c });
                  setHex(c);
                }}
              />
            ))}
            <input
              aria-label="Accent hex"
              value={hex}
              onChange={(e) => {
                const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                setHex(v.slice(0, 7));
                if (isHex(v)) set({ accent: v.toUpperCase() });
              }}
              className={cn(
                "ml-auto h-9 w-[84px] min-w-0 rounded-control border bg-grey-950 px-2.5 text-label-m uppercase text-grey-000 outline-none",
                isHex(hex) ? "border-grey-700 focus:border-grey-600" : "border-red-400",
              )}
            />
          </div>
          {!isHex(hex) && <span className="text-label-xs text-red-300">Use a 6 digit hex, for example #C9A46A</span>}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-label-s text-grey-300">Corners</span>
          <SegmentedControl options={CORNERS} value={kit.corners} onChange={(v) => set({ corners: v })} label="Corners" className="self-start" />
        </div>

        <Button
          variant="primary"
          className="mt-auto w-full shrink-0"
          disabled={!dirty && !!state.styleKit}
          onClick={() => {
            dispatch({ type: "styleKit/set", kit: { ...kit, savedAt: new Date().toISOString() } });
            setJustSaved(true);
          }}
        >
          {justSaved || (!dirty && state.styleKit) ? "Style kit saved" : "Save style kit"}
        </Button>
      </div>

      {/* preview: 8 between the overline and its line, 32 to the card | card: 32 padding, 24 between blocks, 8 title to body */}
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center overflow-y-auto p-10">
        <div className="flex flex-col items-center gap-2 pb-8 text-center">
          <span className="text-overline-s uppercase text-grey-000/55">Live preview</span>
          <span className="text-label-s text-grey-400">Preview updates as you change fonts and colours</span>
        </div>
        <article style={{ ...kitStyle(kit), borderRadius: r.card }} className="flex w-[520px] max-w-full flex-col bg-grey-000 p-8 text-grey-900">
          <div className="mb-6 flex items-center gap-2.5">
            {kit.logoFileId && logo ? (
              <img src={logo} alt="" className="size-8 object-contain" style={{ borderRadius: Math.min(r.button, 8) }} />
            ) : (
              <span className="flex size-8 items-center justify-center text-label-xxs" style={{ background: kit.accent, color: onColor(kit.accent), borderRadius: Math.min(r.button, 8) }}>
                {initials(name)}
              </span>
            )}
            <span className="text-label-m text-grey-900">{name}</span>
          </div>
          <div className="relative mb-6 flex h-[220px] items-center justify-center overflow-hidden bg-grey-100" style={{ borderRadius: r.image }}>
            {cover ? <img src={cover} alt="" className="absolute inset-0 size-full object-cover object-top" /> : <ImageIcon size={22} className="text-grey-500" />}
          </div>
          <h2 className="mb-2 text-h4 text-grey-900" style={{ fontFamily: `"${kit.headingFont}", var(--family-sans)` }}>
            {cs?.title ?? "Your case study title"}
          </h2>
          <p className="mb-6 text-body-m text-grey-600">{body ?? "The first line of your case study shows here once you write one"}</p>
          <span className="self-start px-4 py-2.5 text-label-m font-semibold" style={{ background: kit.accent, color: onColor(kit.accent), borderRadius: r.button }}>
            Read case study
          </span>
        </article>
      </div>
    </div>
  );
}
