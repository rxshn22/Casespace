import { initializeApp } from "firebase/app";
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

