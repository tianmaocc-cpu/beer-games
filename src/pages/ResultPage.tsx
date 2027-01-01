import { GAME_LABELS } from "@shared/constants";
import { DICE_VARIANT_LABELS } from "@shared/dice-variants";
import { sipsPassedOf, sipsTakenOf } from "@shared/drinks";
import { yahtzeeTotal } from "@shared/yahtzee";
import type { DrinkEvent } from "@shared/types";
import PrimaryButton from "../components/PrimaryButton.tsx";
import RulesSheet from "../components/RulesSheet.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

function drinksOf(game: ReturnType<typeof useRoom>["room"]["game"]): DrinkEvent[] {
  if (game && "drinks" in game) return game.drinks;
  return [];
}

export default function ResultPage() {
  const { room, isHost, send } = useRoom();
  const game = room.game;
  const title =
    room.gameId === "dice"
      ? `摇骰子 · ${DICE_VARIANT_LABELS[room.config.diceVariant]}`
      : GAME_LABELS[room.gameId];

  return (
    <Shell>
      <p className="pt-6 text-xs tracking-[0.25em] text-tavern-gold">结算</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-tavern-foam/70">只记这一局。过掉的不算喝。</p>

      <ul className="mt-6 space-y-2">
        {room.players.map((p) => {
          const list = drinksOf(game);
          const taken = sipsTakenOf(list, p.seatId);
          const skipped = sipsPassedOf(list, p.seatId);
          const tasks = game?.kind === "tasks" ? (game.done[p.seatId] ?? 0) : null;
          const score = game?.kind === "yahtzee" ? yahtzeeTotal(game.scores[p.seatId] ?? {}) : null;
          return (
            <li key={p.seatId} className="flex min-h-12 items-center justify-between rounded-2xl bg-tavern-wood px-4">
              <span>{p.nickname}</span>
              <span className="text-sm text-tavern-foam/70">
                {tasks !== null
                  ? `完成 ${tasks}`
                  : `${taken} 口${skipped ? ` · 过 ${skipped}` : ""}${score !== null ? ` · ${score} 分` : ""}`}
              </span>
            </li>
          );
        })}
      </ul>

      {isHost ? (
        <div className="mt-8 space-y-3">
          <PrimaryButton onClick={() => send({ type: "playAgain" })}>再来一局</PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "returnToLobby" })}
          >
            回大厅换游戏
          </button>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-tavern-foam/60">等房主再来一局或回大厅换游戏。</p>
      )}

      <div className="mt-4">
        <RulesSheet gameId={room.gameId} />
      </div>

      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
