import { TASK_WHEEL } from "../shared/dice-variants.ts";
import { countMatching, isHigherBid, isValidBid, normalizeBid } from "../shared/liar.ts";
import { compareSangong, sangongHand, sizeForSum, type SangongGuess } from "../shared/sangong.ts";
import { comparePoker, pokerHand } from "../shared/poker-dice.ts";
import { YAHTZEE_CATS, yahtzeeScore, yahtzeeTotal, type YahtzeeCat } from "../shared/yahtzee.ts";
import type {
  DrinkEvent,
  LiarGamePublic,
  OddEvenGamePublic,
  PokerDiceGamePublic,
  SangongGamePublic,
  TasksGamePublic,
  YahtzeeGamePublic,
} from "../shared/types.ts";
import { Errors } from "./errors.ts";
import type { RandomInt } from "./dice-runtime.ts";

export type IdFactory = () => string;

function rollFaces(n: number, randomInt: RandomInt): number[] {
  return Array.from({ length: n }, () => randomInt(6) + 1);
}

function drink(
  newId: IdFactory,
  round: number,
  seatId: string,
  reason: DrinkEvent["reason"],
  sips = 1,
): DrinkEvent {
  return { id: newId(), round, seatId, sips, reason, status: "pending" };
}

function nextSeat(current: string, order: string[]): string {
  const i = order.indexOf(current);
  return order[i < 0 ? 0 : (i + 1) % order.length]!;
}

export function createLiarGame(seatIds: string[], randomInt: RandomInt): LiarGamePublic {
  return {
    kind: "liar",
    round: 1,
    stage: "awaitBid",
    turnSeatId: seatIds[0]!,
    bid: null,
    bidSeatId: null,
    hands: seatIds.map((seatId) => ({ seatId, faces: rollFaces(5, randomInt) })),
    revealed: false,
    actualCount: null,
    bidTrue: null,
    drinks: [],
  };
}

export function redactLiar(game: LiarGamePublic, viewerSeatId?: string): LiarGamePublic {
  if (game.revealed) return game;
  return {
    ...game,
    hands: game.hands.map((h) => ({
      seatId: h.seatId,
      faces: h.seatId === viewerSeatId ? h.faces : null,
    })),
  };
}

export function liarBid(
  game: LiarGamePublic,
  actor: string,
  qty: number,
  face: number,
  zhai: boolean,
): LiarGamePublic {
  if (game.stage !== "awaitBid" && game.stage !== "awaitCall") throw Errors.notYourTurn();
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  const bid = normalizeBid(qty, face, zhai);
  const maxQty = game.hands.length * 5;
  if (!isValidBid(bid, maxQty)) throw Errors.invalidBid();
  if (game.bid && !isHigherBid(game.bid, bid)) throw Errors.bidTooLow();
  return {
    ...game,
    stage: "awaitCall",
    bid,
    bidSeatId: actor,
    turnSeatId: nextSeat(actor, game.hands.map((h) => h.seatId)),
  };
}

export function liarOpen(game: LiarGamePublic, actor: string, newId: IdFactory): LiarGamePublic {
  if (game.stage !== "awaitCall" || !game.bid || !game.bidSeatId) throw Errors.notYourTurn();
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  const all = game.hands.flatMap((h) => h.faces ?? []);
  const actualCount = countMatching(all, game.bid.face, game.bid.zhai);
  const bidTrue = actualCount >= game.bid.qty;
  const loser = bidTrue ? actor : game.bidSeatId;
  return {
    ...game,
    stage: "revealed",
    revealed: true,
    actualCount,
    bidTrue,
    drinks: [...game.drinks, drink(newId, game.round, loser, "lose")],
  };
}

export function liarNext(game: LiarGamePublic, randomInt: RandomInt): LiarGamePublic {
  if (game.stage !== "waitingNext" && game.stage !== "revealed") throw Errors.roundNotDone();
  if (game.drinks.some((d) => d.round === game.round && d.status === "pending")) {
    throw Errors.roundNotDone();
  }
  const order = game.hands.map((h) => h.seatId);
  const start = game.bidTrue ? game.bidSeatId ?? order[0]! : game.turnSeatId;
  return {
    kind: "liar",
    round: game.round + 1,
    stage: "awaitBid",
    turnSeatId: start,
    bid: null,
    bidSeatId: null,
    hands: order.map((seatId) => ({ seatId, faces: rollFaces(5, randomInt) })),
    revealed: false,
    actualCount: null,
    bidTrue: null,
    drinks: game.drinks,
  };
}

