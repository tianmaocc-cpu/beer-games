import { describe, expect, it } from "vitest";
import {
  effectForCard,
  fullDeck,
  isAce,
  isFace,
  nextSeatId,
  sipsForRank,
  shuffleDeck,
} from "./cards.ts";

describe("card rules", () => {
  it("builds a 52-card deck without jokers", () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(deck.filter((c) => isAce(c.rank))).toHaveLength(4);
    expect(new Set(deck.map((c) => `${c.suit}-${c.rank}`)).size).toBe(52);
  });

  it("adds a sip for J/Q/K, capped at 2", () => {
    expect(sipsForRank(7)).toBe(1);
    expect(sipsForRank(11)).toBe(2);
    expect(sipsForRank(13)).toBe(2);
    expect(isFace(10)).toBe(false);
    expect(isFace(12)).toBe(true);
  });

  it("makes 红桃 drink self and 梅花 drink everyone else", () => {
    const hearts = effectForCard({ suit: "hearts", rank: 5 }, "a", ["a", "b", "c"]);
    expect(hearts).toEqual({
      type: "auto",
      drinks: [{ seatId: "a", reason: "hearts", sips: 1 }],
    });
    const clubs = effectForCard({ suit: "clubs", rank: 12 }, "a", ["a", "b", "c"]);
    expect(clubs).toEqual({
      type: "auto",
      drinks: [
        { seatId: "b", reason: "clubs", sips: 2 },
        { seatId: "c", reason: "clubs", sips: 2 },
      ],
    });
  });

  it("makes 方块 assign one person and 黑桃 hit the next seat", () => {
    expect(effectForCard({ suit: "diamonds", rank: 4 }, "b", ["a", "b", "c"])).toEqual({
      type: "assign",
      count: 1,
    });
    expect(effectForCard({ suit: "spades", rank: 9 }, "c", ["a", "b", "c"])).toEqual({
      type: "auto",
      drinks: [{ seatId: "a", reason: "spades", sips: 1 }],
    });
  });

  it("lets A override suit so the drawer chooses", () => {
    expect(effectForCard({ suit: "hearts", rank: 1 }, "a", ["a", "b"])).toEqual({ type: "ace" });
    expect(effectForCard({ suit: "spades", rank: 1 }, "a", ["a", "b"])).toEqual({ type: "ace" });
  });

  it("wraps turn order and keeps shuffle length", () => {
    expect(nextSeatId("c", ["a", "b", "c"])).toBe("a");
    const shuffled = shuffleDeck(fullDeck(), () => 0);
    expect(shuffled).toHaveLength(52);
    expect(shuffled.at(-1)).toEqual({ suit: "hearts", rank: 1 });
  });
});
