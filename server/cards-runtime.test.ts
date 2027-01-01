import { describe, expect, it } from "vitest";
import { fullDeck } from "../shared/cards.ts";
import { AppError } from "./errors.ts";
import {
  assignCardDrink,
  chooseAce,
  createCardsGame,
  drawCard,
  resolveCardDrink,
  shouldFinishCards,
} from "./cards-runtime.ts";

let n = 0;
const newId = () => `id-${++n}`;
const seats = ["a", "b", "c"];
const known = new Set(seats);

function deckEndingWith(
  ...cards: { suit: "hearts" | "diamonds" | "clubs" | "spades"; rank: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 }[]
) {
  const rest = fullDeck().filter(
    (c) => !cards.some((want) => want.suit === c.suit && want.rank === c.rank),
  );
  return [...rest, ...cards];
}

describe("cards runtime", () => {
  it("lets only the current seat draw, then 红桃 drinks self", () => {
    const started = createCardsGame("a", 52);
    expect(() =>
      drawCard(started, deckEndingWith({ suit: "hearts", rank: 7 }), "b", seats, newId),
    ).toThrow(AppError);

    const { game, deck } = drawCard(
      started,
      deckEndingWith({ suit: "hearts", rank: 7 }),
      "a",
      seats,
      newId,
    );
    expect(deck).toHaveLength(51);
    expect(game.lastCard).toMatchObject({ suit: "hearts", rank: 7, drawerSeatId: "a" });
    expect(game.drinks).toEqual([
      expect.objectContaining({ seatId: "a", reason: "hearts", sips: 1, status: "pending" }),
    ]);
    const taken = resolveCardDrink(game, game.drinks[0]!.id, false, "a", false, seats);
    expect(taken.stage).toBe("awaitDraw");
    expect(taken.turnSeatId).toBe("b");
  });

  it("makes 梅花 J hit everyone else for 2, and 黑桃 the next player", () => {
    const clubs = drawCard(
      createCardsGame("a", 52),
      deckEndingWith({ suit: "clubs", rank: 11 }),
      "a",
      seats,
      newId,
    ).game;
    expect(clubs.drinks.map((d) => [d.seatId, d.sips, d.reason])).toEqual([
      ["b", 2, "clubs"],
      ["c", 2, "clubs"],
    ]);

    const spades = drawCard(
      createCardsGame("c", 52),
      deckEndingWith({ suit: "spades", rank: 3 }),
      "c",
      seats,
      newId,
    ).game;
    expect(spades.drinks[0]).toMatchObject({ seatId: "a", reason: "spades", sips: 1 });
  });

  it("lets 方块 pick one person and A choose self or two people", () => {
    const diamond = drawCard(
      createCardsGame("a", 52),
      deckEndingWith({ suit: "diamonds", rank: 9 }),
      "a",
      seats,
      newId,
    ).game;
    expect(diamond.stage).toBe("awaitAssign");
    expect(diamond.assignNeeded).toBe(1);
    const named = assignCardDrink(diamond, "a", "c", known, newId, seats);
    expect(named.drinks.at(-1)).toMatchObject({
      seatId: "c",
      reason: "assign",
      fromSeatId: "a",
      sips: 1,
    });

    const diamondKing = drawCard(
      createCardsGame("a", 52),
      deckEndingWith({ suit: "diamonds", rank: 13 }),
      "a",
      seats,
      newId,
    ).game;
    const namedKing = assignCardDrink(diamondKing, "a", "b", known, newId, seats);
    expect(namedKing.drinks.at(-1)?.sips).toBe(2);

    const ace = drawCard(
      createCardsGame("b", 52),
      deckEndingWith({ suit: "hearts", rank: 1 }),
      "b",
      seats,
      newId,
    ).game;
    expect(ace.stage).toBe("awaitAce");
    const self = chooseAce(ace, "b", "self", newId, seats);
    expect(self.drinks.at(-1)).toMatchObject({ seatId: "b", reason: "ace", sips: 2 });

    const pick = chooseAce(ace, "b", "assign", newId, seats);
    expect(pick.assignNeeded).toBe(2);
    const one = assignCardDrink(pick, "b", "a", known, newId, seats);
    expect(one.stage).toBe("awaitAssign");
    expect(() => assignCardDrink(one, "b", "a", known, newId, seats)).toThrow(AppError);
    const two = assignCardDrink(one, "b", "c", known, newId, seats);
    expect(two.assignedSeatIds).toEqual(["a", "c"]);
    expect(two.stage).toBe("revealed");
  });

  it("finishes after the last card is settled", () => {
    const last = [{ suit: "hearts" as const, rank: 2 as const }];
    const { game } = drawCard(createCardsGame("a", 1), last, "a", seats, newId);
    expect(game.remaining).toBe(0);
    const done = resolveCardDrink(game, game.drinks[0]!.id, true, "a", true, seats);
    expect(shouldFinishCards(done)).toBe(true);
  });
});
