import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/decisions | Project Shell | not built yet */
export default function RecoverDecisions() {
  const { id } = useParams();
  const project = useProject(id);
  return (
    <BlankPage
      title={"Recover decisions"}
      frames={[{"name": "Recover decisions", "node": "610:6686"}, {"name": "Decisions complete", "node": "628:6723"}]}
      states={["Complete state"]}
    >
      <span className="text-label-s text-grey-500">Project | {project?.title}</span>
    </BlankPage>
  );
}
