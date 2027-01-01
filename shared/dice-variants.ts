export const DICE_VARIANTS = [
  "compare",
  "liar",
  "sangong",
  "poker",
  "yahtzee",
  "oddEven",
  "tasks",
] as const;

export type DiceVariant = (typeof DICE_VARIANTS)[number];

export const DICE_VARIANT_LABELS: Record<DiceVariant, string> = {
  compare: "比大小",
  liar: "大话骰",
  sangong: "摇三公",
  poker: "梭哈骰子",
  yahtzee: "快艇骰子",
  oddEven: "猜单双",
  tasks: "骰子任务盘",
};

export const DICE_VARIANT_BLURBS: Record<DiceVariant, string> = {
  compare: "一起摇，最小喝、最大点人。人少或只想快速决定时用这个。",
  liar: "每人偷看 5 颗，叫「至少 X 个 Y」，1 可当万能除非已叫斋。人多更热闹。",
  sangong: "每人 3 颗：豹子 > 对子 > 散点。也可猜 4–10 小 / 11–17 大。",
  poker: "5 颗比牌型，每人可重摇 1–2 次。",
  yahtzee: "5 颗最多 3 摇，13 项计分。2–3 人最合适。",
  oddEven: "先猜单或双，再摇一颗。错的喝一口。",
  tasks: "1–6 轻量任务，不拼酒。过掉就换下一位。",
};

export const DICE_VARIANT_DICE: Record<DiceVariant, number> = {
  compare: 0,
  liar: 5,
  sangong: 3,
  poker: 5,
  yahtzee: 5,
  oddEven: 1,
  tasks: 1,
};

export const TASK_WHEEL = [
  "学一声动物叫",
  "用方言说「随意」",
  "给旁边的人比个心",
  "即兴三秒手势舞",
  "讲一件今天的小事",
  "指定一人跟你做鬼脸",
] as const;

export function isDiceVariant(value: string): value is DiceVariant {
  return (DICE_VARIANTS as readonly string[]).includes(value);
}
