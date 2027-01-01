import type { GameId } from "./constants.ts";

export type Phase = "lobby" | "playing" | "result";
export type Penalty = "light" | "medium";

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
}

export type ClientMessage =
  | { type: "ping" }
  | { type: "setDiceCount"; count: number }
  | { type: "selectGame"; gameId: GameId }
  | { type: "start" }
  | { type: "returnToLobby" };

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
