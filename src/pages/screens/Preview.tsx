import { useParams } from "react-router-dom";
import { useProject } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/projects/:id/preview | top bar only, centered 540 article | not built yet */
export default function Preview() {
  const project = useProject(useParams().id);
  return (
    <div className="mx-auto w-full max-w-[540px] px-6 py-10">
      <BlankPage title={project?.title ?? "Preview"} frames={[{ name: "Preview", node: "805:8166" }]} />
    </div>
  );
}
