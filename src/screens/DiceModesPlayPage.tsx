import { useState } from "react";
import { YAHTZEE_CATS, yahtzeeScore, yahtzeeTotal, type YahtzeeCat } from "@shared/yahtzee";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import DiceFace from "../components/DiceFace.tsx";
import DrinkPanel from "../components/DrinkPanel.tsx";
import ErrorBanner from "../components/ErrorBanner.tsx";
import HostEndGame from "../components/HostEndGame.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { formatPokerLabel, formatSangongLabel } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useRoom } from "./RoomSession.tsx";

function nameOf(players: PlayerPublic[], seatId: string, fallback: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? fallback;
}

function pending(drinks: DrinkEvent[], round?: number): DrinkEvent[] {
  return drinks.filter((d) => d.status === "pending" && (round === undefined || d.round === round));
}

const YAHTZEE_KEYS: Record<YahtzeeCat, string> = {
  ones: "yahtzee.ones",
  twos: "yahtzee.twos",
  threes: "yahtzee.threes",
  fours: "yahtzee.fours",
  fives: "yahtzee.fives",
  sixes: "yahtzee.sixes",
  threeKind: "yahtzee.threeKind",
  fourKind: "yahtzee.fourKind",
  fullHouse: "yahtzee.fullHouse",
  smallStraight: "yahtzee.smallStraight",
  largeStraight: "yahtzee.largeStraight",
  yahtzee: "yahtzee.yahtzee",
  chance: "yahtzee.chance",
};

export default function DiceModesPlayPage() {
  const { t } = useI18n();
  const { room, isHost, send, error } = useRoom();
  const game = room.game;
  const title =
    game?.kind === "pokerDice"
      ? t("variants.poker")
      : game?.kind === "oddEven"
        ? t("variants.oddEven")
        : game?.kind === "liar" || game?.kind === "sangong" || game?.kind === "yahtzee" || game?.kind === "tasks"
          ? t(`variants.${game.kind}`)
          : t("games.dice");

  return (
    <Shell>
      <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("play.kicker")}</p>
      <h1 className="text-2xl font-bold">{title}</h1>
      {game?.kind === "liar" ? <LiarTable /> : null}
      {game?.kind === "sangong" ? <SangongTable /> : null}
      {game?.kind === "pokerDice" ? <PokerTable /> : null}
      {game?.kind === "yahtzee" ? <YahtzeeTable /> : null}
      {game?.kind === "oddEven" ? <OddEvenTable /> : null}
      {game?.kind === "tasks" ? <TasksTable /> : null}
      {isHost ? <HostEndGame onEnd={() => send({ type: "endGame" })} /> : null}
      <ErrorBanner error={error} />
      <div className="mt-auto pt-8">
        <SafetyNote compact />
      </div>
    </Shell>
  );
}

