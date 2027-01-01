import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./screens/HomePage.tsx";
import RoomGate from "./screens/RoomGate.tsx";
import LobbyPage from "./screens/LobbyPage.tsx";
import PlayPage from "./screens/PlayPage.tsx";
import ResultPage from "./screens/ResultPage.tsx";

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
