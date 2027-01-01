import { useEffect, useState } from "react";
import { cardTitle, pendingDrinks } from "@shared/cards";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import CardFace from "../components/CardFace.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

const REASON: Partial<Record<DrinkEvent["reason"], string>> = {
  hearts: "红桃，自己喝",
  clubs: "梅花，其他人喝",
  spades: "黑桃，下家喝",
  ace: "抽到 A",
  assign: "被点名",
};

function nameOf(players: PlayerPublic[], seatId: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? "有人";
}

export default function CardsPlayPage() {
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "cards" ? room.game : null;
  const [picking, setPicking] = useState<string | null>(null);
  const [faceUp, setFaceUp] = useState(true);

  useEffect(() => {
    if (!game?.lastCard || game.drawnCount === 0) {
      setFaceUp(true);
      return;
    }
    setFaceUp(false);
    const t = window.setTimeout(() => setFaceUp(true), 900);
    return () => window.clearTimeout(t);
  }, [game?.drawnCount]);

  useEffect(() => {
    setPicking(null);
  }, [game?.drawnCount, game?.assignNeeded]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/70">正在同步这一局…</p>
      </Shell>
    );
  }

  const myTurn = seatId === game.turnSeatId;
  const canDraw = game.stage === "awaitDraw" && myTurn;
  const iChooseAce = faceUp && game.stage === "awaitAce" && seatId === game.lastCard?.drawerSeatId;
  const iAssign = faceUp && game.stage === "awaitAssign" && seatId === game.assignFromSeatId;
  const allPending = pendingDrinks(game);
  const myPending = allPending.filter((d) => d.seatId === seatId);
  const turnName = nameOf(room.players, game.turnSeatId);

  return (
    <Shell>
      <header className="flex items-baseline justify-between">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">局内</p>
          <h1 className="text-2xl font-bold">抽牌花色任务</h1>
        </div>
        <p className="text-sm text-tavern-foam/70">还剩 {game.remaining} 张</p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        红桃自己喝，方块点人，梅花其他人喝，黑桃下家喝。J/Q/K 再加一口，A
        选自己喝两口或点两人。不想喝就过。
      </p>

      <p className="mt-4 text-center text-sm text-tavern-gold">
        {game.stage === "awaitDraw" ? `轮到 ${turnName} 抽` : `这张是 ${turnName} 抽的`}
      </p>

      <div className="mt-5">
        {game.lastCard ? (
          <CardFace suit={game.lastCard.suit} rank={game.lastCard.rank} faceUp={faceUp} />
        ) : (
          <CardFace faceUp={false} />
        )}
        {faceUp && game.lastCard ? (
          <p className="mt-3 text-center text-lg font-semibold">{cardTitle(game.lastCard)}</p>
        ) : (
          <p className="mt-3 text-center text-sm text-tavern-foam/55">先看牌背，再翻开。</p>
        )}
      </div>

      {canDraw ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "drawCard" })}>抽一张</PrimaryButton>
        </div>
      ) : null}

      {game.stage === "awaitDraw" && !myTurn ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/70">等 {turnName} 点抽。</p>
      ) : null}

      {iChooseAce ? (
        <section className="mt-6 space-y-3 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
          <h2 className="font-semibold">抽到 A，选一种</h2>
          <PrimaryButton onClick={() => send({ type: "chooseAce", mode: "self" })}>
            自己喝 2 口
          </PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "chooseAce", mode: "assign" })}
          >
            指定两人各 1 口
          </button>
        </section>
      ) : null}

      {game.stage === "awaitAce" && !iChooseAce && faceUp ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/70">
          等 {nameOf(room.players, game.lastCard?.drawerSeatId ?? "")} 选 A。
        </p>
      ) : null}

      {iAssign ? (
        <AssignPicker
          players={room.players}
          selfId={seatId}
          picking={picking}
          needed={game.assignNeeded}
          taken={game.assignedSeatIds}
          onPick={setPicking}
          onConfirm={(target) => {
            send({ type: "assignDrink", targetSeatId: target });
            setPicking(null);
          }}
        />
      ) : null}

      {game.stage === "awaitAssign" && !iAssign && faceUp ? (
        <p className="mt-4 text-center text-sm text-tavern-foam/70">
          等 {nameOf(room.players, game.assignFromSeatId ?? "")} 点人。
        </p>
      ) : null}

      {faceUp && (myPending.length > 0 || (isHost && allPending.length > 0)) ? (
        <DrinkList
          drinks={isHost ? allPending : myPending}
          players={room.players}
          selfId={seatId}
          onResolve={(drinkId, passed) => send({ type: "resolveDrink", drinkId, passed })}
        />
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
  needed,
  taken,
  onPick,
  onConfirm,
}: {
  players: PlayerPublic[];
  selfId: string | null;
  picking: string | null;
  needed: number;
  taken: string[];
  onPick: (id: string) => void;
  onConfirm: (id: string) => void;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
      <h2 className="font-semibold">
        {needed === 2 ? "再点两个人，各喝一口" : needed === 1 && taken.length > 0 ? "再点一个人" : "点一个人喝"}
      </h2>
      <p className="mt-1 text-xs text-tavern-foam/55">先点头像，再确认，避免误触。</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {players.map((p) => {
          const used = taken.includes(p.seatId);
          return (
            <li key={p.seatId}>
              <button
                type="button"
                disabled={used}
                onClick={() => onPick(p.seatId)}
                className={`min-h-12 w-full rounded-2xl px-3 text-sm disabled:opacity-40 ${
                  picking === p.seatId ? "bg-tavern-gold text-tavern-ink" : "bg-tavern-foam/10"
                }`}
              >
                {p.nickname}
                {p.seatId === selfId ? "（你）" : ""}
                {used ? " · 已点" : ""}
              </button>
            </li>
          );
        })}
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
            <PrimaryButton onClick={() => onResolve(d.id, false)}>
              {d.sips === 2 ? "喝两口" : "喝一口"}
            </PrimaryButton>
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
