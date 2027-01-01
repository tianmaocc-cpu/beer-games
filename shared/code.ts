import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "./constants.ts";

const PHONETIC: Record<string, string> = {
  "2": "二",
  "3": "三",
  "4": "四",
  "5": "五",
  "6": "六",
  "7": "七",
  "8": "八",
  "9": "九",
  A: "诶",
  B: "比",
  C: "西",
  D: "滴",
  E: "鹅",
  F: "福",
  G: "哥",
  H: "喝",
  J: "鸡",
  K: "开",
  L: "勒",
  M: "马",
  N: "恩",
  P: "皮",
  Q: "秋",
  R: "日",
  S: "丝",
  T: "特",
  U: "优",
  V: "维",
  W: "我",
  X: "虾",
  Y: "呀",
  Z: "兹",
};

const alphabetSet = new Set(ROOM_CODE_ALPHABET.split(""));

/** 暗号就是房间码：4 位易读字符。链接、二维码、口头暗号指向同一房间。 */
export function normalizeRoomCode(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .split("")
    .filter((ch) => alphabetSet.has(ch))
    .join("");
}

export function isValidRoomCode(code: string): boolean {
  return code.length === ROOM_CODE_LENGTH && [...code].every((ch) => alphabetSet.has(ch));
}

export function generateRoomCode(exists: (code: string) => boolean): string {
  for (let i = 0; i < 80; i++) {
    const bytes = new Uint8Array(ROOM_CODE_LENGTH);
    crypto.getRandomValues(bytes);
    const code = [...bytes].map((b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join("");
    if (!exists(code)) return code;
  }
  throw new Error("ROOM_CODE_EXHAUSTED");
}

export function formatRoomCode(code: string): string {
  if (code.length === ROOM_CODE_LENGTH) {
    return `${code.slice(0, 2)} ${code.slice(2)}`;
  }
  return code;
}

export function phoneticForCode(code: string): string {
  return [...code]
    .map((ch) => PHONETIC[ch] ?? ch)
    .join(" · ");
}

export function inviteText(code: string, url: string): string {
  return `来玩酒局小游戏！暗号 ${formatRoomCode(code)}（${phoneticForCode(code)}）\n${url}`;
}
