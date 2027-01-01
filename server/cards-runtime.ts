import {
  effectForCard,
  isFace,
  pendingDrinks,
  type Card,
} from "../shared/cards.ts";
import type { CardsGamePublic, DrinkEvent } from "../shared/types.ts";
import { Errors } from "./errors.ts";

export type IdFactory = () => string;

export function createCardsGame(turnSeatId: string, remaining: number): CardsGamePublic {
  return {
    kind: "cards",
    turnSeatId,
    remaining,
    drawnCount: 0,
    stage: "awaitDraw",
    lastCard: null,
    assignNeeded: 0,
    assignFromSeatId: null,
    assignedSeatIds: [],
    drinks: [],
  };
}

function toDrink(
  newId: IdFactory,
  round: number,
  seatId: string,
  sips: number,
  reason: DrinkEvent["reason"],
  fromSeatId?: string,
): DrinkEvent {
  return {
    id: newId(),
    round,
    seatId,
    sips,
    reason,
    fromSeatId,
    status: "pending",
  };
}

function settle(game: CardsGamePublic, seatOrder: string[]): CardsGamePublic {
  if (game.stage === "awaitAce" || game.stage === "awaitAssign") return game;
  if (pendingDrinks(game).length > 0) {
    return { ...game, stage: "revealed" };
  }
  if (game.remaining === 0) {
    return { ...game, stage: "finished" };
  }
  const drawer = game.lastCard?.drawerSeatId ?? game.turnSeatId;
  const i = seatOrder.indexOf(drawer);
  const next = i < 0 ? seatOrder[0]! : seatOrder[(i + 1) % seatOrder.length]!;
  return {
    ...game,
    stage: "awaitDraw",
    turnSeatId: next,
    assignNeeded: 0,
    assignFromSeatId: null,
    assignedSeatIds: [],
  };
}

export function drawCard(
  game: CardsGamePublic,
  deck: Card[],
  actorSeatId: string,
  seatOrder: string[],
  newId: IdFactory,
): { game: CardsGamePublic; deck: Card[] } {
  if (game.stage !== "awaitDraw") throw Errors.alreadyDrawn();
  if (actorSeatId !== game.turnSeatId) throw Errors.notYourTurn();
  if (deck.length === 0 || game.remaining === 0) throw Errors.deckEmpty();
  if (seatOrder.length < 2) throw Errors.needMorePlayers(2);

  const card = deck[deck.length - 1]!;
  const nextDeck = deck.slice(0, -1);
  const drawnCount = game.drawnCount + 1;
  const lastCard = { suit: card.suit, rank: card.rank, drawerSeatId: actorSeatId };
  const effect = effectForCard(card, actorSeatId, seatOrder);

  let next: CardsGamePublic = {
    ...game,
    remaining: nextDeck.length,
    drawnCount,
    lastCard,
    assignNeeded: 0,
    assignFromSeatId: null,
    assignedSeatIds: [],
    drinks: game.drinks,
    stage: "revealed",
  };

  if (effect.type === "ace") {
    next = { ...next, stage: "awaitAce" };
  } else if (effect.type === "assign") {
    next = {
      ...next,
      stage: "awaitAssign",
      assignNeeded: effect.count,
      assignFromSeatId: actorSeatId,
    };
  } else {
    next = {
      ...next,
      drinks: [
        ...game.drinks,
        ...effect.drinks.map((d) => toDrink(newId, drawnCount, d.seatId, d.sips, d.reason)),
      ],
    };
    next = settle(next, seatOrder);
  }

  return { game: next, deck: nextDeck };
}

export function chooseAce(
  game: CardsGamePublic,
  actorSeatId: string,
  mode: "self" | "assign",
  newId: IdFactory,
  seatOrder: string[],
): CardsGamePublic {
  if (game.stage !== "awaitAce") throw Errors.notAceCard();
  if (!game.lastCard || game.lastCard.drawerSeatId !== actorSeatId) throw Errors.notYourAce();

  if (mode === "self") {
    const drink = toDrink(newId, game.drawnCount, actorSeatId, 2, "ace");
    return settle({ ...game, stage: "revealed", drinks: [...game.drinks, drink] }, seatOrder);
  }

  return {
    ...game,
    stage: "awaitAssign",
    assignNeeded: 2,
    assignFromSeatId: actorSeatId,
    assignedSeatIds: [],
  };
}

export function assignCardDrink(
  game: CardsGamePublic,
  fromSeatId: string,
  targetSeatId: string,
  knownSeats: Set<string>,
  newId: IdFactory,
  seatOrder: string[],
): CardsGamePublic {
  if (game.stage !== "awaitAssign") throw Errors.notYourAssign();
  if (game.assignFromSeatId !== fromSeatId) throw Errors.notYourAssign();
  if (!knownSeats.has(targetSeatId)) throw Errors.invalidTarget();
  if (game.assignedSeatIds.includes(targetSeatId)) throw Errors.invalidTarget();

  const sips = game.lastCard && isFace(game.lastCard.rank) ? 2 : 1;
  const drink = toDrink(newId, game.drawnCount, targetSeatId, sips, "assign", fromSeatId);
  const assignedSeatIds = [...game.assignedSeatIds, targetSeatId];
  const assignNeeded = game.assignNeeded - 1;
  const next: CardsGamePublic = {
    ...game,
    assignedSeatIds,
    assignNeeded,
    drinks: [...game.drinks, drink],
    stage: assignNeeded > 0 ? "awaitAssign" : "revealed",
    assignFromSeatId: assignNeeded > 0 ? fromSeatId : null,
  };
  return settle(next, seatOrder);
}

export function resolveCardDrink(
  game: CardsGamePublic,
  drinkId: string,
  passed: boolean,
  actorSeatId: string,
  isHost: boolean,
  seatOrder: string[],
): CardsGamePublic {
  const drink = game.drinks.find((d) => d.id === drinkId);
  if (!drink) throw Errors.drinkNotFound();
  if (drink.status !== "pending") throw Errors.drinkSettled();
  if (drink.seatId !== actorSeatId && !isHost) throw Errors.notYourDrink();

  const next: CardsGamePublic = {
    ...game,
    drinks: game.drinks.map((d) =>
      d.id === drinkId ? { ...d, status: passed ? "passed" : "taken" } : d,
    ),
  };
  return settle(next, seatOrder);
}

export function shouldFinishCards(game: CardsGamePublic): boolean {
  return game.stage === "finished";
}
