import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isValidRoomCode, normalizeRoomCode } from "@shared/code";
import { nicknameError, normalizeNickname } from "@shared/nickname";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { joinOrResume } from "../lib/api.ts";
import { loadNickname, loadSeat } from "../lib/seat.ts";
import RoomSession from "./RoomSession.tsx";

export default function RoomGate() {
  const params = useParams();
  const code = normalizeRoomCode(params.code);
  const saved = code ? loadSeat(code) : null;
  const [joinedToken, setJoinedToken] = useState(saved?.seatToken ?? null);
  const [nickname, setNickname] = useState(saved?.nickname || loadNickname());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = loadSeat(code);
    setJoinedToken(next?.seatToken ?? null);
    if (next?.nickname) setNickname(next.nickname);
  }, [code]);

  if (!isValidRoomCode(code)) {
    return (
      <Shell>
        <h1 className="pt-16 text-2xl font-bold">暗号不对</h1>
        <p className="mt-3 text-tavern-foam/70">链接里的房间暗号缺了几位。回首页再进一次。</p>
        <Link to="/" className="mt-6 block text-center text-tavern-gold">
          回首页
        </Link>
      </Shell>
    );
  }

  async function onJoin(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameError(name);
    if (nickErr) {
      setError(nickErr);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const grant = await joinOrResume(code, name);
      setJoinedToken(grant.seatToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加入失败");
    } finally {
      setBusy(false);
    }
  }

  if (!joinedToken) {
    return (
      <Shell>
        <p className="pt-8 text-sm text-tavern-gold">加入房间</p>
        <h1 className="mt-2 font-mono text-4xl tracking-[0.25em]">{code.slice(0, 2)} {code.slice(2)}</h1>
        <p className="mt-3 text-sm text-tavern-foam/70">这桌在等你。取个昵称就能坐下。</p>
        <form className="mt-8 space-y-3" onSubmit={onJoin}>
          <label className="block text-sm">
            你的昵称
            <input
              className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/20 bg-tavern-wood px-4 outline-none focus:border-tavern-gold"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={12}
              placeholder="桌上怎么喊你"
            />
          </label>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "加入中…" : "坐下"}
          </PrimaryButton>
        </form>
        {error ? <p className="mt-4 text-sm text-tavern-amber">{error}</p> : null}
        <div className="mt-auto pt-8">
          <SafetyNote compact />
        </div>
      </Shell>
    );
  }

  return (
    <RoomSession
      key={code}
      code={code}
      seatToken={joinedToken}
      onExpired={() => {
        setJoinedToken(null);
        setError("座位失效了，重新取个昵称坐下吧。");
      }}
    />
  );
}
