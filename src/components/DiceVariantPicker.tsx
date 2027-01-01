import {
  DICE_VARIANT_BLURBS,
  DICE_VARIANT_LABELS,
  DICE_VARIANTS,
  type DiceVariant,
} from "@shared/dice-variants";

export default function DiceVariantPicker({
  selected,
  isHost,
  onSelect,
}: {
  selected: DiceVariant;
  isHost: boolean;
  onSelect: (id: DiceVariant) => void;
}) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">摇骰子玩法</h2>
      <p className="mb-2 text-xs leading-5 text-tavern-foam/55">
        人多玩大话骰。2–3 人玩快艇。只想快速决定就比大小。
      </p>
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
              <div className="font-semibold">{DICE_VARIANT_LABELS[id]}</div>
              <div className="mt-1 text-xs leading-5 text-tavern-foam/60">{DICE_VARIANT_BLURBS[id]}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
