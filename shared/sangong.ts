export type SangongGuess = "big" | "small" | "skip";

export interface SangongHand {
  faces: number[];
  tier: number;
  keys: number[];
  sum: number;
  label: string;
}

export function sangongHand(faces: number[]): SangongHand {
  const sorted = [...faces].sort((a, b) => b - a);
  const sum = sorted.reduce((a, b) => a + b, 0);
  if (sorted[0] === sorted[1] && sorted[1] === sorted[2]) {
    return { faces: sorted, tier: 2, keys: [sorted[0]!], sum, label: `豹子 ${sorted[0]}` };
  }
  if (sorted[0] === sorted[1]) {
    return {
      faces: sorted,
      tier: 1,
      keys: [sorted[0]!, sorted[2]!],
      sum,
      label: `对子 ${sorted[0]}`,
    };
  }
  if (sorted[1] === sorted[2]) {
    return {
      faces: sorted,
      tier: 1,
      keys: [sorted[1]!, sorted[0]!],
      sum,
      label: `对子 ${sorted[1]}`,
    };
  }
  return { faces: sorted, tier: 0, keys: [sum], sum, label: `散点 ${sum}` };
}

export function compareSangong(a: SangongHand, b: SangongHand): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const n = Math.max(a.keys.length, b.keys.length);
  for (let i = 0; i < n; i++) {
    const d = (a.keys[i] ?? 0) - (b.keys[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** 4–10 小，11–17 大。豹子不算大小。 */
export function sizeForSum(hand: SangongHand): "big" | "small" | "none" {
  if (hand.tier === 2) return "none";
  if (hand.sum >= 4 && hand.sum <= 10) return "small";
  if (hand.sum >= 11 && hand.sum <= 17) return "big";
  return "none";
}
