export type Color = "w" | "b";

export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export type PromotionPiece = "q" | "r" | "b" | "n";

export interface Piece {
  color: Color;
  type: PieceType;
}

export type Board = Array<Piece | null>;

export interface Position {
  board: Board;
  turn: Color;
  castling: string;
  enPassant: string | null;
  halfmove: number;
  fullmove: number;
}

export interface Move {
  from: number;
  to: number;
  piece: Piece;
  captured?: Piece;
  capturedSquare?: number;
  enPassant?: boolean;
  doublePush?: boolean;
  promotion?: PromotionPiece;
}
