import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/visuals | Project Shell | not built yet */
export default function Visuals() {
  const { id } = useParams();
  const project = useProject(id);
  return (
    <BlankPage
      title={"Visuals"}
      frames={[{"name": "Visuals – Mockups", "node": "1364:31877"}, {"name": "Visuals – Mockups ready", "node": "1364:32574"}, {"name": "Visuals – Captions", "node": "1364:32086"}]}
      states={["Mockups", "Mockups ready", "Captions"]}
    >
      <span className="text-label-s text-grey-500">Project | {project?.title}</span>
    </BlankPage>
  );
}
