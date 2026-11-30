import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SiteTemplateCard } from "../../components/content/Publish";
import { Button } from "../../components/ui";
import { projectPath } from "../../app/paths";
import { useStore } from "../../store/AppStore";
import { TEMPLATES, useSite } from "./siteParts";

/*
  /#/portfolio | App Shell (Portfolio – Choose template 1451:21383)
  "← Publish" back to the project the student came from (or their latest project) | three Site Template Cards,
  picking one marks it Selected and saves it | Uses your style kit row with Edit style kit | Publish site opens /portfolio/site
*/
export default function PortfolioTemplates() {
  const navigate = useNavigate();
  const { state: nav } = useLocation() as { state: { from?: string } | null };
  const { state } = useStore();
  const { site, set } = useSite();
  const latest = [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const from = nav?.from ?? latest?.id;

  return (
    <div className="-mt-4 flex flex-col gap-6">
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-1">
          {from && (
            <button type="button" onClick={() => navigate(projectPath(from, "publish"))} className="mb-2 inline-flex w-fit items-center gap-1.5 text-label-m text-grey-300 cursor-pointer hover:text-grey-000">
              <ArrowLeft size={14} /> Publish
            </button>
          )}
          <h1 className="text-h2 text-grey-200">Choose a website template</h1>
          <p className="text-body-l text-grey-400">Every template uses your style kit, no code needed</p>
        </div>
        <Button variant="primary" className="mt-6" onClick={() => navigate("/portfolio/site")}>
          Publish site
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-5">
        {TEMPLATES.map((t) => (
          <SiteTemplateCard key={t.name} name={t.name} description={t.description} layout={t.layout} selected={site.template === t.name} onSelect={() => set({ template: t.name })} className="w-full" />
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 rounded-card border border-grey-800 px-4 py-3">
        <span className="text-label-m text-grey-200">Uses your style kit | Fonts, colors and spacing come from your kit</span>
        <Button variant="accent" onClick={() => navigate("/style-kit")}>
          Edit style kit
        </Button>
      </div>
    </div>
  );
}
