import { randomBytes } from "node:crypto";
import {
  DEFAULT_DICE_COUNT,
  GAME_IDS,
  HOST_TRANSFER_MS,
  MAX_DICE,
  MAX_PLAYERS,
  MIN_DICE,
  MIN_PLAYERS_TO_START,
  ROOM_IDLE_MS,
  type GameId,
} from "../shared/constants.ts";
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from "../shared/code.ts";
import { isValidNickname, nicknameError, normalizeNickname } from "../shared/nickname.ts";
import type {
  ClientMessage,
  GamePublic,
  PlayerPublic,
  RoomConfig,
  RoomPublic,
  ServerMessage,
} from "../shared/types.ts";
import { fullDeck, shuffleDeck } from "../shared/cards.ts";
import type { Card } from "../shared/cards.ts";
import {
  advanceRound,
  assignDrink,
  createDiceGame,
  resolveDrink,
  rollDiceRound,
  shouldFinish,
  type RandomInt,
} from "./dice-runtime.ts";
import {
  assignCardDrink,
  chooseAce,
  createCardsGame,
  drawCard,
  resolveCardDrink,
  shouldFinishCards,
} from "./cards-runtime.ts";
import { Errors } from "./errors.ts";

export type Sender = (msg: ServerMessage) => void;

interface PlayerInternal {
  seatId: string;
  nickname: string;
  seatToken: string;
  connected: boolean;
  lastSeen: number;
  joinedAt: number;
  send?: Sender;
}

interface RoomInternal {
  code: string;
  hostSeatId: string;
  phase: RoomPublic["phase"];
  gameId: GameId;
  config: RoomConfig;
  game: GamePublic | null;
  cardsDeck: Card[] | null;
  players: Map<string, PlayerInternal>;
  createdAt: number;
  lastActiveAt: number;
}

export interface SeatGrant {
  code: string;
  seatId: string;
  seatToken: string;
}

function newId(bytes = 9): string {
  return randomBytes(bytes).toString("base64url");
}

function newSeatId(): string {
  return randomBytes(5).toString("hex");
}

function defaultRandomInt(maxExclusive: number): number {
  return randomBytes(4).readUInt32BE(0) % maxExclusive;
}

export class RoomManager {
  private rooms = new Map<string, RoomInternal>();

  constructor(
    private readonly now: () => number = Date.now,
    private readonly idleMs = ROOM_IDLE_MS,
    private readonly hostTransferMs = HOST_TRANSFER_MS,
    private readonly randomInt: RandomInt = defaultRandomInt,
  ) {}

  createRoom(nicknameRaw: string): SeatGrant {
    const nickname = this.requireNickname(nicknameRaw);
    const code = generateRoomCode((c) => this.rooms.has(c));
    const seatToken = newId();
    const seatId = newSeatId();
    const t = this.now();
    const player: PlayerInternal = {
      seatId,
      nickname,
      seatToken,
      connected: false,
      lastSeen: t,
      joinedAt: t,
    };
    const room: RoomInternal = {
      code,
      hostSeatId: seatId,
      phase: "lobby",
      gameId: "dice",
      config: { diceCount: DEFAULT_DICE_COUNT, penalty: "light" },
      game: null,
      cardsDeck: null,
      players: new Map([[seatId, player]]),
      createdAt: t,
      lastActiveAt: t,
    };
    this.rooms.set(code, room);
    return { code, seatId, seatToken };
  }

  joinRoom(codeRaw: string, nicknameRaw: string, seatToken?: string): SeatGrant {
    const code = normalizeRoomCode(codeRaw);
    if (!isValidRoomCode(code)) throw Errors.invalidCode();
    const room = this.rooms.get(code);
    if (!room) throw Errors.roomNotFound();
    this.touch(room);

    if (seatToken) {
      const existing = this.findByToken(room, seatToken);
      if (existing) {
        const nextName = normalizeNickname(nicknameRaw);
        if (nextName && isValidNickname(nextName)) existing.nickname = nextName;
        return { code, seatId: existing.seatId, seatToken: existing.seatToken };
      }
      if (room.phase !== "lobby") throw Errors.invalidToken();
    }

    if (room.phase !== "lobby") throw Errors.gameInProgress();
    if (room.players.size >= MAX_PLAYERS) throw Errors.roomFull();

    const nickname = this.requireNickname(nicknameRaw);
    const seatId = newSeatId();
    const token = newId();
    const t = this.now();
    room.players.set(seatId, {
      seatId,
      nickname,
      seatToken: token,
      connected: false,
      lastSeen: t,
      joinedAt: t,
    });
    this.broadcast(room);
    return { code, seatId, seatToken: token };
  }

  peek(codeRaw: string): RoomPublic | null {
    const room = this.rooms.get(normalizeRoomCode(codeRaw));
    return room ? this.toPublic(room) : null;
  }

