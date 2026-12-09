import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, LayoutTemplate, Search, Sparkles, Users } from "lucide-react";
import { Button, OptionChip, TabItem, Tag } from "../../components/ui";
import { CATEGORIES, COMMUNITY, featuredThisWeek, type CommunityCategory, type CommunityItem } from "../../data/community";
import { useStore } from "../../store/AppStore";
import { TemplatePreview, UseTemplateModal } from "./communityParts";

/*
  /#/community | App Shell, Community highlighted (Community 1204:12827)
  Header with Start with a template (jumps to the grid) and Create a custom portfolio (Home composer) | Featured this week
  (changes weekly) with Use template and View | tabs Templates | Layouts | Case studies | Saved with real counts
  Category chips filter the cards, the search box in the header finds by name, description and best for
  Cards open /community/:id | Templates and layouts are made by the Casespace team (src/data/community.ts)
  Case studies by other designers need a shared space (a backend), so that tab says so instead of showing made up work
*/

const TABS = ["Templates", "Layouts", "Case studies", "Saved"] as const;
type TabName = (typeof TABS)[number];

export function TemplateCard({ item, onOpen }: { item: CommunityItem; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group flex flex-col gap-3 text-left cursor-pointer">
      <TemplatePreview item={item} className="aspect-[4/3] w-full border border-grey-800 transition-[border-color,transform] duration-state ease-out group-hover:-translate-y-1 group-hover:border-grey-600" />
      <span className="pt-1 text-label-l text-grey-000">{item.name}</span>
      <span className="-mt-1.5 flex items-center gap-2 text-label-s text-grey-400">
        <span className="flex size-5 items-center justify-center rounded-full bg-grey-800 text-label-xxs text-grey-200">C</span>
        Casespace | {item.categories.join(", ")}
      </span>
    </button>
  );
}

