import type { MinesCellPublic } from "./types.ts";

export function boardSize(playerCount: number): {
  width: number;
  height: number;
  mineCount: number;
} {
  if (playerCount <= 2) return { width: 5, height: 5, mineCount: 5 };
  return { width: 6, height: 6, mineCount: 6 };
}

export function neighbors(index: number, width: number, height: number): number[] {
  const x = index % width;
  const y = Math.floor(index / width);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) out.push(ny * width + nx);
    }
  }
  return out;
}

export function adjacentMines(
  index: number,
  width: number,
  height: number,
  mines: boolean[],
): number {
  return neighbors(index, width, height).reduce((n, i) => n + (mines[i] ? 1 : 0), 0);
}

export function hiddenCells(count: number): MinesCellPublic[] {
  return Array.from({ length: count }, () => ({ state: "hidden" as const }));
}

export function placeMines(
  width: number,
  height: number,
  mineCount: number,
  randomInt: (maxExclusive: number) => number,
  avoidIndex: number,
): boolean[] {
  const total = width * height;
  const pool: number[] = [];
  for (let i = 0; i < total; i++) {
    if (i !== avoidIndex) pool.push(i);
  }
  const n = Math.min(mineCount, pool.length);
  for (let i = 0; i < n; i++) {
    const j = i + randomInt(pool.length - i);
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  const mines = Array.from({ length: total }, () => false);
  for (let i = 0; i < n; i++) mines[pool[i]!] = true;
  return mines;
}

export function floodReveal(
  cells: MinesCellPublic[],
  mines: boolean[],
  start: number,
  width: number,
  height: number,
): void {
  const stack = [start];
  while (stack.length > 0) {
    const index = stack.pop()!;
    const cell = cells[index];
    if (!cell || cell.state !== "hidden") continue;
    if (mines[index]) continue;
    const adj = adjacentMines(index, width, height, mines);
    cells[index] = { state: "open", adj };
    if (adj === 0) {
      for (const n of neighbors(index, width, height)) {
        if (cells[n]?.state === "hidden" && !mines[n]) stack.push(n);
      }
    }
  }
}

export function allSafeOpen(cells: MinesCellPublic[], mines: boolean[]): boolean {
  return cells.every((cell, i) => mines[i] || cell.state === "open");
}

export function revealLeftoverMines(cells: MinesCellPublic[], mines: boolean[]): void {
  for (let i = 0; i < cells.length; i++) {
    if (mines[i] && cells[i]?.state === "hidden") cells[i] = { state: "mine" };
  }
}

export function mostMineHitters(hits: { seatId: string; count: number }[]): string[] {
  const max = hits.reduce((m, h) => Math.max(m, h.count), 0);
  if (max <= 0) return [];
  return hits.filter((h) => h.count === max).map((h) => h.seatId);
}

export function minesSipsTaken(
  drinks: { seatId: string; sips: number; status: string }[],
  seatId: string,
): number {
  return drinks
    .filter((d) => d.seatId === seatId && d.status === "taken")
    .reduce((n, d) => n + d.sips, 0);
}

export function minesSipsPassed(
  drinks: { seatId: string; sips: number; status: string }[],
  seatId: string,
): number {
  return drinks
    .filter((d) => d.seatId === seatId && d.status === "passed")
    .reduce((n, d) => n + d.sips, 0);
}
