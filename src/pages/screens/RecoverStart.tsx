import { BlankPage } from "./BlankPage";

/* /#/recover | not built yet */
export default function RecoverStart() {
  return <BlankPage title={"Recover a decision"} subtitle={"Guided questions from your files to recover why you made each choice"} frames={[{"name": "Recover a decision Start existing project", "node": "1721:30180"}, {"name": "Recover a decision Start new project", "node": "1721:30338"}]} states={["Existing project", "New project"]} />;
}