export function createSangongGame(seatIds: string[]): SangongGamePublic {
  return {
    kind: "sangong",
    round: 1,
    maxRounds: 5,
    stage: "guess",
    guesses: Object.fromEntries(seatIds.map((id) => [id, "skip"])),
    rolls: null,
    minSeatIds: [],
    drinks: [],
  };
}

export function setSangongGuess(game: SangongGamePublic, actor: string, guess: SangongGuess): SangongGamePublic {
  if (game.stage !== "guess") throw Errors.roundNotDone();
  return { ...game, guesses: { ...game.guesses, [actor]: guess } };
}

export function rollSangong(
  game: SangongGamePublic,
  seatIds: string[],
  randomInt: RandomInt,
  newId: IdFactory,
): SangongGamePublic {
  if (game.stage !== "guess") throw Errors.alreadyRolled();
  const hands = seatIds.map((seatId) => {
    const faces = rollFaces(3, randomInt);
    const hand = sangongHand(faces);
    return { seatId, faces, label: hand.label, parsed: hand };
  });
  let min = hands[0]!.parsed;
  for (const h of hands) {
    if (compareSangong(h.parsed, min) < 0) min = h.parsed;
  }
  const minSeatIds = hands.filter((h) => compareSangong(h.parsed, min) === 0).map((h) => h.seatId);
  const drinks: DrinkEvent[] = [
    ...game.drinks,
    ...minSeatIds.map((id) => drink(newId, game.round, id, "lose")),
  ];
  for (const h of hands) {
    const guess = game.guesses[h.seatId] ?? "skip";
    if (guess === "skip") continue;
    const size = sizeForSum(h.parsed);
    if (size !== guess) drinks.push(drink(newId, game.round, h.seatId, "wrongGuess"));
  }
  return {
    ...game,
    stage: "rolled",
    rolls: hands.map(({ seatId, faces, label }) => ({ seatId, faces, label })),
    minSeatIds,
    drinks,
  };
}

export function createPokerGame(seatIds: string[], randomInt: RandomInt): PokerDiceGamePublic {
  const first = seatIds[0]!;
  return {
    kind: "pokerDice",
    stage: "turn",
    turnSeatId: first,
    rollsLeft: 2,
    players: seatIds.map((seatId) => {
      const faces = rollFaces(5, randomInt);
      return { seatId, faces, locked: false, label: pokerHand(faces).label };
    }),
    minSeatIds: [],
    drinks: [],
  };
}

function relabelPoker(
  players: PokerDiceGamePublic["players"],
): PokerDiceGamePublic["players"] {
  return players.map((p) => ({ ...p, label: pokerHand(p.faces).label }));
}

export function rerollPoker(
  game: PokerDiceGamePublic,
  actor: string,
  indices: number[],
  randomInt: RandomInt,
): PokerDiceGamePublic {
  if (game.stage !== "turn") throw Errors.notYourTurn();
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (game.rollsLeft <= 0) throw Errors.noRerolls();
  const me = game.players.find((p) => p.seatId === actor);
  if (!me || me.locked) throw Errors.notYourTurn();
  const uniq = [...new Set(indices)].filter((i) => i >= 0 && i < 5);
  if (uniq.length === 0) throw Errors.invalidTarget();
  const faces = [...me.faces];
  for (const i of uniq) faces[i] = randomInt(6) + 1;
  return {
    ...game,
    rollsLeft: game.rollsLeft - 1,
    players: relabelPoker(game.players.map((p) => (p.seatId === actor ? { ...p, faces } : p))),
  };
}

