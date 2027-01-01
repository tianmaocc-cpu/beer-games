import { DICE_VARIANTS, type DiceVariant } from "@shared/dice-variants";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function DiceVariantPicker({
  selected,
  isHost,
  onSelect,
}: {
  selected: DiceVariant;
  isHost: boolean;
  onSelect: (id: DiceVariant) => void;
}) {
  const { t } = useI18n();

  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">{t("variants.title")}</h2>
      <p className="mb-2 text-xs leading-5 text-tavern-foam/70">{t("variants.hint")}</p>
      <div className="grid gap-2">
        {DICE_VARIANTS.map((id) => {
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              disabled={!isHost}
              onClick={() => onSelect(id)}
              className={`min-h-14 rounded-3xl border px-4 py-3 text-left ${
                active ? "border-tavern-gold bg-tavern-gold/15" : "border-transparent bg-tavern-wood"
              } disabled:opacity-100`}
            >
              <div className="font-semibold">{t(`variants.${id}`)}</div>
              <div className="mt-1 text-xs leading-5 text-tavern-foam/70">{t(`variants.${id}Blurb`)}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
