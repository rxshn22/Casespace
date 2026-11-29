import { useParams } from "react-router-dom";
import { BlankPage } from "./BlankPage";

/* /#/community/:templateId | App Shell, Community highlighted | not built yet
   Community templates are shared by other designers, so they need a shared source (a backend), not this device */
export default function TemplateDetails() {
  const { templateId } = useParams();
  return (
    <BlankPage
      title="Template details"
      frames={[
        { name: "Template details", node: "1239:14313" },
        { name: "Use template", node: "1250:14876" },
      ]}
      states={["Use template modal"]}
    >
      <span className="text-label-s text-grey-500">Template | {templateId}</span>
    </BlankPage>
  );
}