export function lockPoker(
  game: PokerDiceGamePublic,
  actor: string,
  seatIds: string[],
  newId: IdFactory,
): PokerDiceGamePublic {
  if (game.stage !== "turn") throw Errors.notYourTurn();
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  const players = relabelPoker(
    game.players.map((p) => (p.seatId === actor ? { ...p, locked: true } : p)),
  );
  const next = seatIds.find((id) => !players.find((p) => p.seatId === id)?.locked);
  if (!next) {
    const parsed = players.map((p) => ({ ...p, hand: pokerHand(p.faces) }));
    let min = parsed[0]!.hand;
    for (const p of parsed) if (comparePoker(p.hand, min) < 0) min = p.hand;
    const minSeatIds = parsed.filter((p) => comparePoker(p.hand, min) === 0).map((p) => p.seatId);
    return {
      ...game,
      stage: "showdown",
      players,
      minSeatIds,
      drinks: [...game.drinks, ...minSeatIds.map((id) => drink(newId, 1, id, "lose"))],
    };
  }
  return { ...game, stage: "turn", turnSeatId: next, rollsLeft: 2, players };
}

export function createYahtzeeGame(seatIds: string[], randomInt: RandomInt): YahtzeeGamePublic {
  return {
    kind: "yahtzee",
    turnSeatId: seatIds[0]!,
    faces: rollFaces(5, randomInt),
    rollsLeft: 2,
    held: [false, false, false, false, false],
    scores: Object.fromEntries(seatIds.map((id) => [id, {}])),
    stage: "rolling",
    drinks: [],
  };
}

export function holdYahtzee(game: YahtzeeGamePublic, actor: string, held: boolean[]): YahtzeeGamePublic {
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (held.length !== 5) throw Errors.invalidTarget();
  return { ...game, held: held.map(Boolean) };
}

export function rerollYahtzee(
  game: YahtzeeGamePublic,
  actor: string,
  randomInt: RandomInt,
): YahtzeeGamePublic {
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (game.rollsLeft <= 0) throw Errors.noRerolls();
  const faces = game.faces.map((f, i) => (game.held[i] ? f : randomInt(6) + 1));
  return { ...game, faces, rollsLeft: game.rollsLeft - 1 };
}

export function scoreYahtzee(
  game: YahtzeeGamePublic,
  actor: string,
  cat: YahtzeeCat,
  seatIds: string[],
  randomInt: RandomInt,
  newId: IdFactory,
): YahtzeeGamePublic {
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (!YAHTZEE_CATS.includes(cat)) throw Errors.invalidTarget();
  const card = game.scores[actor] ?? {};
  if (card[cat] !== undefined) throw Errors.alreadyScored();
  const nextScores = { ...game.scores, [actor]: { ...card, [cat]: yahtzeeScore(game.faces, cat) } };
  const filled = (id: string) => YAHTZEE_CATS.every((c) => nextScores[id]?.[c] !== undefined);
  if (seatIds.every(filled)) {
    const totals = seatIds.map((id) => ({
      id,
      total: yahtzeeTotal(nextScores[id] ?? {}),
    }));
    const min = Math.min(...totals.map((t) => t.total));
    const losers = totals.filter((t) => t.total === min).map((t) => t.id);
    return {
      ...game,
      scores: nextScores,
      stage: "done",
      drinks: losers.map((id) => drink(newId, 1, id, "lose")),
    };
  }
  const nextTurn = nextSeat(actor, seatIds);
  return {
    ...game,
    scores: nextScores,
    turnSeatId: nextTurn,
    faces: rollFaces(5, randomInt),
    rollsLeft: 2,
    held: [false, false, false, false, false],
    stage: "rolling",
  };
}

export function createOddEvenGame(seatIds: string[]): OddEvenGamePublic {
  return {
    kind: "oddEven",
    round: 1,
    maxRounds: 5,
    stage: "guess",
    guesses: Object.fromEntries(seatIds.map((id) => [id, "skip"])),
    face: null,
    drinks: [],
  };
}

export function setOddEvenGuess(
  game: OddEvenGamePublic,
  actor: string,
  guess: "odd" | "even" | "skip",
): OddEvenGamePublic {
  if (game.stage !== "guess") throw Errors.roundNotDone();
  return { ...game, guesses: { ...game.guesses, [actor]: guess } };
}

export function rollOddEven(
  game: OddEvenGamePublic,
  seatIds: string[],
  randomInt: RandomInt,
  newId: IdFactory,
): OddEvenGamePublic {
  if (game.stage !== "guess") throw Errors.alreadyRolled();
  const face = randomInt(6) + 1;
  const odd = face % 2 === 1;
  const drinks = [...game.drinks];
  for (const id of seatIds) {
    const g = game.guesses[id] ?? "skip";
    if (g === "skip") continue;
    if ((g === "odd") !== odd) drinks.push(drink(newId, game.round, id, "wrongGuess"));
  }
  return { ...game, stage: "rolled", face, drinks };
}

