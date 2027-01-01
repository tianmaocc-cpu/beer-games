import { useEffect, useState } from "react";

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
    return <p className="text-center text-xs text-tavern-foam/45">已加到主屏幕，开桌更快。</p>;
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
        加到主屏幕
      </button>
    );
  }

  if (ios) {
    return (
      <p className="text-center text-xs leading-5 text-tavern-foam/50">
        iPhone：点底部分享，再选「添加到主屏幕」。
      </p>
    );
  }

  return (
    <p className="text-center text-xs leading-5 text-tavern-foam/50">浏览器菜单里可以「添加到主屏幕」，酒局不用装 App。</p>
  );
}
