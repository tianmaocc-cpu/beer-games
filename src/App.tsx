import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage.tsx";
import RoomGate from "./pages/RoomGate.tsx";
import LobbyPage from "./pages/LobbyPage.tsx";
import PlayPage from "./pages/PlayPage.tsx";
import ResultPage from "./pages/ResultPage.tsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/r/:code" element={<RoomGate />}>
        <Route index element={<LobbyPage />} />
        <Route path="play" element={<PlayPage />} />
        <Route path="result" element={<ResultPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
