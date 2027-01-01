import type { PlayerPublic } from "@shared/types";

export default function OfflineBanner({
  players,
  reconnecting,
}: {
  players: PlayerPublic[];
  reconnecting?: boolean;
}) {
  const gone = players.filter((p) => !p.connected);
  if (!reconnecting && gone.length === 0) return null;

  return (
    <div className="rounded-2xl border border-tavern-amber/40 bg-tavern-amber/10 px-4 py-3 text-sm leading-6 text-tavern-foam/85">
      {reconnecting ? <p>信号不稳，正在重连。你的座位还留着。</p> : null}
      {gone.length > 0 ? (
        <p>
          {gone.map((p) => p.nickname).join("、")} 掉线了，座位还占着。回来点「回到桌上」或刷新即可。
        </p>
      ) : null}
    </div>
  );
}
