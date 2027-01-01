import type { DrinkEvent, DrinkStatus } from "./types.ts";

export function sipsOf(drinks: DrinkEvent[], seatId: string, status: DrinkStatus): number {
  return drinks
    .filter((d) => d.seatId === seatId && d.status === status)
    .reduce((n, d) => n + d.sips, 0);
}

export function sipsTakenOf(drinks: DrinkEvent[], seatId: string): number {
  return sipsOf(drinks, seatId, "taken");
}

export function sipsPassedOf(drinks: DrinkEvent[], seatId: string): number {
  return sipsOf(drinks, seatId, "passed");
}
