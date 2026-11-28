import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/contribution | Project Shell | not built yet */
export default function Contribution() {
  const { id } = useParams();
  const project = useProject(id);
  return (
    <BlankPage
      title={"Who did what?"}
      subtitle={"Tag each part | Your case study will focus on what’s yours and credit the rest"}
      frames={[{"name": "Contribution", "node": "664:6926"}, {"name": "Add teammate", "node": "711:7386"}]}
      states={["Add teammate modal"]}
    >
      <span className="text-label-s text-grey-500">Project | {project?.title}</span>
    </BlankPage>
  );
}