function LiarTable() {
  const { t } = useI18n();
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "liar" ? room.game : null;
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState(2);
  const [zhai, setZhai] = useState(false);
  const someone = t("play.someone");
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId;
  const mine = game.hands.find((h) => h.seatId === seatId);
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("liar.hint")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(mine?.faces ?? [null, null, null, null, null]).map((f, i) => (
          <DiceFace key={i} value={f} />
        ))}
      </div>
      {game.bid ? (
        <p className="mt-4 text-center text-sm text-tavern-gold">
          {t("liar.bid", {
            name: nameOf(room.players, game.bidSeatId ?? "", someone),
            qty: game.bid.qty,
            face: game.bid.face,
          })}
          {game.bid.zhai ? t("liar.zhaiMark") : ""}
        </p>
      ) : (
        <p className="mt-4 text-center text-sm text-tavern-foam/80">{t("liar.noBid")}</p>
      )}
      {game.revealed ? (
        <ul className="mt-4 space-y-2">
          {game.hands.map((h) => (
            <li key={h.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
              <p className="text-sm">{nameOf(room.players, h.seatId, someone)}</p>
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
          {t("liar.actual", {
            n: game.actualCount,
            outcome: game.bidTrue ? t("liar.bidTrue") : t("liar.bidFalse"),
          })}
        </p>
      ) : null}
      {myTurn && (game.stage === "awaitBid" || game.stage === "awaitCall") ? (
        <section className="mt-6 space-y-3 rounded-3xl bg-tavern-wood p-4">
          <div className="flex items-center justify-between">
            <span>{t("liar.minQty")}</span>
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
            className={`min-h-12 w-full rounded-2xl ${zhai || face === 1 ? "bg-tavern-gold text-tavern-ink" : "border border-tavern-foam/25"}`}
          >
            {face === 1 || zhai ? t("liar.zhaiOn") : t("liar.zhaiOff")}
          </button>
          <PrimaryButton onClick={() => send({ type: "liarBid", qty, face, zhai: zhai || face === 1 })}>
            {t("liar.call")}
          </PrimaryButton>
          {game.stage === "awaitCall" ? (
            <button
              type="button"
              className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
              onClick={() => send({ type: "liarOpen" })}
            >
              {t("liar.open")}
            </button>
          ) : null}
        </section>
      ) : (
        <p className="mt-6 text-center text-sm text-tavern-foam/80">
          {t("liar.wait", { name: nameOf(room.players, game.turnSeatId, someone) })}
        </p>
      )}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>{t("liar.next")}</PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function SangongTable() {
  const { t } = useI18n();
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "sangong" ? room.game : null;
  const someone = t("play.someone");
  if (!game) return null;
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("sangong.hint")}</p>
      <p className="mt-2 text-sm text-tavern-foam/70">{t("sangong.round", { round: game.round, max: game.maxRounds })}</p>
      {game.stage === "guess" ? (
        <div className="mt-6 grid grid-cols-3 gap-2">
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "small" })}>{t("sangong.guessSmall")}</PrimaryButton>
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "big" })}>{t("sangong.guessBig")}</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/25"
            onClick={() => send({ type: "setGuess", guess: "skip" })}
          >
            {t("sangong.skip")}
          </button>
        </div>
      ) : null}
      {game.stage === "guess" ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>{t("sangong.rollAll")}</PrimaryButton>
        </div>
      ) : null}
      {game.rolls ? (
        <ul className="mt-4 space-y-2">
          {game.rolls.map((r) => (
            <li key={r.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
              <div className="flex justify-between text-sm">
                <span>
                  {nameOf(room.players, r.seatId, someone)}
                  {game.minSeatIds.includes(r.seatId) ? ` · ${t("dice.min")}` : ""}
                </span>
                <span>{formatSangongLabel(r.faces, t)}</span>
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
            {game.round >= game.maxRounds ? t("dice.results") : t("dice.next")}
          </PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function PokerTable() {
  const { t } = useI18n();
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "pokerDice" ? room.game : null;
  const [pick, setPick] = useState<number[]>([]);
  const someone = t("play.someone");
  if (!game) return null;
  const me = game.players.find((p) => p.seatId === seatId);
  const myTurn = seatId === game.turnSeatId && game.stage === "turn";
  const drinks = pending(game.drinks);
  const toggle = (i: number) =>
    setPick((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("poker.hint")}</p>
      <ul className="mt-4 space-y-2">
        {game.players.map((p) => (
          <li key={p.seatId} className="rounded-2xl bg-tavern-wood px-4 py-3">
            <div className="flex justify-between text-sm">
              <span>
                {nameOf(room.players, p.seatId, someone)}
                {p.locked ? ` · ${t("poker.locked")}` : ""}
                {game.minSeatIds.includes(p.seatId) ? ` · ${t("dice.min")}` : ""}
              </span>
              <span>{formatPokerLabel(p.faces, t)}</span>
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
          <p className="text-center text-sm text-tavern-foam/80">{t("poker.rerollLeft", { n: game.rollsLeft })}</p>
          <PrimaryButton
            disabled={pick.length === 0 || game.rollsLeft <= 0}
            onClick={() => {
              send({ type: "reroll", indices: pick });
              setPick([]);
            }}
          >
            {t("poker.reroll")}
          </PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "lockHand" })}
          >
            {t("poker.lock")}
          </button>
        </div>
      ) : game.stage === "turn" ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/80">
          {t("liar.wait", { name: nameOf(room.players, game.turnSeatId, someone) })}
        </p>
      ) : null}
      <DrinkPanel
        drinks={isHost ? drinks : drinks.filter((d) => d.seatId === seatId)}
        players={room.players}
        selfId={seatId}
        onResolve={(id, passed) => send({ type: "resolveDrink", drinkId: id, passed })}
      />
      {game.stage === "waitingNext" || (game.stage === "showdown" && drinks.length === 0) ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "nextRound" })}>{t("poker.results")}</PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function YahtzeeTable() {
  const { t } = useI18n();
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "yahtzee" ? room.game : null;
  const someone = t("play.someone");
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId && game.stage === "rolling";
  const myCard = game.scores[seatId ?? ""] ?? {};
  const drinks = pending(game.drinks);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("yahtzee.hint")}</p>
      <p className="mt-2 text-sm text-tavern-gold">{t("yahtzee.turn", { name: nameOf(room.players, game.turnSeatId, someone) })}</p>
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
            {t("yahtzee.reroll", { n: game.rollsLeft })}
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
                <span>{t(YAHTZEE_KEYS[cat])}</span>
                <span>{filled !== undefined ? filled : myTurn ? preview : "—"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="mt-3 text-xs text-tavern-foam/70">
        {room.players.map((p) => (
          <li key={p.seatId}>
            {p.nickname} {t("yahtzee.points", { n: yahtzeeTotal(game.scores[p.seatId] ?? {}) })}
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
  const { t } = useI18n();
  const { room, seatId, isHost, send } = useRoom();
  const game = room.game?.kind === "oddEven" ? room.game : null;
  if (!game) return null;
  const drinks = pending(game.drinks, game.round);
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("oddEven.hint")}</p>
      <p className="mt-2 text-sm text-tavern-foam/70">{t("sangong.round", { round: game.round, max: game.maxRounds })}</p>
      {game.stage === "guess" ? (
        <div className="mt-6 grid grid-cols-3 gap-2">
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "odd" })}>{t("oddEven.odd")}</PrimaryButton>
          <PrimaryButton onClick={() => send({ type: "setGuess", guess: "even" })}>{t("oddEven.even")}</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/25"
            onClick={() => send({ type: "setGuess", guess: "skip" })}
          >
            {t("oddEven.skip")}
          </button>
        </div>
      ) : null}
      {game.stage === "guess" ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>{t("oddEven.roll")}</PrimaryButton>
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
            {game.round >= game.maxRounds ? t("dice.results") : t("dice.next")}
          </PrimaryButton>
        </div>
      ) : null}
    </>
  );
}

