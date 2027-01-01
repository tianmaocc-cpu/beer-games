import ErrorBanner from "../components/ErrorBanner.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import CardsPlayPage from "./CardsPlayPage.tsx";
import DiceModesPlayPage from "./DiceModesPlayPage.tsx";
import DicePlayPage from "./DicePlayPage.tsx";
import MinesPlayPage from "./MinesPlayPage.tsx";
import { useRoom } from "./RoomSession.tsx";

export default function PlayPage() {
  const { t } = useI18n();
  const { room, isHost, send, error } = useRoom();
  if (room.gameId === "dice") {
    if (!room.game || room.game.kind === "dice") return <DicePlayPage />;
    return <DiceModesPlayPage />;
  }
  if (room.gameId === "cards") return <CardsPlayPage />;
  if (room.gameId === "mines") return <MinesPlayPage />;

  return (
    <Shell>
      <p className="pt-2 text-xs tracking-[0.25em] text-tavern-gold">{t("play.kicker")}</p>
      <h1 className="mt-2 text-3xl font-bold">{t(`games.${room.gameId}`)}</h1>
      <p className="mt-3 text-base leading-7 text-tavern-foam/80">{t("play.placeholder")}</p>
      <ul className="mt-6 space-y-2">
        {room.players.map((p) => (
          <li key={p.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
            {p.nickname}
            {p.isHost ? ` · ${t("play.host")}` : ""}
            {p.connected ? "" : ` · ${t("play.offline")}`}
          </li>
        ))}
      </ul>
      {isHost ? (
        <div className="mt-8">
          <PrimaryButton onClick={() => send({ type: "returnToLobby" })}>{t("play.returnLobby")}</PrimaryButton>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-tavern-foam/70">{t("play.hostCanReturn")}</p>
      )}
      <ErrorBanner error={error} />
      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
