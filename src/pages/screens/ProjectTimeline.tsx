import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/timeline | Project Shell | not built yet */
export default function ProjectTimeline() {
  const { id } = useParams();
  const project = useProject(id);
  return (
    <BlankPage
      title={"Project timeline"}
      subtitle={project?.id === "student-commute-app" ? "We sorted 47 files into stages | Drag anything we got wrong" : undefined}
      frames={[{"name": "Project timeline", "node": "610:6684"}]}
    >
      <span className="text-label-s text-grey-500">Project | {project?.title}</span>
    </BlankPage>
  );
}
