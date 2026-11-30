import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Modal } from "../../components/ui";
import { useStore } from "../../store/AppStore";
import { CopyButton, SiteView, useSite } from "./siteParts";

/*
  /#/portfolio/site | App Shell (Portfolio site 1482:21681, Site is live 1364:29726)
  The site in a browser frame at its address, built from the student's included case studies | the headline is written in place
  Change template goes back to /portfolio | Publish changes marks the included projects published and shows Your site is live:
  template | what is on it, the address with Copy link, Back to Casespace and View site (the full page site at /site, same tab so a guest session carries over)
*/
export default function PortfolioSite() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const { site, set, address, projects } = useSite();
  const [live, setLive] = useState(false);

  const publish = () => {
    for (const p of projects) dispatch({ type: "project/publish", id: p.id, siteUrl: `${address}/${p.id}` });
    set({ publishedAt: new Date().toISOString() });
    setLive(true);
  };

  const titles = projects.map((p) => state.caseStudies[p.id]?.Short?.title ?? state.caseStudies[p.id]?.Long?.title ?? p.title);
  const what = titles.length === 0 ? "Your home page is on your portfolio" : titles.length === 1 ? `${titles[0]} is on your portfolio` : `${titles.length} case studies are on your portfolio`;

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0 flex-col gap-3 px-5 pb-5 pt-3">
      <div className="flex items-center justify-between gap-4">
        <span className="text-label-m text-grey-100">Portfolio site</span>
        <div className="flex gap-2">
          <Button variant="accent" onClick={() => navigate("/portfolio")}>
            Change template
          </Button>
          <Button variant="primary" onClick={publish}>
            Publish changes
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-grey-800 bg-grey-975">
        <div className="flex items-center gap-3 border-b border-grey-800 bg-grey-950 px-3 py-2">
          <span className="flex gap-1.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2.5 rounded-full bg-grey-700" />
            ))}
          </span>
          <span className="flex-1 rounded-control bg-grey-900 px-2.5 py-1 text-label-s text-grey-300">{address}</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SiteView editable />
        </div>
      </div>

      <Modal
        open={live}
        onClose={() => setLive(false)}
        title="Your site is live"
        subtitle={`${site.template} template | ${what}`}
        actions={
          <>
            <Button variant="neutral" onClick={() => navigate("/")}>
              Back to Casespace
            </Button>
            <Button variant="primary" onClick={() => navigate("/site")}>
              View site
            </Button>
          </>
        }
      >
        <div className="flex items-center justify-between gap-3 rounded-control bg-grey-950 py-1.5 pl-3 pr-1.5">
          <span className="truncate text-label-s text-grey-000">{address}</span>
          <CopyButton text={`https://${address}`} />
        </div>
      </Modal>
    </div>
  );
}
