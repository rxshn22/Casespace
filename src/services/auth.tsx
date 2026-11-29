import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authConfigured } from "./authConfig";
import type { Provider } from "./firebase";

/*
  Who is signed in (Guidelines.md section 6)
  Real Google and Outlook sign in through Firebase Auth (services/firebase.ts, loaded on demand)
  Firebase keeps the account in this browser, so a reload stays signed in until Log out
  status: "loading" until Firebase reports the saved account | "signedOut" | "signedIn"
  Each account gets its own store (main.tsx keys the AppStore by uid), so two people on one browser
  never see each other's projects
*/

export type { Provider };

export type Account = {
  uid: string;
  provider: Provider;
  name: string | null;
  email: string | null;
  photoUrl: string | null;
};

type AuthStatus = "loading" | "signedOut" | "signedIn";

export type SignInResult = { ok: true } | { ok: false; message: string | null };

type AuthValue = {
  status: AuthStatus;
  account: Account | null;
  configured: boolean;
  signIn: (provider: Provider) => Promise<SignInResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

const load = () => import("./firebase");

/* Firebase error codes to a line the user can act on | null means say nothing (they closed the window themselves) */
function messageFor(code: string | undefined, provider: Provider): string | null {
  const other = provider === "google" ? "Outlook" : "Google";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null;
    case "auth/popup-blocked":
      return "Your browser blocked the sign in window | allow pop ups for this site and try again";
    case "auth/account-exists-with-different-credential":
      return `This email already signs in with ${other} | use Continue with ${other}`;
    case "auth/network-request-failed":
      return "Couldn't reach the sign in service | check your connection and try again";
    case "auth/unauthorized-domain":
      return "Sign in isn't allowed on this address yet | add it to the authorized domains in Firebase";
    case "auth/operation-not-allowed":
      return `${provider === "google" ? "Google" : "Outlook"} sign in isn't turned on yet | enable it in Firebase`;
    case "auth/user-disabled":
      return "This account has been turned off | contact support";
    default:
      return "Sign in didn't go through | try again";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(authConfigured ? "loading" : "signedOut");
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    if (!authConfigured) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    load()
      .then(({ watchAccount }) => {
        if (cancelled) return;
        stop = watchAccount((u) => {
          if (!u) {
            setAccount(null);
            setStatus("signedOut");
            return;
          }
          const providerId = u.providerData[0]?.providerId;
          setAccount({
            uid: u.uid,
            provider: providerId === "microsoft.com" ? "outlook" : "google",
            name: u.displayName,
            email: u.email ?? u.providerData[0]?.email ?? null,
            photoUrl: u.photoURL,
          });
          setStatus("signedIn");
        });
      })
      .catch(() => {
        // the auth code failed to load (offline on first visit): treat as signed out, Login shows the error on click
        if (!cancelled) setStatus("signedOut");
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  const signIn = useCallback(async (provider: Provider): Promise<SignInResult> => {
    if (!authConfigured) return { ok: false, message: "Sign in isn't set up yet | add the Firebase settings to this build" };
    try {
      const { popupSignIn } = await load();
      await popupSignIn(provider);
      return { ok: true };
    } catch (e) {
      const code = (e as { code?: string })?.code;
      return { ok: false, message: messageFor(code, provider) };
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!authConfigured) return;
    const { endSession } = await load();
    await endSession();
  }, []);

  const value = useMemo(() => ({ status, account, configured: authConfigured, signIn, signOut }), [status, account, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
