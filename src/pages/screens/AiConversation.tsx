import { Navigate, useParams } from "react-router-dom";
import { AI_MODES, type AiMode } from "../../app/paths";
import { BlankPage, type FrameRef } from "./BlankPage";

/* /#/ai/:mode | mode = files | review | short | App Shell, Home highlighted | not built yet */
const FRAMES: Record<AiMode, FrameRef> = {
  files: { name: "AI conversation", node: "1153:11102" },
  review: { name: "AI conversation / Review", node: "1345:16243" },
  short: { name: "AI conversation/Short version", node: "1345:16603" },
};

export default function AiConversation() {
  const { mode } = useParams();
  if (!AI_MODES.includes(mode as AiMode)) return <Navigate to="/ai/files" replace />;
  return <BlankPage title="AI conversation" frames={[FRAMES[mode as AiMode]]} states={["Mode " + mode]} />;
}
