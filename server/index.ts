import { serve, upgradeWebSocket } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import type { Context } from "hono";
import type { WSContext } from "hono/ws";
import { existsSync } from "node:fs";
import { WebSocketServer } from "ws";
import type { ClientMessage } from "../shared/types.ts";
import { AppError } from "./errors.ts";
import { RoomManager } from "./room-manager.ts";

const PORT = Number(process.env.PORT ?? 8787);
const isProd = process.env.NODE_ENV === "production";
const HOST = process.env.HOST ?? (isProd ? "0.0.0.0" : "127.0.0.1");
const manager = new RoomManager();

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true }));

app.post("/api/rooms", async (c) => {
  try {
    const body = (await c.req.json()) as { nickname?: string };
    const grant = manager.createRoom(body.nickname ?? "");
    return c.json({ ok: true, ...grant });
  } catch (err) {
    return respondError(c, err);
  }
});

app.post("/api/rooms/join", async (c) => {
  try {
    const body = (await c.req.json()) as {
      code?: string;
      nickname?: string;
      seatToken?: string;
    };
    const grant = manager.joinRoom(body.code ?? "", body.nickname ?? "", body.seatToken);
    return c.json({ ok: true, ...grant });
  } catch (err) {
    return respondError(c, err);
  }
});

app.get("/api/rooms/:code", (c) => {
  const room = manager.peek(c.req.param("code"));
  if (!room) {
    return c.json({ ok: false, error: "ROOM_NOT_FOUND", message: "找不到这个房间，暗号对了吗？" }, 404);
  }
  return c.json({ ok: true, room });
});

type SocketState = { code: string; seatId: string };

app.get(
  "/ws",
  upgradeWebSocket((c) => {
    const code = c.req.query("code") ?? "";
    const seatToken = c.req.query("seatToken") ?? "";
    const state: Partial<SocketState> = {};

    return {
      onOpen(_evt, ws) {
        try {
          const connected = manager.connect(code, seatToken, (msg) => {
            ws.send(JSON.stringify(msg));
          });
          state.code = code;
          state.seatId = connected.seatId;
        } catch (err) {
          sendError(ws, err);
          ws.close();
        }
      },
      onMessage(evt, ws) {
        if (!state.code || !state.seatId) return;
        try {
          const message = JSON.parse(String(evt.data)) as ClientMessage;
          manager.handle(state.code, state.seatId, message);
        } catch (err) {
          sendError(ws, err);
        }
      },
      onClose() {
        if (state.code && state.seatId) manager.disconnect(state.code, state.seatId);
      },
      onError() {
        if (state.code && state.seatId) manager.disconnect(state.code, state.seatId);
      },
    };
  }),
);

if (isProd && existsSync("dist/index.html")) {
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

function respondError(c: Context, err: unknown) {
  if (err instanceof AppError) {
    const status = err.code === "ROOM_NOT_FOUND" ? 404 : 400;
    return c.json({ ok: false, error: err.code, message: err.message }, status);
  }
  console.error(err);
  return c.json({ ok: false, error: "INTERNAL", message: "服务器开小差了，再试一次。" }, 500);
}

function sendError(ws: WSContext, err: unknown) {
  const code = err instanceof AppError ? err.code : "INTERNAL";
  const message = err instanceof AppError ? err.message : "服务器开小差了，再试一次。";
  try {
    ws.send(JSON.stringify({ type: "error", code, message }));
  } catch {
    /* ignore */
  }
}

const wss = new WebSocketServer({ noServer: true });

serve(
  {
    fetch: app.fetch,
    port: PORT,
    hostname: HOST,
    websocket: { server: wss },
  },
  (info) => {
    console.log(`beer-games server on http://${HOST}:${info.port}`);
  },
);

setInterval(() => manager.tick(), 1000);

export { app, manager };
