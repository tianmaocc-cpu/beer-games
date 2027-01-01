import { GAME_IDS, type GameId } from "@shared/constants";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function GamePicker({
  selected,
  isHost,
  onSelect,
}: {
  selected: GameId;
  isHost: boolean;
  onSelect: (id: GameId) => void;
}) {
  const { t } = useI18n();

  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">{t("games.title")}</h2>
      <div className="grid gap-2">
        {GAME_IDS.map((id) => {
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              disabled={!isHost}
              onClick={() => onSelect(id)}
              className={`min-h-16 rounded-3xl border px-4 py-3 text-left ${
                active ? "border-tavern-gold bg-tavern-gold/15" : "border-transparent bg-tavern-wood"
              } disabled:opacity-100`}
            >
              <div className="font-semibold">{t(`games.${id}`)}</div>
              <div className="mt-1 text-xs leading-5 text-tavern-foam/70">{t(`games.${id}Blurb`)}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
