import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./styles/globals.css";
import App from "./App";
import { AuthProvider, useAuth } from "./services/auth";
import { AppStoreProvider, storeKeyFor } from "./store/AppStore";

/* one store per signed-in account: switching accounts remounts the store with that account's saved work
   the Outlook guest pass gets a fresh, unsaved store, so it starts at Onboarding every time */
function AccountStore({ children }: { children: ReactNode }) {
  const account = useAuth().account;
  const uid = account?.uid ?? null;
  const saved = uid !== null && uid !== "guest";
  return (
    <AppStoreProvider key={uid ?? "signed-out"} storageKey={saved ? storeKeyFor(uid) : null}>
      {children}
    </AppStoreProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <AccountStore>
          <App />
        </AccountStore>
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
);
