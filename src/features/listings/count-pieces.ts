/** Says how many items there are, such as "1 piece" or "24 pieces". */
export function countPieces(count: number): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "piece" : "pieces"}`;
}
