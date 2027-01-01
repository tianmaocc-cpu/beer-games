import { DEFAULT_MAX_ROUNDS, resolveDiceRound, toRoll } from "../shared/dice.ts";
import type { DiceGamePublic, DrinkEvent } from "../shared/types.ts";
import { Errors } from "./errors.ts";

export type RandomInt = (maxExclusive: number) => number;
export type IdFactory = () => string;

export function createDiceGame(diceCount: number, maxRounds = DEFAULT_MAX_ROUNDS): DiceGamePublic {
  return {
    kind: "dice",
    round: 1,
    maxRounds,
    diceCount,
    stage: "ready",
    rolls: null,
    minSeatIds: [],
    maxSeatIds: [],
    pairSeatIds: [],
    pendingAssign: [],
    drinks: [],
  };
}

function roundOpen(game: DiceGamePublic): boolean {
  return (
    game.drinks.some((d) => d.round === game.round && d.status === "pending") ||
    game.pendingAssign.length > 0
  );
}

function maybeWaiting(game: DiceGamePublic): void {
  if (game.stage === "ready") return;
  if (!roundOpen(game)) game.stage = "waitingNext";
}

export function rollDiceRound(
  game: DiceGamePublic,
  seatIds: string[],
  randomInt: RandomInt,
  newId: IdFactory,
): DiceGamePublic {
  if (game.stage !== "ready") throw Errors.alreadyRolled();
  if (seatIds.length < 2) throw Errors.needMorePlayers(2);

  const rolls = seatIds.map((seatId) => {
    const faces = Array.from({ length: game.diceCount }, () => randomInt(6) + 1);
    return toRoll(seatId, faces);
  });
  const outcome = resolveDiceRound(rolls);
  const drinks: DrinkEvent[] = outcome.autoDrinks.map((d) => ({
    id: newId(),
    round: game.round,
    seatId: d.seatId,
    sips: d.sips,
    reason: d.reason,
    status: "pending",
  }));

  const next: DiceGamePublic = {
    ...game,
    stage: "rolled",
    rolls: outcome.rolls,
    minSeatIds: outcome.minSeatIds,
    maxSeatIds: outcome.maxSeatIds,
    pairSeatIds: outcome.pairSeatIds,
    pendingAssign: outcome.skipAssign ? [] : [...outcome.maxSeatIds],
    drinks: [...game.drinks, ...drinks],
  };
  maybeWaiting(next);
  return next;
}

export function assignDrink(
  game: DiceGamePublic,
  fromSeatId: string,
  targetSeatId: string,
  knownSeats: Set<string>,
  newId: IdFactory,
): DiceGamePublic {
  if (game.stage !== "rolled") throw Errors.notYourAssign();
  if (!game.pendingAssign.includes(fromSeatId)) throw Errors.notYourAssign();
  if (!knownSeats.has(targetSeatId)) throw Errors.invalidTarget();

  const drink: DrinkEvent = {
    id: newId(),
    round: game.round,
    seatId: targetSeatId,
    sips: 1,
    reason: "assign",
    fromSeatId,
    status: "pending",
  };
  const next: DiceGamePublic = {
    ...game,
    pendingAssign: game.pendingAssign.filter((id) => id !== fromSeatId),
    drinks: [...game.drinks, drink],
  };
  maybeWaiting(next);
  return next;
}

export function resolveDrink(
  game: DiceGamePublic,
  drinkId: string,
  passed: boolean,
  actorSeatId: string,
  isHost: boolean,
): DiceGamePublic {
  const drink = game.drinks.find((d) => d.id === drinkId);
  if (!drink) throw Errors.drinkNotFound();
  if (drink.status !== "pending") throw Errors.drinkSettled();
  if (drink.seatId !== actorSeatId && !isHost) throw Errors.notYourDrink();

  const next: DiceGamePublic = {
    ...game,
    drinks: game.drinks.map((d) =>
      d.id === drinkId ? { ...d, status: passed ? "passed" : "taken" } : d,
    ),
  };
  maybeWaiting(next);
  return next;
}

export function advanceRound(game: DiceGamePublic): DiceGamePublic {
  if (game.stage !== "waitingNext") throw Errors.roundNotDone();
  if (game.round >= game.maxRounds) throw Errors.gameFinished();
  return {
    ...game,
    round: game.round + 1,
    stage: "ready",
    rolls: null,
    minSeatIds: [],
    maxSeatIds: [],
    pairSeatIds: [],
    pendingAssign: [],
  };
}

export function shouldFinish(game: DiceGamePublic): boolean {
  return game.stage === "waitingNext" && game.round >= game.maxRounds;
}
