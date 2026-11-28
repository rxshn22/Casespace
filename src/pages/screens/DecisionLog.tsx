import { useAllDecisions } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/decision-log | App Shell, Decision Log highlighted | not built yet */
export default function DecisionLog() {
  const decisions = useAllDecisions();
  return (
    <BlankPage
      title="Decision log"
      frames={[
        { name: "Decision log", node: "879:8366" },
        { name: "Decision log – Editing", node: "901:8824" },
      ]}
      states={["Editing"]}
    >
      <span className="text-label-s text-grey-500">
        {decisions.length === 0 ? "No decisions yet | They appear here as you recover them in your projects" : `${decisions.length} decisions`}
      </span>
    </BlankPage>
  );
}
