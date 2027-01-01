export interface LiarBid {
  qty: number;
  face: number;
  zhai: boolean;
}

export function countMatching(faces: number[], face: number, zhai: boolean): number {
  if (zhai || face === 1) return faces.filter((f) => f === face).length;
  return faces.filter((f) => f === face || f === 1).length;
}

export function normalizeBid(qty: number, face: number, zhai: boolean): LiarBid {
  const nextZhai = face === 1 ? true : zhai;
  return { qty, face, zhai: nextZhai };
}

export function isHigherBid(prev: LiarBid, next: LiarBid): boolean {
  if (next.qty > prev.qty) return true;
  if (next.qty < prev.qty) return false;
  if (next.face > prev.face) return true;
  if (next.face < prev.face) return false;
  return !prev.zhai && next.zhai;
}

export function isValidBid(bid: LiarBid, maxQty: number): boolean {
  return (
    Number.isInteger(bid.qty) &&
    bid.qty >= 1 &&
    bid.qty <= maxQty &&
    Number.isInteger(bid.face) &&
    bid.face >= 1 &&
    bid.face <= 6
  );
}
