import { Link } from "react-router-dom";
import type { GameId } from "@shared/constants";
import DiceCountPicker from "../components/DiceCountPicker.tsx";
import DiceVariantPicker from "../components/DiceVariantPicker.tsx";
import ErrorBanner from "../components/ErrorBanner.tsx";
import GamePicker from "../components/GamePicker.tsx";
import InvitePanel from "../components/InvitePanel.tsx";
import PlayerList from "../components/PlayerList.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import RulesSheet from "../components/RulesSheet.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useRoom } from "./RoomSession.tsx";

export default function LobbyPage() {
  const { t } = useI18n();
  const { room, seatId, isHost, send, error } = useRoom();
  const canStart = room.players.length >= room.minPlayersToStart;
  const startLabel =
    room.gameId === "dice"
      ? t("lobby.startDice", { name: t(`variants.${room.config.diceVariant}`) })
      : room.gameId === "cards"
        ? t("lobby.startCards")
        : t("lobby.startMines");

  return (
    <Shell>
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("lobby.kicker")}</p>
          <h1 className="text-xl font-bold">{t("brand.name")}</h1>
        </div>
        <Link to="/" className="inline-flex min-h-12 items-center px-3 text-sm text-tavern-foam/80">
          {t("lobby.home")}
        </Link>
      </header>

      <div className="space-y-4 pb-8">
        <InvitePanel code={room.code} />
        <PlayerList players={room.players} maxPlayers={room.maxPlayers} selfId={seatId} />
        <GamePicker
          selected={room.gameId}
          isHost={isHost}
          onSelect={(gameId: GameId) => send({ type: "selectGame", gameId })}
        />
        {room.gameId === "dice" ? (
          <DiceVariantPicker
            selected={room.config.diceVariant}
            isHost={isHost}
            onSelect={(variant) => send({ type: "setDiceVariant", variant })}
          />
        ) : null}
        {room.gameId === "dice" && room.config.diceVariant === "compare" ? (
          <DiceCountPicker
            count={room.config.diceCount}
            isHost={isHost}
            onChange={(count) => send({ type: "setDiceCount", count })}
          />
        ) : null}

        {isHost ? (
          <PrimaryButton disabled={!canStart} onClick={() => send({ type: "start" })}>
            {canStart ? startLabel : t("lobby.waitMore", { n: room.minPlayersToStart - room.players.length })}
          </PrimaryButton>
        ) : (
          <p className="rounded-2xl bg-tavern-wood px-4 py-3 text-center text-sm text-tavern-foam/80">
            {t("lobby.waitHost")}
          </p>
        )}

        <RulesSheet gameId={room.gameId} />
        <ErrorBanner error={error} />
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
