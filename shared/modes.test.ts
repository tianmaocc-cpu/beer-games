import { describe, expect, it } from "vitest";
import { countMatching, isHigherBid, normalizeBid } from "./liar.ts";
import { compareSangong, sangongHand, sizeForSum } from "./sangong.ts";
import { comparePoker, pokerHand } from "./poker-dice.ts";
import { yahtzeeScore, yahtzeeTotal } from "./yahtzee.ts";

describe("liar bids", () => {
  it("counts 1 as wild unless 斋 or the bid is 1", () => {
    expect(countMatching([1, 1, 5, 5, 6], 5, false)).toBe(4);
    expect(countMatching([1, 1, 5, 5, 6], 5, true)).toBe(2);
    expect(countMatching([1, 1, 5, 5, 6], 1, false)).toBe(2);
  });

  it("raises by qty, face, or turning on 斋", () => {
    const a = normalizeBid(3, 4, false);
    expect(isHigherBid(a, normalizeBid(4, 2, false))).toBe(true);
    expect(isHigherBid(a, normalizeBid(3, 5, false))).toBe(true);
    expect(isHigherBid(a, normalizeBid(3, 4, true))).toBe(true);
    expect(isHigherBid(a, normalizeBid(3, 3, false))).toBe(false);
    expect(normalizeBid(2, 1, false).zhai).toBe(true);
  });
});

describe("sangong", () => {
  it("ranks 豹子 over 对子 over 散点, and maps 大小", () => {
    const leo = sangongHand([4, 4, 4]);
    const pair = sangongHand([6, 6, 1]);
    const sum = sangongHand([6, 5, 4]);
    expect(compareSangong(leo, pair)).toBeGreaterThan(0);
    expect(compareSangong(pair, sum)).toBeGreaterThan(0);
    expect(sizeForSum(sum)).toBe("big");
    expect(sizeForSum(sangongHand([2, 3, 4]))).toBe("small");
    expect(sizeForSum(leo)).toBe("none");
  });
});

describe("poker dice", () => {
  it("ranks five of a kind over a straight over a pair", () => {
    const five = pokerHand([3, 3, 3, 3, 3]);
    const straight = pokerHand([1, 2, 3, 4, 5]);
    const pair = pokerHand([6, 6, 2, 3, 4]);
    expect(comparePoker(five, straight)).toBeGreaterThan(0);
    expect(comparePoker(straight, pair)).toBeGreaterThan(0);
  });
});

describe("yahtzee", () => {
  it("scores categories and upper bonus", () => {
    expect(yahtzeeScore([6, 6, 6, 6, 6], "yahtzee")).toBe(50);
    expect(yahtzeeScore([1, 2, 3, 4, 6], "smallStraight")).toBe(30);
    expect(yahtzeeScore([2, 2, 3, 3, 3], "fullHouse")).toBe(25);
    expect(yahtzeeTotal({ ones: 5, twos: 10, threes: 15, fours: 16, fives: 10, sixes: 12 })).toBe(
      5 + 10 + 15 + 16 + 10 + 12 + 35,
    );
  });
});
