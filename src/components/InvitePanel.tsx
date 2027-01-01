import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { formatRoomCode } from "@shared/code";
import { inviteShareText, phoneticForCode } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { roomUrl } from "../lib/api.ts";

export default function InvitePanel({ code }: { code: string }) {
  const { m, t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [qrOpen, setQrOpen] = useState(true);
  const url = roomUrl(code);
  const text = inviteShareText(code, url, m, t);

  useEffect(() => {
    if (!canvasRef.current) return;
    void QRCode.toCanvas(canvasRef.current, url, {
      width: 196,
      margin: 1,
      color: { dark: "#1a0f0a", light: "#f4e8d0" },
    });
  }, [url]);

  async function copy(value: string, kind: "link" | "code") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      window.prompt(t("invite.prompt"), value);
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: t("invite.shareTitle"), text, url });
        return;
      } catch {
        /* user cancelled or unsupported */
      }
    }
    await copy(text, "link");
  }

  return (
    <section className="rounded-3xl border border-tavern-gold/30 bg-tavern-wood p-4">
      <p className="text-center text-xs tracking-widest text-tavern-gold">{t("invite.kicker")}</p>
      <p className="mt-1 text-center font-mono text-4xl font-bold tracking-[0.25em] text-tavern-foam">
        {formatRoomCode(code)}
      </p>
      <p className="mt-1 text-center text-sm text-tavern-foam/75">{phoneticForCode(code, m)}</p>
      <p className="mt-3 text-center text-xs leading-5 text-tavern-foam/70">{t("invite.hint")}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm"
          onClick={() => copy(url, "link")}
        >
          {copied === "link" ? t("invite.copied") : t("invite.copyLink")}
        </button>
        <button type="button" className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm" onClick={share}>
          {t("invite.share")}
        </button>
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm"
          onClick={() => setQrOpen((v) => !v)}
        >
          {qrOpen ? t("invite.hideQr") : t("invite.qr")}
        </button>
      </div>

      <button
        type="button"
        className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/20 text-sm"
        onClick={() => copy(code, "code")}
      >
        {copied === "code" ? t("invite.codeCopied") : t("invite.copyCode", { code: formatRoomCode(code) })}
      </button>

      {qrOpen ? (
        <div className="mt-4 flex flex-col items-center">
          <canvas ref={canvasRef} className="rounded-2xl bg-tavern-foam p-2" width={196} height={196} />
          <p className="mt-2 text-xs text-tavern-foam/70">{t("invite.scan")}</p>
        </div>
      ) : null}
    </section>
  );
}
