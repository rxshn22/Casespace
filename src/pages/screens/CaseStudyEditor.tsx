import { useOutletContext, useParams } from "react-router-dom";
import type { CaseStudyLength } from "../../components/layout";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/case-study | Editor Shell | not built yet */
export default function CaseStudyEditor() {
  const project = useProject(useParams().id);
  const { section, length } = useOutletContext<{ section: string; length: CaseStudyLength }>();
  return (
    <BlankPage
      title={project?.title ?? "Case study"}
      frames={[
        { name: "Editor", node: "763:7936" },
        { name: "Editor – Publish", node: "1429:21058" },
      ]}
      states={["Publish modal"]}
    >
      <span className="text-label-s text-grey-500">
        Section | {section} | {length} version
      </span>
    </BlankPage>
  );
}
