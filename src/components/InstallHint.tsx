import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function InstallHint() {
  const { t } = useI18n();
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setStandalone(isStandalone());
    setIos(isIos());
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (standalone) {
    return <p className="text-center text-xs text-tavern-foam/60">{t("install.standalone")}</p>;
  }

  if (event) {
    return (
      <button
        type="button"
        className="min-h-12 w-full rounded-2xl border border-tavern-gold/40 text-sm text-tavern-gold"
        onClick={async () => {
          await event.prompt();
          setEvent(null);
        }}
      >
        {t("install.add")}
      </button>
    );
  }

  if (ios) {
    return <p className="text-center text-xs leading-5 text-tavern-foam/65">{t("install.ios")}</p>;
  }

  return <p className="text-center text-xs leading-5 text-tavern-foam/65">{t("install.other")}</p>;
}
