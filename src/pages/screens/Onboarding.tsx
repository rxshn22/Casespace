import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ONBOARDING_STEPS, stepParam } from "../../app/paths";
import { BlankPage, type FrameRef } from "./BlankPage";

/* /#/onboarding/:step | steps 1 to 5, skipped and a/b states live inside each step | not built yet */
const FRAMES: Record<number, FrameRef[]> = {
  1: [
    { name: "Onboarding step 1", node: "244:1260" },
    { name: "Onboarding step 1 skipped", node: "273:1672" },
  ],
  2: [
    { name: "Onboarding step 2", node: "269:3092" },
    { name: "Onboarding step 2 skipped", node: "273:1720" },
  ],
  3: [
    { name: "Onboarding step 3", node: "273:1577" },
    { name: "Onboarding step 3a", node: "273:2022" },
    { name: "Onboarding step 3b", node: "273:2079" },
  ],
  4: [
    { name: "Onboarding step 4", node: "281:2513" },
    { name: "Onboarding step 4a", node: "279:2425" },
    { name: "Onboarding step 4b", node: "279:2469" },
  ],
  5: [{ name: "Onboarding step 5", node: "281:2959" }],
};

export default function Onboarding() {
  const navigate = useNavigate();
  const step = stepParam(useParams().step, ONBOARDING_STEPS);
  if (!step) return <Navigate to="/onboarding/1" replace />;
  return (
    <BlankPage title={`Onboarding step ${step} of ${ONBOARDING_STEPS}`} frames={FRAMES[step]} centered>
      {/* TEMPORARY until onboarding is built: without it, signing in would stop here */}
      <Button variant="primary" className="self-start" onClick={() => navigate("/", { replace: true })}>
        Continue to Home
      </Button>
    </BlankPage>
  );
}
