import { GAME_LABELS } from "@shared/constants";
import { sipsPassed, sipsTaken } from "@shared/dice";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

export default function ResultPage() {
  const { room, isHost, send } = useRoom();
  const game = room.game?.kind === "dice" ? room.game : null;

  return (
    <Shell>
      <p className="pt-6 text-xs tracking-[0.25em] text-tavern-gold">结算</p>
      <h1 className="mt-2 text-3xl font-bold">{GAME_LABELS[room.gameId]}</h1>
      <p className="mt-3 text-sm text-tavern-foam/70">只记这一局。过掉的不算喝。</p>

      <ul className="mt-6 space-y-2">
        {room.players.map((p) => {
          const taken = game ? sipsTaken(game, p.seatId) : 0;
          const passed = game ? sipsPassed(game, p.seatId) : 0;
          return (
            <li key={p.seatId} className="flex min-h-12 items-center justify-between rounded-2xl bg-tavern-wood px-4">
              <span>{p.nickname}</span>
              <span className="text-sm text-tavern-foam/70">
                {taken} 口{passed ? ` · 过 ${passed}` : ""}
              </span>
            </li>
          );
        })}
      </ul>

      {isHost ? (
        <div className="mt-8 space-y-3">
          {room.gameId === "dice" ? (
            <PrimaryButton onClick={() => send({ type: "playAgain" })}>再来一局</PrimaryButton>
          ) : null}
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "returnToLobby" })}
          >
            回大厅换游戏
          </button>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-tavern-foam/60">等房主再来一局或回大厅。</p>
      )}

      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
