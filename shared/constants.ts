export const MAX_PLAYERS = 8;
export const MIN_PLAYERS_TO_START = 2;
export const MIN_DICE = 1;
export const MAX_DICE = 5;
export const DEFAULT_DICE_COUNT = 2;
export const ROOM_CODE_LENGTH = 4;
export const NICKNAME_MAX_LENGTH = 12;
export const ROOM_IDLE_MS = 45 * 60 * 1000;
export const HOST_TRANSFER_MS = 60 * 1000;
/** 轮询心跳超时后视为掉线；仍占座。 */
export const SEAT_STALE_MS = 8_000;
export const ROOM_POLL_MS = 700;
export const MAX_ACTIVE_ROOMS = 400;

/** 去 0/O/1/I，避免念错、看错。 */
export const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export const GAME_IDS = ["dice", "cards", "mines"] as const;
export type GameId = (typeof GAME_IDS)[number];

export const GAME_LABELS: Record<GameId, string> = {
  dice: "摇骰子",
  cards: "抽牌花色任务",
  mines: "挖雷喝酒",
};

export const GAME_BLURBS: Record<GameId, string> = {
  dice: "比大小、大话骰、三公、梭哈、快艇、单双、任务盘。人多玩大话骰。",
  cards: "轮流抽牌，花色决定谁喝，人头牌加一口。",
  mines: "共用一盘，踩雷喝酒，不淘汰。",
};

export const GAME_RULES: Record<GameId, string[]> = {
  dice: [
    "大厅先选玩法。比大小：一起摇，最小喝一口，最大点一个人喝。",
    "骰子全相同是对子，其他人喝、对子免。一轮最多记 2 口。",
    "大话骰、三公、梭哈、快艇、猜单双、任务盘规则写在局内。随时可以过。",
  ],
  cards: [
    "共用 52 张，轮流抽。红桃自己喝，方块点人，梅花其他人喝，黑桃下家喝。",
    "J/Q/K 再加一口，封顶 2。A 选自己喝两口或点两人各一口。",
    "随时可以过。牌抽完或房主结束就结算。",
  ],
  mines: [
    "2 人 5×5 五颗雷，人更多则 6×6 六颗雷。轮流揭一格。",
    "先点选中再揭开。踩雷喝一口，不淘汰，继续玩。",
    "安全格都开完，踩雷最多的再喝一口。随时可以过。",
  ],
};

export const SAFETY_COPY = {
  short: "适量饮酒。不想喝可以过，换成喝水或趣味惩罚也行。",
  body: "适量饮酒，玩得开心就好。默认一口；随时可以「过」，用水或别的惩罚代替。别劝酒、别灌醉。",
  details: [
    "这是聚会小游戏，不是拼酒。过掉的不算喝，用水、做动作都可以。",
    "默认一次一口，特殊最多两口。不做酒量排行，也不催一口闷。",
    "有人不想喝、不能喝、要开车，整桌用别的惩罚。",
    "喝多了就停。别把酒倒进别人杯子，也别起哄让人多喝。",
  ],
};