  connect(codeRaw: string, seatToken: string, send: Sender): { seatId: string; isHost: boolean } {
    const room = this.requireRoom(codeRaw);
    const player = this.findByToken(room, seatToken);
    if (!player) throw Errors.invalidToken();
    player.connected = true;
    player.lastSeen = this.now();
    player.send = send;
    this.touch(room);
    const isHost = room.hostSeatId === player.seatId;
    send({ type: "welcome", seatId: player.seatId, isHost });
    send({ type: "snapshot", room: this.toPublic(room) });
    this.broadcast(room, player.seatId);
    return { seatId: player.seatId, isHost };
  }

  disconnect(codeRaw: string, seatId: string): void {
    const room = this.rooms.get(normalizeRoomCode(codeRaw));
    if (!room) return;
    const player = room.players.get(seatId);
    if (!player) return;
    player.connected = false;
    player.send = undefined;
    player.lastSeen = this.now();
    this.broadcast(room);
  }

  handle(codeRaw: string, seatId: string, message: ClientMessage): void {
    const room = this.requireRoom(codeRaw);
    const player = room.players.get(seatId);
    if (!player) throw Errors.invalidToken();
    player.lastSeen = this.now();
    this.touch(room);

    switch (message.type) {
      case "ping":
        player.send?.({ type: "pong" });
        return;
      case "setDiceCount":
        this.assertHost(room, seatId);
        this.assertLobby(room);
        if (
          !Number.isInteger(message.count) ||
          message.count < MIN_DICE ||
          message.count > MAX_DICE
        ) {
          throw Errors.invalidDiceCount();
        }
        room.config.diceCount = message.count;
        this.broadcast(room);
        return;
      case "selectGame":
        this.assertHost(room, seatId);
        this.assertLobby(room);
        if (!GAME_IDS.includes(message.gameId)) throw Errors.invalidGame();
        room.gameId = message.gameId;
        this.broadcast(room);
        return;
      case "start":
        this.assertHost(room, seatId);
        this.assertLobby(room);
        if (room.players.size < MIN_PLAYERS_TO_START) {
          throw Errors.needMorePlayers(MIN_PLAYERS_TO_START);
        }
        room.phase = "playing";
        this.beginGame(room);
        this.broadcast(room);
        return;
      case "returnToLobby":
        this.assertHost(room, seatId);
        if (room.phase === "lobby") return;
        room.phase = "lobby";
        room.game = null;
        room.cardsDeck = null;
        this.broadcast(room);
        return;
      case "rollRound":
        this.assertPlaying(room);
        room.game = this.requireDice(room);
        room.game = rollDiceRound(room.game, [...room.players.keys()], this.randomInt, newId);
        this.broadcast(room);
        return;
      case "assignDrink":
        this.assertPlaying(room);
        if (room.game?.kind === "cards") {
          room.game = assignCardDrink(
            this.requireCards(room),
            seatId,
            message.targetSeatId,
            new Set(room.players.keys()),
            newId,
            this.seatOrder(room),
          );
          this.maybeFinishCards(room);
        } else {
          room.game = assignDrink(
            this.requireDice(room),
            seatId,
            message.targetSeatId,
            new Set(room.players.keys()),
            newId,
          );
        }
        this.broadcast(room);
        return;
      case "resolveDrink":
        this.assertPlaying(room);
        if (room.game?.kind === "cards") {
          room.game = resolveCardDrink(
            this.requireCards(room),
            message.drinkId,
            message.passed,
            seatId,
            room.hostSeatId === seatId,
            this.seatOrder(room),
          );
          this.maybeFinishCards(room);
        } else {
          room.game = resolveDrink(
            this.requireDice(room),
            message.drinkId,
            message.passed,
            seatId,
            room.hostSeatId === seatId,
          );
        }
        this.broadcast(room);
        return;
      case "drawCard":
        this.assertPlaying(room);
        {
          const cards = this.requireCards(room);
          const deck = room.cardsDeck ?? [];
          const drawn = drawCard(cards, deck, seatId, this.seatOrder(room), newId);
          room.game = drawn.game;
          room.cardsDeck = drawn.deck;
          this.maybeFinishCards(room);
        }
        this.broadcast(room);
        return;
      case "chooseAce":
        this.assertPlaying(room);
        room.game = chooseAce(
          this.requireCards(room),
          seatId,
          message.mode,
          newId,
          this.seatOrder(room),
        );
        this.maybeFinishCards(room);
        this.broadcast(room);
        return;
      case "nextRound":
        this.assertPlaying(room);
        room.game = this.requireDice(room);
        if (shouldFinish(room.game)) {
          room.phase = "result";
          this.broadcast(room);
          return;
        }
        room.game = advanceRound(room.game);
        this.broadcast(room);
        return;
      case "endGame":
        this.assertHost(room, seatId);
        this.assertPlaying(room);
        room.phase = "result";
        this.broadcast(room);
        return;
      case "playAgain":
        this.assertHost(room, seatId);
        if (room.phase !== "result" && room.phase !== "playing") throw Errors.notPlaying();
        if (room.gameId !== "dice" && room.gameId !== "cards") throw Errors.wrongGame();
        room.phase = "playing";
        this.beginGame(room);
        this.broadcast(room);
        return;
      default:
        return;
    }
  }