function TasksTable() {
  const { t } = useI18n();
  const { room, seatId, send } = useRoom();
  const game = room.game?.kind === "tasks" ? room.game : null;
  const someone = t("play.someone");
  if (!game) return null;
  const myTurn = seatId === game.turnSeatId;
  const taskKey = game.face ? (`tasks.${game.face}` as const) : null;
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("tasks.hint")}</p>
      <p className="mt-2 text-sm text-tavern-gold">{t("tasks.turn", { name: nameOf(room.players, game.turnSeatId, someone) })}</p>
      {game.stage === "ready" && myTurn ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>{t("tasks.roll")}</PrimaryButton>
        </div>
      ) : null}
      {game.face && taskKey ? (
        <div className="mt-6 rounded-3xl bg-tavern-wood p-4 text-center">
          <DiceFace value={game.face} />
          <p className="mt-4 text-lg font-semibold">{t(taskKey)}</p>
        </div>
      ) : null}
      {game.stage === "rolled" && myTurn ? (
        <div className="mt-6 grid grid-cols-2 gap-2">
          <PrimaryButton onClick={() => send({ type: "completeTask", passed: false })}>{t("tasks.done")}</PrimaryButton>
          <button
            type="button"
            className="min-h-12 rounded-2xl border border-tavern-foam/25"
            onClick={() => send({ type: "completeTask", passed: true })}
          >
            {t("tasks.pass")}
          </button>
        </div>
      ) : null}
      <ul className="mt-4 text-sm text-tavern-foam/80">
        {room.players.map((p) => (
          <li key={p.seatId}>{t("tasks.completed", { name: p.nickname, n: game.done[p.seatId] ?? 0 })}</li>
        ))}
      </ul>
    </>
  );
}
