export interface PokerHand {
  faces: number[];
  rank: number;
  keys: number[];
  label: string;
}

function counts(faces: number[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const f of faces) map.set(f, (map.get(f) ?? 0) + 1);
  return map;
}

function isStraight(faces: number[]): boolean {
  const uniq = [...new Set(faces)].sort((a, b) => a - b);
  if (uniq.length !== 5) return false;
  return uniq[4]! - uniq[0]! === 4;
}

export function pokerHand(faces: number[]): PokerHand {
  const sorted = [...faces].sort((a, b) => b - a);
  const c = [...counts(sorted).entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const n = c.map(([, k]) => k);
  const v = c.map(([face]) => face);

  if (n[0] === 5) return { faces: sorted, rank: 8, keys: v, label: `五同 ${v[0]}` };
  if (n[0] === 4) return { faces: sorted, rank: 7, keys: v, label: `四条 ${v[0]}` };
  if (n[0] === 3 && n[1] === 2) return { faces: sorted, rank: 6, keys: v, label: `葫芦 ${v[0]}` };
  if (isStraight(sorted)) return { faces: sorted, rank: 5, keys: [sorted[0]!], label: "顺子" };
  if (n[0] === 3) return { faces: sorted, rank: 4, keys: v, label: `三条 ${v[0]}` };
  if (n[0] === 2 && n[1] === 2) return { faces: sorted, rank: 3, keys: v, label: "两对" };
  if (n[0] === 2) return { faces: sorted, rank: 2, keys: v, label: `对子 ${v[0]}` };
  return { faces: sorted, rank: 1, keys: v, label: `高点 ${v[0]}` };
}

export function comparePoker(a: PokerHand, b: PokerHand): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  const n = Math.max(a.keys.length, b.keys.length);
  for (let i = 0; i < n; i++) {
    const d = (a.keys[i] ?? 0) - (b.keys[i] ?? 0);
    if (d) return d;
  }
  return 0;
}
