export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const Errors = {
  roomNotFound: () => new AppError("ROOM_NOT_FOUND", "找不到这个房间，暗号对了吗？"),
  roomFull: () => new AppError("ROOM_FULL", "这桌满了，换一桌或喊房主开新房。"),
  gameInProgress: () => new AppError("GAME_IN_PROGRESS", "已经开局了，这局打完再进。"),
  invalidNickname: (message: string) => new AppError("INVALID_NICKNAME", message),
  invalidToken: () => new AppError("INVALID_TOKEN", "座位对不上，重新用暗号进房吧。"),
  invalidCode: () => new AppError("INVALID_CODE", "暗号是 4 位，别带进 0、O、1、I。"),
  notHost: () => new AppError("NOT_HOST", "这个只有房主能改。"),
  needMorePlayers: (n: number) =>
    new AppError("NEED_MORE_PLAYERS", `至少 ${n} 人才能开局，再拉一个进来。`),
  invalidDiceCount: () => new AppError("INVALID_DICE_COUNT", "骰子颗数只能是 1 到 5。"),
  invalidGame: () => new AppError("INVALID_GAME", "没有这个游戏。"),
  notInLobby: () => new AppError("NOT_IN_LOBBY", "现在不在大厅，开不了这步。"),
  notPlaying: () => new AppError("NOT_PLAYING", "现在没在玩，回大厅看看。"),
  alreadyRolled: () => new AppError("ALREADY_ROLLED", "这一轮已经摇过了。"),
  notYourAssign: () => new AppError("NOT_YOUR_ASSIGN", "现在轮不到你点人。"),
  invalidTarget: () => new AppError("INVALID_TARGET", "桌上没这个人。"),
  drinkNotFound: () => new AppError("DRINK_NOT_FOUND", "这口对不上。"),
  drinkSettled: () => new AppError("DRINK_SETTLED", "这口已经记过了。"),
  notYourDrink: () => new AppError("NOT_YOUR_DRINK", "这口不是你的，过或喝只有本人或房主能点。"),
  roundNotDone: () => new AppError("ROUND_NOT_DONE", "这轮的酒还没记完。"),
  gameFinished: () => new AppError("GAME_FINISHED", "这局已经打完了。"),
  wrongGame: () => new AppError("WRONG_GAME", "现在不是在玩这个。"),
  notYourTurn: () => new AppError("NOT_YOUR_TURN", "还没轮到你。"),
  alreadyDrawn: () => new AppError("ALREADY_DRAWN", "这张还没处理完，先别抽下一张。"),
  deckEmpty: () => new AppError("DECK_EMPTY", "牌抽完了，去看结算吧。"),
  notYourAce: () => new AppError("NOT_YOUR_ACE", "这张 A 只有抽到的人能选。"),
  notAceCard: () => new AppError("NOT_ACE_CARD", "现在不是选 A 的时候。"),
  invalidBid: () => new AppError("INVALID_BID", "这样叫不成立。"),
  bidTooLow: () => new AppError("BID_TOO_LOW", "要加叫：更多颗，或同样颗数更高点，或改叫斋。"),
  noRerolls: () => new AppError("NO_REROLLS", "这轮重摇次数用完了。"),
  alreadyScored: () => new AppError("ALREADY_SCORED", "这一项已经记过了。"),
  alreadyOpen: () => new AppError("ALREADY_OPEN", "这格已经揭开了。"),
  invalidCell: () => new AppError("INVALID_CELL", "格子对不上。"),
  tooManyRooms: () => new AppError("TOO_MANY_ROOMS", "今晚局太多了，过几分钟再开一桌。"),
  busy: () => new AppError("BUSY", "桌上信号挤了，再点一次。"),
};
