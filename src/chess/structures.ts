import { fileOf, pieceAt, rankOf } from "./board";
import type { Board, Color } from "./types";

export interface PawnSummary {
  isolated: number[];
  doubled: number[];
  passed: Record<Color, number[]>;
  chains: Record<Color, number[][]>;
}

export function getPawns(board: Board, color: Color): number[] {
  const pawns: number[] = [];
  for (let i = 0; i < 64; i += 1) {
    const piece = pieceAt(board, i);
    if (piece && piece.type === "p" && piece.color === color) pawns.push(i);
  }
  return pawns;
}

export function pawnsByFile(board: Board, color: Color): Map<number, number[]> {
  const files = new Map<number, number[]>();
  for (const index of getPawns(board, color)) {
    const file = fileOf(index);
    const list = files.get(file) ?? [];
    list.push(index);
    files.set(file, list);
  }
  return files;
}

export function isIsolatedPawn(board: Board, index: number): boolean {
  const piece = pieceAt(board, index);
  if (!piece || piece.type !== "p") return false;

  const file = fileOf(index);
  for (const neighborFile of [file - 1, file + 1]) {
    if (neighborFile < 0 || neighborFile > 7) continue;
    for (let rank = 0; rank < 8; rank += 1) {
      const neighbor = pieceAt(board, rank * 8 + neighborFile);
      if (neighbor && neighbor.type === "p" && neighbor.color === piece.color) {
        return false;
      }
    }
  }
  return true;
}

export function getIsolatedPawns(board: Board, color: Color): number[] {
  return getPawns(board, color).filter((index) => isIsolatedPawn(board, index));
}

export function isDoubledPawn(board: Board, index: number): boolean {
  const piece = pieceAt(board, index);
  if (!piece || piece.type !== "p") return false;

  const file = fileOf(index);
  return getPawns(board, piece.color).some(
    (other) => other !== index && fileOf(other) === file,
  );
}

export function getDoubledPawns(board: Board, color: Color): number[] {
  return getPawns(board, color).filter((index) => isDoubledPawn(board, index));
}

export function isPassedPawn(board: Board, index: number): boolean {
  const piece = pieceAt(board, index);
  if (!piece || piece.type !== "p") return false;

  const file = fileOf(index);
  const rank = rankOf(index);
  const enemy: Color = piece.color === "w" ? "b" : "w";

  for (const neighborFile of [file - 1, file, file + 1]) {
    if (neighborFile < 0 || neighborFile > 7) continue;
    for (const enemyIndex of getPawns(board, enemy)) {
      if (fileOf(enemyIndex) !== neighborFile) continue;
      const enemyRank = rankOf(enemyIndex);
      const ahead =
        piece.color === "w" ? enemyRank > rank : enemyRank < rank;
      if (ahead) return false;
    }
  }
  return true;
}

export function getPassedPawns(board: Board, color: Color): number[] {
  return getPawns(board, color).filter((index) => isPassedPawn(board, index));
}

export function getPawnChains(board: Board, color: Color): number[][] {
  const pawns = new Set(getPawns(board, color));
  const seen = new Set<number>();
  const chains: number[][] = [];

  for (const start of pawns) {
    if (seen.has(start)) continue;
    const component: number[] = [];
    const queue = [start];
    seen.add(start);

    while (queue.length > 0) {
      const index = queue.pop();
      if (index === undefined) continue;
      component.push(index);
      const file = fileOf(index);
      const rank = rankOf(index);

      for (const df of [-1, 1]) {
        for (const dr of [-1, 1]) {
          const nextFile = file + df;
          const nextRank = rank + dr;
          if (nextFile < 0 || nextFile > 7 || nextRank < 1 || nextRank > 8) {
            continue;
          }
          const neighbor = (8 - nextRank) * 8 + nextFile;
          if (pawns.has(neighbor) && !seen.has(neighbor)) {
            seen.add(neighbor);
            queue.push(neighbor);
          }
        }
      }
    }

    if (component.length >= 2) {
      chains.push(component.sort((a, b) => a - b));
    }
  }

  return chains.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
}

export function getChainPawns(board: Board, color: Color): number[] {
  return getPawnChains(board, color).flat();
}

export type HighlightKind =
  | "isolated"
  | "doubled"
  | "passed"
  | "chains"
  | "all"
  | "none";

export function highlightSquares(
  board: Board,
  kind: HighlightKind,
): number[] {
  switch (kind) {
    case "isolated":
      return [
        ...getIsolatedPawns(board, "w"),
        ...getIsolatedPawns(board, "b"),
      ];
    case "doubled":
      return [...getDoubledPawns(board, "w"), ...getDoubledPawns(board, "b")];
    case "passed":
      return [...getPassedPawns(board, "w"), ...getPassedPawns(board, "b")];
    case "chains":
      return [...getChainPawns(board, "w"), ...getChainPawns(board, "b")];
    case "all":
      return [...getPawns(board, "w"), ...getPawns(board, "b")];
    case "none":
      return [];
  }
}

export function summarizePawns(board: Board): PawnSummary {
  return {
    isolated: [
      ...getIsolatedPawns(board, "w"),
      ...getIsolatedPawns(board, "b"),
    ],
    doubled: [...getDoubledPawns(board, "w"), ...getDoubledPawns(board, "b")],
    passed: {
      w: getPassedPawns(board, "w"),
      b: getPassedPawns(board, "b"),
    },
    chains: {
      w: getPawnChains(board, "w"),
      b: getPawnChains(board, "b"),
    },
  };
}
