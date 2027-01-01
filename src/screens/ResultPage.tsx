import { sipsPassedOf, sipsTakenOf } from "@shared/drinks";
import { yahtzeeTotal } from "@shared/yahtzee";
import type { DrinkEvent } from "@shared/types";
import PrimaryButton from "../components/PrimaryButton.tsx";
import RulesSheet from "../components/RulesSheet.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useRoom } from "./RoomSession.tsx";

function drinksOf(game: ReturnType<typeof useRoom>["room"]["game"]): DrinkEvent[] {
  if (game && "drinks" in game) return game.drinks;
  return [];
}

export default function ResultPage() {
  const { t } = useI18n();
  const { room, isHost, send } = useRoom();
  const game = room.game;
  const title =
    room.gameId === "dice"
      ? t("result.diceTitle", { variant: t(`variants.${room.config.diceVariant}`) })
      : t(`games.${room.gameId}`);

  return (
    <Shell>
      <p className="pt-2 text-xs tracking-[0.25em] text-tavern-gold">{t("result.kicker")}</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-tavern-foam/80">{t("result.hint")}</p>

      <ul className="mt-6 space-y-2">
        {room.players.map((p) => {
          const list = drinksOf(game);
          const taken = sipsTakenOf(list, p.seatId);
          const skipped = sipsPassedOf(list, p.seatId);
          const tasks = game?.kind === "tasks" ? (game.done[p.seatId] ?? 0) : null;
          const score = game?.kind === "yahtzee" ? yahtzeeTotal(game.scores[p.seatId] ?? {}) : null;
          const bits = [
            t("result.sips", { n: taken }),
            skipped ? t("result.passed", { n: skipped }) : "",
            score !== null ? t("result.score", { n: score }) : "",
          ].filter(Boolean);
          return (
            <li key={p.seatId} className="flex min-h-12 items-center justify-between rounded-2xl bg-tavern-wood px-4">
              <span>{p.nickname}</span>
              <span className="text-sm text-tavern-foam/75">
                {tasks !== null ? t("result.done", { n: tasks }) : bits.join(" · ")}
              </span>
            </li>
          );
        })}
      </ul>

      {isHost ? (
        <div className="mt-8 space-y-3">
          <PrimaryButton onClick={() => send({ type: "playAgain" })}>{t("result.again")}</PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "returnToLobby" })}
          >
            {t("result.lobby")}
          </button>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-tavern-foam/70">{t("result.waitHost")}</p>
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
