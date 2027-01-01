import { useState } from "react";
import { SAFETY_COPY } from "@shared/constants";

export default function SafetyNote({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={compact ? "text-center" : "rounded-2xl border border-tavern-foam/15 bg-tavern-wood/80 px-4 py-3"}>
      <p className={`text-sm leading-6 text-tavern-foam/${compact ? "60" : "80"} ${compact ? "text-xs leading-5" : ""}`}>
        {compact ? SAFETY_COPY.short : SAFETY_COPY.body}
      </p>
      <button
        type="button"
        className="mt-2 min-h-12 px-3 text-sm text-tavern-gold"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? "收起安全说明" : "安全饮酒"}
      </button>
      {open ? (
        <ul className="mt-2 space-y-2 text-left text-sm leading-6 text-tavern-foam/75">
          {SAFETY_COPY.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
