import type { Board, Color, Piece, PieceType, Position } from "./types";

export const FILES = "abcdefgh";
export const PIECE_TYPES: readonly PieceType[] = [
  "p",
  "n",
  "b",
  "r",
  "q",
  "k",
];

export function isValidSquare(name: string): boolean {
  return /^[a-h][1-8]$/.test(name);
}

export function squareName(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index > 63) {
    throw new RangeError(`Square index must be an integer from 0 to 63, got ${index}`);
  }
  const file = FILES[index % 8];
  const rank = 8 - Math.floor(index / 8);
  return `${file}${rank}`;
}

export function squareIndex(name: string): number {
  if (!isValidSquare(name)) {
    throw new RangeError(`Invalid square name: "${name}"`);
  }
  const file = FILES.indexOf(name[0] ?? "");
  const rank = Number(name[1]);
  return (8 - rank) * 8 + file;
}

export function fileOf(index: number): number {
  return index % 8;
}

export function rankOf(index: number): number {
  return 8 - Math.floor(index / 8);
}

export function pieceAt(board: Board, index: number): Piece | null {
  return board[index] ?? null;
}

export function cloneBoard(board: Board): Board {
  return board.map((piece) => (piece ? { ...piece } : null));
}

function pieceFromFenChar(char: string): Piece | null {
  if (char === " ") return null;
  const lower = char.toLowerCase();
  if (!/^[pnbrqk]$/.test(lower)) {
    throw new Error(`Invalid piece character in FEN: "${char}"`);
  }
  return {
    color: char === lower ? "b" : "w",
    type: lower as PieceType,
  };
}

export function parseFEN(fen: string): Position {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 1 || !parts[0]) {
    throw new Error("FEN is empty");
  }

  const boardPart = parts[0];
  const ranks = boardPart.split("/");
  if (ranks.length !== 8) {
    throw new Error(`FEN board must have 8 ranks, received ${ranks.length}`);
  }

  const board: Board = [];
  for (const [rankIndex, rank] of ranks.entries()) {
    let fileCount = 0;
    for (const char of rank) {
      if (/^[1-8]$/.test(char)) {
        const empty = Number(char);
        fileCount += empty;
        for (let i = 0; i < empty; i += 1) board.push(null);
      } else {
        const piece = pieceFromFenChar(char);
        if (!piece) {
          throw new Error(`Invalid character in FEN rank ${8 - rankIndex}: "${char}"`);
        }
        board.push(piece);
        fileCount += 1;
      }
    }
    if (fileCount !== 8) {
      throw new Error(
        `FEN rank ${8 - rankIndex} must describe 8 files, received ${fileCount}`,
      );
    }
  }

  const turnPart = parts[1] ?? "w";
  if (turnPart !== "w" && turnPart !== "b") {
    throw new Error(`Invalid active color in FEN: "${turnPart}"`);
  }

  const castling = parts[2] ?? "-";
  if (!/^(-|[KQkq]{1,4})$/.test(castling)) {
    throw new Error(`Invalid castling field in FEN: "${castling}"`);
  }

  const enPassantPart = parts[3] ?? "-";
  const enPassant =
    enPassantPart === "-"
      ? null
      : (() => {
          if (!isValidSquare(enPassantPart)) {
            throw new Error(`Invalid en passant square in FEN: "${enPassantPart}"`);
          }
          return enPassantPart;
        })();

  const halfmovePart = parts[4] ?? "0";
  const fullmovePart = parts[5] ?? "1";
  if (!/^\d+$/.test(halfmovePart) || !/^\d+$/.test(fullmovePart)) {
    throw new Error("FEN halfmove and fullmove fields must be non-negative integers");
  }

  return {
    board,
    turn: turnPart as Color,
    castling,
    enPassant,
    halfmove: Number(halfmovePart),
    fullmove: Math.max(1, Number(fullmovePart)),
  };
}

export function toFEN(position: Position): string {
  const ranks: string[] = [];
  for (let rank = 0; rank < 8; rank += 1) {
    let rankText = "";
    let empty = 0;
    for (let file = 0; file < 8; file += 1) {
      const piece = pieceAt(position.board, rank * 8 + file);
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        rankText += String(empty);
        empty = 0;
      }
      const letter =
        piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      rankText += letter;
    }
    if (empty > 0) rankText += String(empty);
    ranks.push(rankText);
  }
  return [
    ranks.join("/"),
    position.turn,
    position.castling || "-",
    position.enPassant ?? "-",
    String(position.halfmove),
    String(position.fullmove),
  ].join(" ");
}

export function findKing(board: Board, color: Color): number | null {
  for (let i = 0; i < board.length; i += 1) {
    const piece = pieceAt(board, i);
    if (piece && piece.color === color && piece.type === "k") return i;
  }
  return null;
}
