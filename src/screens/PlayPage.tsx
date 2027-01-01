import { GAME_LABELS } from "@shared/constants";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import CardsPlayPage from "./CardsPlayPage.tsx";
import DiceModesPlayPage from "./DiceModesPlayPage.tsx";
import DicePlayPage from "./DicePlayPage.tsx";
import MinesPlayPage from "./MinesPlayPage.tsx";
import { useRoom } from "./RoomSession.tsx";

export default function PlayPage() {
  const { room, isHost, send } = useRoom();
  if (room.gameId === "dice") {
    if (!room.game || room.game.kind === "dice") return <DicePlayPage />;
    return <DiceModesPlayPage />;
  }
  if (room.gameId === "cards") return <CardsPlayPage />;
  if (room.gameId === "mines") return <MinesPlayPage />;

  return (
    <Shell>
      <p className="pt-6 text-xs tracking-[0.25em] text-tavern-gold">局内</p>
      <h1 className="mt-2 text-3xl font-bold">{GAME_LABELS[room.gameId]}</h1>
      <p className="mt-3 text-base leading-7 text-tavern-foam/75">
        房间已经同步开局了，这是占位桌面。完整规则下一波就接上。
      </p>
      <ul className="mt-6 space-y-2">
        {room.players.map((p) => (
          <li key={p.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
            {p.nickname}
            {p.isHost ? " · 房主" : ""}
            {p.connected ? "" : " · 掉线"}
          </li>
        ))}
      </ul>
      {isHost ? (
        <div className="mt-8">
          <PrimaryButton onClick={() => send({ type: "returnToLobby" })}>回大厅</PrimaryButton>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-tavern-foam/60">房主可以把大家带回大厅。</p>
      )}
      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
