import { useNavigate } from "react-router-dom";
import { DotBackground } from "../../components/brand/DotBackground";
import { SystemLogo } from "../../components/brand/Logo";
import { GoogleLogo, OutlookLogo } from "../../components/icons/BrandIcons";
import { ProviderButton } from "../../components/ui/AuthButtons";
import { useStore, type Session } from "../../store/AppStore";

/*
  Login (225:2014) | /#/login | full-bleed on the Dot Background (Guidelines 3e)
  372 wide column: logo at the top, the Login System card (237:2907) in the middle, "For creators" at the bottom
  Card: grey-975, dashed grey-900 border, radius 16, pt 56, px 25, pb 40 | 322 wide content
  Both providers start a session on this device and go to Onboarding step 1 (Home if onboarding is done)
  There is no real Google or Microsoft sign in yet: a static GitHub Pages site has no server for it,
  so only the session and the provider picked are saved, nothing about the person
*/
export default function Login() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  /* starts the session on this device | someone who already finished onboarding goes straight to Home */
  const signIn = (provider: Session["provider"]) => {
    dispatch({ type: "session/start", provider });
    navigate(state.user ? "/" : "/onboarding/1", { replace: true });
  };

  return (
    <DotBackground className="h-screen w-full">
      <div className="flex h-screen w-full flex-col items-center overflow-y-auto px-4 pt-9 pb-[104px]">
        <SystemLogo className="shrink-0 [&_svg]:size-[25px]" />

        {/* Figma: logo at 36, card at 212, "For creators" at 872 in the 994 frame */}
        <main className="flex w-full flex-1 items-center justify-center py-8">
          <section
            aria-labelledby="login-title"
            className="flex w-[372px] max-w-full flex-col items-center rounded-panel border border-dashed border-grey-900 bg-grey-975 px-[25px] pt-14 pb-10"
          >
            <div className="flex w-[322px] max-w-full flex-col items-center text-center">
              <h1 id="login-title" className="text-h2 text-grey-200">
                Create portfolio
                <br />
                case studies,
                <br />
                with <em className="font-semibold text-grey-000">great clarity</em>
              </h1>
              <p className="mt-[46px] text-body-l text-grey-200">Projects polished in real time</p>

              <div className="mt-[49px] flex w-[274px] max-w-full flex-col gap-3">
                <ProviderButton icon={<GoogleLogo size={20} />} onClick={() => signIn("google")}>
                  Continue with Google
                </ProviderButton>
                <ProviderButton icon={<OutlookLogo size={22} />} onClick={() => signIn("outlook")}>
                  Continue with Outlook
                </ProviderButton>
              </div>

              <div aria-hidden className="mt-9 h-px w-full bg-grey-800" />
              <p className="mt-[33px] text-label-l text-grey-200">
                By continuing you agree to our
                <br />
                terms &amp; conditions and privacy policy
              </p>
            </div>
          </section>
        </main>

        <p className="shrink-0 text-h5 text-grey-200">For creators</p>
      </div>
    </DotBackground>
  );
}
