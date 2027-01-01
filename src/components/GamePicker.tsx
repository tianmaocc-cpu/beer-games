import { GAME_BLURBS, GAME_IDS, GAME_LABELS, type GameId } from "@shared/constants";

export default function GamePicker({
  selected,
  isHost,
  onSelect,
}: {
  selected: GameId;
  isHost: boolean;
  onSelect: (id: GameId) => void;
}) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">这局玩什么</h2>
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
                active
                  ? "border-tavern-gold bg-tavern-gold/15"
                  : "border-transparent bg-tavern-wood"
              } disabled:opacity-100`}
            >
              <div className="font-semibold">{GAME_LABELS[id]}</div>
              <div className="mt-1 text-xs leading-5 text-tavern-foam/60">{GAME_BLURBS[id]}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
