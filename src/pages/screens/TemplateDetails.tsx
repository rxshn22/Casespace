import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Button, Modal, Tag } from "../../components/ui";
import { featuredThisWeek, findCommunity } from "../../data/community";
import { SaveButton, TemplatePreview, UseTemplateModal } from "./communityParts";

/*
  /#/community/:templateId | App Shell, Community highlighted (Template details 1239:14313, Use template 1250:14876)
  Breadcrumb, Featured or category tag, name, description, made by Casespace | Save, Preview (every section and what the
  writer covers in it), Use template (the modal) | big preview, PAGES, What's inside (sections), BEST FOR
*/
export default function TemplateDetails() {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const item = findCommunity(templateId);
  const [using, setUsing] = useState(false);
  const [preview, setPreview] = useState(false);
  if (!item) return <Navigate to="/community" replace />;
  const featured = featuredThisWeek().id === item.id;

  return (
    <div className="-mt-4 flex flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-m text-grey-400">
        <button type="button" onClick={() => navigate("/community")} className="cursor-pointer hover:text-grey-100">
          Community
        </button>
        <span>/</span>
        <span className="text-grey-100">{item.name}</span>
      </nav>
      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col items-start gap-2">
          <Tag>{featured ? "Featured this week" : item.kind}</Tag>
          <h1 className="text-h2 text-grey-000">{item.name}</h1>
          <p className="max-w-[720px] text-body-l text-grey-400">{item.description}</p>
          <span className="flex items-center gap-2 pt-1 text-label-s text-grey-300">
            <span className="flex size-6 items-center justify-center rounded-full bg-grey-800 text-label-xxs text-grey-200">C</span>
            Made by the Casespace team
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          <SaveButton id={item.id} />
          <Button variant="accent" onClick={() => setPreview(true)}>
            Preview
          </Button>
          <Button variant="primary" onClick={() => setUsing(true)}>
            Use template
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_320px] items-start gap-5">
        <div className="flex flex-col gap-4">
          <TemplatePreview item={item} className="h-[340px] w-full border border-grey-800 p-6" />
          <span className="text-overline-s uppercase text-grey-000/55">Pages</span>
          <div className="grid grid-cols-4 gap-4">
            {item.pages.map((p) => (
              <figure key={p} className="flex flex-col gap-2">
                <TemplatePreview item={item} page={p} className="aspect-[4/3] w-full border border-grey-800" />
                <figcaption className="text-label-m text-grey-100">{p}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <aside className="flex min-h-[460px] flex-col gap-3 rounded-tile border border-grey-800 p-5">
          <h2 className="text-label-l text-grey-000">What’s inside</h2>
          {item.kind === "Template" ? (
            <ol className="flex flex-col">
              {item.sections.map((s, i) => (
                <li key={s.name} className="flex items-center justify-between gap-3 border-b border-grey-800 py-2.5 text-label-m text-grey-200 last:border-b-0">
                  {s.name}
                  <span className="text-label-xs text-grey-500">{i + 1}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-body-s text-grey-300">{item.description}</p>
          )}
          <span className="pt-2 text-overline-s uppercase text-grey-000/55">Best for</span>
          <div className="flex flex-wrap gap-1.5">
            {item.bestFor.map((b) => (
              <Tag key={b}>{b}</Tag>
            ))}
          </div>
          <p className="mt-auto text-label-s text-grey-400">Uses your style kit, so your fonts and colours carry over</p>
        </aside>
      </div>

      {using && <UseTemplateModal item={item} open onClose={() => setUsing(false)} />}
      <Modal open={preview} onClose={() => setPreview(false)} title={item.name} subtitle={item.kind === "Template" ? "What the writer covers in each section" : "How your case study reads"} width={520}>
        {item.kind === "Template" ? (
          <ol className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto">
            {item.sections.map((s) => (
              <li key={s.name} className="flex flex-col gap-1">
                <span className="text-label-m text-grey-000">{s.name}</span>
                <span className="text-body-s text-grey-300">{s.prompt}</span>
              </li>
            ))}
          </ol>
        ) : (
          <TemplatePreview item={item} className="h-[260px] w-full" />
        )}
      </Modal>
    </div>
  );
}
