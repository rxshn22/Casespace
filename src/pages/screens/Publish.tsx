import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/publish | Project Shell | not built yet */
export default function Publish() {
  const { id } = useParams();
  const project = useProject(id);
  return (
    <BlankPage
      title={"Publish"}
      frames={[{"name": "Publish", "node": "1364:29722"}, {"name": "Publish – Custom domain", "node": "1364:29724"}]}
      states={["Custom domain modal"]}
    >
      <span className="text-label-s text-grey-500">Project | {project?.title}</span>
    </BlankPage>
  );
}
