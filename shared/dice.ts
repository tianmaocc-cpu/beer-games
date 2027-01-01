import type { DiceGamePublic, DiceRoll, DrinkReason } from "./types.ts";

export const DEFAULT_MAX_ROUNDS = 5;
export const MAX_SIPS_PER_ROUND = 2;

export function isPair(faces: number[]): boolean {
  return faces.length >= 2 && faces.every((f) => f === faces[0]);
}

export function sumFaces(faces: number[]): number {
  return faces.reduce((a, b) => a + b, 0);
}

export function toRoll(seatId: string, faces: number[]): DiceRoll {
  return { seatId, faces, total: sumFaces(faces), isPair: isPair(faces) };
}

export function sipsTaken(game: DiceGamePublic, seatId: string): number {
  return game.drinks
    .filter((d) => d.seatId === seatId && d.status === "taken")
    .reduce((n, d) => n + d.sips, 0);
}

export function sipsPassed(game: DiceGamePublic, seatId: string): number {
  return game.drinks
    .filter((d) => d.seatId === seatId && d.status === "passed")
    .reduce((n, d) => n + d.sips, 0);
}

export interface RoundOutcome {
  rolls: DiceRoll[];
  minSeatIds: string[];
  maxSeatIds: string[];
  pairSeatIds: string[];
  skipAssign: boolean;
  autoDrinks: { seatId: string; reason: DrinkReason; sips: number }[];
}

export function resolveDiceRound(rolls: DiceRoll[]): RoundOutcome {
  if (rolls.length === 0) {
    return {
      rolls,
      minSeatIds: [],
      maxSeatIds: [],
      pairSeatIds: [],
      skipAssign: true,
      autoDrinks: [],
    };
  }

  const totals = rolls.map((r) => r.total);
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  const minSeatIds = rolls.filter((r) => r.total === min).map((r) => r.seatId);
  const maxSeatIds = rolls.filter((r) => r.total === max).map((r) => r.seatId);
  const pairSeatIds = rolls.filter((r) => r.isPair).map((r) => r.seatId);
  const pairSet = new Set(pairSeatIds);
  const skipAssign = min === max;

  const sipCount = new Map<string, number>();
  const autoDrinks: RoundOutcome["autoDrinks"] = [];

  const add = (seatId: string, reason: DrinkReason) => {
    const used = sipCount.get(seatId) ?? 0;
    if (used >= MAX_SIPS_PER_ROUND) return;
    sipCount.set(seatId, used + 1);
    autoDrinks.push({ seatId, reason, sips: 1 });
  };

  if (pairSeatIds.length > 0) {
    for (const roll of rolls) {
      if (!pairSet.has(roll.seatId)) add(roll.seatId, "pair");
    }
  }

  for (const seatId of minSeatIds) {
    if (!pairSet.has(seatId)) add(seatId, "min");
  }

  return { rolls, minSeatIds, maxSeatIds, pairSeatIds, skipAssign, autoDrinks };
}
