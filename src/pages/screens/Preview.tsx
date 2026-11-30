import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PreviewTopBar } from "../../components/layout";
import { Button } from "../../components/ui";
import { projectPath } from "../../app/paths";
import { useProject, useProjectDecisions, useProjectFiles, useStore } from "../../store/AppStore";
import { CaseStudyArticle, PublishModal } from "./caseStudyParts";
import { useFileUrl, useScreenImages } from "./useScreenImages";
import { kitStyle } from "../../lib/styleKit";

/*
  /#/projects/:id/preview | Preview (805:8166): top bar only, the case study as readers see it in a centered column (about 760 wide in the frame)
  ?length=long previews the Long version | Back to editing returns to the same version | Publish opens the Publish modal
*/
export default function Preview() {
  const { id = "" } = useParams();
  const project = useProject(id);
  const files = useProjectFiles(id);
  const decisions = useProjectDecisions(id);
  const { state } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const long = params.get("length") === "long";
  const version = state.caseStudies[id]?.[long ? "Long" : "Short"];
  const { screens } = useScreenImages(files);
  const coverSrc = useFileUrl(project?.coverFileId);
  const [publishOpen, setPublishOpen] = useState(false);
  if (!project) return null;

  const back = () => navigate(`${projectPath(id, "case-study")}${long ? "?length=long" : ""}`);

  return (
    <div className="flex h-screen w-full flex-col bg-grey-975">
      <PreviewTopBar title={`Preview: ${long ? "long" : "short"} version`} onBack={back} onPublish={() => setPublishOpen(true)} />
      <div className="flex-1 overflow-y-auto">
        <div style={kitStyle(state.styleKit)} className="mx-auto w-full max-w-[812px] px-6 py-10">
          {version ? (
            <CaseStudyArticle version={version} screens={screens} coverSrc={coverSrc} layout={project.layout} mode="preview" />
          ) : (
            <div className="flex flex-col items-start gap-3">
              <h1 className="text-h4 text-grey-200">Nothing to preview yet</h1>
              <p className="text-body-m text-grey-300">The {long ? "long" : "short"} version has not been written | Open the editor and the writer starts it</p>
              <Button variant="primary" onClick={back}>
                Open the editor
              </Button>
            </div>
          )}
        </div>
      </div>
      {version && <PublishModal open={publishOpen} onClose={() => setPublishOpen(false)} project={project} title={version.title} decisions={decisions} />}
    </div>
  );
}
