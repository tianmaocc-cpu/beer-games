import { describe, expect, it } from "vitest";
import { AppError } from "./errors.ts";
import {
  createMinesGame,
  createMinesSecrets,
  revealCell,
  resolveMinesDrink,
} from "./mines-runtime.ts";

describe("mines runtime", () => {
  it("keeps the first click safe, drinks on a mine, and does not eliminate", () => {
    let n = 0;
    const ids = () => `d${n++}`;
    const seats = ["host", "guest"];
    const game0 = createMinesGame(seats);
    const secrets0 = createMinesSecrets(game0.width, game0.height);
    expect(game0.width).toBe(5);
    expect(game0.mineCount).toBe(5);

    const first = revealCell(game0, secrets0, "host", 0, () => 0, ids);
    expect(first.game.cells[0]).toEqual({ state: "open", adj: 2 });
    expect(first.game.cells.some((c) => c.state === "mine")).toBe(false);
    expect(first.game.currentSeatId).toBe("guest");
    expect(first.secrets.mines[0]).toBe(false);

    const hit = revealCell(first.game, first.secrets, "guest", 1, () => 0, ids);
    expect(hit.game.cells[1]).toEqual({ state: "mine" });
    expect(hit.game.hits.find((h) => h.seatId === "guest")?.count).toBe(1);
    expect(hit.game.drinks[0]?.reason).toBe("mine");
    expect(hit.game.drinks[0]?.status).toBe("pending");
    expect(hit.game.stage).toBe("play");
    expect(hit.game.currentSeatId).toBe("host");
    expect(hit.finished).toBe(false);

    const passed = resolveMinesDrink(hit.game, hit.game.drinks[0]!.id, true, "guest", false);
    expect(passed.game.drinks[0]?.status).toBe("passed");
    expect(passed.finished).toBe(false);
  });

  it("rejects a click that is not your turn or already open", () => {
    const game = createMinesGame(["a", "b"]);
    const secrets = createMinesSecrets(game.width, game.height);
    expect(() => revealCell(game, secrets, "b", 0, () => 0, () => "x")).toThrow(AppError);
    const opened = revealCell(game, secrets, "a", 0, () => 0, () => "x");
    expect(() => revealCell(opened.game, opened.secrets, "b", 0, () => 0, () => "y")).toThrow(
      AppError,
    );
  });

  it("awards extra sips to whoever hit the most mines once the board is clear", () => {
    let n = 0;
    const ids = () => `d${n++}`;
    let state = {
      game: createMinesGame(["a", "b"]),
      secrets: createMinesSecrets(5, 5),
      finished: false,
    };
    state = revealCell(state.game, state.secrets, "a", 0, () => 0, ids);
    state = revealCell(state.game, state.secrets, "b", 1, () => 0, ids);
    while (state.game.stage === "play") {
      const next = state.game.cells.findIndex(
        (c, i) => c.state === "hidden" && !state.secrets.mines[i],
      );
      expect(next).toBeGreaterThanOrEqual(0);
      state = revealCell(state.game, state.secrets, state.game.currentSeatId, next, () => 0, ids);
    }
    const extra = state.game.drinks.filter((d) => d.reason === "mostMines");
    expect(extra.map((d) => d.seatId)).toEqual(["b"]);
    const mine = state.game.drinks.find((d) => d.reason === "mine")!;
    const afterMine = resolveMinesDrink(state.game, mine.id, true, "b", false);
    expect(afterMine.finished).toBe(false);
    const settled = resolveMinesDrink(afterMine.game, extra[0]!.id, false, "b", false);
    expect(settled.finished).toBe(true);
  });
});
