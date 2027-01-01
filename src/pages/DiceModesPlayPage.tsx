import { useState } from "react";
import { DICE_VARIANT_LABELS } from "@shared/dice-variants";
import { YAHTZEE_CATS, YAHTZEE_LABELS, yahtzeeScore, yahtzeeTotal } from "@shared/yahtzee";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import DiceFace from "../components/DiceFace.tsx";
import DrinkPanel from "../components/DrinkPanel.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

function nameOf(players: PlayerPublic[], seatId: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? "有人";
}

function pending(drinks: DrinkEvent[], round?: number): DrinkEvent[] {
  return drinks.filter((d) => d.status === "pending" && (round === undefined || d.round === round));
}

export default function DiceModesPlayPage() {
  const { room, isHost, send, error } = useRoom();
  const game = room.game;
  const title =
    game?.kind === "pokerDice"
      ? DICE_VARIANT_LABELS.poker
      : game?.kind === "oddEven"
        ? DICE_VARIANT_LABELS.oddEven
        : game?.kind === "liar" || game?.kind === "sangong" || game?.kind === "yahtzee" || game?.kind === "tasks"
          ? DICE_VARIANT_LABELS[game.kind]
          : "摇骰子";

  return (
    <Shell>
      <p className="text-xs tracking-[0.25em] text-tavern-gold">局内</p>
      <h1 className="text-2xl font-bold">{title}</h1>
      {game?.kind === "liar" ? <LiarTable /> : null}
      {game?.kind === "sangong" ? <SangongTable /> : null}
      {game?.kind === "pokerDice" ? <PokerTable /> : null}
      {game?.kind === "yahtzee" ? <YahtzeeTable /> : null}
      {game?.kind === "oddEven" ? <OddEvenTable /> : null}
      {game?.kind === "tasks" ? <TasksTable /> : null}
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

function LiarTable() {
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "liar" ? room.game : null;
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState(2);
  const [zhai, setZhai] = useState(false);
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId;
  const mine = game.hands.find((h) => h.seatId === seatId);
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        偷看自己的 5 颗。叫「至少 X 个 Y」。1 可当万能，叫斋或叫 1 点后 1 不再万能。下家加叫或开。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(mine?.faces ?? [null, null, null, null, null]).map((f, i) => (
          <DiceFace key={i} value={f} />
        ))}
      </div>
      {game.bid ? (
        <p className="mt-4 text-center text-sm text-tavern-gold">
          {nameOf(room.players, game.bidSeatId ?? "")} 叫 {game.bid.qty} 个 {game.bid.face}
          {game.bid.zhai ? " · 斋" : ""}
        </p>
      ) : (
        <p className="mt-4 text-center text-sm text-tavern-foam/70">还没人叫。</p>
      )}
      {game.revealed ? (
        <ul className="mt-4 space-y-2">
          {game.hands.map((h) => (
            <li key={h.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
              <p className="text-sm">{nameOf(room.players, h.seatId)}</p>
              <div className="mt-2 flex gap-1">
                {(h.faces ?? []).map((f, i) => (
                  <DiceFace key={i} value={f} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {game.actualCount !== null ? (
        <p className="mt-3 text-center text-sm">
          实际 {game.actualCount} 个 · {game.bidTrue ? "叫对了，开的人喝" : "叫崩了，叫的人喝"}
        </p>
      ) : null}
      {myTurn && (game.stage === "awaitBid" || game.stage === "awaitCall") ? (
        <section className="mt-6 space-y-3 rounded-3xl bg-tavern-wood p-4">
          <div className="flex items-center justify-between">
            <span>至少几颗</span>
            <div className="flex gap-2">
              <button type="button" className="h-12 w-12 rounded-2xl bg-tavern-foam/10" onClick={() => setQty(Math.max(1, qty - 1))}>
                −
              </button>
              <span className="w-8 self-center text-center text-xl font-bold">{qty}</span>
              <button
                type="button"
                className="h-12 w-12 rounded-2xl bg-tavern-foam/10"
                onClick={() => setQty(Math.min(room.players.length * 5, qty + 1))}
              >
                +
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFace(n)}
                className={`h-12 w-12 rounded-2xl ${face === n ? "bg-tavern-gold text-tavern-ink" : "bg-tavern-foam/10"}`}
              >
                {n}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setZhai(!zhai)}
            className={`min-h-12 w-full rounded-2xl ${zhai || face === 1 ? "bg-tavern-gold text-tavern-ink" : "border border-tavern-foam/20"}`}
          >
            {face === 1 || zhai ? "斋（1 不当万能）" : "普通叫（1 可当万能）"}
          </button>
          <PrimaryButton onClick={() => send({ type: "liarBid", qty, face, zhai: zhai || face === 1 })}>
            就这样叫
          </PrimaryButton>
          {game.stage === "awaitCall" ? (
            <button
              type="button"
              className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
              onClick={() => send({ type: "liarOpen" })}
            >
              开
            </button>
          ) : null}
        </section>
      ) : (
        <p className="mt-6 text-center text-sm text-tavern-foam/70">等 {nameOf(room.players, game.turnSeatId)}</p>
      )}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>下一把</PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function SangongTable() {
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "sangong" ? room.game : null;
  if (!game) return null;
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        3 颗。豹子最大，然后对子，再比散点。可先猜 4–10 小 / 11–17 大，豹子不算大小。
      </p>
      <p className="mt-2 text-sm text-tavern-foam/60">
        {game.round}/{game.maxRounds} 轮
      </p>
      {game.stage === "guess" ? (
        <div className="mt-6 grid grid-cols-3 gap-2">
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "small" })}>猜小</PrimaryButton>
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "big" })}>猜大</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/20"
            onClick={() => send({ type: "setGuess", guess: "skip" })}
          >
            不猜
          </button>
        </div>
      ) : null}
      {game.stage === "guess" ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>全桌摇</PrimaryButton>
        </div>
      ) : null}
      {game.rolls ? (
        <ul className="mt-4 space-y-2">
          {game.rolls.map((r) => (
            <li key={r.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
              <div className="flex justify-between text-sm">
                <span>
                  {nameOf(room.players, r.seatId)}
                  {game.minSeatIds.includes(r.seatId) ? " · 最小" : ""}
                </span>
                <span>{r.label}</span>
              </div>
              <div className="mt-2 flex gap-1">
                {r.faces.map((f, i) => (
                  <DiceFace key={i} value={f} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>
            {game.round >= game.maxRounds ? "看结算" : "下一轮"}
          </PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function PokerTable() {
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "pokerDice" ? room.game : null;
  const [pick, setPick] = useState<number[]>([]);
  if (!game) return null;
  const me = game.players.find((p) => p.seatId === seatId);
  const myTurn = seatId === game.turnSeatId && game.stage === "turn";
  const drinks = pending(game.drinks);
  const toggle = (i: number) =>
    setPick((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        5 颗比牌型。轮到你时可重摇选中的骰子，最多两次，然后定牌。
      </p>
      <ul className="mt-4 space-y-2">
        {game.players.map((p) => (
          <li key={p.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
            <div className="flex justify-between text-sm">
              <span>
                {nameOf(room.players, p.seatId)}
                {p.locked ? " · 定了" : ""}
                {game.minSeatIds.includes(p.seatId) ? " · 最小" : ""}
              </span>
              <span>{p.label}</span>
            </div>
            <div className="mt-2 flex gap-1">
              {p.faces.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={!myTurn || p.seatId !== seatId}
                  onClick={() => toggle(i)}
                  className={pick.includes(i) && p.seatId === seatId ? "ring-2 ring-tavern-gold rounded-2xl" : ""}
                >
                  <DiceFace value={f} />
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {myTurn && me && !me.locked ? (
        <div className="mt-6 space-y-3">
          <p className="text-center text-sm text-tavern-foam/70">还可重摇 {game.rollsLeft} 次。点骰子选中再重摇。</p>
          <PrimaryButton
            disabled={pick.length === 0 || game.rollsLeft <= 0}
            onClick={() => {
              send({ type: "reroll", indices: pick });
              setPick([]);
            }}
          >
            重摇选中的
          </PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "lockHand" })}
          >
            定牌
          </button>
        </div>
      ) : game.stage === "turn" ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/70">等 {nameOf(room.players, game.turnSeatId)}</p>
      ) : null}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" || (game.stage === "showdown" && drinks.length === 0) ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>看结算</PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function YahtzeeTable() {
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "yahtzee" ? room.game : null;
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId && game.stage === "rolling";
  const myCard = game.scores[seatId ?? ""] ?? {};
  const drinks = pending(game.drinks);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        最多 3 摇，选一项记分。上半区满 63 加 35。局末总分最低喝一口。
      </p>
      <p className="mt-2 text-sm text-tavern-gold">轮到 {nameOf(room.players, game.turnSeatId)}</p>
      <div className="mt-4 flex gap-2">
        {game.faces.map((f, i) => (
          <button
            key={i}
            type="button"
            disabled={!myTurn}
            onClick={() => {
              const held = [...game.held];
              held[i] = !held[i];
              send({ type: "holdDice", held });
            }}
            className={game.held[i] ? "ring-2 ring-tavern-gold rounded-2xl" : ""}
          >
            <DiceFace value={f} />
          </button>
        ))}
      </div>
      {myTurn ? (
        <div className="mt-4">
          <PrimaryButton disabled={game.rollsLeft <= 0} onClick={() => send({ type: "reroll", indices: [] })}>
            重摇未锁定的（剩 {game.rollsLeft}）
          </PrimaryButton>
        </div>
      ) : null}
      <ul className="mt-4 space-y-1">
        {YAHTZEE_CATS.map((cat) => {
          const filled = myCard[cat];
          const preview = yahtzeeScore(game.faces, cat);
          return (
            <li key={cat}>
              <button
                type="button"
                disabled={!myTurn || filled !== undefined}
                onClick={() => send({ type: "scoreYahtzee", cat })}
                className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-tavern-wood px-4 text-sm disabled:opacity-50"
              >
                <span>{YAHTZEE_LABELS[cat]}</span>
                <span>{filled !== undefined ? filled : myTurn ? preview : "—"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="mt-3 text-xs text-tavern-foam/60">
        {room.players.map((p) => (
          <li key={p.seatId}>
            {p.nickname} {yahtzeeTotal(game.scores[p.seatId] ?? {})} 分
          </li>
        ))}
      </ul>
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
    </>
  );
}

function OddEvenTable() {
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "oddEven" ? room.game : null;
  if (!game) return null;
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">先猜单或双，再摇一颗。猜错喝一口，可不猜。</p>
      <p className="mt-2 text-sm text-tavern-foam/60">
        {game.round}/{game.maxRounds} 轮
      </p>
      {game.stage === "guess" ? (
        <div className="mt-6 grid grid-cols-3 gap-2">
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "odd" })}>单</PrimaryButton>
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "even" })}>双</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/20"
            onClick={() => send({ type: "setGuess", guess: "skip" })}
          >
            不猜
          </button>
        </div>
      ) : null}
      {game.stage === "guess" ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>摇</PrimaryButton>
        </div>
      ) : null}
      {game.face ? (
        <div className="mt-6 flex justify-center">
          <DiceFace value={game.face} />
        </div>
      ) : null}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>
            {game.round >= game.maxRounds ? "看结算" : "下一轮"}
          </PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function TasksTable() {
  const { room, seatId, send } = useRoom();
  const game = room.game?.kind === "tasks" ? room.game : null;
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId;
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/70">
        不拼酒。摇到 1–6 对应一个轻松任务，做过或过掉都换下一位。
      </p>
      <p className="mt-2 text-sm text-tavern-gold">轮到 {nameOf(room.players, game.turnSeatId)}</p>
      {game.stage === "ready" && myTurn ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>摇任务</PrimaryButton>
        </div>
      ) : null}
      {game.face && game.task ? (
        <div className="mt-6 rounded-3xl bg-tavern-wood p-4 text-center">
          <DiceFace value={game.face} />
          <p className="mt-4 text-lg font-semibold">{game.task}</p>
        </div>
      ) : null}
      {game.stage === "rolled" && myTurn ? (
        <div className="mt-6 grid grid-cols-2 gap-2">
          <PrimaryButton onClick={() => send({ type: "completeTask", passed: false })}>做过了</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/20"
            onClick={() => send({ type: "completeTask", passed: true })}
          >
            过
          </button>
        </div>
      ) : null}
      <ul className="mt-4 text-sm text-tavern-foam/70">
        {room.players.map((p) => (
          <li key={p.seatId}>
            {p.nickname} · 完成 {game.done[p.seatId] ?? 0}
          </li>
        ))}
      </ul>
    </>
  );
}
