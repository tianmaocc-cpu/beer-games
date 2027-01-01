import type {
  CardRank,
  CardSuit,
  CardsGamePublic,
  DrinkEvent,
  DrinkReason,
  DrawnCard,
} from "./types.ts";

export const SUITS: CardSuit[] = ["hearts", "diamonds", "clubs", "spades"];
export const SUIT_LABELS: Record<CardSuit, string> = {
  hearts: "红桃",
  diamonds: "方块",
  clubs: "梅花",
  spades: "黑桃",
};
export const MAX_SIPS_PER_CARD = 2;

export interface Card {
  suit: CardSuit;
  rank: CardRank;
}

export type RandomInt = (maxExclusive: number) => number;

export function isAce(rank: CardRank): boolean {
  return rank === 1;
}

export function isFace(rank: CardRank): boolean {
  return rank >= 11;
}

export function rankLabel(rank: CardRank): string {
  if (rank === 1) return "A";
  if (rank === 11) return "J";
  if (rank === 12) return "Q";
  if (rank === 13) return "K";
  return String(rank);
}

export function sipsForRank(rank: CardRank): number {
  return isFace(rank) ? MAX_SIPS_PER_CARD : 1;
}

export function fullDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      cards.push({ suit, rank: rank as CardRank });
    }
  }
  return cards;
}

export function shuffleDeck(cards: Card[], randomInt: RandomInt): Card[] {
  const next = [...cards];
  for (let i = next.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const a = next[i]!;
    const b = next[j]!;
    next[i] = b;
    next[j] = a;
  }
  return next;
}

export function nextSeatId(current: string, order: string[]): string {
  if (order.length === 0) return current;
  const i = order.indexOf(current);
  if (i < 0) return order[0]!;
  return order[(i + 1) % order.length]!;
}

export function sipsTaken(game: CardsGamePublic, seatId: string): number {
  return game.drinks
    .filter((d) => d.seatId === seatId && d.status === "taken")
    .reduce((n, d) => n + d.sips, 0);
}

export function sipsPassed(game: CardsGamePublic, seatId: string): number {
  return game.drinks
    .filter((d) => d.seatId === seatId && d.status === "passed")
    .reduce((n, d) => n + d.sips, 0);
}

export type CardEffect =
  | { type: "auto"; drinks: { seatId: string; reason: DrinkReason; sips: number }[] }
  | { type: "ace" }
  | { type: "assign"; count: number };

export function effectForCard(card: Card, drawerSeatId: string, seatOrder: string[]): CardEffect {
  if (isAce(card.rank)) return { type: "ace" };
  if (card.suit === "diamonds") return { type: "assign", count: 1 };

  const sips = sipsForRank(card.rank);
  if (card.suit === "hearts") {
    return { type: "auto", drinks: [{ seatId: drawerSeatId, reason: "hearts", sips }] };
  }
  if (card.suit === "clubs") {
    return {
      type: "auto",
      drinks: seatOrder
        .filter((id) => id !== drawerSeatId)
        .map((seatId) => ({ seatId, reason: "clubs" as const, sips })),
    };
  }
  const next = nextSeatId(drawerSeatId, seatOrder);
  return { type: "auto", drinks: [{ seatId: next, reason: "spades", sips }] };
}

export function cardTitle(card: Pick<DrawnCard, "suit" | "rank">): string {
  return `${SUIT_LABELS[card.suit]}${rankLabel(card.rank)}`;
}

export function pendingDrinks(game: CardsGamePublic): DrinkEvent[] {
  return game.drinks.filter((d) => d.round === game.drawnCount && d.status === "pending");
}
