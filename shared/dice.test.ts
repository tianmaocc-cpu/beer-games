import { describe, expect, it } from "vitest";
import { isPair, resolveDiceRound, toRoll } from "./dice.ts";

describe("dice round rules", () => {
  it("treats 对子 as all faces equal", () => {
    expect(isPair([3, 3])).toBe(true);
    expect(isPair([6])).toBe(false);
    expect(isPair([2, 2, 5])).toBe(false);
    expect(isPair([4, 4, 4])).toBe(true);
  });

  it("makes the lowest drink and the highest assign when totals differ", () => {
    const out = resolveDiceRound([toRoll("a", [1, 2]), toRoll("b", [5, 6])]);
    expect(out.minSeatIds).toEqual(["a"]);
    expect(out.maxSeatIds).toEqual(["b"]);
    expect(out.skipAssign).toBe(false);
    expect(out.autoDrinks).toEqual([{ seatId: "a", reason: "min", sips: 1 }]);
  });

  it("only runs 最小 not 指定 when totals tie", () => {
    const out = resolveDiceRound([toRoll("a", [2, 4]), toRoll("b", [1, 5])]);
    expect(out.skipAssign).toBe(true);
    expect(out.minSeatIds).toEqual(["a", "b"]);
    expect(out.maxSeatIds).toEqual(["a", "b"]);
    expect(out.autoDrinks).toEqual([
      { seatId: "a", reason: "min", sips: 1 },
      { seatId: "b", reason: "min", sips: 1 },
    ]);
  });

  it("lets every tied min drink and every tied max assign", () => {
    const out = resolveDiceRound([
      toRoll("a", [1, 2]),
      toRoll("b", [2, 1]),
      toRoll("c", [6, 5]),
      toRoll("d", [5, 6]),
    ]);
    expect(out.minSeatIds).toEqual(["a", "b"]);
    expect(out.maxSeatIds).toEqual(["c", "d"]);
    expect(out.skipAssign).toBe(false);
  });

  it("exempts 对子 from min drinks and makes others drink once", () => {
    const out = resolveDiceRound([
      toRoll("low", [1, 2]),
      toRoll("pair", [2, 2]),
      toRoll("high", [6, 5]),
    ]);
    expect(out.pairSeatIds).toEqual(["pair"]);
    expect(out.autoDrinks).toEqual([
      { seatId: "low", reason: "pair", sips: 1 },
      { seatId: "high", reason: "pair", sips: 1 },
      { seatId: "low", reason: "min", sips: 1 },
    ]);
  });
});
