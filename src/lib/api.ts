import type { ErrorResponse, SeatResponse } from "@shared/types";

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T | ErrorResponse;
  if (data && typeof data === "object" && "ok" in data && data.ok === false) {
    throw new Error(data.message);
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

export function roomUrl(code: string, origin = window.location.origin): string {
  return `${origin}/r/${code}`;
}

export function wsUrl(code: string, seatToken: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const params = new URLSearchParams({ code, seatToken });
  return `${proto}//${window.location.host}/ws?${params.toString()}`;
}
