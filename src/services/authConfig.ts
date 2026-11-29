/*
  Firebase web config for project casespace-162a0
  These values are not secrets: Firebase web config is meant to ship in client code (it is in the built JS
  either way), and access is controlled by the providers enabled in the Firebase console and its list of
  authorized domains | VITE_FIREBASE_* variables (.env.local, or repo Actions variables through
  .github/workflows/deploy.yml) override these defaults, for example to point a build at another project
  VITE_FIREBASE_AUTH_EMULATOR (dev only) points sign in at a local Auth emulator for testing
*/

const env = import.meta.env;

const DEFAULTS = {
  apiKey: "AIzaSyDcGhEoRfWNO0z1xVekQvdG3MFm_2t0mS0",
  authDomain: "casespace-162a0.firebaseapp.com",
  projectId: "casespace-162a0",
  appId: "1:95878374405:web:bca3a5317fb53a7a2fa86c",
};

export function firebaseConfig() {
  const config = {
    apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) || DEFAULTS.apiKey,
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || DEFAULTS.authDomain,
    projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) || DEFAULTS.projectId,
    appId: (env.VITE_FIREBASE_APP_ID as string | undefined) || DEFAULTS.appId,
  };
  return config.apiKey && config.authDomain && config.projectId && config.appId ? config : null;
}

export const authEmulatorUrl = (env.DEV ? (env.VITE_FIREBASE_AUTH_EMULATOR as string | undefined) : undefined) || undefined;

export const authConfigured = firebaseConfig() !== null;
