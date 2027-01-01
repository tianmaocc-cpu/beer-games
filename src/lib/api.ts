import type { ErrorResponse, SeatResponse } from "@shared/types";
import { clearSeat, loadSeat, saveSeat } from "./seat.ts";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T | ErrorResponse;
  if (data && typeof data === "object" && "ok" in data && data.ok === false) {
    throw new ApiError(data.error, data.message);
  }
  return data as T;
}

export async function createRoom(nickname: string): Promise<SeatResponse> {
  const res = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname }),
  });
  return readJson<SeatResponse>(res);
}

export async function joinRoom(
  code: string,
  nickname: string,
  seatToken?: string,
): Promise<SeatResponse> {
  const res = await fetch("/api/rooms/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, nickname, seatToken }),
  });
  return readJson<SeatResponse>(res);
}

/** 有本地座位令牌就认回原座；没有才当新人。 */
export async function joinOrResume(code: string, nickname: string): Promise<SeatResponse> {
  const saved = loadSeat(code);
  try {
    const grant = await joinRoom(code, nickname, saved?.seatToken);
    saveSeat(grant.code, { seatToken: grant.seatToken, nickname });
    return grant;
  } catch (err) {
    if (
      saved &&
      err instanceof ApiError &&
      (err.code === "INVALID_TOKEN" || err.code === "ROOM_NOT_FOUND")
    ) {
      clearSeat(code);
    }
    throw err;
  }
}

export function roomUrl(code: string, origin = window.location.origin): string {
  return `${origin}/r/${code}`;
}

export function wsUrl(code: string, seatToken: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const params = new URLSearchParams({ code, seatToken });
  return `${proto}//${window.location.host}/ws?${params.toString()}`;
}
