import { NICKNAME_MAX_LENGTH } from "./constants.ts";

export function normalizeNickname(raw: string | undefined | null): string {
  return (raw ?? "").replace(/\s+/g, " ").trim();
}

export function isValidNickname(nickname: string): boolean {
  return nickname.length >= 1 && nickname.length <= NICKNAME_MAX_LENGTH;
}

export function nicknameError(nickname: string): string | null {
  if (!nickname) return "先取个昵称，桌上好认人。";
  if (nickname.length > NICKNAME_MAX_LENGTH) return `昵称最多 ${NICKNAME_MAX_LENGTH} 个字。`;
  return null;
}
