import {
  cloneBoard,
  fileOf,
  pieceAt,
  rankOf,
  squareIndex,
  squareName,
} from "./board";
import type {
  Color,
  Move,
  Piece,
  Position,
  PromotionPiece,
} from "./types";

const PROMOTION_PIECES: readonly PromotionPiece[] = ["q", "r", "b", "n"];

function forwardDirection(color: Color): number {
  return color === "w" ? -8 : 8;
}

function startRank(color: Color): number {
  return color === "w" ? 2 : 7;
}

function promotionRank(color: Color): number {
  return color === "w" ? 8 : 1;
}

function sameFile(from: number, to: number): boolean {
  return fileOf(from) === fileOf(to);
}

function adjacentFile(from: number, to: number): boolean {
  return Math.abs(fileOf(from) - fileOf(to)) === 1;
}

function pushPawnMoves(
  moves: Move[],
  from: number,
  to: number,
  piece: Piece,
  extra: Partial<Move> = {},
): void {
  const targetRank = rankOf(to);
  if (targetRank === promotionRank(piece.color)) {
    for (const promotion of PROMOTION_PIECES) {
      moves.push({ from, to, piece, promotion, ...extra });
    }
    return;
  }
  moves.push({ from, to, piece, ...extra });
}

/**
 * Returns pseudo-legal pawn moves for the pawn on `from`.
 * The position's side to move must match the pawn's color.
 * Kings are not checked for attacks; this is a pawn-structure learning tool,
 * so castling, check, and non-pawn moves are intentionally out of scope.
 */
export function getPawnMoves(position: Position, from: number): Move[] {
  const piece = pieceAt(position.board, from);
  if (!piece || piece.type !== "p" || piece.color !== position.turn) return [];

  const moves: Move[] = [];
  const board = position.board;
  const dir = forwardDirection(piece.color);
  const one = from + dir;

  if (one < 0 || one > 63 || !sameFile(from, one)) return moves;

  if (!pieceAt(board, one)) {
    pushPawnMoves(moves, from, one, piece);

    if (rankOf(from) === startRank(piece.color)) {
      const two = from + dir * 2;
      if (!pieceAt(board, two)) {
        moves.push({ from, to: two, piece, doublePush: true });
      }
    }
  }

  for (const offset of [dir - 1, dir + 1]) {
    const to = from + offset;
    if (to < 0 || to > 63 || !adjacentFile(from, to)) continue;

    const target = pieceAt(board, to);
    if (target && target.color !== piece.color) {
      pushPawnMoves(moves, from, to, piece, {
        captured: target,
        capturedSquare: to,
      });
      continue;
    }

    if (position.enPassant && squareIndex(position.enPassant) === to && !target) {
      const capturedSquare = to - dir;
      const captured = pieceAt(board, capturedSquare);
      if (captured && captured.color !== piece.color && captured.type === "p") {
        moves.push({
          from,
          to,
          piece,
          captured,
          capturedSquare,
          enPassant: true,
        });
      }
    }
  }

  return moves;
}

export function getAllPawnMoves(position: Position): Move[] {
  const moves: Move[] = [];
  for (let i = 0; i < 64; i += 1) {
    const piece = pieceAt(position.board, i);
    if (piece && piece.type === "p" && piece.color === position.turn) {
      moves.push(...getPawnMoves(position, i));
    }
  }
  return moves;
}

export function movesTo(
  position: Position,
  from: number,
  to: number,
): Move[] {
  return getPawnMoves(position, from).filter((move) => move.to === to);
}

export function findPawnMove(
  position: Position,
  from: number,
  to: number,
  promotion?: PromotionPiece,
): Move | null {
  const candidates = movesTo(position, from, to);
  if (candidates.length === 0) return null;
  if (promotion) {
    return candidates.find((move) => move.promotion === promotion) ?? null;
  }
  return candidates.find((move) => !move.promotion) ?? null;
}

function withoutCastlingRight(castling: string, square: number): string {
  const name = squareName(square);
  const removed = new Set<string>();
  if (name === "a1") removed.add("Q");
  if (name === "h1") removed.add("K");
  if (name === "a8") removed.add("q");
  if (name === "h8") removed.add("k");
  const next = [...castling].filter((char) => !removed.has(char)).join("");
  return next || "-";
}

export function applyMove(position: Position, move: Move): Position {
  const legal = movesTo(position, move.from, move.to).find(
    (candidate) =>
      candidate.promotion === move.promotion &&
      Boolean(candidate.enPassant) === Boolean(move.enPassant),
  );
  if (!legal) {
    throw new Error(
      `Illegal pawn move from ${squareName(move.from)} to ${squareName(move.to)}`,
    );
  }

  const board = cloneBoard(position.board);
  board[move.from] = null;

  if (legal.capturedSquare !== undefined) {
    board[legal.capturedSquare] = null;
  }

  const movingPiece = legal.piece;
  board[legal.to] = legal.promotion
    ? { color: movingPiece.color, type: legal.promotion }
    : { ...movingPiece };

  let castling = position.castling;
  if (legal.capturedSquare !== undefined) {
    castling = withoutCastlingRight(castling, legal.capturedSquare);
  }

  const dir = forwardDirection(movingPiece.color);
  const enPassant = legal.doublePush
    ? squareName(move.from + dir)
    : null;

  return {
    board,
    turn: position.turn === "w" ? "b" : "w",
    castling,
    enPassant,
    halfmove: 0,
    fullmove: position.turn === "b" ? position.fullmove + 1 : position.fullmove,
  };
}

export function makeMove(
  position: Position,
  from: number,
  to: number,
  promotion?: PromotionPiece,
): Position {
  const move = findPawnMove(position, from, to, promotion);
  if (!move) {
    throw new Error(
      `Illegal pawn move from ${squareName(from)} to ${squareName(to)}`,
    );
  }
  return applyMove(position, move);
}
