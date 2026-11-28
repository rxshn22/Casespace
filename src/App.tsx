import { Navigate, Route, Routes } from "react-router-dom";
import ComponentsPage from "./pages/ComponentsPage";

// Screens are not built yet. Every route lands on the component library for now
export default function App() {
  return (
    <Routes>
      <Route path="/components" element={<ComponentsPage />} />
      <Route path="*" element={<Navigate to="/components" replace />} />
    </Routes>
  );
}
