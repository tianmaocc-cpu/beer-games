import { useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function HostEndGame({ onEnd }: { onEnd: () => void }) {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);

  return (
    <button
      type="button"
      className={`mt-4 min-h-12 w-full text-sm ${armed ? "rounded-2xl border border-tavern-amber text-tavern-amber" : "text-tavern-foam/60"}`}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        onEnd();
      }}
    >
      {armed ? t("end.confirm") : t("end.idle")}
    </button>
  );
}
