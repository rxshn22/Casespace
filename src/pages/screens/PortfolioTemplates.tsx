import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Palette } from "lucide-react";
import { cn } from "../../lib/cn";
import { DEFAULT_KIT, kitStyle } from "../../lib/styleKit";
import type { StyleKit } from "../../data/types";
import { Cover, SAMPLES } from "./communityParts";
import { Button } from "../../components/ui";
import { projectPath } from "../../app/paths";
import { useStore } from "../../store/AppStore";
import { TEMPLATES, useSite } from "./siteParts";

/*
  /#/portfolio | App Shell (Portfolio – Choose template 1451:21383)
  "← Publish" back to the project the student came from (or their latest project) | three template cards with a live mini site in the
  student's style kit, picking one marks it with a blue check and saves it | Uses your style kit row with Edit style kit | Publish site opens /portfolio/site
*/
/*
  SitePreview (asked for, so the cards look real): a mini portfolio site in the student's style kit (heading and body
  fonts, accent, corners), with their name and project titles (sample titles fill the gaps) and flat SVG covers
  Catalogue: name, intro and a 3 card grid | Story: one featured project, words left and cover right | Index: a list
*/
function SitePreview({ layout, kit, name, titles }: { layout: "grid" | "stack" | "list"; kit: StyleKit | null; name: string; titles: string[] }) {
  const k = kit ?? DEFAULT_KIT;
  const covers = Object.values(SAMPLES);
  const h = { fontFamily: "var(--kit-heading)" };
  const b = { fontFamily: "var(--kit-body)" };
  return (
    <div style={{ ...kitStyle(kit), ...b }} className="flex h-full flex-col gap-[4cqw] bg-[#F7F7F5] p-[5.5cqw] text-[#16171D]" aria-hidden>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-[1.6cqw]">
          <span className="size-[3.8cqw]" style={{ background: k.accent, borderRadius: "var(--kit-button-radius)" }} />
          <span className="text-[3cqw] font-semibold" style={h}>
            {name}
          </span>
        </span>
        <span className="flex gap-[3.4cqw] text-[2.6cqw] text-[#6B6E78]">
          <span>Work</span>
          <span>About</span>
          <span>Contact</span>
        </span>
      </div>

      {layout === "grid" && (
        <>
          <div className="flex flex-col gap-[1.4cqw]">
            <span className="text-[5.4cqw] font-semibold leading-[1.1] tracking-tight" style={h}>
              Product designer making everyday tools calmer
            </span>
            <span className="text-[2.8cqw] text-[#6B6E78]">Selected work | 2025</span>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-[2.4cqw]">
            {titles.slice(0, 3).map((t, i) => (
              <div key={t} className="flex min-h-0 flex-col gap-[1.4cqw]">
                <Cover sample={covers[i % covers.length]} className="min-h-0 w-full flex-1" />
                <span className="truncate text-[2.6cqw] font-semibold" style={h}>
                  {t}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {layout === "stack" && (
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_1.25fr] items-center gap-[4cqw]">
          <div className="flex flex-col gap-[2cqw]">
            <span className="text-[2.4cqw] font-semibold uppercase tracking-wide" style={{ color: k.accent }}>
              Case study 01
            </span>
            <span className="text-[5cqw] font-semibold leading-[1.1] tracking-tight" style={h}>
              {titles[0]}
            </span>
            <span className="flex flex-col gap-[1.2cqw]">
              {["100%", "92%", "70%"].map((w) => (
                <span key={w} className="h-[1.3cqw] rounded-full bg-[#16171D]/15" style={{ width: w }} />
              ))}
            </span>
            <span className="mt-[1cqw] w-fit px-[2.6cqw] py-[1.4cqw] text-[2.4cqw] font-semibold" style={{ background: k.accent, color: "var(--kit-on-accent)", borderRadius: "var(--kit-button-radius)" }}>
              Read case study
            </span>
          </div>
          <Cover sample={covers[2]} className="h-full max-h-[48cqw] w-full" />
        </div>
      )}

      {layout === "list" && (
        <>
          <span className="text-[5.4cqw] font-semibold leading-[1.1] tracking-tight" style={h}>
            Work
          </span>
          <div className="flex flex-col">
            {titles.slice(0, 3).map((t, i) => (
              <div key={t} className="flex items-center justify-between gap-[3cqw] border-t border-[#16171D]/12 py-[2.2cqw]">
                <span className="flex min-w-0 items-center gap-[2.4cqw]">
                  <span className="text-[2.4cqw] tabular-nums text-[#9A9CA5]">0{i + 1}</span>
                  <span className="truncate text-[3.2cqw] font-semibold" style={h}>
                    {t}
                  </span>
                </span>
                <span className="shrink-0 text-[2.4cqw] text-[#6B6E78]">{["UX research", "Product", "UI", "Branding"][i]}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function PortfolioTemplates() {
  const navigate = useNavigate();
  const { state: nav } = useLocation() as { state: { from?: string } | null };
  const { state } = useStore();
  const { site, set } = useSite();
  const latest = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const from = nav?.from ?? latest?.id;

  const titles = [...state.projects.map((p) => p.title), ...Object.values(SAMPLES).map((x) => x.project)].filter((t, i, all) => all.indexOf(t) === i);
  const name = state.user?.fullName || state.user?.name || "Your name";

  return (
    /*
      spacing (asked for): content up to 1240, 32 between blocks, the heading with Publish site aligned on its line,
      template cards 24 apart with 12 inside and a 16:10 live preview, a quiet style kit row with 20 padding
    */
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8 pb-10">
      <div className="flex items-end justify-between gap-6 animate-rise motion-reduce:animate-none">
        <div className="flex flex-col gap-2">
          {from && (
            <button type="button" onClick={() => navigate(projectPath(from, "publish"))} className="mb-3 inline-flex w-fit items-center gap-1.5 text-label-m text-grey-300 cursor-pointer hover:text-grey-000">
              <ArrowLeft size={14} /> Publish
            </button>
          )}
          <h1 className="text-h2 text-grey-200">Choose a website template</h1>
          <p className="text-body-l text-grey-400">Every template uses your style kit, no code needed</p>
        </div>
        <Button variant="primary" onClick={() => navigate("/portfolio/site")} className="group shrink-0 active:scale-[0.97]">
          Publish site
          <ArrowRight size={16} aria-hidden className="transition-transform duration-state group-hover:translate-x-0.5" />
        </Button>
      </div>

      <div role="radiogroup" aria-label="Website template" className="grid grid-cols-3 gap-6 animate-rise motion-reduce:animate-none" style={{ animationDelay: "70ms" }}>
        {TEMPLATES.map((t) => {
          const on = site.template === t.name;
          return (
            <button
              key={t.name}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => set({ template: t.name })}
              className={cn(
                "group flex flex-col gap-4 rounded-tile border bg-grey-950 p-3 pb-5 text-left cursor-pointer transition-[border-color,box-shadow,transform] duration-state ease-out hover:-translate-y-0.5",
                on ? "border-primary-400 shadow-[0_0_0_3px_var(--primary-tint-16)]" : "border-grey-800 hover:border-grey-600",
              )}
            >
              <div className="@container aspect-[16/10] w-full overflow-hidden rounded-field">
                <SitePreview layout={t.layout ?? "grid"} kit={state.styleKit ?? null} name={name} titles={titles} />
              </div>
              <span className="flex flex-col gap-1.5 px-2">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-h5 text-grey-000">{t.name}</span>
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      on ? "border-primary-400 bg-primary-400" : "border-grey-600 group-hover:border-grey-400",
                    )}
                  >
                    {on && <Check size={12} strokeWidth={3} className="text-white" />}
                  </span>
                </span>
                <span className="text-label-m text-grey-400">{t.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-tile border border-grey-800 bg-grey-950 px-5 py-4 animate-rise motion-reduce:animate-none" style={{ animationDelay: "140ms" }}>
        <span className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-control bg-grey-800 text-grey-200">
            <Palette size={18} strokeWidth={1.75} />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-label-l text-grey-100">Uses your style kit</span>
            <span className="text-label-s text-grey-400">Fonts, colours and corners come from your kit, the previews update with it</span>
          </span>
        </span>
        <Button variant="neutral" onClick={() => navigate("/style-kit")}>
          Edit style kit
        </Button>
      </div>
    </div>
  );
}
