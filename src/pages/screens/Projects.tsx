import { Link } from "react-router-dom";
import { projectPath } from "../../app/paths";
import { useStore } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects | App Shell, Projects highlighted | not built yet */
export default function Projects() {
  const { state } = useStore();
  return (
    <BlankPage title="Your projects" subtitle="Pick up where you left off" frames={[{ name: "Projects", node: "508:4358" }]}>
      <span className="text-label-s text-grey-500">
        {state.projects.length === 0 ? "No projects yet | They appear here once you create or import one" : `${state.projects.length} ${state.projects.length === 1 ? "project" : "projects"}`}
      </span>
      {state.projects.map((p) => (
        <Link key={p.id} to={projectPath(p.id)} className="text-label-s text-primary-200 hover:text-primary-100">
          {p.title}
        </Link>
      ))}
    </BlankPage>
  );
}
