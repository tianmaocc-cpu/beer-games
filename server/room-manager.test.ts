import { describe, expect, it } from "vitest";
import {
  DEFAULT_DICE_COUNT,
  HOST_TRANSFER_MS,
  MAX_PLAYERS,
  ROOM_IDLE_MS,
} from "../shared/constants.ts";
import { AppError } from "./errors.ts";
import { RoomManager, type Sender } from "./room-manager.ts";
import type { ServerMessage } from "../shared/types.ts";

function collect(): { send: Sender; messages: ServerMessage[] } {
  const messages: ServerMessage[] = [];
  return { messages, send: (msg) => messages.push(msg) };
}

describe("RoomManager", () => {
  it("creates a room with host, default dice count, and speakable code", () => {
    const mgr = new RoomManager();
    const grant = mgr.createRoom("小明");
    expect(grant.code).toHaveLength(4);
    const room = mgr.peek(grant.code);
    expect(room?.config.diceCount).toBe(DEFAULT_DICE_COUNT);
    expect(room?.config.diceVariant).toBe("compare");
    expect(room?.players[0]?.nickname).toBe("小明");
    expect(room?.players[0]?.isHost).toBe(true);
    expect(room?.gameId).toBe("dice");
    expect(room?.phase).toBe("lobby");
  });

  it("joins by the same code used as 暗号, link path, and QR payload", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code.toLowerCase(), "二号");
    expect(guest.code).toBe(host.code);
    expect(mgr.peek(host.code)?.players).toHaveLength(2);
  });

  it("reconnects with seat token without taking a new seat", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "二号");
    const again = mgr.joinRoom(host.code, "二号改名", host.seatToken);
    expect(again.seatId).toBe(host.seatId);
    expect(mgr.peek(host.code)?.players).toHaveLength(2);
    expect(mgr.peek(host.code)?.players[0]?.nickname).toBe("二号改名");
  });

  it("keeps the original seat after disconnect when the same token comes back", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "客人");
    mgr.connect(host.code, guest.seatToken, collect().send);
    mgr.disconnect(host.code, guest.seatId);
    mgr.handle(host.code, host.seatId, { type: "start" });
    const again = mgr.joinRoom(host.code, "客人", guest.seatToken);
    expect(again.seatId).toBe(guest.seatId);
    expect(mgr.peek(host.code)?.players).toHaveLength(2);
  });

  it("does not mint a second seat when a leftover token no longer matches an in-progress room", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "start" });
    expect(() => mgr.joinRoom(host.code, "黄牛", "not-a-real-token")).toThrow(AppError);
    expect(mgr.peek(host.code)?.players).toHaveLength(2);
  });

  it("rejects a third party when the table is full", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("P1");
    for (let i = 2; i <= MAX_PLAYERS; i++) {
      mgr.joinRoom(host.code, `P${i}`);
    }
    expect(() => mgr.joinRoom(host.code, "迟到")).toThrow(AppError);
  });

  it("lets the host change dice count and broadcasts it", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "客人");
    const a = collect();
    const b = collect();
    mgr.connect(host.code, host.seatToken, a.send);
    mgr.connect(host.code, guest.seatToken, b.send);
    mgr.handle(host.code, host.seatId, { type: "setDiceCount", count: 4 });
    expect(mgr.peek(host.code)?.config.diceCount).toBe(4);
    const last = b.messages.filter((m) => m.type === "snapshot").at(-1);
    expect(last && last.type === "snapshot" && last.room.config.diceCount).toBe(4);
  });

  it("rejects start with fewer than two players", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("独坐");
    expect(() => mgr.handle(host.code, host.seatId, { type: "start" })).toThrow(AppError);
  });

  it("starts mines with a hidden board and returns to lobby", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "selectGame", gameId: "mines" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const started = mgr.peek(host.code)?.game;
    expect(mgr.peek(host.code)?.phase).toBe("playing");
    expect(mgr.peek(host.code)?.gameId).toBe("mines");
    expect(started && started.kind === "mines" && started.width).toBe(5);
    expect(started && started.kind === "mines" && started.mineCount).toBe(5);
    expect(started && started.kind === "mines" && started.cells.every((c) => c.state === "hidden")).toBe(
      true,
    );
    expect(JSON.stringify(started)).not.toMatch(/"mines":/);
    expect(() => mgr.joinRoom(host.code, "黄牛")).toThrow(AppError);
    mgr.handle(host.code, host.seatId, { type: "returnToLobby" });
    expect(mgr.peek(host.code)?.phase).toBe("lobby");
    expect(mgr.peek(host.code)?.game).toBeNull();
  });

  it("lets a player hit a mine, drink or 过, and keep playing", () => {
    const mgr = new RoomManager(Date.now, ROOM_IDLE_MS, HOST_TRANSFER_MS, () => 0);
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "selectGame", gameId: "mines" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    mgr.handle(host.code, host.seatId, { type: "revealCell", index: 0 });
    expect(() => mgr.handle(host.code, host.seatId, { type: "revealCell", index: 6 })).toThrow(AppError);
    mgr.handle(host.code, guest.seatId, { type: "revealCell", index: 1 });
    const hit = mgr.peek(host.code)?.game;
    expect(hit && hit.kind === "mines" && hit.cells[1]?.state).toBe("mine");
    expect(hit && hit.kind === "mines" && hit.stage).toBe("play");
    expect(hit && hit.kind === "mines" && hit.currentSeatId).toBe(host.seatId);
    const drink = hit && hit.kind === "mines" ? hit.drinks.find((d) => d.reason === "mine") : undefined;
    expect(drink?.seatId).toBe(guest.seatId);
    mgr.handle(host.code, guest.seatId, { type: "resolveDrink", drinkId: drink!.id, passed: true });
    const after = mgr.peek(host.code)?.game;
    expect(after && after.kind === "mines" && after.drinks[0]?.status).toBe("passed");
    expect(after && after.kind === "mines" && after.stage).toBe("play");
  });

  it("uses a 6×6 board when three people sit down", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "二");
    mgr.joinRoom(host.code, "三");
    mgr.handle(host.code, host.seatId, { type: "selectGame", gameId: "mines" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const game = mgr.peek(host.code)?.game;
    expect(game && game.kind === "mines" && game.width).toBe(6);
    expect(game && game.kind === "mines" && game.mineCount).toBe(6);
  });

  it("plays a dice round using the host dice count: min drinks, max assigns, 过 skips", () => {
    const faces = [0, 1, 4, 5];
    let i = 0;
    const mgr = new RoomManager(Date.now, ROOM_IDLE_MS, HOST_TRANSFER_MS, () => faces[i++] ?? 0);
    const host = mgr.createRoom("小");
    const guest = mgr.joinRoom(host.code, "大");
    mgr.handle(host.code, host.seatId, { type: "setDiceCount", count: 2 });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const started = mgr.peek(host.code)?.game;
    expect(started && started.kind === "dice" && started.diceCount).toBe(2);
    mgr.handle(host.code, host.seatId, { type: "rollRound" });
    const rolled = mgr.peek(host.code)?.game;
    expect(rolled && rolled.kind === "dice" && rolled.stage).toBe("rolled");
    expect(rolled && rolled.kind === "dice" && rolled.minSeatIds).toEqual([host.seatId]);
    expect(rolled && rolled.kind === "dice" && rolled.maxSeatIds).toEqual([guest.seatId]);
    const minDrink =
      rolled && rolled.kind === "dice" ? rolled.drinks.find((d) => d.reason === "min") : undefined;
    expect(minDrink?.seatId).toBe(host.seatId);

    mgr.handle(host.code, guest.seatId, { type: "assignDrink", targetSeatId: host.seatId });
    mgr.handle(host.code, host.seatId, { type: "resolveDrink", drinkId: minDrink!.id, passed: true });
    const after = mgr.peek(host.code)?.game;
    const assigned =
      after && after.kind === "dice" ? after.drinks.find((d) => d.reason === "assign") : undefined;
    expect(assigned?.seatId).toBe(host.seatId);
    mgr.handle(host.code, host.seatId, { type: "resolveDrink", drinkId: assigned!.id, passed: false });
    const done = mgr.peek(host.code)?.game;
    expect(done && done.kind === "dice" && done.stage).toBe("waitingNext");
  });

  it("freezes dice count from lobby config when the round starts", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "setDiceCount", count: 5 });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const game = mgr.peek(host.code)?.game;
    expect(game && game.kind === "dice" && game.diceCount).toBe(5);
  });

  it("starts a cards game with a 52-card deck and only the current seat may draw", () => {
    const mgr = new RoomManager(Date.now, ROOM_IDLE_MS, HOST_TRANSFER_MS, () => 0);
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "selectGame", gameId: "cards" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const started = mgr.peek(host.code)?.game;
    expect(started && started.kind === "cards" && started.remaining).toBe(52);
    expect(started && started.kind === "cards" && started.turnSeatId).toBe(host.seatId);
    expect(started && started.kind === "cards" && started.stage).toBe("awaitDraw");

    expect(() => mgr.handle(host.code, guest.seatId, { type: "drawCard" })).toThrow(AppError);
    mgr.handle(host.code, host.seatId, { type: "drawCard" });
    const drawn = mgr.peek(host.code)?.game;
    expect(drawn && drawn.kind === "cards" && drawn.remaining).toBe(51);
    expect(drawn && drawn.kind === "cards" && drawn.lastCard?.rank).toBe(1);
    expect(drawn && drawn.kind === "cards" && drawn.stage).toBe("awaitAce");

    mgr.handle(host.code, host.seatId, { type: "chooseAce", mode: "self" });
    const ace = mgr.peek(host.code)?.game;
    const drink =
      ace && ace.kind === "cards" ? ace.drinks.find((d) => d.reason === "ace") : undefined;
    expect(drink?.sips).toBe(2);
    mgr.handle(host.code, host.seatId, { type: "resolveDrink", drinkId: drink!.id, passed: true });
    const next = mgr.peek(host.code)?.game;
    expect(next && next.kind === "cards" && next.turnSeatId).toBe(guest.seatId);
  });

  it("starts 大话骰 with private hands and only the current seat may bid", () => {
    const mgr = new RoomManager();
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "客人");
    const hostSock = collect();
    const guestSock = collect();
    mgr.connect(host.code, host.seatToken, hostSock.send);
    mgr.connect(host.code, guest.seatToken, guestSock.send);
    mgr.handle(host.code, host.seatId, { type: "setDiceVariant", variant: "liar" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    const hostSnap = hostSock.messages.filter((m) => m.type === "snapshot").at(-1);
    const guestSnap = guestSock.messages.filter((m) => m.type === "snapshot").at(-1);
    const hostGame = hostSnap && hostSnap.type === "snapshot" ? hostSnap.room.game : null;
    const guestGame = guestSnap && guestSnap.type === "snapshot" ? guestSnap.room.game : null;
    expect(hostGame && hostGame.kind === "liar" && hostGame.hands[0]?.faces?.length).toBe(5);
    expect(hostGame && hostGame.kind === "liar" && hostGame.hands[1]?.faces).toBeNull();
    expect(guestGame && guestGame.kind === "liar" && guestGame.hands[1]?.faces?.length).toBe(5);
    expect(guestGame && guestGame.kind === "liar" && guestGame.hands[0]?.faces).toBeNull();
    expect(() => mgr.handle(host.code, guest.seatId, { type: "liarBid", qty: 2, face: 3, zhai: false })).toThrow(
      AppError,
    );
  });

  it("roundtrips a mines board through export and hydrate", () => {
    const mgr = new RoomManager(Date.now, ROOM_IDLE_MS, HOST_TRANSFER_MS, () => 0);
    const host = mgr.createRoom("房主");
    mgr.joinRoom(host.code, "客人");
    mgr.handle(host.code, host.seatId, { type: "selectGame", gameId: "mines" });
    mgr.handle(host.code, host.seatId, { type: "start" });
    mgr.handle(host.code, host.seatId, { type: "revealCell", index: 0 });
    const rec = mgr.exportRoom(host.code);
    expect(rec?.mines).toBeTruthy();
    const guest = rec?.players.find((p) => p.nickname === "客人");
    expect(guest).toBeTruthy();
    const mgr2 = RoomManager.hydrate(rec!, Date.now, ROOM_IDLE_MS, HOST_TRANSFER_MS, () => 0);
    mgr2.handle(host.code, guest!.seatId, { type: "revealCell", index: 1 });
    const hit = mgr2.peek(host.code)?.game;
    expect(hit && hit.kind === "mines" && hit.cells[1]?.state).toBe("mine");
  });

  it("marks a seat disconnected after the poll heartbeat goes stale", () => {
    let now = 1_000;
    const mgr = new RoomManager(() => now);
    const host = mgr.createRoom("房主");
    mgr.heartbeat(host.code, host.seatId);
    expect(mgr.peek(host.code)?.players[0]?.connected).toBe(true);
    now += 8_001;
    mgr.tick();
    expect(mgr.peek(host.code)?.players[0]?.connected).toBe(false);
  });

  it("transfers host after the host has been gone long enough", () => {
    let now = 1_000;
    const mgr = new RoomManager(() => now);
    const host = mgr.createRoom("房主");
    const guest = mgr.joinRoom(host.code, "接盘");
    mgr.connect(host.code, host.seatToken, collect().send);
    mgr.connect(host.code, guest.seatToken, collect().send);
    mgr.disconnect(host.code, host.seatId);
    now += HOST_TRANSFER_MS + 1;
    mgr.tick();
    const room = mgr.peek(host.code);
    expect(room?.players.find((p) => p.nickname === "接盘")?.isHost).toBe(true);
  });
});