export function createTasksGame(seatIds: string[]): TasksGamePublic {
  return {
    kind: "tasks",
    turnSeatId: seatIds[0]!,
    stage: "ready",
    face: null,
    task: null,
    done: Object.fromEntries(seatIds.map((id) => [id, 0])),
    drinks: [],
  };
}

export function rollTask(game: TasksGamePublic, actor: string, randomInt: RandomInt): TasksGamePublic {
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (game.stage !== "ready") throw Errors.alreadyRolled();
  const face = randomInt(6) + 1;
  return { ...game, stage: "rolled", face, task: TASK_WHEEL[face - 1] ?? TASK_WHEEL[0] };
}

export function completeTask(
  game: TasksGamePublic,
  actor: string,
  passed: boolean,
  seatIds: string[],
): TasksGamePublic {
  if (actor !== game.turnSeatId) throw Errors.notYourTurn();
  if (game.stage !== "rolled") throw Errors.roundNotDone();
  const done = { ...game.done };
  if (!passed) done[actor] = (done[actor] ?? 0) + 1;
  return {
    ...game,
    stage: "ready",
    turnSeatId: nextSeat(actor, seatIds),
    face: null,
    task: null,
    done,
  };
}

export function settleDrinks<T extends { drinks: DrinkEvent[] }>(
  game: T,
  drinkId: string,
  passed: boolean,
  actor: string,
  isHost: boolean,
): T {
  const item = game.drinks.find((d) => d.id === drinkId);
  if (!item) throw Errors.drinkNotFound();
  if (item.status !== "pending") throw Errors.drinkSettled();
  if (item.seatId !== actor && !isHost) throw Errors.notYourDrink();
  return {
    ...game,
    drinks: game.drinks.map((d) =>
      d.id === drinkId ? { ...d, status: passed ? "passed" : "taken" } : d,
    ),
  };
}

export function maybeLiarWaiting(game: LiarGamePublic): LiarGamePublic {
  if (game.stage !== "revealed") return game;
  if (game.drinks.some((d) => d.round === game.round && d.status === "pending")) return game;
  return { ...game, stage: "waitingNext" };
}

export function maybeSangongWaiting(game: SangongGamePublic): SangongGamePublic {
  if (game.stage !== "rolled") return game;
  if (game.drinks.some((d) => d.round === game.round && d.status === "pending")) return game;
  return { ...game, stage: "waitingNext" };
}

export function maybePokerWaiting(game: PokerDiceGamePublic): PokerDiceGamePublic {
  if (game.stage !== "showdown") return game;
  if (game.drinks.some((d) => d.status === "pending")) return game;
  return { ...game, stage: "waitingNext" };
}

export function maybeOddWaiting(game: OddEvenGamePublic): OddEvenGamePublic {
  if (game.stage !== "rolled") return game;
  if (game.drinks.some((d) => d.round === game.round && d.status === "pending")) return game;
  return { ...game, stage: "waitingNext" };
}

export function advanceSangong(game: SangongGamePublic, seatIds: string[]): SangongGamePublic {
  if (game.stage !== "waitingNext") throw Errors.roundNotDone();
  if (game.round >= game.maxRounds) throw Errors.gameFinished();
  return {
    ...game,
    round: game.round + 1,
    stage: "guess",
    guesses: Object.fromEntries(seatIds.map((id) => [id, "skip"])),
    rolls: null,
    minSeatIds: [],
  };
}

export function advanceOddEven(game: OddEvenGamePublic, seatIds: string[]): OddEvenGamePublic {
  if (game.stage !== "waitingNext") throw Errors.roundNotDone();
  if (game.round >= game.maxRounds) throw Errors.gameFinished();
  return {
    ...game,
    round: game.round + 1,
    stage: "guess",
    guesses: Object.fromEntries(seatIds.map((id) => [id, "skip"])),
    face: null,
  };
}

export function shouldFinishSangong(game: SangongGamePublic): boolean {
  return game.stage === "waitingNext" && game.round >= game.maxRounds;
}

export function shouldFinishOddEven(game: OddEvenGamePublic): boolean {
  return game.stage === "waitingNext" && game.round >= game.maxRounds;
}
