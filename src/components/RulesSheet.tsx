import { useState } from "react";
import { GAME_LABELS, GAME_RULES, type GameId } from "@shared/constants";

export default function RulesSheet({ gameId }: { gameId: GameId }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        className="min-h-12 w-full rounded-2xl border border-tavern-foam/20 text-sm text-tavern-foam/80"
        onClick={() => setOpen(true)}
      >
        看规则
      </button>
      {open ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 p-4" role="dialog" aria-modal>
          <div className="w-full max-w-md rounded-t-3xl bg-tavern-wood p-5 pb-8">
            <p className="text-xs tracking-[0.25em] text-tavern-gold">规则</p>
            <h2 className="mt-1 text-xl font-bold">{GAME_LABELS[gameId]}</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-tavern-foam/80">
              {GAME_RULES[gameId].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-5 text-tavern-foam/55">不想喝就过。关键操作要再确认一次，避免手滑。</p>
            <button
              type="button"
              className="mt-5 min-h-12 w-full rounded-2xl bg-tavern-gold font-semibold text-tavern-ink"
              onClick={() => setOpen(false)}
            >
              知道了
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
