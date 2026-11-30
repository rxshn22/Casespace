import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SiteView } from "./siteParts";

/* /#/site | the portfolio site full page, opened by View site | read only, with a small way back to the app */
export default function SiteFull() {
  const navigate = useNavigate();
  return (
    <div className="relative mx-auto w-full max-w-[1200px] pt-10">
      <button
        type="button"
        onClick={() => navigate("/portfolio/site")}
        className="absolute left-12 top-4 inline-flex items-center gap-1.5 text-label-s text-grey-500 cursor-pointer hover:text-grey-200"
      >
        <ArrowLeft size={12} /> Back to Casespace
      </button>
      <SiteView />
    </div>
  );
}
