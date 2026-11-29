/*
  Firebase web config, read at build time from VITE_FIREBASE_* variables
  These values are not secrets: Firebase web config is meant to ship in client code, and access is
  controlled by the providers enabled in the Firebase console and its list of authorized domains
  Local: put them in .env.local | GitHub Pages: repo Settings > Secrets and variables > Actions > Variables,
  passed in by .github/workflows/deploy.yml
  VITE_FIREBASE_AUTH_EMULATOR (dev only) points sign in at a local Auth emulator for testing
*/

const env = import.meta.env;

export function firebaseConfig() {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
    projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
    appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  };
  return config.apiKey && config.authDomain && config.projectId && config.appId ? config : null;
}

export const authEmulatorUrl = (env.DEV ? (env.VITE_FIREBASE_AUTH_EMULATOR as string | undefined) : undefined) || undefined;

export const authConfigured = firebaseConfig() !== null;
