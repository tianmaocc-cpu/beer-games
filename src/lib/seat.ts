const NICK_KEY = "beer-games.nickname";
const seatKey = (code: string) => `beer-games.seat.${code}`;

export interface SavedSeat {
  seatToken: string;
  nickname: string;
}

export function loadNickname(): string {
  try {
    return localStorage.getItem(NICK_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveNickname(nickname: string): void {
  try {
    localStorage.setItem(NICK_KEY, nickname);
  } catch {
    /* private mode */
  }
}

export function loadSeat(code: string): SavedSeat | null {
  try {
    const raw = localStorage.getItem(seatKey(code));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSeat;
    if (!parsed.seatToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSeat(code: string, seat: SavedSeat): void {
  try {
    localStorage.setItem(seatKey(code), JSON.stringify(seat));
    saveNickname(seat.nickname);
  } catch {
    /* private mode */
  }
}

export function clearSeat(code: string): void {
  try {
    localStorage.removeItem(seatKey(code));
  } catch {
    /* private mode */
  }
}
