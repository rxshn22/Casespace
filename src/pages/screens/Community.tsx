import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CornerDownLeft, Folder, Users } from "lucide-react";
import { Button, OptionChip, TabItem, Tag } from "../../components/ui";
import { CATEGORIES, COMMUNITY, featuredThisWeek, type CommunityCategory, type CommunityItem } from "../../data/community";
import { useStore } from "../../store/AppStore";
import { TemplatePreview, UseTemplateModal } from "./communityParts";

/*
  /#/community | App Shell, Community highlighted (Community 1204:12827)
  Header with Start with a template (jumps to the grid) and Create a custom portfolio (Home composer) | Featured this week
  (changes weekly) with Use template and View | tabs Templates | Layouts | Case studies | Saved with real counts
  Category chips filter the cards, the search box at the bottom finds by name, description and best for
  Cards open /community/:id | Templates and layouts are made by the Casespace team (src/data/community.ts)
  Case studies by other designers need a shared space (a backend), so that tab says so instead of showing made up work
*/

const TABS = ["Templates", "Layouts", "Case studies", "Saved"] as const;
type TabName = (typeof TABS)[number];

export function TemplateCard({ item, onOpen }: { item: CommunityItem; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group flex flex-col gap-2.5 text-left cursor-pointer">
      <TemplatePreview item={item} className="aspect-[4/3] w-full border border-grey-800 transition-colors duration-hover group-hover:border-grey-600" />
      <span className="text-label-l text-grey-000">{item.name}</span>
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
    <div className="-mt-4 flex flex-col gap-5">
      <section className="flex items-stretch justify-between gap-6 rounded-tile border border-grey-800 p-6">
        <div className="flex flex-col justify-center gap-2">
          <span className="mb-2 flex size-9 items-center justify-center rounded-control bg-grey-800 text-grey-200">
            <Users size={18} />
          </span>
          <h1 className="text-h2 text-grey-000">Community</h1>
          <p className="text-body-l text-grey-400">Templates, layouts and case study structures for designers on Casespace</p>
        </div>
        <div className="flex gap-3">
          {[
            { title: "Start with a template", body: "Case study structures and layouts made by the Casespace team", go: () => grid.current?.scrollIntoView({ behavior: "smooth" }) },
            { title: "Create a custom portfolio", body: "Start with a prompt | Describe it in chat", go: () => navigate("/") },
          ].map((c) => (
            <button key={c.title} type="button" onClick={c.go} className="flex w-[220px] flex-col gap-2 rounded-card border border-grey-800 p-4 text-left cursor-pointer transition-colors duration-hover hover:border-grey-600">
              <span className="flex items-start justify-between">
                <span className="flex size-9 items-center justify-center rounded-control bg-grey-800 text-grey-200">
                  <Folder size={16} />
                </span>
                <ArrowRight size={16} className="text-grey-300" />
              </span>
              <span className="pt-2 text-label-l text-grey-000">{c.title}</span>
              <span className="text-body-s text-grey-400">{c.body}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-between gap-6 rounded-tile border border-grey-800 p-6">
        <div className="flex flex-col items-start gap-2">
          <Tag>Featured this week</Tag>
          <h2 className="text-h4 text-grey-000">{featured.name}</h2>
          <p className="max-w-[460px] text-body-s text-grey-400">{featured.description}</p>
          <div className="flex gap-2 pt-2">
            <Button variant="primary" onClick={() => setUsing(featured)}>
              Use template
            </Button>
            <Button variant="neutral" onClick={() => navigate(`/community/${featured.id}`)}>
              View
            </Button>
          </div>
        </div>
        <TemplatePreview item={featured} className="h-[150px] w-[300px] shrink-0" />
      </section>

      <div ref={grid} role="tablist" className="flex gap-6 border-b border-grey-800 pt-2">
        {TABS.map((t) => (
          <TabItem key={t} label={t} count={t === "Case studies" ? undefined : byTab[t].length || undefined} selected={tab === t} onSelect={() => setTab(t)} />
        ))}
      </div>

      {tab !== "Case studies" && (
        <div className="flex flex-wrap gap-2">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <OptionChip key={c} label={c} selected={category === c} onToggle={() => setCategory(c)} className="text-label-m" />
          ))}
        </div>
      )}

      {tab === "Case studies" ? (
        <div className="flex flex-col items-start gap-3 rounded-tile border border-dashed border-grey-700 p-6">
          <p className="text-body-m text-grey-300">Case studies from other designers show up here once Casespace has a shared space for them | For now, publish yours on your site</p>
          <Button variant="accent" onClick={() => navigate("/portfolio")}>
            Open my portfolio site
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <p className="text-body-m text-grey-400">
          {tab === "Saved" && !state.savedTemplates.length ? "Nothing saved yet | Open a template and press Save" : query.trim() ? `Nothing matches “${query.trim()}”` : "Nothing in this category yet"}
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
          {shown.map((t) => (
            <TemplateCard key={t.id} item={t} onOpen={() => navigate(`/community/${t.id}`)} />
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => e.preventDefault()}
        className="sticky bottom-0 z-10 mx-auto mt-4 flex w-[440px] flex-col gap-2 rounded-panel border border-grey-700 bg-grey-900 px-4 pb-3 pt-3.5 shadow-dropdown"
      >
        <input
          aria-label="Find a template"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a template, for example a calm layout for UX research"
          className="bg-transparent text-body-m text-grey-000 outline-none placeholder:text-grey-400"
        />
        <span className="flex items-center justify-between text-label-xs text-grey-500">
          {query.trim() ? `${shown.length} ${shown.length === 1 ? "match" : "matches"} in ${tab}` : "Searches names, descriptions and what each is best for"}
          <CornerDownLeft size={14} />
        </span>
      </form>

      {using && <UseTemplateModal key={using.id} item={using} open onClose={() => setUsing(null)} />}
    </div>
  );
}
