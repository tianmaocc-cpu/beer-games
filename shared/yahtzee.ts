export const YAHTZEE_CATS = [
  "ones",
  "twos",
  "threes",
  "fours",
  "fives",
  "sixes",
  "threeKind",
  "fourKind",
  "fullHouse",
  "smallStraight",
  "largeStraight",
  "yahtzee",
  "chance",
] as const;

export type YahtzeeCat = (typeof YAHTZEE_CATS)[number];

export const YAHTZEE_LABELS: Record<YahtzeeCat, string> = {
  ones: "一点",
  twos: "二点",
  threes: "三点",
  fours: "四点",
  fives: "五点",
  sixes: "六点",
  threeKind: "三条",
  fourKind: "四条",
  fullHouse: "葫芦",
  smallStraight: "小顺",
  largeStraight: "大顺",
  yahtzee: "快艇",
  chance: "机会",
};

function countMap(faces: number[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const f of faces) map.set(f, (map.get(f) ?? 0) + 1);
  return map;
}

function sum(faces: number[]): number {
  return faces.reduce((a, b) => a + b, 0);
}

function hasStraight(faces: number[], len: number): boolean {
  const uniq = [...new Set(faces)].sort((a, b) => a - b);
  for (let i = 0; i <= uniq.length - len; i++) {
    let ok = true;
    for (let j = 1; j < len; j++) {
      if (uniq[i + j] !== uniq[i]! + j) ok = false;
    }
    if (ok) return true;
  }
  return false;
}

export function yahtzeeScore(faces: number[], cat: YahtzeeCat): number {
  const counts = countMap(faces);
  const vals = [...counts.values()];
  switch (cat) {
    case "ones":
      return faces.filter((f) => f === 1).length * 1;
    case "twos":
      return faces.filter((f) => f === 2).length * 2;
    case "threes":
      return faces.filter((f) => f === 3).length * 3;
    case "fours":
      return faces.filter((f) => f === 4).length * 4;
    case "fives":
      return faces.filter((f) => f === 5).length * 5;
    case "sixes":
      return faces.filter((f) => f === 6).length * 6;
    case "threeKind":
      return vals.some((n) => n >= 3) ? sum(faces) : 0;
    case "fourKind":
      return vals.some((n) => n >= 4) ? sum(faces) : 0;
    case "fullHouse":
      return vals.includes(3) && vals.includes(2) ? 25 : 0;
    case "smallStraight":
      return hasStraight(faces, 4) ? 30 : 0;
    case "largeStraight":
      return hasStraight(faces, 5) ? 40 : 0;
    case "yahtzee":
      return vals.some((n) => n === 5) ? 50 : 0;
    case "chance":
      return sum(faces);
  }
}

export function upperTotal(card: Partial<Record<YahtzeeCat, number>>): number {
  return (
    (card.ones ?? 0) +
    (card.twos ?? 0) +
    (card.threes ?? 0) +
    (card.fours ?? 0) +
    (card.fives ?? 0) +
    (card.sixes ?? 0)
  );
}

export function yahtzeeTotal(card: Partial<Record<YahtzeeCat, number>>): number {
  const upper = upperTotal(card);
  const bonus = upper >= 63 ? 35 : 0;
  return YAHTZEE_CATS.reduce((n, cat) => n + (card[cat] ?? 0), 0) + bonus;
}
