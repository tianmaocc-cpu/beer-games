import type { GameId } from "./constants.ts";

export type Phase = "lobby" | "playing" | "result";
export type Penalty = "light" | "medium";
export type DrinkReason = "min" | "pair" | "assign" | "hearts" | "clubs" | "spades" | "ace";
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

export type GamePublic =
  | DiceGamePublic
  | CardsGamePublic
  | { kind: "placeholder"; gameId: GameId };

export interface RoomConfig {
  diceCount: number;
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
  | { type: "chooseAce"; mode: "self" | "assign" };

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
