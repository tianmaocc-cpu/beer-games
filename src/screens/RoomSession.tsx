import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import type { ClientMessage, RoomPublic } from "@shared/types";
import OfflineBanner from "../components/OfflineBanner.tsx";
import Shell from "../components/Shell.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { connectRoomSocket } from "../lib/room-socket.ts";
import { clearSeat } from "../lib/seat.ts";

export interface RoomError {
  code: string;
  message: string;
}

interface RoomContextValue {
  room: RoomPublic;
  seatId: string | null;
  isHost: boolean;
  send: (msg: ClientMessage) => void;
  error: RoomError | null;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function useRoom(): RoomContextValue {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom outside session");
  return ctx;
}

export default function RoomSession({
  code,
  seatToken,
  onExpired,
}: {
  code: string;
  seatToken: string;
  onExpired: () => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [room, setRoom] = useState<RoomPublic | null>(null);
  const [seatId, setSeatId] = useState<string | null>(null);
  const [error, setError] = useState<RoomError | null>(null);
  const [reconnecting, setReconnecting] = useState(false);
  const sendRef = useRef<(msg: ClientMessage) => void>(() => undefined);
  const expiredRef = useRef(onExpired);
  expiredRef.current = onExpired;

  useEffect(() => {
    const socket = connectRoomSocket(
      code,
      seatToken,
      (msg) => {
        if (msg.type === "welcome") setSeatId(msg.seatId);
        if (msg.type === "snapshot") setRoom(msg.room);
        if (msg.type === "error") {
          setError({ code: msg.code, message: msg.message });
          if (msg.code === "INVALID_TOKEN" || msg.code === "ROOM_NOT_FOUND") {
            clearSeat(code);
            expiredRef.current();
          }
        }
      },
      (status) => setReconnecting(status === "closed"),
    );
    sendRef.current = socket.send;
    return () => socket.close();
  }, [code, seatToken]);

  useEffect(() => {
    if (!room) return;
    const path = location.pathname;
    const play = `/r/${room.code}/play`;
    const result = `/r/${room.code}/result`;
    const lobby = `/r/${room.code}`;
    if (room.phase === "playing" && path !== play) navigate(play, { replace: true });
    if (room.phase === "result" && path !== result) navigate(result, { replace: true });
    if (room.phase === "lobby" && path !== lobby) navigate(lobby, { replace: true });
  }, [room, location.pathname, navigate]);

  const value = useMemo<RoomContextValue | null>(() => {
    if (!room) return null;
    const self = room.players.find((p) => p.seatId === seatId);
    return {
      room,
      seatId,
      isHost: Boolean(self?.isHost),
      send: (msg) => sendRef.current(msg),
      error,
    };
  }, [room, seatId, error]);

  if (!value) {
    return (
      <Shell>
        <p className="py-24 text-center text-tavern-foam/80">
          {reconnecting ? t("session.reconnecting") : t("session.connecting")}
        </p>
      </Shell>
    );
  }

  const showOffline = reconnecting || value.room.players.some((p) => !p.connected);

  return (
    <RoomContext.Provider value={value}>
      {showOffline ? (
        <div className="mx-auto w-full max-w-md px-4 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <OfflineBanner players={value.room.players} reconnecting={reconnecting} />
        </div>
      ) : null}
      <Outlet />
    </RoomContext.Provider>
  );
}
