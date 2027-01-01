export const LOCALES = ["zh", "en", "vi", "ko", "ru", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "zh";
export const LOCALE_STORAGE_KEY = "beer-games.locale";

export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  zh: "中文",
  en: "English",
  vi: "Tiếng Việt",
  ko: "한국어",
  ru: "Русский",
  ja: "日本語",
};

export const LOCALE_HTML_LANG: Record<Locale, string> = {
  zh: "zh-CN",
  en: "en",
  vi: "vi",
  ko: "ko",
  ru: "ru",
  ja: "ja",
};

const ALIASES: Record<string, Locale> = {
  zh: "zh",
  "zh-cn": "zh",
  "zh-hans": "zh",
  "zh-tw": "zh",
  "zh-hk": "zh",
  en: "en",
  "en-us": "en",
  "en-gb": "en",
  vi: "vi",
  "vi-vn": "vi",
  ko: "ko",
  "ko-kr": "ko",
  ru: "ru",
  "ru-ru": "ru",
  ja: "ja",
  "ja-jp": "ja",
};

export function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function localeFromTag(tag: string | null | undefined): Locale | null {
  if (!tag) return null;
  const lower = tag.trim().toLowerCase().replace("_", "-");
  if (ALIASES[lower]) return ALIASES[lower];
  const base = lower.split("-")[0] ?? "";
  return ALIASES[base] ?? null;
}

export function detectBrowserLocale(languages: readonly string[] = []): Locale {
  for (const tag of languages) {
    const match = localeFromTag(tag);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

export function readStoredLocale(): Locale | null {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function persistLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* private mode */
  }
}

export function detectLocale(): Locale {
  return readStoredLocale() ?? detectBrowserLocale(navigator.languages ?? [navigator.language]);
}
