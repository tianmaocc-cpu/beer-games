import { useEffect, useState } from "react";
import type { MinesCellPublic, MinesGamePublic, PlayerPublic } from "@shared/types";
import DrinkPanel from "../components/DrinkPanel.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

const ADJ_COLOR = [
  "",
  "text-sky-300",
  "text-emerald-300",
  "text-rose-300",
  "text-violet-300",
  "text-tavern-gold",
  "text-cyan-300",
  "text-tavern-foam",
  "text-tavern-foam/70",
];

function nameOf(players: PlayerPublic[], seatId: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? "有人";
}

function cellLabel(cell: MinesCellPublic): string {
  if (cell.state === "hidden") return "";
  if (cell.state === "mine") return "雷";
  return cell.adj > 0 ? String(cell.adj) : "";
}

export default function MinesPlayPage() {
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "mines" ? room.game : null;
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [game?.lastReveal?.index, game?.currentSeatId, game?.stage]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/70">正在同步这一局…</p>
      </Shell>
    );
  }

  const myTurn = seatId === game.currentSeatId && game.stage === "play";
  const allPending = game.drinks.filter((d) => d.status === "pending");
  const myPending = allPending.filter((d) => d.seatId === seatId);
  const openCount = game.cells.filter((c) => c.state !== "hidden").length;
  const safeTotal = game.width * game.height - game.mineCount;

  return (
    <Shell>
      <header className="flex items-baseline justify-between">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">局内</p>
          <h1 className="text-2xl font-bold">挖雷喝酒</h1>
        </div>
        <p className="text-sm text-tavern-foam/70">
          {game.width}×{game.height} · {game.mineCount} 雷
        </p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        轮流点一格。踩雷喝一口，不淘汰。先点选中再揭开，避免手滑。不想喝就过。
      </p>

      <p className="mt-3 text-center text-sm text-tavern-gold">
        {game.stage === "boardClear"
          ? "安全格都开了"
          : `轮到 ${nameOf(room.players, game.currentSeatId)}${myTurn ? "（你）" : ""}`}
      </p>
      <p className="mt-1 text-center text-xs text-tavern-foam/55">
        已揭 {openCount} · 安全格 {safeTotal}
      </p>

      <Board
        game={game}
        selected={selected}
        myTurn={myTurn}
        onSelect={setSelected}
      />

      {myTurn && selected !== null ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "revealCell", index: selected })}>揭开这格</PrimaryButton>
        </div>
      ) : null}

      {myTurn && selected === null ? (
        <p className="mt-4 text-center text-sm text-tavern-foam/60">先点一格，再揭开。</p>
      ) : null}

      <ul className="mt-4 space-y-1 text-sm text-tavern-foam/70">
        {game.hits.map((h) => (
          <li key={h.seatId} className="flex justify-between">
            <span>
              {nameOf(room.players, h.seatId)}
              {h.seatId === seatId ? " · 你" : ""}
            </span>
            <span>踩雷 {h.count}</span>
          </li>
        ))}
      </ul>

      <DrinkPanel
        drinks={isHost ? allPending : myPending}
        players={room.players}
        selfId={seatId}
        onResolve={(drinkId, passed) => send({ type: "resolveDrink", drinkId, passed })}
      />

      {isHost ? (
        <button
          type="button"
          className="mt-4 min-h-12 w-full text-sm text-tavern-foam/50"
          onClick={() => send({ type: "endGame" })}
        >
          结束这局，去结算
        </button>
      ) : null}

      {error ? <p className="mt-3 text-sm text-tavern-amber">{error}</p> : null}
      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}

function Board({
  game,
  selected,
  myTurn,
  onSelect,
}: {
  game: MinesGamePublic;
  selected: number | null;
  myTurn: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <div
      className="mt-4 grid gap-1"
      style={{ gridTemplateColumns: `repeat(${game.width}, minmax(0, 1fr))` }}
    >
      {game.cells.map((cell, index) => {
        const last = game.lastReveal?.index === index;
        const canPick = myTurn && cell.state === "hidden";
        return (
          <button
            key={index}
            type="button"
            disabled={!canPick}
            onClick={() => onSelect(index)}
            className={`flex aspect-square min-h-11 items-center justify-center rounded-lg text-base font-bold ${cellClass(cell, selected === index, last)}`}
          >
            {cellLabel(cell)}
          </button>
        );
      })}
    </div>
  );
}

function cellClass(cell: MinesCellPublic, selected: boolean, last: boolean): string {
  if (cell.state === "mine") {
    return `bg-tavern-amber text-tavern-ink ${last ? "ring-2 ring-tavern-gold" : ""}`;
  }
  if (cell.state === "open") {
    const color = cell.adj > 0 ? ADJ_COLOR[cell.adj] : "text-transparent";
    return `bg-tavern-ink/60 ${color} ${last ? "ring-2 ring-tavern-gold/70" : ""}`;
  }
  if (selected) return "bg-tavern-gold text-tavern-ink ring-2 ring-tavern-foam";
  return "bg-tavern-wood disabled:opacity-100";
}
