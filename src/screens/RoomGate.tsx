import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isValidRoomCode, normalizeRoomCode } from "@shared/code";
import { normalizeNickname } from "@shared/nickname";
import ErrorBanner from "../components/ErrorBanner.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { nicknameMessage } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { joinOrResume } from "../lib/api.ts";
import { loadNickname, loadSeat } from "../lib/seat.ts";
import RoomSession from "./RoomSession.tsx";

export default function RoomGate() {
  const { t } = useI18n();
  const params = useParams();
  const code = normalizeRoomCode(params.code);
  const saved = code ? loadSeat(code) : null;
  const [joinedToken, setJoinedToken] = useState(saved?.seatToken ?? null);
  const [nickname, setNickname] = useState(saved?.nickname || loadNickname());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const next = loadSeat(code);
    setJoinedToken(next?.seatToken ?? null);
    if (next?.nickname) setNickname(next.nickname);
  }, [code]);

  if (!isValidRoomCode(code)) {
    return (
      <Shell>
        <h1 className="pt-8 text-2xl font-bold">{t("gate.invalidTitle")}</h1>
        <p className="mt-3 leading-7 text-tavern-foam/80">{t("gate.invalidBody")}</p>
        <Link
          to="/"
          className="mt-6 flex min-h-12 items-center justify-center rounded-2xl bg-tavern-gold font-semibold text-tavern-ink"
        >
          {t("gate.backHome")}
        </Link>
      </Shell>
    );
  }

  async function onJoin(e: FormEvent) {
    e.preventDefault();
    const name = normalizeNickname(nickname);
    const nickErr = nicknameMessage(name, t);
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
      setError(err ?? t("home.joinFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (!joinedToken) {
    return (
      <Shell>
        <p className="pt-4 text-sm text-tavern-gold">{t("gate.joinTitle")}</p>
        <h1 className="mt-2 font-mono text-4xl tracking-[0.25em]">
          {code.slice(0, 2)} {code.slice(2)}
        </h1>
        <p className="mt-3 text-sm leading-6 text-tavern-foam/80">{t("gate.waiting")}</p>
        <form className="mt-8 space-y-3" onSubmit={onJoin}>
          <label className="block text-sm">
            {t("home.nickname")}
            <input
              className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/25 bg-tavern-wood px-4 outline-none focus:border-tavern-gold"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={12}
              placeholder={t("home.nicknamePlaceholder")}
            />
          </label>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? t("gate.joining") : t("gate.sit")}
          </PrimaryButton>
        </form>
        <ErrorBanner error={error} />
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
        setError(t("gate.seatExpired"));
      }}
    />
  );
}
