import { describe, expect, it } from "vitest";
import { detectBrowserLocale, isLocale, localeFromTag, LOCALES } from "./locales.ts";
import { flattenKeys, interpolate, lookup, translate } from "./lookup.ts";
import { catalog } from "./messages/index.ts";
import { zh } from "./messages/zh.ts";
import { formatError, joinNames } from "./format.ts";
import { ApiError } from "../lib/api.ts";

describe("locale detection", () => {
  it("maps browser tags and falls back to zh", () => {
    expect(localeFromTag("zh-CN")).toBe("zh");
    expect(localeFromTag("en-US")).toBe("en");
    expect(localeFromTag("vi-VN")).toBe("vi");
    expect(localeFromTag("ko-KR")).toBe("ko");
    expect(localeFromTag("ru-RU")).toBe("ru");
    expect(localeFromTag("ja-JP")).toBe("ja");
    expect(localeFromTag("fr-FR")).toBe(null);
    expect(detectBrowserLocale(["fr-FR", "de"])).toBe("zh");
    expect(detectBrowserLocale(["en-GB", "zh"])).toBe("en");
    expect(isLocale("zh")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});

describe("message catalogs", () => {
  it("keeps the same keys in every locale", () => {
    const expected = flattenKeys(zh).sort();
    for (const locale of LOCALES) {
      expect(flattenKeys(catalog[locale]).sort(), locale).toEqual(expected);
    }
  });

  it("interpolates placeholders", () => {
    expect(interpolate("Need {n} more", { n: 2 })).toBe("Need 2 more");
    expect(translate(catalog.en, "lobby.waitMore", { n: 3 })).toBe("Need 3 more");
    expect(lookup(catalog.zh, "brand.name")).toBe("酒局小游戏");
  });
});

describe("format helpers", () => {
  it("translates API errors by code without using the server sentence", () => {
    const t = (key: string, vars?: Record<string, string | number>) =>
      translate(catalog.en, key, vars);
    expect(formatError(new ApiError("ROOM_FULL", "这桌满了，换一桌或喊房主开新房。"), t)).toBe(
      catalog.en.errors.ROOM_FULL,
    );
    expect(formatError(new ApiError("NEED_MORE_PLAYERS", "至少 2 人才能开局，再拉一个进来。"), t)).toBe(
      "Need at least 2 people to start. Pull one more in.",
    );
  });

  it("joins names with a locale-aware separator", () => {
    expect(joinNames(["A", "B"], "zh")).toBe("A、B");
    expect(joinNames(["A", "B"], "en")).toBe("A, B");
  });
});
