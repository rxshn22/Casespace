import { useNavigate } from "react-router-dom";
import { SquareArrowOutUpRight } from "lucide-react";
import { SystemLogo } from "../../components/brand/Logo";
import { PortfolioBento } from "../../components/brand/PortfolioBento";
import { PromptGlow, PromptInput } from "../../components/content/Prompt";
import { OutlineButton } from "../../components/ui/AuthButtons";
import { Loader } from "../../components/ui/Progress";
import { savePendingPrompt } from "../../services/pendingPrompt";

/*
  Welcome (Welcome Sceen 182:805) | /#/welcome | full-bleed, no sidebar (Guidelines 3e)
  Left column 372 wide (Sidebar 1 207:2223): logo, headline, two paragraphs, Sign in / Sign up, prompt box with the glow
  Right: Portfolio Grid bento, scrolling on a loop
  There is no account yet, so the prompt and its + both lead to Login, and the typed text is kept for after sign in
*/
export default function Welcome() {
  const navigate = useNavigate();
  const toLogin = () => navigate("/login");

  return (
    <div className="flex h-screen w-full gap-2 bg-grey-975 p-1">
      <aside className="flex w-[372px] shrink-0 flex-col items-center justify-between gap-8 overflow-y-auto overflow-x-hidden rounded-control bg-grey-975 px-1 pt-7 pb-1">
        <div className="flex w-[312px] flex-col gap-[72px]">
          <SystemLogo />
          <div className="flex flex-col gap-10">
            <h1 className="text-h2 text-grey-200">
              Your case studies
              <br />
              deserve a <em className="font-semibold text-grey-000">better story!</em>
            </h1>
            <div className="flex flex-col items-start gap-9">
              {/* line breaks as set in the frame */}
              <p className="whitespace-nowrap text-body-xl text-grey-200">
                Other portfolio builders stop at
                <br />
                the website, <strong className="font-semibold text-grey-000">Casespace helps you write the</strong>
                <br />
                <strong className="font-semibold text-grey-000">case studies that go in it</strong>
              </p>
              <p className="whitespace-nowrap text-body-s text-grey-200">
                Like a creative partner who pushes back,
                <br />
                asks the right questions, and sharpens your
                <br />
                story
              </p>
              <OutlineButton icon={<SquareArrowOutUpRight strokeWidth={1.5} />} onClick={toLogin}>
                Sign in / Sign up
              </OutlineButton>
            </div>
          </div>
        </div>

        {/* Prompt area (207:2175) | 201 high: glow along the bottom, the box 14px in from the sides and 16 up */}
        <div className="relative h-[201px] w-full shrink-0">
          <PromptGlow className="absolute inset-x-0 bottom-0 h-[148px]" />
          <PromptInput
            className="absolute inset-x-3.5 bottom-4"
            onSubmit={(text) => {
              savePendingPrompt(text);
              toLogin();
            }}
            onAdd={toLogin}
          />
          <div aria-hidden className="absolute left-[9px] -top-1 flex size-[78px] items-center justify-center">
            <Loader label="" />
          </div>
        </div>
      </aside>

      <PortfolioBento className="min-w-0 flex-1" />
    </div>
  );
}
