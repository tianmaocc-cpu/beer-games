import type { ClientMessage, ServerMessage } from "@shared/types";
import { wsUrl } from "./api.ts";

export function connectRoomSocket(
  code: string,
  seatToken: string,
  onMessage: (msg: ServerMessage) => void,
  onStatus?: (status: "open" | "closed") => void,
): { send: (msg: ClientMessage) => void; close: () => void } {
  let closed = false;
  let ws: WebSocket | null = null;
  let pingTimer: number | undefined;
  let retryTimer: number | undefined;
  let delay = 600;

  const open = () => {
    if (closed) return;
    ws = new WebSocket(wsUrl(code, seatToken));
    ws.onmessage = (evt) => {
      try {
        onMessage(JSON.parse(String(evt.data)) as ServerMessage);
      } catch {
        /* ignore malformed */
      }
    };
    ws.onopen = () => {
      delay = 600;
      onStatus?.("open");
      if (pingTimer) window.clearInterval(pingTimer);
      pingTimer = window.setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" } satisfies ClientMessage));
        }
      }, 12000);
    };
    ws.onclose = () => {
      onStatus?.("closed");
      if (closed) return;
      retryTimer = window.setTimeout(open, delay);
      delay = Math.min(delay * 1.6, 8000);
    };
  };

  open();

  return {
    send(msg) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close() {
      closed = true;
      if (pingTimer) window.clearInterval(pingTimer);
      if (retryTimer) window.clearTimeout(retryTimer);
      ws?.close();
    },
  };
}
