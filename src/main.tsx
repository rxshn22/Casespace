import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./styles/globals.css";
import App from "./App";
import { AuthProvider, useAuth } from "./services/auth";
import { AppStoreProvider, storeKeyFor } from "./store/AppStore";

/* one store per signed-in account: switching accounts remounts the store with that account's saved work */
function AccountStore({ children }: { children: ReactNode }) {
  const uid = useAuth().account?.uid ?? null;
  return (
    <AppStoreProvider key={uid ?? "signed-out"} storageKey={uid ? storeKeyFor(uid) : null}>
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
