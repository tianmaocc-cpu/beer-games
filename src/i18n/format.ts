import { NICKNAME_MAX_LENGTH } from "@shared/constants";
import { pokerHand } from "@shared/poker-dice";
import { sangongHand } from "@shared/sangong";
import { formatRoomCode } from "@shared/code";
import type { CardRank, CardSuit, DrinkReason } from "@shared/types";
import { ApiError } from "../lib/api.ts";
import type { Locale } from "./locales.ts";
import type { Messages, Translate } from "./types.ts";

const CJK: Locale[] = ["zh", "ja", "ko"];

export function joinNames(names: string[], locale: Locale): string {
  const sep = CJK.includes(locale) ? "、" : ", ";
  return names.join(sep);
}

export function nicknameMessage(name: string, t: Translate): string | null {
  if (!name) return t("errors.nicknameEmpty");
  if (name.length > NICKNAME_MAX_LENGTH) return t("errors.nicknameTooLong", { n: NICKNAME_MAX_LENGTH });
  return null;
}

export function phoneticForCode(code: string, m: Messages): string {
  return [...code].map((ch) => m.phonetic[ch as keyof Messages["phonetic"]] ?? ch).join(" · ");
}

export function inviteShareText(code: string, url: string, m: Messages, t: Translate): string {
  const formatted = formatRoomCode(code);
  return t("invite.text", { code: formatted, phonetic: phoneticForCode(code, m), url });
}

export function formatError(error: unknown, t: Translate): string {
  if (!error) return "";
  if (typeof error === "string") return error;
  const code = codeOf(error);
  const message = messageOf(error);
  if (code === "NEED_MORE_PLAYERS") {
    const n = message.match(/\d+/)?.[0] ?? "2";
    return t("errors.NEED_MORE_PLAYERS", { n });
  }
  if (code) {
    const mapped = t(`errors.${code}`);
    if (mapped !== `errors.${code}`) return mapped;
  }
  if (message) return message;
  return t("errors.generic");
}

function codeOf(error: unknown): string {
  if (error instanceof ApiError) return error.code;
  if (error && typeof error === "object" && "code" in error) return String((error as { code: unknown }).code ?? "");
  return "";
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message ?? "");
  }
  return "";
}

export function drinkReason(reason: DrinkReason | string, t: Translate): string {
  const mapped = t(`drink.${reason}`);
  return mapped === `drink.${reason}` ? t("drink.generic") : mapped;
}

export function cardTitle(suit: CardSuit, rank: CardRank, m: Messages): string {
  return `${m.suits[suit]}${rankLabel(rank)}`;
}

export function rankLabel(rank: CardRank): string {
  if (rank === 1) return "A";
  if (rank === 11) return "J";
  if (rank === 12) return "Q";
  if (rank === 13) return "K";
  return String(rank);
}

export function formatSangongLabel(faces: number[], t: Translate): string {
  const hand = sangongHand(faces);
  if (hand.tier === 2) return t("sangong.leopard", { n: hand.keys[0] ?? 0 });
  if (hand.tier === 1) return t("sangong.pair", { n: hand.keys[0] ?? 0 });
  return t("sangong.sum", { n: hand.sum });
}

export function formatPokerLabel(faces: number[], t: Translate): string {
  const hand = pokerHand(faces);
  switch (hand.rank) {
    case 8:
      return t("poker.five", { n: hand.keys[0] ?? 0 });
    case 7:
      return t("poker.four", { n: hand.keys[0] ?? 0 });
    case 6:
      return t("poker.full", { n: hand.keys[0] ?? 0 });
    case 5:
      return t("poker.straight");
    case 4:
      return t("poker.three", { n: hand.keys[0] ?? 0 });
    case 3:
      return t("poker.twoPair");
    case 2:
      return t("poker.pair", { n: hand.keys[0] ?? 0 });
    default:
      return t("poker.high", { n: hand.keys[0] ?? 0 });
  }
}

