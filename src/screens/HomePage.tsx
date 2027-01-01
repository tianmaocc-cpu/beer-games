import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatRoomCode, isValidRoomCode, normalizeRoomCode } from "@shared/code";
import { normalizeNickname } from "@shared/nickname";
import ErrorBanner from "../components/ErrorBanner.tsx";
import InstallHint from "../components/InstallHint.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { formatError, nicknameMessage } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { createRoom, joinOrResume } from "../lib/api.ts";
import { loadLastRoomCode, loadNickname, loadSeat, saveSeat } from "../lib/seat.ts";

export default function HomePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState(loadNickname);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const lastCode = normalizeRoomCode(loadLastRoomCode());
  const lastSeat = isValidRoomCode(lastCode) ? loadSeat(lastCode) : null;

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameMessage(name, t);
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
      setError(err ?? t("home.createFailed"));
    } finally {
      setBusy(null);
    }
  }

  async function onJoin(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameMessage(name, t);
    if (nickErr) {
      setError(nickErr);
      return;
    }
    const normalized = normalizeRoomCode(code);
    if (!isValidRoomCode(normalized)) {
      setError(t("home.invalidCode"));
      return;
    }
    setBusy("join");
    setError(null);
    try {
      const grant = await joinOrResume(normalized, name);
      navigate(`/r/${grant.code}`);
    } catch (err) {
      setError(err ?? t("home.joinFailed"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Shell>
      <header className="pb-6 pt-2">
        <p className="text-sm tracking-[0.3em] text-tavern-gold">{t("brand.kicker")}</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight">{t("brand.name")}</h1>
        <p className="mt-3 text-base leading-7 text-tavern-foam/80">{t("home.tagline")}</p>
      </header>

      <form className="space-y-3" onSubmit={onCreate}>
        <label className="block text-sm text-tavern-foam/85">
          {t("home.nickname")}
          <input
            className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/25 bg-tavern-wood px-4 text-base text-tavern-foam outline-none focus:border-tavern-gold"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            autoComplete="nickname"
            placeholder={t("home.nicknamePlaceholder")}
          />
        </label>
        <PrimaryButton type="submit" disabled={busy !== null}>
          {busy === "create" ? t("home.creating") : t("home.create")}
        </PrimaryButton>
      </form>

      {lastSeat ? (
        <button
          type="button"
          className="mt-3 min-h-12 w-full rounded-2xl border border-tavern-gold/50 px-4 text-sm text-tavern-gold"
          onClick={() => navigate(`/r/${lastCode}`)}
        >
          {t("home.resume", { code: formatRoomCode(lastCode) })}
          {lastSeat.nickname ? ` · ${lastSeat.nickname}` : ""}
        </button>
      ) : null}

      <div className="my-6 flex items-center gap-3 text-xs text-tavern-foam/60">
        <span className="h-px flex-1 bg-tavern-foam/20" />
        {t("home.hasCode")}
        <span className="h-px flex-1 bg-tavern-foam/20" />
      </div>

      <form className="space-y-3" onSubmit={onJoin}>
        <label className="block text-sm text-tavern-foam/85">
          {t("home.roomCode")}
          <input
            className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/25 bg-tavern-wood px-4 font-mono text-lg uppercase tracking-[0.35em] text-tavern-foam outline-none focus:border-tavern-gold"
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
          className="min-h-12 w-full rounded-2xl border border-tavern-gold/70 px-4 text-base font-semibold text-tavern-gold disabled:opacity-40"
        >
          {busy === "join" ? t("home.joining") : t("home.join")}
        </button>
      </form>

      <ErrorBanner error={error ? formatError(error, t) : null} />

      <div className="mt-auto pt-8">
        <SafetyNote />
        <div className="mt-3">
          <InstallHint />
        </div>
        <p className="mt-3 text-center text-xs text-tavern-foam/55">{t("home.footer")}</p>
      </div>
    </Shell>
  );
}
