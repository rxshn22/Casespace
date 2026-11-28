import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./styles/globals.css";
import App from "./App";
import { AppStoreProvider } from "./store/AppStore";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    </HashRouter>
  </StrictMode>,
);
