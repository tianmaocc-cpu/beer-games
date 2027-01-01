import { LOCALE_NATIVE_NAMES, LOCALES, type Locale } from "../i18n/locales.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useState } from "react";

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);

  function pick(next: Locale) {
    setLocale(next);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-medium text-tavern-gold hover:bg-tavern-foam/10"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("lang.label")}
      >
        <GlobeIcon />
        <span>{LOCALE_NATIVE_NAMES[locale]}</span>
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          role="dialog"
          aria-modal
          aria-label={t("lang.choose")}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-tavern-wood p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs tracking-[0.25em] text-tavern-gold">{t("lang.label")}</p>
            <h2 className="mt-1 text-xl font-bold">{t("lang.choose")}</h2>
            <p className="mt-2 text-sm leading-6 text-tavern-foam/70">{t("lang.hint")}</p>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {LOCALES.map((id) => {
                const active = id === locale;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => pick(id)}
                      className={`min-h-12 w-full rounded-2xl px-3 text-base font-medium ${
                        active ? "bg-tavern-gold text-tavern-ink" : "bg-tavern-foam/10 text-tavern-foam"
                      }`}
                    >
                      {LOCALE_NATIVE_NAMES[id]}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="mt-4 min-h-12 w-full rounded-2xl border border-tavern-foam/20 text-sm text-tavern-foam/80"
              onClick={() => setOpen(false)}
            >
              {t("lang.close")}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 3 3.8 6 3.8 9s-1.3 6-3.8 9c-2.5-3-3.8-6-3.8-9s1.3-6 3.8-9z" />
    </svg>
  );
}
