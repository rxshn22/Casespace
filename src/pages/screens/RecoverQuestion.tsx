import { Navigate, useParams } from "react-router-dom";
import { RECOVER_QUESTIONS, stepParam } from "../../app/paths";
import { BlankPage } from "./BlankPage";

/* /#/recover/q/:n | questions 1 to 6 | App Shell, Home highlighted | not built yet */
const NODES = ["1540:27276", "1721:29036", "1559:27657", "1598:28051", "1614:28415", "1633:28769"];

export default function RecoverQuestion() {
  const n = stepParam(useParams().n, RECOVER_QUESTIONS);
  if (!n) return <Navigate to="/recover/q/1" replace />;
  return <BlankPage title={`Question ${n} of ${RECOVER_QUESTIONS}`} frames={[{ name: `Recover a decision Q${n}`, node: NODES[n - 1] }]} />;
}
