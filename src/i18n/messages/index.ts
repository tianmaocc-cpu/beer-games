import type { Locale } from "../locales.ts";
import type { Messages } from "../types.ts";
import { zh } from "./zh.ts";
import { en } from "./en.ts";
import { vi } from "./vi.ts";
import { ko } from "./ko.ts";
import { ru } from "./ru.ts";
import { ja } from "./ja.ts";

export const catalog: Record<Locale, Messages> = { zh, en, vi, ko, ru, ja };
export type { Messages };
