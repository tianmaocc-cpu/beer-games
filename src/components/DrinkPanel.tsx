import type { DrinkEvent, PlayerPublic } from "@shared/types";
import PrimaryButton from "./PrimaryButton.tsx";

const REASON: Partial<Record<DrinkEvent["reason"], string>> = {
  min: "点数最小",
  pair: "桌上有对子",
  assign: "被点名",
  lose: "这轮落下",
  wrongGuess: "猜错了",
  mine: "踩雷",
  mostMines: "踩雷最多",
};

function nameOf(players: PlayerPublic[], seatId: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? "有人";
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
  if (drinks.length === 0) return null;
  return (
    <section className="mt-6 space-y-3">
      {drinks.map((d) => (
        <div key={d.id} className="rounded-3xl bg-tavern-wood p-4">
          <p className="text-sm">
            {d.seatId === selfId ? "你" : nameOf(players, d.seatId)} · {REASON[d.reason] ?? "喝酒"} · {d.sips} 口
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <PrimaryButton onClick={() => onResolve(d.id, false)}>喝一口</PrimaryButton>
            <button
              type="button"
              className="min-h-12 rounded-2xl border border-tavern-foam/20 text-sm"
              onClick={() => onResolve(d.id, true)}
            >
              过
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
