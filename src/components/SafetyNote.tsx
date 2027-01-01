import { useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function SafetyNote({ compact = false }: { compact?: boolean }) {
  const { m, t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div className={compact ? "text-center" : "rounded-2xl border border-tavern-foam/20 bg-tavern-wood/80 px-4 py-3"}>
      <p className={`leading-6 text-tavern-foam/80 ${compact ? "text-xs leading-5" : "text-sm"}`}>
        {compact ? m.safety.short : m.safety.body}
      </p>
      <button
        type="button"
        className="mt-2 min-h-12 px-3 text-sm text-tavern-gold"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? t("safety.close") : t("safety.open")}
      </button>
      {open ? (
        <ul className="mt-2 space-y-2 text-left text-sm leading-6 text-tavern-foam/80">
          {m.safety.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
