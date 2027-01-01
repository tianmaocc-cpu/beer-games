import { MAX_ACTIVE_ROOMS, ROOM_IDLE_MS } from "../shared/constants.ts";
import { normalizeRoomCode } from "../shared/code.ts";
import type { ClientMessage } from "../shared/types.ts";
import { sql } from "./db.ts";
import { AppError, Errors } from "./errors.ts";
import { RoomManager, type RoomRecord, type SeatGrant } from "./room-manager.ts";

type RoomRow = { data: unknown; version: number };

function asRecord(data: unknown): RoomRecord {
  if (typeof data === "string") return JSON.parse(data) as RoomRecord;
  return data as RoomRecord;
}

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code: unknown }).code) : "";
  const message = "message" in err ? String((err as { message: unknown }).message) : "";
  return code === "23505" || /duplicate|unique/i.test(message);
}

async function sweepIdle(): Promise<void> {
  const cutoff = new Date(Date.now() - ROOM_IDLE_MS).toISOString();
  await sql("delete from rooms where last_active_at < $1", [cutoff]);
}

async function countRooms(): Promise<number> {
  const rows = await sql<{ n: number | string }>("select count(*)::int as n from rooms");
  return Number(rows[0]?.n ?? 0);
}

async function load(code: string): Promise<RoomRow | null> {
  const rows = await sql<RoomRow>("select data, version from rooms where code = $1", [code]);
  return rows[0] ?? null;
}

async function insert(record: RoomRecord): Promise<boolean> {
  try {
    await sql(
      "insert into rooms (code, data, version, last_active_at) values ($1, $2::jsonb, 1, $3)",
      [record.code, JSON.stringify(record), new Date(record.lastActiveAt).toISOString()],
    );
    return true;
  } catch (err) {
    if (isUniqueViolation(err)) return false;
    throw err;
  }
}

async function save(code: string, version: number, record: RoomRecord): Promise<boolean> {
  const rows = await sql<{ version: number }>(
    "update rooms set data = $1::jsonb, version = version + 1, last_active_at = $2 where code = $3 and version = $4 returning version",
    [JSON.stringify(record), new Date(record.lastActiveAt).toISOString(), code, version],
  );
  return rows.length > 0;
}

async function withRoom<T>(codeRaw: string, fn: (mgr: RoomManager) => T): Promise<T> {
  const code = normalizeRoomCode(codeRaw);
  await sweepIdle();
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await load(code);
    if (!row) throw Errors.roomNotFound();
    const mgr = RoomManager.hydrate(asRecord(row.data));
    mgr.tick();
    if (!mgr.exportRoom(code)) {
      await sql("delete from rooms where code = $1", [code]);
      throw Errors.roomNotFound();
    }
    try {
      const result = fn(mgr);
      const next = mgr.exportRoom(code);
      if (!next) {
        await sql("delete from rooms where code = $1", [code]);
        return result;
      }
      if (await save(code, row.version, next)) return result;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw err;
    }
  }
  throw Errors.busy();
}

export async function createRoom(nickname: string): Promise<SeatGrant> {
  await sweepIdle();
  if ((await countRooms()) >= MAX_ACTIVE_ROOMS) throw Errors.tooManyRooms();
  const mgr = new RoomManager();
  for (let i = 0; i < 12; i++) {
    const grant = mgr.createRoom(nickname);
    const record = mgr.exportRoom(grant.code);
    if (record && (await insert(record))) return grant;
    mgr.dropRoom(grant.code);
  }
  throw Errors.tooManyRooms();
}

export async function joinRoom(
  code: string,
  nickname: string,
  seatToken?: string,
): Promise<SeatGrant> {
  return withRoom(code, (mgr) => mgr.joinRoom(code, nickname, seatToken));
}

export async function syncSeat(code: string, seatToken: string) {
  return withRoom(code, (mgr) => {
    const first = mgr.snapshotFor(code, seatToken);
    mgr.heartbeat(code, first.seatId);
    return mgr.snapshotFor(code, seatToken);
  });
}

export async function applyAction(code: string, seatToken: string, message: ClientMessage) {
  return withRoom(code, (mgr) => {
    const seated = mgr.snapshotFor(code, seatToken);
    mgr.handle(code, seated.seatId, message);
    return mgr.snapshotFor(code, seatToken);
  });
}
