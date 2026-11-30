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
  There is no account yet: the + attaches files, Enter (blue once there is text or a file) goes to Login,
  and the text and files are kept in this browser for after sign in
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
                <strong className="font-semibold text-grey-000">case studies that go in it.</strong>
              </p>
              {/* Body XL 16/23, same as the paragraph above (the frame used Body S 13, enlarged on request) */}
              <p className="text-pretty text-body-xl text-grey-200">Like a creative partner who pushes back, asks the right questions, and sharpens your story.</p>
              <OutlineButton icon={<SquareArrowOutUpRight strokeWidth={1.5} />} onClick={toLogin}>
                Sign in / Sign up
              </OutlineButton>
            </div>
          </div>
        </div>

        {/* Prompt area (207:2175) | at least 201 high: glow along the bottom, the box 14px in from the sides and 16 up,
            the loader dots just above the box (they move up with it when files are attached) */}
        <div className="relative flex min-h-[201px] w-full shrink-0 flex-col justify-end px-3.5 pb-4">
          <PromptGlow className="absolute inset-x-0 bottom-0 h-[148px]" />
          <div className="relative">
            <div aria-hidden className="absolute -left-[5px] bottom-[calc(100%-7px)] flex size-[78px] items-center justify-center">
              <Loader label="" />
            </div>
            <PromptInput
              className="relative"
              onSubmit={async ({ text, files }) => {
                await savePendingPrompt(text, files);
                toLogin();
              }}
            />
          </div>
        </div>
      </aside>

      <PortfolioBento className="min-w-0 flex-1" />
    </div>
  );
}
