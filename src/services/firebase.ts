import { getApps, initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  OAuthProvider,
  browserLocalPersistence,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { firebaseConfig, authEmulatorUrl } from "./authConfig";

/*
  Firebase Auth, loaded on demand by services/auth.tsx so Welcome never waits for it
  Sign in uses a popup, not a redirect: GitHub Pages is not Firebase Hosting, and browsers that block
  third-party storage break signInWithRedirect there (Firebase "redirect best practices", option 2)
  Google: GoogleAuthProvider | Outlook: Microsoft accounts through OAuthProvider("microsoft.com"),
  tenant "common" so personal Outlook.com and work or school accounts both work
*/

const app = initializeApp(firebaseConfig()!);
const auth = getAuth(app);
if (authEmulatorUrl) connectAuthEmulator(auth, authEmulatorUrl, { disableWarnings: true });
const ready = setPersistence(auth, browserLocalPersistence);

/* emulator dev builds only: lets browser tests sign in without the provider popup (its helper script loads from
   apis.google.com, which test sandboxes block) | the emulator accepts unsigned fake ID tokens, production never sees this */
if (authEmulatorUrl) {
  (window as unknown as Record<string, unknown>).__casespaceEmulatorSignIn = async (p: Provider, email: string, name: string) => {
    await ready;
    const idToken = JSON.stringify({ sub: email, email, name, email_verified: true });
    const credential = p === "google" ? GoogleAuthProvider.credential(idToken) : new OAuthProvider("microsoft.com").credential({ idToken });
    await signInWithCredential(auth, credential);
  };
}

export type Provider = "google" | "outlook";

function providerFor(p: Provider) {
  if (p === "google") {
    const g = new GoogleAuthProvider();
    g.setCustomParameters({ prompt: "select_account" });
    return g;
  }
  const m = new OAuthProvider("microsoft.com");
  m.setCustomParameters({ prompt: "select_account", tenant: "common" });
  return m;
}

export async function popupSignIn(p: Provider) {
  await ready;
  await signInWithPopup(auth, providerFor(p));
}

export function endSession() {
  return signOut(auth);
}

export function watchAccount(cb: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, cb);
}

/*
  Google Drive read access for the AI conversation (Drive files, Docs, Sheets and Slides the student links)
  Runs in a second Firebase app so it never changes who is signed in to Casespace, a guest can connect too
  drive.readonly is a restricted Google scope: until the app passes Google's review, people see the
  "Google hasn't verified this app" screen and only test users added in the Google Cloud console can continue
  The access token lasts about an hour and is kept for this tab only
*/
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";

export async function connectGoogleDrive(): Promise<{ token: string; email: string | null }> {
  const driveApp = getApps().find((a) => a.name === "drive") ?? initializeApp(firebaseConfig()!, "drive");
  const driveAuth = getAuth(driveApp);
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_SCOPE);
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(driveAuth, provider);
  const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken;
  const email = result.user.email;
  await signOut(driveAuth).catch(() => undefined);
  if (!token) throw new Error("no-token");
  return { token, email };
}
