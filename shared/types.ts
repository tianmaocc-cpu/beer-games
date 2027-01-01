import type { GameId } from "./constants.ts";
import type { DiceVariant } from "./dice-variants.ts";
import type { LiarBid } from "./liar.ts";
import type { SangongGuess } from "./sangong.ts";
import type { YahtzeeCat } from "./yahtzee.ts";

export type Phase = "lobby" | "playing" | "result";
export type Penalty = "light" | "medium";
export type DrinkReason =
  | "min"
  | "pair"
  | "assign"
  | "hearts"
  | "clubs"
  | "spades"
  | "ace"
  | "lose"
  | "wrongGuess"
  | "mine"
  | "mostMines";
export type DrinkStatus = "pending" | "taken" | "passed";
export type DiceStage = "ready" | "rolled" | "waitingNext";
export type CardsStage = "awaitDraw" | "revealed" | "awaitAce" | "awaitAssign" | "finished";
export type CardSuit = "hearts" | "diamonds" | "clubs" | "spades";
export type CardRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface DiceRoll {
  seatId: string;
  faces: number[];
  total: number;
  isPair: boolean;
}

export interface DrinkEvent {
  id: string;
  round: number;
  seatId: string;
  sips: number;
  reason: DrinkReason;
  fromSeatId?: string;
  status: DrinkStatus;
}

export interface DiceGamePublic {
  kind: "dice";
  round: number;
  maxRounds: number;
  diceCount: number;
  stage: DiceStage;
  rolls: DiceRoll[] | null;
  minSeatIds: string[];
  maxSeatIds: string[];
  pairSeatIds: string[];
  pendingAssign: string[];
  drinks: DrinkEvent[];
}

export interface DrawnCard {
  suit: CardSuit;
  rank: CardRank;
  drawerSeatId: string;
}

export interface CardsGamePublic {
  kind: "cards";
  turnSeatId: string;
  remaining: number;
  drawnCount: number;
  stage: CardsStage;
  lastCard: DrawnCard | null;
  assignNeeded: number;
  assignFromSeatId: string | null;
  assignedSeatIds: string[];
  drinks: DrinkEvent[];
}

export interface LiarGamePublic {
  kind: "liar";
  round: number;
  stage: "awaitBid" | "awaitCall" | "revealed" | "waitingNext";
  turnSeatId: string;
  bid: LiarBid | null;
  bidSeatId: string | null;
  hands: { seatId: string; faces: number[] | null }[];
  revealed: boolean;
  actualCount: number | null;
  bidTrue: boolean | null;
  drinks: DrinkEvent[];
}

export interface SangongGamePublic {
  kind: "sangong";
  round: number;
  maxRounds: number;
  stage: "guess" | "rolled" | "waitingNext";
  guesses: Record<string, SangongGuess>;
  rolls: { seatId: string; faces: number[]; label: string }[] | null;
  minSeatIds: string[];
  drinks: DrinkEvent[];
}

export interface PokerDiceGamePublic {
  kind: "pokerDice";
  stage: "turn" | "showdown" | "waitingNext";
  turnSeatId: string;
  rollsLeft: number;
  players: { seatId: string; faces: number[]; locked: boolean; label: string }[];
  minSeatIds: string[];
  drinks: DrinkEvent[];
}

export interface YahtzeeGamePublic {
  kind: "yahtzee";
  turnSeatId: string;
  faces: number[];
  rollsLeft: number;
  held: boolean[];
  scores: Record<string, Partial<Record<YahtzeeCat, number>>>;
  stage: "rolling" | "done";
  drinks: DrinkEvent[];
}

export interface OddEvenGamePublic {
  kind: "oddEven";
  round: number;
  maxRounds: number;
  stage: "guess" | "rolled" | "waitingNext";
  guesses: Record<string, "odd" | "even" | "skip">;
  face: number | null;
  drinks: DrinkEvent[];
}

export interface TasksGamePublic {
  kind: "tasks";
  turnSeatId: string;
  stage: "ready" | "rolled";
  face: number | null;
  task: string | null;
  done: Record<string, number>;
  drinks: DrinkEvent[];
}

export type MinesCellPublic =
  | { state: "hidden" }
  | { state: "open"; adj: number }
  | { state: "mine" };

export type MinesStage = "play" | "boardClear";

export interface MinesLastReveal {
  index: number;
  seatId: string;
  hit: boolean;
}

export interface MinesGamePublic {
  kind: "mines";
  width: number;
  height: number;
  mineCount: number;
  cells: MinesCellPublic[];
  currentSeatId: string;
  turnOrder: string[];
  hits: { seatId: string; count: number }[];
  drinks: DrinkEvent[];
  stage: MinesStage;
  lastReveal: MinesLastReveal | null;
}

export type GamePublic =
  | DiceGamePublic
  | CardsGamePublic
  | LiarGamePublic
  | SangongGamePublic
  | PokerDiceGamePublic
  | YahtzeeGamePublic
  | OddEvenGamePublic
  | TasksGamePublic
  | MinesGamePublic
  | { kind: "placeholder"; gameId: GameId };

export interface RoomConfig {
  diceCount: number;
  diceVariant: DiceVariant;
  penalty: Penalty;
}

export interface PlayerPublic {
  seatId: string;
  nickname: string;
  connected: boolean;
  isHost: boolean;
}

export interface RoomPublic {
  code: string;
  phase: Phase;
  gameId: GameId;
  config: RoomConfig;
  players: PlayerPublic[];
  maxPlayers: number;
  minPlayersToStart: number;
  game: GamePublic | null;
}

export type ClientMessage =
  | { type: "ping" }
  | { type: "setDiceCount"; count: number }
  | { type: "selectGame"; gameId: GameId }
  | { type: "start" }
  | { type: "returnToLobby" }
  | { type: "rollRound" }
  | { type: "assignDrink"; targetSeatId: string }
  | { type: "resolveDrink"; drinkId: string; passed: boolean }
  | { type: "nextRound" }
  | { type: "endGame" }
  | { type: "playAgain" }
  | { type: "drawCard" }
  | { type: "chooseAce"; mode: "self" | "assign" }
  | { type: "setDiceVariant"; variant: DiceVariant }
  | { type: "liarBid"; qty: number; face: number; zhai: boolean }
  | { type: "liarOpen" }
  | { type: "setGuess"; guess: "big" | "small" | "odd" | "even" | "skip" }
  | { type: "reroll"; indices: number[] }
  | { type: "lockHand" }
  | { type: "holdDice"; held: boolean[] }
  | { type: "scoreYahtzee"; cat: YahtzeeCat }
  | { type: "completeTask"; passed: boolean }
  | { type: "revealCell"; index: number };

export type ServerMessage =
  | { type: "welcome"; seatId: string; isHost: boolean }
  | { type: "snapshot"; room: RoomPublic }
  | { type: "error"; code: string; message: string }
  | { type: "pong" };

export interface CreateRoomRequest {
  nickname: string;
}

export interface JoinRoomRequest {
  code: string;
  nickname: string;
  seatToken?: string;
}

export interface SeatResponse {
  ok: true;
  code: string;
  seatId: string;
  seatToken: string;
}

export interface ErrorResponse {
  ok: false;
  error: string;
  message: string;
}

export type ApiResponse<T> = T | ErrorResponse;
