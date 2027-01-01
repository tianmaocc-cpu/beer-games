import type { PlayerPublic } from "@shared/types";

export default function PlayerList({
  players,
  maxPlayers,
  selfId,
}: {
  players: PlayerPublic[];
  maxPlayers: number;
  selfId: string | null;
}) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">在座</h2>
        <span className="text-xs text-tavern-foam/55">
          {players.length}/{maxPlayers}
        </span>
      </div>
      <ul className="space-y-2">
        {players.map((p) => (
          <li
            key={p.seatId}
            className="flex min-h-12 items-center justify-between rounded-2xl bg-tavern-wood px-4"
          >
            <span className="truncate">
              {p.nickname}
              {p.seatId === selfId ? <span className="ml-2 text-xs text-tavern-gold">你</span> : null}
            </span>
            <span className="shrink-0 text-xs text-tavern-foam/60">
              {p.isHost ? "房主 · " : ""}
              {p.connected ? "在线" : "掉线占座"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
