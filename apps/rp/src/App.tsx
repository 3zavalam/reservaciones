import { Routes, Route, Navigate } from "react-router-dom";
import RPPage from "./pages/RPPage";

const App = () => (
  <Routes>
    <Route path="/rp/:venue_id" element={<RPPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
