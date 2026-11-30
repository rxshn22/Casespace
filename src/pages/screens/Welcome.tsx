import { useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { SystemLogo } from "../../components/brand/Logo";
import { PortfolioBento } from "../../components/brand/PortfolioBento";
import { PromptGlow, PromptInput } from "../../components/content/Prompt";
import { OutlineButton } from "../../components/ui/AuthButtons";
import { Loader } from "../../components/ui/Progress";
import { savePendingPrompt } from "../../services/pendingPrompt";

/*
  Welcome (Welcome Sceen 182:805) | /#/welcome | full-bleed, no sidebar (Guidelines 3e)
  Left column 440 wide, restyled clean after a reference: logo, light headline with a muted italic, grey body, small Sign in / Sign up, quiet prompt box with the glow
  Right: Portfolio Grid bento, scrolling on a loop
  There is no account yet: the + attaches files, Enter (blue once there is text or a file) goes to Login,
  and the text and files are kept in this browser for after sign in
*/
export default function Welcome() {
  const navigate = useNavigate();
  const toLogin = () => navigate("/login");

  return (
    <div className="flex h-screen w-full gap-2 bg-grey-975 p-1">
      <aside className="flex w-[440px] shrink-0 flex-col justify-between gap-10 overflow-y-auto overflow-x-hidden rounded-control bg-grey-975 px-1 pt-8 pb-1">
        {/* clean column: quiet logo, light headline with a muted italic, grey body with white emphasis, one small outline button */}
        <div className="flex flex-col gap-16 px-8">
          <SystemLogo size="md" />
          <div className="flex flex-col gap-8">
            <h1 className="text-h1 !font-normal text-grey-000">
              Your case studies
              <br />
              deserve a <em className="text-grey-400">better story!</em>
            </h1>
            <div className="flex max-w-[376px] flex-col gap-5 text-body-xl text-grey-400">
              <p className="text-balance">
                Other portfolio builders stop at the website, <span className="text-grey-000">Casespace helps you write the case studies that go in it.</span>
              </p>
              <p className="text-pretty">Like a creative partner who pushes back, asks the right questions, and sharpens your story.</p>
            </div>
            <OutlineButton
              icon={<LogIn strokeWidth={1.5} />}
              onClick={toLogin}
              className="self-start !border-grey-700 !px-3 !py-2 !text-grey-000 [&_svg]:!size-4 hover:!border-primary-400"
            >
              Sign in / Sign up
            </OutlineButton>
          </div>
        </div>

        {/* Prompt area (207:2175) | at least 201 high: glow along the bottom, the box 14px in from the sides and 16 up,
            the loader dots just above the box (they move up with it when files are attached) */}
        <div className="relative flex min-h-[201px] w-full shrink-0 flex-col justify-end px-3.5 pb-4">
          {/* the glow is drawn for a 372 column, stretched to fill this wider one */}
          <PromptGlow className="absolute bottom-0 left-0 h-[148px] w-[372px] origin-left scale-x-[1.183]" />
          <div className="relative">
            <div aria-hidden className="absolute -left-[5px] bottom-[calc(100%-7px)] flex size-[78px] items-center justify-center">
              <Loader label="" />
            </div>
            <PromptInput
              minimal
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