  tick(): void {
    const t = this.now();
    for (const room of this.rooms.values()) {
      if (t - room.lastActiveAt > this.idleMs) {
        this.rooms.delete(room.code);
        continue;
      }
      this.maybeTransferHost(room, t);
    }
  }

  roomCount(): number {
    return this.rooms.size;
  }

  private maybeTransferHost(room: RoomInternal, t: number): void {
    const host = room.players.get(room.hostSeatId);
    if (!host) {
      this.pickNewHost(room);
      return;
    }
    if (host.connected) return;
    if (t - host.lastSeen < this.hostTransferMs) return;
    this.pickNewHost(room);
  }

  private pickNewHost(room: RoomInternal): void {
    const next = [...room.players.values()]
      .filter((p) => p.connected && p.seatId !== room.hostSeatId)
      .sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (!next) return;
    room.hostSeatId = next.seatId;
    this.broadcast(room);
  }

  private requireNickname(raw: string): string {
    const nickname = normalizeNickname(raw);
    const err = nicknameError(nickname);
    if (err || !isValidNickname(nickname)) throw Errors.invalidNickname(err ?? "昵称不行。");
    return nickname;
  }

  private requireRoom(codeRaw: string): RoomInternal {
    const code = normalizeRoomCode(codeRaw);
    const room = this.rooms.get(code);
    if (!room) throw Errors.roomNotFound();
    return room;
  }

  private findByToken(room: RoomInternal, seatToken: string): PlayerInternal | undefined {
    if (!seatToken) return undefined;
    for (const player of room.players.values()) {
      if (player.seatToken === seatToken) return player;
    }
    return undefined;
  }

  private assertHost(room: RoomInternal, seatId: string): void {
    if (room.hostSeatId !== seatId) throw Errors.notHost();
  }

  private assertLobby(room: RoomInternal): void {
    if (room.phase !== "lobby") throw Errors.notInLobby();
  }

  private assertPlaying(room: RoomInternal): void {
    if (room.phase !== "playing") throw Errors.notPlaying();
  }

  private requireDice(room: RoomInternal): Extract<GamePublic, { kind: "dice" }> {
    if (!room.game || room.game.kind !== "dice") throw Errors.wrongGame();
    return room.game;
  }

  private requireCards(room: RoomInternal): Extract<GamePublic, { kind: "cards" }> {
    if (!room.game || room.game.kind !== "cards") throw Errors.wrongGame();
    return room.game;
  }

  private seatOrder(room: RoomInternal): string[] {
    return [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => p.seatId);
  }

  private beginGame(room: RoomInternal): void {
    if (room.gameId === "dice") {
      room.cardsDeck = null;
      room.game = createDiceGame(room.config.diceCount);
      return;
    }
    if (room.gameId === "cards") {
      room.cardsDeck = shuffleDeck(fullDeck(), this.randomInt);
      const first = this.seatOrder(room)[0];
      if (!first) throw Errors.needMorePlayers(MIN_PLAYERS_TO_START);
      room.game = createCardsGame(first, room.cardsDeck.length);
      return;
    }
    room.cardsDeck = null;
    room.game = { kind: "placeholder", gameId: room.gameId };
  }

  private maybeFinishCards(room: RoomInternal): void {
    if (room.game?.kind === "cards" && shouldFinishCards(room.game)) {
      room.phase = "result";
    }
  }

  private touch(room: RoomInternal): void {
    room.lastActiveAt = this.now();
  }

  private toPublic(room: RoomInternal): RoomPublic {
    const players: PlayerPublic[] = [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        seatId: p.seatId,
        nickname: p.nickname,
        connected: p.connected,
        isHost: p.seatId === room.hostSeatId,
      }));
    return {
      code: room.code,
      phase: room.phase,
      gameId: room.gameId,
      config: { ...room.config },
      players,
      maxPlayers: MAX_PLAYERS,
      minPlayersToStart: MIN_PLAYERS_TO_START,
      game: room.game,
    };
  }

  private broadcast(room: RoomInternal, exceptSeatId?: string): void {
    const snapshot: ServerMessage = { type: "snapshot", room: this.toPublic(room) };
    for (const player of room.players.values()) {
      if (exceptSeatId && player.seatId === exceptSeatId) continue;
      try {
        player.send?.(snapshot);
      } catch {
        player.connected = false;
        player.send = undefined;
      }
    }
  }
}
