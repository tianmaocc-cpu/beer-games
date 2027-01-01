import type { DrinkEvent, PlayerPublic } from "@shared/types";
import { drinkReason } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import PrimaryButton from "./PrimaryButton.tsx";

function nameOf(players: PlayerPublic[], seatId: string, fallback: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? fallback;
}

export default function DrinkPanel({
  drinks,
  players,
  selfId,
  onResolve,
}: {
  drinks: DrinkEvent[];
  players: PlayerPublic[];
  selfId: string | null;
  onResolve: (id: string, passed: boolean) => void;
}) {
  const { t } = useI18n();
  if (drinks.length === 0) return null;
  const someone = t("play.someone");
  return (
    <section className="mt-6 space-y-3">
      {drinks.map((d) => (
        <div key={d.id} className="rounded-3xl bg-tavern-wood p-4">
          <p className="text-sm">
            {d.seatId === selfId ? t("players.you") : nameOf(players, d.seatId, someone)} · {drinkReason(d.reason, t)} ·{" "}
            {t("drink.sips", { n: d.sips })}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <PrimaryButton onClick={() => onResolve(d.id, false)}>{t("drink.take")}</PrimaryButton>
            <button
              type="button"
              className="min-h-12 rounded-2xl border border-tavern-foam/25 text-sm"
              onClick={() => onResolve(d.id, true)}
            >
              {t("drink.pass")}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
