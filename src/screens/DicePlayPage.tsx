import { useEffect, useState } from "react";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import DiceFace from "../components/DiceFace.tsx";
import ErrorBanner from "../components/ErrorBanner.tsx";
import HostEndGame from "../components/HostEndGame.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { drinkReason, joinNames } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useRoom } from "./RoomSession.tsx";

function nameOf(players: PlayerPublic[], seatId: string, fallback: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? fallback;
}

export default function DicePlayPage() {
  const { locale, t } = useI18n();
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "dice" ? room.game : null;
  const [picking, setPicking] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const someone = t("play.someone");

  useEffect(() => {
    if (!game || game.stage === "ready" || !game.rolls) {
      setShake(false);
      return;
    }
    setShake(true);
    const tmr = window.setTimeout(() => setShake(false), 900);
    return () => window.clearTimeout(tmr);
  }, [game?.round, game?.stage, game?.rolls]);

  useEffect(() => {
    setPicking(null);
  }, [game?.round, game?.pendingAssign?.join(",")]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/80">{t("session.syncing")}</p>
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
      <header className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("play.kicker")}</p>
          <h1 className="text-2xl font-bold">{t("dice.compareTitle")}</h1>
        </div>
        <p className="text-sm text-tavern-foam/75">
          {t("dice.round", { round: game.round, max: game.maxRounds, dice: game.diceCount })}
        </p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("dice.compareHint")}</p>

      {canShake ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "rollRound" })}>{t("dice.roll")}</PrimaryButton>
          <p className="mt-2 text-center text-xs text-tavern-foam/65">{t("dice.rollHint")}</p>
        </div>
      ) : null}

      {game.rolls ? (
        <ul className="mt-6 space-y-3">
          {game.rolls.map((roll) => {
            const tags = [
              !shake && roll.isPair ? t("dice.pair") : "",
              !shake && game.minSeatIds.includes(roll.seatId) ? t("dice.min") : "",
              !shake && game.maxSeatIds.includes(roll.seatId) ? t("dice.max") : "",
            ].filter(Boolean);
            return (
              <li key={roll.seatId} className="rounded-3xl bg-tavern-wood p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {nameOf(room.players, roll.seatId, someone)}
                    {roll.seatId === seatId ? t("play.youDot") : ""}
                  </span>
                  <span className="text-sm text-tavern-foam/75">
                    {shake ? "…" : t("dice.points", { n: roll.total })}
                    {tags.length ? ` · ${tags.join(" · ")}` : ""}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {roll.faces.map((face, i) => (
                    <DiceFace key={i} value={face} shaking={shake} />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 text-center text-tavern-foam/70">{t("dice.empty")}</p>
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
        <p className="mt-4 text-center text-sm text-tavern-foam/80">
          {t("dice.waitAssign", {
            names: joinNames(
              game.pendingAssign.map((id) => nameOf(room.players, id, someone)),
              locale,
            ),
          })}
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
            {game.round >= game.maxRounds ? t("dice.results") : t("dice.next")}
          </PrimaryButton>
        </div>
      ) : null}

      {isHost ? <HostEndGame onEnd={() => send({ type: "endGame" })} /> : null}

      <ErrorBanner error={error} />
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
  const { t } = useI18n();
  return (
    <section className="mt-6 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
      <h2 className="font-semibold">{t("dice.assignTitle")}</h2>
      <p className="mt-1 text-xs text-tavern-foam/70">{t("dice.assignHint")}</p>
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
              {p.seatId === selfId ? t("players.youMark") : ""}
            </button>
          </li>
        ))}
      </ul>
      <PrimaryButton className="mt-3" disabled={!picking} onClick={() => picking && onConfirm(picking)}>
        {t("dice.confirmAssign")}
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
  const { t } = useI18n();
  const someone = t("play.someone");
  return (
    <section className="mt-6 space-y-3">
      {drinks.map((d) => (
        <div key={d.id} className="rounded-3xl bg-tavern-wood p-4">
          <p className="text-sm">
            {d.seatId === selfId ? t("players.you") : nameOf(players, d.seatId, someone)} · {drinkReason(d.reason, t)} ·{" "}
            {t("drink.sips", { n: d.sips })}
            {d.fromSeatId ? t("drink.from", { name: nameOf(players, d.fromSeatId, someone) }) : ""}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <PrimaryButton onClick={() => onResolve(d.id, false)}>{t("drink.take")}</PrimaryButton>
            <button
              type="button"
              className="min-h-12 rounded-2xl border border-tavern-foam/25 text-sm"
              onClick={() => onResolve(d.id, true)}
            >
              {t("drink.pass")}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
