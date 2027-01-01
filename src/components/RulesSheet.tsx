import { useState } from "react";
import type { GameId } from "@shared/constants";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function RulesSheet({ gameId }: { gameId: GameId }) {
  const { m, t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        className="min-h-12 w-full rounded-2xl border border-tavern-foam/25 text-sm text-tavern-foam/85"
        onClick={() => setOpen(true)}
      >
        {t("rules.open")}
      </button>
      {open ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/55 p-4" role="dialog" aria-modal>
          <div className="w-full max-w-md rounded-t-3xl bg-tavern-wood p-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("rules.kicker")}</p>
            <h2 className="mt-1 text-xl font-bold">{t(`games.${gameId}`)}</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-tavern-foam/85">
              {m.rules[gameId].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-5 text-tavern-foam/65">{t("rules.hint")}</p>
            <button
              type="button"
              className="mt-5 min-h-12 w-full rounded-2xl bg-tavern-gold font-semibold text-tavern-ink"
              onClick={() => setOpen(false)}
            >
              {t("rules.ok")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
