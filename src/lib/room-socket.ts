import { ROOM_POLL_MS } from "@shared/constants";
import type { ClientMessage, RoomPublic, ServerMessage } from "@shared/types";

type LiveOk = {
  ok: true;
  seatId: string;
  isHost: boolean;
  room: RoomPublic;
};

type LiveErr = { ok: false; error: string; message: string };

async function postLive(path: string, body: unknown): Promise<LiveOk | LiveErr> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await res.json()) as LiveOk | LiveErr;
}

export function connectRoomSocket(
  code: string,
  seatToken: string,
  onMessage: (msg: ServerMessage) => void,
  onStatus?: (status: "open" | "closed") => void,
): { send: (msg: ClientMessage) => void; close: () => void } {
  let closed = false;
  let timer: number | undefined;
  let delay = ROOM_POLL_MS;
  const syncPath = `/api/rooms/${encodeURIComponent(code)}/sync`;
  const actionPath = `/api/rooms/${encodeURIComponent(code)}/action`;

  const apply = (data: LiveOk | LiveErr) => {
    if (!data || typeof data !== "object") return;
    if ("ok" in data && data.ok === false) {
      onMessage({ type: "error", code: data.error, message: data.message });
      return;
    }
    onStatus?.("open");
    onMessage({ type: "welcome", seatId: data.seatId, isHost: data.isHost });
    onMessage({ type: "snapshot", room: data.room });
  };

  const poll = async () => {
    if (closed) return;
    try {
      const data = await postLive(syncPath, { seatToken });
      delay = ROOM_POLL_MS;
      apply(data);
    } catch {
      onStatus?.("closed");
      delay = Math.min(delay * 1.6, 8000);
    }
    if (!closed) timer = window.setTimeout(() => void poll(), delay);
  };

  void poll();

  return {
    send(msg) {
      if (closed || msg.type === "ping") return;
      void postLive(actionPath, { seatToken, message: msg })
        .then(apply)
        .catch(() => onStatus?.("closed"));
    },
    close() {
      closed = true;
      if (timer) window.clearTimeout(timer);
    },
  };
}
