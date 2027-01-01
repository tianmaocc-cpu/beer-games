import { useEffect, useState } from "react";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import DiceFace from "../components/DiceFace.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

const REASON: Partial<Record<DrinkEvent["reason"], string>> = {
  min: "点数最小",
  pair: "桌上有对子",
  assign: "被点名",
  mine: "踩雷",
  mostMines: "踩雷最多",
};

function nameOf(players: PlayerPublic[], seatId: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? "有人";
}

export default function DicePlayPage() {
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "dice" ? room.game : null;
  const [picking, setPicking] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!game || game.stage === "ready" || !game.rolls) {
      setShake(false);
      return;
    }
    setShake(true);
    const t = window.setTimeout(() => setShake(false), 900);
    return () => window.clearTimeout(t);
  }, [game?.round, game?.stage, game?.rolls]);

  useEffect(() => {
    setPicking(null);
  }, [game?.round, game?.pendingAssign?.join(",")]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/70">正在同步这一局…</p>
      </Shell>
    );
  }

  const myPending = game.drinks.filter(
    (d) => d.round === game.round && d.status === "pending" && d.seatId === seatId,
  );
  const allPending = game.drinks.filter((d) => d.round === game.round && d.status === "pending");
  const iAssign = Boolean(seatId && game.pendingAssign.includes(seatId));
  const canShake = game.stage === "ready";

  return (
    <Shell>
      <header className="flex items-baseline justify-between">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">局内</p>
          <h1 className="text-2xl font-bold">比大小</h1>
        </div>
        <p className="text-sm text-tavern-foam/70">
          {game.round}/{game.maxRounds} 轮 · {game.diceCount} 颗
        </p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        最小喝一口。最大点一个人喝。骰子全相同是对子，其他人喝、对子免。不想喝就过。
      </p>

      {canShake ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>摇骰子</PrimaryButton>
          <p className="mt-2 text-center text-xs text-tavern-foam/55">谁先点都一样，服务器统一摇。</p>
        </div>
      ) : null}

      {game.rolls ? (
        <ul className="mt-6 space-y-3">
          {game.rolls.map((roll) => (
            <li key={roll.seatId} className="rounded-3xl bg-tavern-wood p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {nameOf(room.players, roll.seatId)}
                  {roll.seatId === seatId ? " · 你" : ""}
                </span>
                <span className="text-sm text-tavern-foam/70">
                  {shake ? "…" : `${roll.total} 点`}
                  {!shake && roll.isPair ? " · 对子" : ""}
                  {!shake && game.minSeatIds.includes(roll.seatId) ? " · 最小" : ""}
                  {!shake && game.maxSeatIds.includes(roll.seatId) ? " · 最大" : ""}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {roll.faces.map((face, i) => (
                  <DiceFace key={i} value={face} shaking={shake} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-center text-tavern-foam/60">点下面，全桌一起出点数。</p>
      )}

      {!shake && iAssign ? (
        <AssignPicker
          players={room.players}
          selfId={seatId}
          picking={picking}
          onPick={setPicking}
          onConfirm={(target) => {
            send({ type: "assignDrink", targetSeatId: target });
            setPicking(null);
          }}
        />
      ) : null}

      {!shake && game.pendingAssign.length > 0 && !iAssign ? (
        <p className="mt-4 text-center text-sm text-tavern-foam/70">
          等 {game.pendingAssign.map((id) => nameOf(room.players, id)).join("、")} 点人喝酒。
        </p>
      ) : null}

      {!shake && (myPending.length > 0 || (isHost && allPending.length > 0)) ? (
        <DrinkList
          drinks={isHost ? allPending : myPending}
          players={room.players}
          selfId={seatId}
          onResolve={(drinkId, passed) => send({ type: "resolveDrink", drinkId, passed })}
        />
      ) : null}

      {game.stage === "waitingNext" ? (
        <div className="mt-6 space-y-3">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>
            {game.round >= game.maxRounds ? "看结算" : "下一轮"}
          </PrimaryButton>
        </div>
      ) : null}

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

function AssignPicker({
  players,
  selfId,
  picking,
  onPick,
  onConfirm,
}: {
  players: PlayerPublic[];
  selfId: string | null;
  picking: string | null;
  onPick: (id: string) => void;
  onConfirm: (id: string) => void;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
      <h2 className="font-semibold">你最大，点一个人喝一口</h2>
      <p className="mt-1 text-xs text-tavern-foam/55">先点头像，再确认，避免误触。</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {players.map((p) => (
          <li key={p.seatId}>
            <button
              type="button"
              onClick={() => onPick(p.seatId)}
              className={`min-h-12 w-full rounded-2xl px-3 text-sm ${
                picking === p.seatId ? "bg-tavern-gold text-tavern-ink" : "bg-tavern-foam/10"
              }`}
            >
              {p.nickname}
              {p.seatId === selfId ? "（你）" : ""}
            </button>
          </li>
        ))}
      </ul>
      <PrimaryButton className="mt-3" disabled={!picking} onClick={() => picking && onConfirm(picking)}>
        就点这个人
      </PrimaryButton>
    </section>
  );
}

function DrinkList({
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
  return (
    <section className="mt-6 space-y-3">
      {drinks.map((d) => (
        <div key={d.id} className="rounded-3xl bg-tavern-wood p-4">
          <p className="text-sm">
            {d.seatId === selfId ? "你" : nameOf(players, d.seatId)} · {REASON[d.reason] ?? "喝酒"} · {d.sips} 口
            {d.fromSeatId ? `（${nameOf(players, d.fromSeatId)} 点的）` : ""}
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
