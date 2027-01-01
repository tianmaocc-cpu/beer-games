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
  SEAT_STALE_MS,
  type GameId,
} from "../shared/constants.ts";
import { isDiceVariant } from "../shared/dice-variants.ts";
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
  advanceOddEven,
  advanceSangong,
  completeTask,
  createLiarGame,
  createOddEvenGame,
  createPokerGame,
  createSangongGame,
  createTasksGame,
  createYahtzeeGame,
  holdYahtzee,
  liarBid,
  liarNext,
  liarOpen,
  lockPoker,
  maybeLiarWaiting,
  maybeOddWaiting,
  maybePokerWaiting,
  maybeSangongWaiting,
  redactLiar,
  rerollPoker,
  rerollYahtzee,
  rollOddEven,
  rollSangong,
  rollTask,
  scoreYahtzee,
  setOddEvenGuess,
  setSangongGuess,
  settleDrinks,
  shouldFinishOddEven,
  shouldFinishSangong,
} from "./modes-runtime.ts";
import {
  assignCardDrink,
  chooseAce,
  createCardsGame,
  drawCard,
  resolveCardDrink,
  shouldFinishCards,
} from "./cards-runtime.ts";
import { boardSize } from "../shared/mines.ts";
import {
  createMinesGame,
  createMinesSecrets,
  revealCell,
  resolveMinesDrink,
  type MinesSecrets,
} from "./mines-runtime.ts";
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
  mines: MinesSecrets | null;
  players: Map<string, PlayerInternal>;
  createdAt: number;
  lastActiveAt: number;
}

export interface SeatGrant {
  code: string;
  seatId: string;
  seatToken: string;
}

export interface RoomRecord {
  code: string;
  hostSeatId: string;
  phase: RoomPublic["phase"];
  gameId: GameId;
  config: RoomConfig;
  game: GamePublic | null;
  cardsDeck: Card[] | null;
  mines: MinesSecrets | null;
  players: Array<{
    seatId: string;
    nickname: string;
    seatToken: string;
    connected: boolean;
    lastSeen: number;
    joinedAt: number;
  }>;
  createdAt: number;
  lastActiveAt: number;
}

