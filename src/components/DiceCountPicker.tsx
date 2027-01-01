import { MAX_DICE, MIN_DICE } from "@shared/constants";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function DiceCountPicker({
  count,
  isHost,
  onChange,
}: {
  count: number;
  isHost: boolean;
  onChange: (count: number) => void;
}) {
  const { t } = useI18n();

  return (
    <section className="rounded-3xl bg-tavern-wood p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{t("diceCount.title")}</h2>
          <p className="mt-1 text-xs leading-5 text-tavern-foam/70">{t("diceCount.hint")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-12 w-12 rounded-2xl bg-tavern-foam/10 text-2xl disabled:opacity-30"
            disabled={!isHost || count <= MIN_DICE}
            onClick={() => onChange(count - 1)}
            aria-label={t("diceCount.dec")}
          >
            −
          </button>
          <span className="w-8 text-center text-2xl font-bold tabular-nums">{count}</span>
          <button
            type="button"
            className="h-12 w-12 rounded-2xl bg-tavern-foam/10 text-2xl disabled:opacity-30"
            disabled={!isHost || count >= MAX_DICE}
            onClick={() => onChange(count + 1)}
            aria-label={t("diceCount.inc")}
          >
            +
          </button>
        </div>
      </div>
    </section>
  );
}
