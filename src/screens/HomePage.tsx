import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatRoomCode, isValidRoomCode, normalizeRoomCode } from "@shared/code";
import { nicknameError, normalizeNickname } from "@shared/nickname";
import PrimaryButton from "../components/PrimaryButton.tsx";
import InstallHint from "../components/InstallHint.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { createRoom, joinOrResume } from "../lib/api.ts";
import { loadLastRoomCode, loadNickname, loadSeat, saveSeat } from "../lib/seat.ts";

export default function HomePage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState(loadNickname);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastCode = normalizeRoomCode(loadLastRoomCode());
  const lastSeat = isValidRoomCode(lastCode) ? loadSeat(lastCode) : null;

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameError(name);
    if (nickErr) {
      setError(nickErr);
      return;
    }
    setBusy("create");
    setError(null);
    try {
      const grant = await createRoom(name);
      saveSeat(grant.code, { seatToken: grant.seatToken, nickname: name });
      navigate(`/r/${grant.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败");
    } finally {
      setBusy(null);
    }
  }

  async function onJoin(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameError(name);
    if (nickErr) {
      setError(nickErr);
      return;
    }
    const normalized = normalizeRoomCode(code);
    if (!isValidRoomCode(normalized)) {
      setError("暗号是 4 位，字母数字都可以，空格和横线会自动去掉。");
      return;
    }
    setBusy("join");
    setError(null);
    try {
      const grant = await joinOrResume(normalized, name);
      navigate(`/r/${grant.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加入失败");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Shell>
      <header className="pb-6 pt-8">
        <p className="text-sm tracking-[0.3em] text-tavern-gold">BEER GAMES</p>
        <h1 className="mt-2 text-4xl font-bold">酒局小游戏</h1>
        <p className="mt-3 text-base leading-7 text-tavern-foam/75">
          一桌一暗号，每人一部手机。先把房间开起来，再喊人扫码或报暗号进来。
        </p>
      </header>

      <form className="space-y-3" onSubmit={onCreate}>
        <label className="block text-sm text-tavern-foam/80">
          你的昵称
          <input
            className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/20 bg-tavern-wood px-4 text-base text-tavern-foam outline-none focus:border-tavern-gold"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            autoComplete="nickname"
            placeholder="桌上怎么喊你"
          />
        </label>
        <PrimaryButton type="submit" disabled={busy !== null}>
          {busy === "create" ? "开房中…" : "创建房间"}
        </PrimaryButton>
      </form>

      {lastSeat ? (
        <button
          type="button"
          className="mt-3 min-h-12 w-full rounded-2xl border border-tavern-gold/40 px-4 text-sm text-tavern-gold"
          onClick={() => navigate(`/r/${lastCode}`)}
        >
          回到桌上 {formatRoomCode(lastCode)}
          {lastSeat.nickname ? ` · ${lastSeat.nickname}` : ""}
        </button>
      ) : null}

      <div className="my-6 flex items-center gap-3 text-xs text-tavern-foam/45">
        <span className="h-px flex-1 bg-tavern-foam/15" />
        已有暗号？
        <span className="h-px flex-1 bg-tavern-foam/15" />
      </div>

      <form className="space-y-3" onSubmit={onJoin}>
        <label className="block text-sm text-tavern-foam/80">
          房间暗号
          <input
            className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/20 bg-tavern-wood px-4 font-mono text-lg uppercase tracking-[0.35em] text-tavern-foam outline-none focus:border-tavern-gold"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="K7M3"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <button
          type="submit"
          disabled={busy !== null}
          className="min-h-12 w-full rounded-2xl border border-tavern-gold/60 px-4 text-base font-semibold text-tavern-gold disabled:opacity-40"
        >
          {busy === "join" ? "加入中…" : "加入房间"}
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-tavern-amber">{error}</p> : null}

      <div className="mt-auto pt-8">
        <SafetyNote />
        <div className="mt-3">
          <InstallHint />
        </div>
        <p className="mt-3 text-center text-xs text-tavern-foam/40">骰子、抽牌、挖雷都能玩。打完回大厅再开一局。</p>
      </div>
    </Shell>
  );
}
