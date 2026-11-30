import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageRow, ReadinessRow } from "../../components/content/Publish";
import { Button, Modal, SegmentedControl, TextField } from "../../components/ui";
import { cn } from "../../lib/cn";
import { projectPath } from "../../app/paths";
import { useProject, useProjectDecisions, useProjectFiles, useStore } from "../../store/AppStore";
import { caseStudyText, isGap } from "../../services/caseStudy";
import type { CaseStudyVersion } from "../../data/types";
import { CopyButton, slugify, useSite } from "./siteParts";
import { useScreenImages } from "./useScreenImages";

/*
  /#/projects/:id/publish | Project Shell (Publish 1364:29722, Custom domain 1364:29724)
  Readiness card: what is still missing for this project (decisions without evidence, visuals, case study, role line),
  each Fix now opens the screen that fixes it | Your Casespace site: address, Use my own domain (modal),
  this case study as Short | Long, INCLUDE ON SITE rows | Private link with Copy link | Have your own site?
  Copy text, Images, Markdown | Next, choose site theme goes to /portfolio
  ?to=link (from the editor's Publish modal) points at the Private link card
*/

const LENGTHS = ["Short", "Long"] as const;

function markdown(v: CaseStudyVersion) {
  const lines = [`# ${v.title}`, v.subtitle && `_${v.subtitle}_`];
  for (const s of v.sections) {
    const text = s.sentences.filter((x) => !isGap(x.text)).map((x) => x.text);
    if (!text.length) continue;
    lines.push(`## ${s.name}`, ...text.map((t) => `${t}\n`));
  }
  return lines.filter(Boolean).join("\n\n");
}

function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- Use your own domain ---------- */

type Check = { status: "idle" } | { status: "checking" } | { status: "found" } | { status: "waiting"; detail: string };

function DomainModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { site, set } = useSite();
  const [domain, setDomain] = useState(site.domain?.name ?? "");
  const [check, setCheck] = useState<Check>({ status: "idle" });
  const host = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  const labels = host.split(".").filter(Boolean);
  // a bare domain (name.design) points www at the site | a subdomain (work.name.design) points itself
  const name = labels.length > 2 ? labels[0] : "www";
  const lookup = labels.length > 2 ? host : `www.${host}`;
  const valid = labels.length >= 2 && labels.every((l) => /^[a-z0-9-]+$/.test(l));

  const verify = async () => {
    if (!valid) return;
    setCheck({ status: "checking" });
    try {
      // public DNS over HTTPS, so the check is real: is the CNAME there yet
      const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(lookup)}&type=CNAME`);
      const json = (await res.json()) as { Answer?: { data: string }[] };
      const target = json.Answer?.map((a) => a.data.replace(/\.$/, "")) ?? [];
      if (target.includes("sites.casespace.site")) {
        set({ domain: { name: host, verified: true } });
        setCheck({ status: "found" });
      } else {
        set({ domain: { name: host, verified: false } });
        setCheck({ status: "waiting", detail: target.length ? `${lookup} points to ${target[0]} | Change it to sites.casespace.site` : "Waiting for DNS, this can take up to an hour" });
      }
    } catch {
      setCheck({ status: "waiting", detail: "Could not check DNS right now | Try again in a minute" });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Use your own domain"
      subtitle="Point a domain you own at your Casespace site"
      width={470}
      actions={
        <>
          <Button variant="danger" onClick={onClose}>
            {check.status === "found" ? "Close" : "Cancel"}
          </Button>
          <Button variant="primary" disabled={!valid || check.status === "checking"} onClick={() => void verify()}>
            {check.status === "checking" ? "Checking" : "Verify domain"}
          </Button>
        </>
      }
    >
      <TextField label="Domain" placeholder="yourname.design" value={domain} onChange={(e) => (setDomain(e.target.value), setCheck({ status: "idle" }))} containerClassName="w-full!" autoFocus />
      <span className="text-overline-s uppercase text-grey-000/55">Add this record at your domain provider</span>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-control bg-grey-950 px-3.5 py-3 text-label-s">
        <dt className="text-grey-100">Type</dt>
        <dd className="text-right text-grey-300">CNAME</dd>
        <dt className="text-grey-100">Name</dt>
        <dd className="text-right text-grey-300">{name}</dd>
        <dt className="text-grey-100">Value</dt>
        <dd className="text-right text-grey-300">sites.casespace.site</dd>
      </dl>
      <p aria-live="polite" className={cn("text-label-s", check.status === "found" ? "text-green-300" : "text-grey-300")}>
        {check.status === "found"
          ? `Verified | ${host} now shows your site`
          : check.status === "waiting"
            ? check.detail
            : check.status === "checking"
              ? `Looking up ${lookup}`
              : "Add the record, then verify | DNS can take up to an hour"}
      </p>
    </Modal>
  );
}

/* ---------- Publish ---------- */

export default function Publish() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const decisions = useProjectDecisions(id);
  const { state } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { site, set, included, lengthFor, address } = useSite();
  const { screens } = useScreenImages(files);
  const [domainOpen, setDomainOpen] = useState(false);
  if (!project) return null;

  const cs = state.caseStudies[id];
  const length = lengthFor(project);
  const version = cs?.[length] ?? cs?.Short ?? cs?.Long;
  const visuals = state.visuals[id];

  /* what is still missing, each with the screen that fixes it */
  const checks: { text: string; go: string }[] = [];
  const missing = decisions.filter((d) => d.status === "Needs evidence" || !d.reason.trim()).length;
  if (missing) checks.push({ text: `Decisions | ${missing} ${missing === 1 ? "decision still needs" : "decisions still need"} evidence`, go: projectPath(id, "decisions") });
  if (!cs?.Short && !cs?.Long) checks.push({ text: "Case study | not written yet", go: projectPath(id, "case-study") });
  else if (!cs?.[length]) checks.push({ text: `Case study | the ${length.toLowerCase()} version is not written yet`, go: `${projectPath(id, "case-study")}${length === "Long" ? "?length=long" : ""}` });
  if (screens.length) {
    const uncaptioned = screens.filter((s) => !visuals?.captions[s.name]?.text).length;
    const mockups = !!visuals?.generated;
    if (uncaptioned || !mockups) {
      const what = uncaptioned && !mockups ? `${uncaptioned} ${uncaptioned === 1 ? "screen has" : "screens have"} no captions and no mockups yet` : uncaptioned ? `${uncaptioned} ${uncaptioned === 1 ? "screen has" : "screens have"} no captions` : "no mockups yet";
      checks.push({ text: `Visuals | ${what}`, go: `${projectPath(id, "visuals")}${mockups ? "?tab=captions" : ""}` });
    }
  }
  if (project.kind === "Team" && !state.roleLines[id]) checks.push({ text: "Contribution | your role line is not set", go: projectPath(id, "contribution") });

  const privateLink = `casespace.site/${site.slug}/${slugify(project.title) || "case-study"}`;
  const pointAtLink = params.get("to") === "link";

  return (
    <div className="-m-10 flex min-h-[calc(100vh-8px)] flex-col gap-5 px-8 pb-6 pt-6">
      <div className="flex flex-col gap-1">
        <button type="button" aria-label="Back to visuals" onClick={() => navigate(projectPath(id, "visuals"))} className="mb-2 w-fit text-grey-300 cursor-pointer hover:text-grey-000">
          <ArrowLeft size={16} />
        </button>
        <h1 className="text-h2 text-grey-200">Publish</h1>
        <p className="text-body-l text-grey-400">Put it on your Casespace site, or take it somewhere else</p>
      </div>

      <section className="flex flex-col gap-2 rounded-card border border-grey-800 p-4">
        <p className="text-label-s text-grey-000">
          {checks.length ? `Almost ready | ${checks.length} ${checks.length === 1 ? "thing" : "things"} to check, you can still publish` : "Ready | nothing left to check"}
        </p>
        {checks.map((c) => (
          <ReadinessRow key={c.text} className="w-full" onAction={() => navigate(c.go)}>
            {c.text}
          </ReadinessRow>
        ))}
      </section>

      <div className="grid grid-cols-[1.65fr_1fr] items-start gap-5">
        <section className="flex flex-col gap-4 rounded-card border border-grey-800 p-5">
          <h2 className="text-h5 text-grey-000">Your Casespace site</h2>
          <div className="flex items-end gap-3">
            <TextField
              label="Site address"
              value={site.domain?.verified ? site.domain.name : `casespace.site/${site.slug}`}
              readOnly={!!site.domain?.verified}
              onChange={(e) => {
                const slug = slugify(e.target.value.replace(/^casespace\.site\/?/, ""));
                set({ slug: slug || site.slug });
              }}
              containerClassName="w-auto! flex-1"
            />
            <Button variant="accent" onClick={() => setDomainOpen(true)}>
              {site.domain ? "Change domain" : "Use my own domain"}
            </Button>
          </div>
          {site.domain && !site.domain.verified && <p className="-mt-2 text-label-s text-yellow-400">{site.domain.name} is waiting for DNS | Verify it again once the record is in</p>}
          <div className="flex items-center gap-3">
            <span className="text-label-s text-grey-200">This case study as</span>
            <SegmentedControl options={LENGTHS} value={length} onChange={(v) => set({ lengths: { ...site.lengths, [id]: v } })} label="This case study as" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-overline-s uppercase text-grey-000/55">Include on site</span>
            <div className="overflow-hidden rounded-field border border-grey-800 [&>*:last-child]:border-b-0">
              <PageRow label="Home" included onToggle={() => undefined} className="w-full" />
              {state.projects.map((p) => {
                const written = state.caseStudies[p.id];
                const tag = p.id === id ? (written?.[length] ? `This case study | ${length} version` : "This case study | not written yet") : written?.Short || written?.Long ? undefined : "Draft";
                return (
                  <PageRow
                    key={p.id}
                    label={p.title}
                    tag={tag}
                    tagTone={tag === "Draft" ? "Warning" : "Neutral"}
                    included={included(p)}
                    onToggle={(on) => set({ include: { ...site.include, [p.id]: on } })}
                    className="w-full"
                  />
                );
              })}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-5">
          <section className={cn("flex flex-col gap-3 rounded-card border p-5 transition-colors", pointAtLink ? "border-primary-tint-40" : "border-grey-800")}>
            <h2 className="text-h5 text-grey-000">Private link</h2>
            <p className="text-label-m text-grey-300">Only people with the link can view it, good for applications</p>
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-label-s text-grey-000">{privateLink}</span>
              <CopyButton text={`https://${privateLink}`} />
            </div>
          </section>
          <section className="flex flex-col gap-3 rounded-card border border-grey-800 p-5">
            <h2 className="text-h5 text-grey-000">Have your own site?</h2>
            <p className="text-label-m text-grey-300">Export for Framer, Webflow or Notion</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {version ? <CopyButton text={caseStudyText(version)} label="Copy text" /> : <Button variant="neutral" disabled>Copy text</Button>}
              <Button variant="neutral" onClick={() => navigate(projectPath(id, "visuals"))}>
                Images
              </Button>
              <Button variant="neutral" disabled={!version} onClick={() => version && download(markdown(version), `${slugify(project.title) || "case-study"}.md`, "text/markdown")}>
                Markdown
              </Button>
            </div>
            {!version && <p className="text-label-s text-grey-400">Write the case study first, then copy or export it</p>}
          </section>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="text-label-s text-grey-300">{project.kind === "Team" ? "Teammates get a link when it’s live" : `Your site | ${address}`}</span>
        <Button variant="primary" onClick={() => navigate("/portfolio", { state: { from: id } })}>
          Next, choose site theme
        </Button>
      </div>

      <DomainModal open={domainOpen} onClose={() => setDomainOpen(false)} />
    </div>
  );
}
