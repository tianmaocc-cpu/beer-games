"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_HTML_LANG,
  LOCALES,
  detectLocale,
  persistLocale,
  type Locale,
} from "./locales.ts";
import { translate } from "./lookup.ts";
import { catalog } from "./messages/index.ts";
import type { Messages, Translate, Vars } from "./types.ts";

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
  m: Messages;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    typeof window === "undefined" ? DEFAULT_LOCALE : detectLocale(),
  );

  const setLocale = useCallback((next: Locale) => {
    if (!LOCALES.includes(next)) return;
    persistLocale(next);
    setLocaleState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = LOCALE_HTML_LANG[locale];
    document.title = catalog[locale].meta.title;
  }, [locale]);

  const t = useCallback<Translate>((key: string, vars?: Vars) => translate(catalog[locale], key, vars), [locale]);

  const value = useMemo<I18nValue>(
    () => ({ locale, setLocale, t, m: catalog[locale] }),
    [locale, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}
