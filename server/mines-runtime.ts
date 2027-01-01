import {
  allSafeOpen,
  boardSize,
  floodReveal,
  hiddenCells,
  mostMineHitters,
  placeMines,
  revealLeftoverMines,
} from "../shared/mines.ts";
import type { DrinkEvent, MinesGamePublic } from "../shared/types.ts";
import { Errors } from "./errors.ts";
import type { IdFactory, RandomInt } from "./dice-runtime.ts";

export interface MinesSecrets {
  mines: boolean[];
  placed: boolean;
}

export function createMinesGame(seatIds: string[]): MinesGamePublic {
  const { width, height, mineCount } = boardSize(seatIds.length);
  return {
    kind: "mines",
    width,
    height,
    mineCount,
    cells: hiddenCells(width * height),
    currentSeatId: seatIds[0] ?? "",
    turnOrder: [...seatIds],
    hits: seatIds.map((seatId) => ({ seatId, count: 0 })),
    drinks: [],
    stage: "play",
    lastReveal: null,
  };
}

export function createMinesSecrets(width: number, height: number): MinesSecrets {
  return { mines: Array.from({ length: width * height }, () => false), placed: false };
}

function nextSeat(order: string[], current: string): string {
  const i = order.indexOf(current);
  if (i < 0) return order[0] ?? current;
  return order[(i + 1) % order.length] ?? current;
}

function pendingDrinks(game: MinesGamePublic): boolean {
  return game.drinks.some((d) => d.status === "pending");
}

function finishIfClear(game: MinesGamePublic): boolean {
  return game.stage === "boardClear" && !pendingDrinks(game);
}

function applyBoardClear(game: MinesGamePublic, secrets: MinesSecrets, newId: IdFactory): boolean {
  revealLeftoverMines(game.cells, secrets.mines);
  game.stage = "boardClear";
  const winners = mostMineHitters(game.hits);
  for (const seatId of winners) {
    const drink: DrinkEvent = {
      id: newId(),
      round: game.drinks.length + 1,
      seatId,
      sips: 1,
      reason: "mostMines",
      status: "pending",
    };
    game.drinks = [...game.drinks, drink];
  }
  return finishIfClear(game);
}

export function revealCell(
  game: MinesGamePublic,
  secrets: MinesSecrets,
  seatId: string,
  index: number,
  randomInt: RandomInt,
  newId: IdFactory,
): { game: MinesGamePublic; secrets: MinesSecrets; finished: boolean } {
  if (game.stage !== "play") throw Errors.gameFinished();
  if (game.currentSeatId !== seatId) throw Errors.notYourTurn();
  const total = game.width * game.height;
  if (!Number.isInteger(index) || index < 0 || index >= total) throw Errors.invalidCell();
  const cell = game.cells[index];
  if (!cell || cell.state !== "hidden") throw Errors.alreadyOpen();

  const next: MinesGamePublic = {
    ...game,
    cells: game.cells.map((c) => ({ ...c })),
    hits: game.hits.map((h) => ({ ...h })),
    drinks: [...game.drinks],
  };
  const nextSecrets: MinesSecrets = {
    mines: [...secrets.mines],
    placed: secrets.placed,
  };

  if (!nextSecrets.placed) {
    nextSecrets.mines = placeMines(next.width, next.height, next.mineCount, randomInt, index);
    nextSecrets.placed = true;
  }

  if (nextSecrets.mines[index]) {
    next.cells[index] = { state: "mine" };
    next.hits = next.hits.map((h) => (h.seatId === seatId ? { ...h, count: h.count + 1 } : h));
    next.drinks.push({
      id: newId(),
      round: next.drinks.length + 1,
      seatId,
      sips: 1,
      reason: "mine",
      status: "pending",
    });
    next.lastReveal = { index, seatId, hit: true };
    next.currentSeatId = nextSeat(next.turnOrder, seatId);
    if (allSafeOpen(next.cells, nextSecrets.mines)) {
      const finished = applyBoardClear(next, nextSecrets, newId);
      return { game: next, secrets: nextSecrets, finished };
    }
    return { game: next, secrets: nextSecrets, finished: false };
  }

  floodReveal(next.cells, nextSecrets.mines, index, next.width, next.height);
  next.lastReveal = { index, seatId, hit: false };
  if (allSafeOpen(next.cells, nextSecrets.mines)) {
    const finished = applyBoardClear(next, nextSecrets, newId);
    return { game: next, secrets: nextSecrets, finished };
  }
  next.currentSeatId = nextSeat(next.turnOrder, seatId);
  return { game: next, secrets: nextSecrets, finished: false };
}

export function resolveMinesDrink(
  game: MinesGamePublic,
  drinkId: string,
  passed: boolean,
  actorSeatId: string,
  isHost: boolean,
): { game: MinesGamePublic; finished: boolean } {
  const drink = game.drinks.find((d) => d.id === drinkId);
  if (!drink) throw Errors.drinkNotFound();
  if (drink.status !== "pending") throw Errors.drinkSettled();
  if (drink.seatId !== actorSeatId && !isHost) throw Errors.notYourDrink();

  const next: MinesGamePublic = {
    ...game,
    drinks: game.drinks.map((d) =>
      d.id === drinkId ? { ...d, status: passed ? "passed" : "taken" } : d,
    ),
  };
  return { game: next, finished: finishIfClear(next) };
}
