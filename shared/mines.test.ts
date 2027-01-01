import { describe, expect, it } from "vitest";
import {
  adjacentMines,
  allSafeOpen,
  boardSize,
  floodReveal,
  hiddenCells,
  mostMineHitters,
  neighbors,
  placeMines,
} from "./mines.ts";

describe("mines helpers", () => {
  it("uses 5×5 with 5 mines for two players, 6×6 with 6 otherwise", () => {
    expect(boardSize(2)).toEqual({ width: 5, height: 5, mineCount: 5 });
    expect(boardSize(3)).toEqual({ width: 6, height: 6, mineCount: 6 });
  });

  it("places mines away from the first click", () => {
    const mines = placeMines(5, 5, 5, () => 0, 0);
    expect(mines[0]).toBe(false);
    expect(mines.filter(Boolean)).toHaveLength(5);
    expect(mines.slice(1, 6).every(Boolean)).toBe(true);
  });

  it("floods zeros and their numbered border", () => {
    const width = 5;
    const height = 5;
    const mines = Array.from({ length: 25 }, () => false);
    mines[0] = true;
    const cells = hiddenCells(25);
    floodReveal(cells, mines, 24, width, height);
    expect(cells[24]).toEqual({ state: "open", adj: 0 });
    expect(cells[1]?.state).toBe("open");
    expect(cells[0]?.state).toBe("hidden");
    expect(allSafeOpen(cells, mines)).toBe(true);
  });

  it("counts adjacent mines and neighbors at a corner", () => {
    expect(neighbors(0, 5, 5).sort((a, b) => a - b)).toEqual([1, 5, 6]);
    const mines = Array.from({ length: 25 }, () => false);
    mines[1] = true;
    mines[5] = true;
    expect(adjacentMines(0, 5, 5, mines)).toBe(2);
  });

  it("picks every tied top mine-hitter and ignores a clean board", () => {
    expect(mostMineHitters([{ seatId: "a", count: 0 }, { seatId: "b", count: 0 }])).toEqual([]);
    expect(mostMineHitters([{ seatId: "a", count: 2 }, { seatId: "b", count: 2 }])).toEqual([
      "a",
      "b",
    ]);
  });
});
