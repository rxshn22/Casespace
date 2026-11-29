import { Navigate, useParams } from "react-router-dom";
import { useStore } from "../../store/AppStore";
import { BlankPage } from "./BlankPage";

/* /#/review/:id | one review of a case study the user uploaded | App Shell, Review highlighted | not built yet */
export default function Review() {
  const { id } = useParams();
  const { state } = useStore();
  const review = state.reviews.find((r) => r.id === id);
  if (!review) return <Navigate to="/review" replace />;
  return (
    <BlankPage
      title="Review a case study"
      subtitle={review.fileName}
      frames={[
        { name: "Review – Reading", node: "1156:12290" },
        { name: "Review – Suggestions", node: "1156:12744" },
        { name: "Review – How it reads", node: "1224:13370" },
        { name: "Review – Upload new version", node: "1232:13907" },
        { name: "Review – Version 2", node: "1251:14860" },
      ]}
      states={["Reading", "Suggestions", "How it reads", "Upload modal", "Version 2"]}
    />
  );
}