function toRecord(room: RoomInternal): RoomRecord {
  return {
    code: room.code,
    hostSeatId: room.hostSeatId,
    phase: room.phase,
    gameId: room.gameId,
    config: { ...room.config },
    game: room.game ? structuredClone(room.game) : null,
    cardsDeck: room.cardsDeck ? structuredClone(room.cardsDeck) : null,
    mines: room.mines ? structuredClone(room.mines) : null,
    players: [...room.players.values()].map((p) => ({
      seatId: p.seatId,
      nickname: p.nickname,
      seatToken: p.seatToken,
      connected: p.connected,
      lastSeen: p.lastSeen,
      joinedAt: p.joinedAt,
    })),
    createdAt: room.createdAt,
    lastActiveAt: room.lastActiveAt,
  };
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
    private readonly staleMs = SEAT_STALE_MS,
  ) {}

  static hydrate(
    record: RoomRecord,
    now?: () => number,
    idleMs?: number,
    hostTransferMs?: number,
    randomInt?: RandomInt,
    staleMs?: number,
  ): RoomManager {
    const mgr = new RoomManager(now, idleMs, hostTransferMs, randomInt, staleMs);
    mgr.importRoom(record);
    return mgr;
  }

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
      config: { diceCount: DEFAULT_DICE_COUNT, diceVariant: "compare", penalty: "light" },
      game: null,
      cardsDeck: null,
      mines: null,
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
    send({ type: "snapshot", room: this.toPublic(room, player.seatId) });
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
      case "setDiceVariant":
        this.assertHost(room, seatId);
        this.assertLobby(room);
        if (!isDiceVariant(message.variant)) throw Errors.invalidGame();
        room.config.diceVariant = message.variant;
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
        room.mines = null;
        this.broadcast(room);
        return;
      case "rollRound":
        this.assertPlaying(room);
        this.handleRoll(room, seatId);
        this.broadcast(room);
        return;
      case "assignDrink":
        this.assertPlaying(room);
        if (room.game?.kind === "cards") {
          room.game = assignCardDrink(
            this.requireKind(room, "cards"),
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
        if (room.game?.kind === "mines") {
          const settled = resolveMinesDrink(
            room.game,
            message.drinkId,
            message.passed,
            seatId,
            room.hostSeatId === seatId,
          );
          room.game = settled.game;
          if (settled.finished) room.phase = "result";
          this.broadcast(room);
          return;
        }
        if (room.game?.kind === "cards") {
          room.game = resolveCardDrink(
            this.requireKind(room, "cards"),
            message.drinkId,
            message.passed,
            seatId,
            room.hostSeatId === seatId,
            this.seatOrder(room),
          );
          this.maybeFinishCards(room);
        } else {
          this.handleResolveDrink(room, seatId, message.drinkId, message.passed);
        }
        this.broadcast(room);
        return;
      case "drawCard":
        this.assertPlaying(room);
        {
          const cards = this.requireKind(room, "cards");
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
          this.requireKind(room, "cards"),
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
        this.handleNextRound(room);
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
        if (room.gameId !== "dice" && room.gameId !== "cards" && room.gameId !== "mines") {
          throw Errors.wrongGame();
        }
        room.phase = "playing";
        this.beginGame(room);
        this.broadcast(room);
        return;
      case "revealCell":
        this.assertPlaying(room);
        if (!room.game || room.game.kind !== "mines" || !room.mines) throw Errors.wrongGame();
        {
          const revealed = revealCell(
            room.game,
            room.mines,
            seatId,
            message.index,
            this.randomInt,
            newId,
          );
          room.game = revealed.game;
          room.mines = revealed.secrets;
          if (revealed.finished) room.phase = "result";
        }
        this.broadcast(room);
        return;
      case "liarBid":
        this.assertPlaying(room);
        room.game = liarBid(this.requireKind(room, "liar"), seatId, message.qty, message.face, message.zhai);
        this.broadcast(room);
        return;
      case "liarOpen":
        this.assertPlaying(room);
        room.game = maybeLiarWaiting(liarOpen(this.requireKind(room, "liar"), seatId, newId));
        this.broadcast(room);
        return;
      case "setGuess":
        this.assertPlaying(room);
        this.handleGuess(room, seatId, message.guess);
        this.broadcast(room);
        return;
      case "reroll":
        this.assertPlaying(room);
        if (room.game?.kind === "pokerDice") {
          room.game = rerollPoker(room.game, seatId, message.indices, this.randomInt);
        } else if (room.game?.kind === "yahtzee") {
          room.game = rerollYahtzee(room.game, seatId, this.randomInt);
        } else throw Errors.wrongGame();
        this.broadcast(room);
        return;
      case "lockHand":
        this.assertPlaying(room);
        room.game = lockPoker(this.requireKind(room, "pokerDice"), seatId, this.seatOrder(room), newId);
        this.broadcast(room);
        return;
      case "holdDice":
        this.assertPlaying(room);
        room.game = holdYahtzee(this.requireKind(room, "yahtzee"), seatId, message.held);
        this.broadcast(room);
        return;
      case "scoreYahtzee":
        this.assertPlaying(room);
        room.game = scoreYahtzee(
          this.requireKind(room, "yahtzee"),
          seatId,
          message.cat,
          this.seatOrder(room),
          this.randomInt,
          newId,
        );
        if (room.game.kind === "yahtzee" && room.game.stage === "done") {
          const pending = room.game.drinks.some((d) => d.status === "pending");
          if (!pending) room.phase = "result";
        }
        this.broadcast(room);
        return;
      case "completeTask":
        this.assertPlaying(room);
        room.game = completeTask(
          this.requireKind(room, "tasks"),
          seatId,
          message.passed,
          this.seatOrder(room),
        );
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
      for (const player of room.players.values()) {
        if (player.send) continue;
        if (player.connected && t - player.lastSeen > this.staleMs) {
          player.connected = false;
        }
      }
      this.maybeTransferHost(room, t);
    }
  }

  roomCount(): number {
    return this.rooms.size;
  }

  exportRoom(codeRaw: string): RoomRecord | null {
    const room = this.rooms.get(normalizeRoomCode(codeRaw));
    return room ? toRecord(room) : null;
  }

  importRoom(record: RoomRecord): void {
    const players = new Map<string, PlayerInternal>();
    for (const p of record.players) {
      players.set(p.seatId, { ...p });
    }
    this.rooms.set(record.code, {
      code: record.code,
      hostSeatId: record.hostSeatId,
      phase: record.phase,
      gameId: record.gameId,
      config: { ...record.config },
      game: record.game ? structuredClone(record.game) : null,
      cardsDeck: record.cardsDeck ? structuredClone(record.cardsDeck) : null,
      mines: record.mines ? structuredClone(record.mines) : null,
      players,
      createdAt: record.createdAt,
      lastActiveAt: record.lastActiveAt,
    });
  }

  dropRoom(codeRaw: string): void {
    this.rooms.delete(normalizeRoomCode(codeRaw));
  }

  heartbeat(codeRaw: string, seatId: string): void {
    const room = this.requireRoom(codeRaw);
    const player = room.players.get(seatId);
    if (!player) throw Errors.invalidToken();
    player.connected = true;
    player.lastSeen = this.now();
    this.touch(room);
  }

  snapshotFor(codeRaw: string, seatToken: string): {
    seatId: string;
    isHost: boolean;
    room: RoomPublic;
  } {
    const room = this.requireRoom(codeRaw);
    const player = this.findByToken(room, seatToken);
    if (!player) throw Errors.invalidToken();
    return {
      seatId: player.seatId,
      isHost: room.hostSeatId === player.seatId,
      room: this.toPublic(room, player.seatId),
    };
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

  private requireKind<K extends GamePublic["kind"]>(
    room: RoomInternal,
    kind: K,
  ): Extract<GamePublic, { kind: K }> {
    if (!room.game || room.game.kind !== kind) throw Errors.wrongGame();
    return room.game as Extract<GamePublic, { kind: K }>;
  }

  private seatOrder(room: RoomInternal): string[] {
    return [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => p.seatId);
  }

  private maybeFinishCards(room: RoomInternal): void {
    if (room.game?.kind === "cards" && shouldFinishCards(room.game)) {
      room.phase = "result";
    }
  }

  private beginGame(room: RoomInternal): void {
    const seats = this.seatOrder(room);
    if (room.gameId === "cards") {
      room.mines = null;
      room.cardsDeck = shuffleDeck(fullDeck(), this.randomInt);
      const first = seats[0];
      if (!first) throw Errors.needMorePlayers(MIN_PLAYERS_TO_START);
      room.game = createCardsGame(first, room.cardsDeck.length);
      return;
    }
    if (room.gameId === "mines") {
      room.cardsDeck = null;
      const size = boardSize(seats.length);
      room.mines = createMinesSecrets(size.width, size.height);
      room.game = createMinesGame(seats);
      return;
    }
    room.cardsDeck = null;
    room.mines = null;
    if (room.gameId !== "dice") {
      room.game = { kind: "placeholder", gameId: room.gameId };
      return;
    }
    switch (room.config.diceVariant) {
      case "liar":
        room.game = createLiarGame(seats, this.randomInt);
        return;
      case "sangong":
        room.game = createSangongGame(seats);
        return;
      case "poker":
        room.game = createPokerGame(seats, this.randomInt);
        return;
      case "yahtzee":
        room.game = createYahtzeeGame(seats, this.randomInt);
        return;
      case "oddEven":
        room.game = createOddEvenGame(seats);
        return;
      case "tasks":
        room.game = createTasksGame(seats);
        return;
      default:
        room.game = createDiceGame(room.config.diceCount);
    }
  }

  private handleRoll(room: RoomInternal, seatId: string): void {
    const seats = this.seatOrder(room);
    if (room.game?.kind === "dice") {
      room.game = rollDiceRound(room.game, [...room.players.keys()], this.randomInt, newId);
      return;
    }
    if (room.game?.kind === "sangong") {
      room.game = rollSangong(room.game, seats, this.randomInt, newId);
      return;
    }
    if (room.game?.kind === "oddEven") {
      room.game = rollOddEven(room.game, seats, this.randomInt, newId);
      return;
    }
    if (room.game?.kind === "tasks") {
      room.game = rollTask(room.game, seatId, this.randomInt);
      return;
    }
    if (room.game?.kind === "yahtzee") {
      room.game = rerollYahtzee(room.game, seatId, this.randomInt);
      return;
    }
    throw Errors.wrongGame();
  }

  private handleGuess(
    room: RoomInternal,
    seatId: string,
    guess: "big" | "small" | "odd" | "even" | "skip",
  ): void {
    if (room.game?.kind === "sangong") {
      if (guess !== "big" && guess !== "small" && guess !== "skip") throw Errors.invalidTarget();
      room.game = setSangongGuess(room.game, seatId, guess);
      return;
    }
    if (room.game?.kind === "oddEven") {
      if (guess !== "odd" && guess !== "even" && guess !== "skip") throw Errors.invalidTarget();
      room.game = setOddEvenGuess(room.game, seatId, guess);
      return;
    }
    throw Errors.wrongGame();
  }

  private handleResolveDrink(room: RoomInternal, seatId: string, drinkId: string, passed: boolean): void {
    const isHost = room.hostSeatId === seatId;
    if (room.game?.kind === "dice") {
      room.game = resolveDrink(room.game, drinkId, passed, seatId, isHost);
      return;
    }
    if (!room.game || !("drinks" in room.game)) throw Errors.wrongGame();
    const settled = settleDrinks(room.game, drinkId, passed, seatId, isHost);
    if (settled.kind === "liar") room.game = maybeLiarWaiting(settled);
    else if (settled.kind === "sangong") room.game = maybeSangongWaiting(settled);
    else if (settled.kind === "pokerDice") room.game = maybePokerWaiting(settled);
    else if (settled.kind === "oddEven") room.game = maybeOddWaiting(settled);
    else if (settled.kind === "yahtzee") {
      room.game = settled;
      if (settled.stage === "done" && !settled.drinks.some((d) => d.status === "pending")) {
        room.phase = "result";
      }
    } else room.game = settled;
  }

  private handleNextRound(room: RoomInternal): void {
    const seats = this.seatOrder(room);
    if (room.game?.kind === "dice") {
      if (shouldFinish(room.game)) {
        room.phase = "result";
        return;
      }
      room.game = advanceRound(room.game);
      return;
    }
    if (room.game?.kind === "liar") {
      room.game = liarNext(room.game, this.randomInt);
      return;
    }
    if (room.game?.kind === "sangong") {
      if (shouldFinishSangong(room.game)) {
        room.phase = "result";
        return;
      }
      room.game = advanceSangong(room.game, seats);
      return;
    }
    if (room.game?.kind === "oddEven") {
      if (shouldFinishOddEven(room.game)) {
        room.phase = "result";
        return;
      }
      room.game = advanceOddEven(room.game, seats);
      return;
    }
    if (room.game?.kind === "pokerDice") {
      if (room.game.stage === "waitingNext" || room.game.stage === "showdown") {
        room.phase = "result";
      }
      return;
    }
    throw Errors.wrongGame();
  }

  private touch(room: RoomInternal): void {
    room.lastActiveAt = this.now();
  }

  private toPublic(room: RoomInternal, viewerSeatId?: string): RoomPublic {
    const players: PlayerPublic[] = [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        seatId: p.seatId,
        nickname: p.nickname,
        connected: p.connected,
        isHost: p.seatId === room.hostSeatId,
      }));
    let game = room.game;
    if (game?.kind === "liar") game = redactLiar(game, viewerSeatId);
    return {
      code: room.code,
      phase: room.phase,
      gameId: room.gameId,
      config: { ...room.config },
      players,
      maxPlayers: MAX_PLAYERS,
      minPlayersToStart: MIN_PLAYERS_TO_START,
      game,
    };
  }

  private broadcast(room: RoomInternal, exceptSeatId?: string): void {
    for (const player of room.players.values()) {
      if (exceptSeatId && player.seatId === exceptSeatId) continue;
      try {
        player.send?.({ type: "snapshot", room: this.toPublic(room, player.seatId) });
      } catch {
        player.connected = false;
        player.send = undefined;
      }
    }
  }
}
