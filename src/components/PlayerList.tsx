import type { PlayerPublic } from "@shared/types";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function PlayerList({
  players,
  maxPlayers,
  selfId,
}: {
  players: PlayerPublic[];
  maxPlayers: number;
  selfId: string | null;
}) {
  const { t } = useI18n();

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">{t("players.title")}</h2>
        <span className="text-xs text-tavern-foam/70">
          {players.length}/{maxPlayers}
        </span>
      </div>
      {players.length === 0 ? (
        <p className="rounded-2xl bg-tavern-wood px-4 py-3 text-sm text-tavern-foam/70">{t("lobby.emptyTable")}</p>
      ) : (
        <ul className="space-y-2">
          {players.map((p) => (
            <li
              key={p.seatId}
              className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-tavern-wood px-4"
            >
              <span className="truncate">
                {p.nickname}
                {p.seatId === selfId ? <span className="ml-2 text-xs text-tavern-gold">{t("players.you")}</span> : null}
              </span>
              <span className="shrink-0 text-xs text-tavern-foam/70">
                {p.isHost ? `${t("players.host")} · ` : ""}
                {p.connected ? t("players.online") : t("players.held")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
