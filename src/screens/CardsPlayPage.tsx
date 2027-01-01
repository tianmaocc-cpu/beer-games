import { useEffect, useState } from "react";
import { pendingDrinks } from "@shared/cards";
import type { DrinkEvent, PlayerPublic } from "@shared/types";
import CardFace from "../components/CardFace.tsx";
import ErrorBanner from "../components/ErrorBanner.tsx";
import HostEndGame from "../components/HostEndGame.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { cardTitle, drinkReason } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useRoom } from "./RoomSession.tsx";

function nameOf(players: PlayerPublic[], seatId: string, fallback: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? fallback;
}

export default function CardsPlayPage() {
  const { m, t } = useI18n();
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "cards" ? room.game : null;
  const [picking, setPicking] = useState<string | null>(null);
  const [faceUp, setFaceUp] = useState(true);
  const someone = t("play.someone");

  useEffect(() => {
    if (!game?.lastCard || game.drawnCount === 0) {
      setFaceUp(true);
      return;
    }
    setFaceUp(false);
    const tmr = window.setTimeout(() => setFaceUp(true), 900);
    return () => window.clearTimeout(tmr);
  }, [game?.drawnCount]);

  useEffect(() => {
    setPicking(null);
  }, [game?.drawnCount, game?.assignNeeded]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/80">{t("session.syncing")}</p>
      </Shell>
    );
  }

  const myTurn = seatId === game.turnSeatId;
  const canDraw = game.stage === "awaitDraw" && myTurn;
  const iChooseAce = faceUp && game.stage === "awaitAce" && seatId === game.lastCard?.drawerSeatId;
  const iAssign = faceUp && game.stage === "awaitAssign" && seatId === game.assignFromSeatId;
  const allPending = pendingDrinks(game);
  const myPending = allPending.filter((d) => d.seatId === seatId);
  const turnName = nameOf(room.players, game.turnSeatId, someone);

  return (
    <Shell>
      <header className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("play.kicker")}</p>
          <h1 className="text-2xl font-bold">{t("cards.title")}</h1>
        </div>
        <p className="text-sm text-tavern-foam/75">{t("cards.remaining", { n: game.remaining })}</p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("cards.hint")}</p>

      <p className="mt-4 text-center text-sm text-tavern-gold">
        {game.stage === "awaitDraw" ? t("cards.turnDraw", { name: turnName }) : t("cards.drew", { name: turnName })}
      </p>

      <div className="mt-5">
        {game.lastCard ? (
          <CardFace suit={game.lastCard.suit} rank={game.lastCard.rank} faceUp={faceUp} />
        ) : (
          <CardFace faceUp={false} />
        )}
        {faceUp && game.lastCard ? (
          <p className="mt-3 text-center text-lg font-semibold">
            {cardTitle(game.lastCard.suit, game.lastCard.rank, m)}
          </p>
        ) : (
          <p className="mt-3 text-center text-sm text-tavern-foam/65">{t("cards.back")}</p>
        )}
      </div>

      {canDraw ? (
        <div className="mt-6">
          <PrimaryButton onClick={() => send({ type: "drawCard" })}>{t("cards.draw")}</PrimaryButton>
        </div>
      ) : null}

      {game.stage === "awaitDraw" && !myTurn ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/80">{t("cards.waitDraw", { name: turnName })}</p>
      ) : null}

      {iChooseAce ? (
        <section className="mt-6 space-y-3 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
          <h2 className="font-semibold">{t("cards.aceTitle")}</h2>
          <PrimaryButton onClick={() => send({ type: "chooseAce", mode: "self" })}>{t("cards.aceSelf")}</PrimaryButton>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl border border-tavern-gold/50 text-tavern-gold"
            onClick={() => send({ type: "chooseAce", mode: "assign" })}
          >
            {t("cards.aceAssign")}
          </button>
        </section>
      ) : null}

      {game.stage === "awaitAce" && !iChooseAce && faceUp ? (
        <p className="mt-6 text-center text-sm text-tavern-foam/80">
          {t("cards.waitAce", { name: nameOf(room.players, game.lastCard?.drawerSeatId ?? "", someone) })}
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
        <p className="mt-4 text-center text-sm text-tavern-foam/80">
          {t("cards.waitAssign", { name: nameOf(room.players, game.assignFromSeatId ?? "", someone) })}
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
  const { t } = useI18n();
  const title =
    needed === 2 ? t("cards.assignTwo") : needed === 1 && taken.length > 0 ? t("cards.assignOneMore") : t("cards.assignOne");
  return (
    <section className="mt-6 rounded-3xl border border-tavern-gold/40 bg-tavern-wood p-4">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-xs text-tavern-foam/70">{t("dice.assignHint")}</p>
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
                {p.seatId === selfId ? t("players.youMark") : ""}
                {used ? ` · ${t("cards.picked")}` : ""}
              </button>
            </li>
          );
        })}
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
            <PrimaryButton onClick={() => onResolve(d.id, false)}>
              {d.sips === 2 ? t("drink.takeTwo") : t("drink.take")}
            </PrimaryButton>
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
