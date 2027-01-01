import type { PlayerPublic } from "@shared/types";
import { joinNames } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function OfflineBanner({
  players,
  reconnecting,
}: {
  players: PlayerPublic[];
  reconnecting?: boolean;
}) {
  const { locale, t } = useI18n();
  const gone = players.filter((p) => !p.connected);
  if (!reconnecting && gone.length === 0) return null;

  return (
    <div className="rounded-2xl border border-tavern-amber/40 bg-tavern-amber/10 px-4 py-3 text-sm leading-6 text-tavern-foam/90">
      {reconnecting ? <p>{t("offline.reconnecting")}</p> : null}
      {gone.length > 0 ? <p>{t("offline.gone", { names: joinNames(gone.map((p) => p.nickname), locale) })}</p> : null}
    </div>
  );
}
