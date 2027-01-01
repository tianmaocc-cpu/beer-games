import { rankLabel } from "@shared/cards";
import type { CardRank, CardSuit } from "@shared/types";
import { useI18n } from "../i18n/I18nProvider.tsx";

const SUIT_MARK: Record<CardSuit, string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

export default function CardFace({
  suit,
  rank,
  faceUp,
}: {
  suit?: CardSuit;
  rank?: CardRank;
  faceUp: boolean;
}) {
  const { m, t } = useI18n();
  const red = suit === "hearts" || suit === "diamonds";
  const suitName = suit ? m.suits[suit] : "";
  return (
    <div
      className={`mx-auto flex h-52 w-36 flex-col justify-between rounded-[1.75rem] border-2 p-4 shadow-lg ${
        faceUp ? "border-tavern-foam/30 bg-tavern-foam" : "border-tavern-gold/40 bg-tavern-wood"
      }`}
      aria-label={faceUp && suit && rank ? `${suitName}${rankLabel(rank)}` : t("cards.cardBack")}
    >
      {faceUp && suit && rank ? (
        <>
          <div className={red ? "text-tavern-amber" : "text-tavern-ink"}>
            <p className="text-2xl font-bold leading-none">{rankLabel(rank)}</p>
            <p className="mt-1 text-sm">{suitName}</p>
          </div>
          <p className={`self-center text-6xl ${red ? "text-tavern-amber" : "text-tavern-ink"}`}>{SUIT_MARK[suit]}</p>
          <p className={`self-end text-2xl font-bold ${red ? "text-tavern-amber" : "text-tavern-ink"}`}>
            {rankLabel(rank)}
          </p>
        </>
      ) : (
        <div className="flex h-full items-center justify-center">
          <p className="text-lg tracking-[0.4em] text-tavern-gold">{m.brand.cardBack}</p>
        </div>
      )}
    </div>
  );
}
