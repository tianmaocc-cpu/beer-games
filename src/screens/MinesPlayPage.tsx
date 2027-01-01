import { useEffect, useState } from "react";
import type { MinesCellPublic, MinesGamePublic, PlayerPublic } from "@shared/types";
import DrinkPanel from "../components/DrinkPanel.tsx";
import ErrorBanner from "../components/ErrorBanner.tsx";
import HostEndGame from "../components/HostEndGame.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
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

function nameOf(players: PlayerPublic[], seatId: string, fallback: string): string {
  return players.find((p) => p.seatId === seatId)?.nickname ?? fallback;
}

export default function MinesPlayPage() {
  const { t } = useI18n();
  const { room, seatId, isHost, send, error } = useRoom();
  const game = room.game?.kind === "mines" ? room.game : null;
  const [selected, setSelected] = useState<number | null>(null);
  const someone = t("play.someone");

  useEffect(() => {
    setSelected(null);
  }, [game?.lastReveal?.index, game?.currentSeatId, game?.stage]);

  if (!game) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/80">{t("session.syncing")}</p>
      </Shell>
    );
  }

  const myTurn = seatId === game.currentSeatId && game.stage === "play";
  const allPending = game.drinks.filter((d) => d.status === "pending");
  const myPending = allPending.filter((d) => d.seatId === seatId);
  const openCount = game.cells.filter((c) => c.state !== "hidden").length;
  const safeTotal = game.width * game.height - game.mineCount;
  const turnName = nameOf(room.players, game.currentSeatId, someone);

  return (
    <Shell>
      <header className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("play.kicker")}</p>
          <h1 className="text-2xl font-bold">{t("mines.title")}</h1>
        </div>
        <p className="text-sm text-tavern-foam/75">{t("mines.size", { w: game.width, h: game.height, n: game.mineCount })}</p>
      </header>

      <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("mines.hint")}</p>

      <p className="mt-3 text-center text-sm text-tavern-gold">
        {game.stage === "boardClear"
          ? t("mines.clear")
          : `${t("mines.turn", { name: turnName })}${myTurn ? t("players.youMark") : ""}`}
      </p>
      <p className="mt-1 text-center text-xs text-tavern-foam/65">
        {t("mines.opened", { open: openCount, safe: safeTotal })}
      </p>

      <Board
        game={game}
        selected={selected}
        myTurn={myTurn}
        mineLabel={t("mines.mine")}
        onSelect={setSelected}
      />

      {myTurn && selected !== null ? (
        <div className="mt-4">
          <PrimaryButton onClick={() => send({ type: "revealCell", index: selected })}>{t("mines.reveal")}</PrimaryButton>
        </div>
      ) : null}

      {myTurn && selected === null ? (
        <p className="mt-4 text-center text-sm text-tavern-foam/70">{t("mines.pickFirst")}</p>
      ) : null}

      <ul className="mt-4 space-y-1 text-sm text-tavern-foam/80">
        {game.hits.map((h) => (
          <li key={h.seatId} className="flex justify-between">
            <span>
              {nameOf(room.players, h.seatId, someone)}
              {h.seatId === seatId ? t("play.youDot") : ""}
            </span>
            <span>{t("mines.hit", { n: h.count })}</span>
          </li>
        ))}
      </ul>

      <DrinkPanel
        drinks={isHost ? allPending : myPending}
        players={room.players}
        selfId={seatId}
        onResolve={(drinkId, passed) => send({ type: "resolveDrink", drinkId, passed })}
      />

      {isHost ? <HostEndGame onEnd={() => send({ type: "endGame" })} /> : null}

      <ErrorBanner error={error} />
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
  mineLabel,
  onSelect,
}: {
  game: MinesGamePublic;
  selected: number | null;
  myTurn: boolean;
  mineLabel: string;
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
            {cellLabel(cell, mineLabel)}
          </button>
        );
      })}
    </div>
  );
}

function cellLabel(cell: MinesCellPublic, mineLabel: string): string {
  if (cell.state === "hidden") return "";
  if (cell.state === "mine") return mineLabel;
  return cell.adj > 0 ? String(cell.adj) : "";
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
