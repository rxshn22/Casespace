import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DotBackground } from "../../components/brand/DotBackground";
import { SystemLogo } from "../../components/brand/Logo";
import { GoogleLogo, OutlookLogo } from "../../components/icons/BrandIcons";
import { ProviderButton } from "../../components/ui/AuthButtons";
import { useAuth, type Provider } from "../../services/auth";
import { useStore } from "../../store/AppStore";

/*
  Login (225:2014) | /#/login | full-bleed on the Dot Background (Guidelines 3e)
  372 wide column: logo at the top, the Login System card (237:2907) in the middle
  Card: grey-950 (asked for, Figma has grey-975, the same as the page) so it stands off the background,
  one solid grey-700 line as its border (asked for, Figma has a dashed grey-900 one), with a soft grey-975 halo so the
  grid's dots don't sit against the edge and read as dashes | radius 16, pt 56, px 25, pb 40 | 322 wide content
  "Projects polished in real time" is H4 Medium (asked for, one step up from Body XL) | terms line grey-400 (asked for)
  Heading H1 (asked for, one step up from Figma's H2) | "For creators" from the frame is removed (asked for)
  Continue with Google signs in for real through Firebase Auth (services/auth.tsx), in a popup
  Continue with Outlook is a guest pass for now (Microsoft sign in is parked): straight to Onboarding, nothing saved
  Once signed in, the account's own store loads: no profile yet goes to Onboarding step 1, a finished profile goes Home
  Someone already signed in who opens /login goes the same way | while a popup is open both buttons wait,
  and a failed sign in shows one line under the buttons with what to do (closing the popup shows nothing)
*/
export default function Login() {
  const navigate = useNavigate();
  const { state } = useStore();
  const { status, signIn } = useAuth();
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  /* signed in (just now or from before): the store is this account's, so its profile decides where to go */
  const onboarded = state.user !== null;
  useEffect(() => {
    if (status === "signedIn") navigate(onboarded ? "/" : "/onboarding/1", { replace: true });
  }, [status, onboarded, navigate]);

  const start = async (provider: Provider) => {
    setError(null);
    setPending(provider);
    const result = await signIn(provider);
    setPending(null);
    if (!result.ok) setError(result.message);
  };
  const busy = pending !== null || status === "signedIn";

  return (
    <DotBackground className="h-screen w-full">
      <div className="flex h-screen w-full flex-col items-center overflow-y-auto px-4 pt-9 pb-[122px]">
        <SystemLogo size="lg" />

        {/* Figma: logo at 36, card at 212 in the 994 frame | the bottom padding keeps the card there now "For creators" is gone */}
        <main className="flex w-full flex-1 items-center justify-center py-8">
          <section
            aria-labelledby="login-title"
            className="flex w-[372px] max-w-full flex-col items-center rounded-panel border border-grey-700 bg-grey-950 px-[25px] pt-14 pb-10 shadow-[0_0_24px_10px_var(--grey-975)]"
          >
            <div className="flex w-[322px] max-w-full flex-col items-center text-center">
              <h1 id="login-title" className="text-h1 text-grey-200">
                Create portfolio
                <br />
                case studies,
                <br />
                with <em className="font-semibold text-grey-000">great clarity</em>
              </h1>
              <p className="mt-6 text-h4 font-medium text-grey-200">Projects polished in real time</p>

              <div className="mt-[49px] flex w-[274px] max-w-full flex-col gap-3">
                <ProviderButton icon={<GoogleLogo size={20} />} busy={pending === "google"} disabled={busy} onClick={() => start("google")}>
                  Continue with Google
                </ProviderButton>
                <ProviderButton icon={<OutlookLogo size={22} />} busy={pending === "outlook"} disabled={busy} onClick={() => start("outlook")}>
                  Continue with Outlook
                </ProviderButton>
                <p role="alert" className="min-h-4 text-label-xs text-yellow-400 empty:hidden">
                  {error}
                </p>
              </div>

              <div aria-hidden className="mt-9 h-px w-full bg-grey-800" />
              <p className="mt-[33px] text-label-l text-grey-400">
                By continuing you agree to our
                <br />
                terms &amp; conditions and privacy policy
              </p>
            </div>
          </section>
        </main>

      </div>
    </DotBackground>
  );
}
