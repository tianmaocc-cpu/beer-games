export const MAX_PLAYERS = 8;
export const MIN_PLAYERS_TO_START = 2;
export const MIN_DICE = 1;
export const MAX_DICE = 5;
export const DEFAULT_DICE_COUNT = 2;
export const ROOM_CODE_LENGTH = 4;
export const NICKNAME_MAX_LENGTH = 12;
export const ROOM_IDLE_MS = 45 * 60 * 1000;
export const HOST_TRANSFER_MS = 60 * 1000;

/** 去 0/O/1/I，避免念错、看错。 */
export const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export const GAME_IDS = ["dice", "cards", "mines"] as const;
export type GameId = (typeof GAME_IDS)[number];

export const GAME_LABELS: Record<GameId, string> = {
  dice: "摇骰子比大小",
  cards: "抽牌花色任务",
  mines: "挖雷喝酒",
};

export const GAME_BLURBS: Record<GameId, string> = {
  dice: "一起摇，最小喝、最大点人，对子全桌喝。",
  cards: "轮流抽牌，花色决定谁喝，人头牌加一口。",
  mines: "共用一盘，踩雷喝酒，不清盘淘汰。",
};
