import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { formatRoomCode, inviteText, phoneticForCode } from "@shared/code";
import { roomUrl } from "../lib/api.ts";

export default function InvitePanel({ code }: { code: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [qrOpen, setQrOpen] = useState(true);
  const url = roomUrl(code);
  const text = inviteText(code, url);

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
      window.prompt("复制这个：", value);
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "酒局小游戏", text, url });
        return;
      } catch {
        /* user cancelled or unsupported */
      }
    }
    await copy(text, "link");
  }

  return (
    <section className="rounded-3xl border border-tavern-gold/30 bg-tavern-wood p-4">
      <p className="text-center text-xs tracking-widest text-tavern-gold">房间暗号</p>
      <p className="mt-1 text-center font-mono text-4xl font-bold tracking-[0.25em] text-tavern-foam">
        {formatRoomCode(code)}
      </p>
      <p className="mt-1 text-center text-sm text-tavern-foam/70">{phoneticForCode(code)}</p>
      <p className="mt-3 text-center text-xs leading-5 text-tavern-foam/55">
        链接、二维码、口头暗号都进同一桌。把这 4 位喊出去就行。
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm"
          onClick={() => copy(url, "link")}
        >
          {copied === "link" ? "已复制" : "复制链接"}
        </button>
        <button type="button" className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm" onClick={share}>
          分享
        </button>
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-tavern-foam/10 px-2 text-sm"
          onClick={() => setQrOpen((v) => !v)}
        >
          {qrOpen ? "收起码" : "二维码"}
        </button>
      </div>

      <button
        type="button"
        className="mt-2 min-h-12 w-full rounded-2xl border border-tavern-foam/15 text-sm"
        onClick={() => copy(code, "code")}
      >
        {copied === "code" ? "暗号已复制" : `复制暗号 ${formatRoomCode(code)}`}
      </button>

      {qrOpen ? (
        <div className="mt-4 flex flex-col items-center">
          <canvas ref={canvasRef} className="rounded-2xl bg-tavern-foam p-2" width={196} height={196} />
          <p className="mt-2 text-xs text-tavern-foam/55">扫码直接进这桌</p>
        </div>
      ) : null}
    </section>
  );
}