export default function Community() {
  const navigate = useNavigate();
  const { state } = useStore();
  const [tab, setTab] = useState<TabName>("Templates");
  const [category, setCategory] = useState<CommunityCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [using, setUsing] = useState<CommunityItem | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const featured = featuredThisWeek();

  const byTab: Record<TabName, CommunityItem[]> = {
    Templates: COMMUNITY.filter((t) => t.kind === "Template"),
    Layouts: COMMUNITY.filter((t) => t.kind === "Layout"),
    "Case studies": [],
    Saved: COMMUNITY.filter((t) => state.savedTemplates.includes(t.id)),
  };
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return byTab[tab].filter(
      (t) =>
        (category === "All" || t.categories.includes(category)) &&
        (!q || [t.name, t.description, ...t.bestFor, ...t.categories, ...t.sections.map((s) => s.name)].some((x) => x.toLowerCase().includes(q))),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, category, query, state.savedTemplates]);

  return (
    /*
      new layout (asked for a different one): header row with title on the left and the search on the right (no floating
      box) | a bento: the featured template large on the left (preview on top, text and buttons under), the two ways to
      start stacked on the right | tabs on the left and category chips on the right in one bar | a 3 column grid
    */
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-6 animate-rise motion-reduce:animate-none">
        <div className="flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-field border border-grey-800 bg-grey-950 text-grey-200">
            <Users size={22} strokeWidth={1.5} />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-h2 text-grey-000">Community</h1>
            <p className="text-body-l text-grey-400">Templates, layouts and case study structures for designers on Casespace</p>
          </div>
        </div>
        <form onSubmit={(e) => e.preventDefault()} className="flex w-[380px] items-center gap-3 rounded-field border border-grey-700 bg-grey-950 px-4 py-3 transition-colors duration-hover focus-within:border-grey-500">
          <Search size={16} aria-hidden className="shrink-0 text-grey-400" />
          <input
            aria-label="Find a template"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a template, like a calm layout for UX research"
            className="min-w-0 flex-1 bg-transparent text-label-m text-grey-000 outline-none placeholder:text-grey-500"
          />
          {query.trim() && <span className="shrink-0 text-label-xs text-grey-500">{shown.length}</span>}
        </form>
      </header>

      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 animate-rise motion-reduce:animate-none" style={{ animationDelay: "70ms" }}>
        <section className="group flex flex-col overflow-hidden rounded-tile border border-grey-800 bg-grey-950">
          <div className="relative flex items-center justify-center overflow-hidden border-b border-grey-800 bg-grey-975 px-10 pt-10">
            <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[70%] -translate-x-1/2 rounded-full bg-primary-400 opacity-[0.12] blur-[70px]" />
            <TemplatePreview item={featured} className="relative h-[190px] w-full max-w-[440px] translate-y-2 rounded-b-none transition-transform duration-state ease-out group-hover:translate-y-0" />
          </div>
          <div className="flex items-end justify-between gap-6 p-7">
            <div className="flex min-w-0 flex-col items-start gap-2">
              <Tag>Featured this week</Tag>
              <h2 className="text-h4 text-grey-000">{featured.name}</h2>
              <p className="max-w-[460px] text-body-m text-grey-400">{featured.description}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="neutral" onClick={() => navigate(`/community/${featured.id}`)}>
                View
              </Button>
              <Button variant="primary" onClick={() => setUsing(featured)}>
                Use template
              </Button>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-5">
          {[
            { title: "Start with a template", icon: LayoutTemplate, body: "Case study structures and layouts made by the Casespace team", go: () => grid.current?.scrollIntoView({ behavior: "smooth" }) },
            { title: "Create a custom portfolio", icon: Sparkles, body: "Start with a prompt | Describe it in chat", go: () => navigate("/") },
          ].map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={c.go}
              className="group flex flex-1 flex-col justify-between gap-6 rounded-tile border border-grey-800 bg-grey-950 p-6 text-left cursor-pointer transition-[border-color,transform] duration-state ease-out hover:-translate-y-0.5 hover:border-grey-600"
            >
              <span className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-field bg-grey-800 text-grey-200 transition-colors duration-state group-hover:bg-primary-tint-16 group-hover:text-primary-100">
                  <c.icon size={20} strokeWidth={1.75} />
                </span>
                <ArrowRight size={18} className="text-grey-400 transition-transform duration-state group-hover:translate-x-1 group-hover:text-grey-000" />
              </span>
              <span className="flex flex-col gap-1.5">
                <span className="text-h5 text-grey-000">{c.title}</span>
                <span className="text-body-m text-grey-400">{c.body}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-8 animate-rise motion-reduce:animate-none" style={{ animationDelay: "140ms" }}>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-grey-800">
          <div ref={grid} role="tablist" className="flex gap-8">
            {TABS.map((t) => (
              <TabItem key={t} label={t} count={t === "Case studies" ? undefined : byTab[t].length || undefined} selected={tab === t} onSelect={() => setTab(t)} />
            ))}
          </div>
          {tab !== "Case studies" && (
            <div className="flex flex-wrap gap-2 pb-3">
              {(["All", ...CATEGORIES] as const).map((c) => (
                <OptionChip key={c} label={c} selected={category === c} onToggle={() => setCategory(c)} className="text-label-m" />
              ))}
            </div>
          )}
        </div>

        {tab === "Case studies" ? (
          <div className="flex flex-col items-start gap-3 rounded-tile border border-dashed border-grey-700 p-8">
            <p className="text-body-m text-grey-300">Case studies from other designers show up here once Casespace has a shared space for them | For now, publish yours on your site</p>
            <Button variant="accent" onClick={() => navigate("/portfolio")}>
              Open my portfolio site
            </Button>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-body-m text-grey-400">
            {tab === "Saved" && !state.savedTemplates.length ? "Nothing saved yet | Open a template and press Save" : query.trim() ? `Nothing matches “${query.trim()}”` : "Nothing in this category yet"}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-x-6 gap-y-10">
            {shown.map((t) => (
              <TemplateCard key={t.id} item={t} onOpen={() => navigate(`/community/${t.id}`)} />
            ))}
          </div>
        )}
      </div>

      {using && <UseTemplateModal key={using.id} item={using} open onClose={() => setUsing(null)} />}
    </div>
  );
}
