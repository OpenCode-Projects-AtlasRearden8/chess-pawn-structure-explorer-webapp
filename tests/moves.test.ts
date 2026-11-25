import { describe, expect, it } from "vitest";
import { parseFEN, pieceAt, squareIndex, squareName } from "../src/chess/board";
import {
  applyMove,
  findPawnMove,
  getAllPawnMoves,
  getPawnMoves,
  makeMove,
  movesTo,
} from "../src/chess/moves";
import type { PromotionPiece } from "../src/chess/types";

const START = "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1";

function targets(fen: string, from: string): string[] {
  const position = parseFEN(fen);
  return getPawnMoves(position, squareIndex(from))
    .map((move) => squareName(move.to))
    .sort();
}

describe("pawn move generation", () => {
  it("offers one-step and two-step advances from the starting rank", () => {
    expect(targets(START, "e2")).toEqual(["e3", "e4"]);
    expect(targets(START, "a2")).toEqual(["a3", "a4"]);
  });

  it("moves black pawns down the board", () => {
    const fen = "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 b - - 0 1";
    expect(targets(fen, "e7")).toEqual(["e5", "e6"]);
    expect(targets(fen, "h7")).toEqual(["h5", "h6"]);
  });

  it("respects the side to move", () => {
    const position = parseFEN(
      "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 b - - 0 1",
    );
    expect(getPawnMoves(position, squareIndex("e2"))).toEqual([]);
  });

  it("does not move through or onto friendly pieces", () => {
    expect(targets("4k3/8/8/8/8/4P3/4P3/4K3 w - - 0 1", "e2")).toEqual([]);
    expect(targets("4k3/8/8/8/4p3/8/4P3/4K3 w - - 0 1", "e2")).toEqual([
      "e3",
    ]);
  });

  it("captures diagonally but not forward", () => {
    const fen = "4k3/8/8/2p1p3/3P4/8/8/4K3 w - - 0 1";
    const position = parseFEN(fen);
    const moves = getPawnMoves(position, squareIndex("d4"));
    expect(moves.map((move) => squareName(move.to)).sort()).toEqual([
      "c5",
      "d5",
      "e5",
    ]);
    const capture = moves.find((move) => move.to === squareIndex("e5"));
    expect(capture?.captured).toEqual({ color: "b", type: "p" });
    expect(capture?.capturedSquare).toBe(squareIndex("e5"));
  });

  it("never wraps around the edge of the board", () => {
    expect(targets("4k3/8/8/8/8/1p6/P7/4K3 w - - 0 1", "a2")).toEqual([
      "a3",
      "a4",
      "b3",
    ]);
    expect(targets("4k3/8/8/8/8/6p1/7P/4K3 w - - 0 1", "h2")).toEqual([
      "g3",
      "h3",
      "h4",
    ]);
  });

  it("generates all four promotions", () => {
    const position = parseFEN("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const moves = getPawnMoves(position, squareIndex("a7"));
    expect(moves).toHaveLength(4);
    expect(moves.every((move) => move.to === squareIndex("a8"))).toBe(true);
    expect(new Set(moves.map((move) => move.promotion))).toEqual(
      new Set<PromotionPiece>(["q", "r", "b", "n"]),
    );
  });

  it("handles promotion captures", () => {
    const position = parseFEN("r3k3/1P6/8/8/8/8/8/4K3 w - - 0 1");
    const moves = getPawnMoves(position, squareIndex("b7"));
    const captures = moves.filter((move) => move.to === squareIndex("a8"));
    expect(captures).toHaveLength(4);
    expect(captures.every((move) => move.captured?.type === "r")).toBe(true);
    expect(captures.every((move) => move.promotion !== undefined)).toBe(true);
  });

  it("allows en passant for both colors", () => {
    const white = parseFEN("4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 1");
    const whiteMove = getPawnMoves(white, squareIndex("d5")).find(
      (move) => move.enPassant,
    );
    expect(whiteMove?.to).toBe(squareIndex("e6"));
    expect(whiteMove?.capturedSquare).toBe(squareIndex("e5"));

    const black = parseFEN("4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1");
    const blackMove = getPawnMoves(black, squareIndex("d4")).find(
      (move) => move.enPassant,
    );
    expect(blackMove?.to).toBe(squareIndex("e3"));
    expect(blackMove?.capturedSquare).toBe(squareIndex("e4"));
  });

  it("requires an enemy pawn for en passant", () => {
    const position = parseFEN("4k3/8/8/3P4/8/8/8/4K3 w - e6 0 1");
    expect(
      getPawnMoves(position, squareIndex("d5")).some((move) => move.enPassant),
    ).toBe(false);
  });

  it("only generates pawn moves for the side to move", () => {
    const position = parseFEN(START);
    const moves = getAllPawnMoves(position);
    expect(moves).toHaveLength(16);
    expect(moves.every((move) => move.piece.color === "w")).toBe(true);
  });

  it("returns multiple moves for promotion targets", () => {
    const position = parseFEN("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    expect(movesTo(position, squareIndex("a7"), squareIndex("a8"))).toHaveLength(
      4,
    );
    expect(
      findPawnMove(position, squareIndex("a7"), squareIndex("a8")),
    ).toBeNull();
    expect(
      findPawnMove(position, squareIndex("a7"), squareIndex("a8"), "n")
        ?.promotion,
    ).toBe("n");
  });
});

describe("applying pawn moves", () => {
  it("updates the board, turn, and en passant target after a double push", () => {
    const start = parseFEN(START);
    const afterWhite = makeMove(start, squareIndex("e2"), squareIndex("e4"));
    expect(pieceAt(afterWhite.board, squareIndex("e4"))).toEqual({
      color: "w",
      type: "p",
    });
    expect(pieceAt(afterWhite.board, squareIndex("e2"))).toBeNull();
    expect(afterWhite.turn).toBe("b");
    expect(afterWhite.enPassant).toBe("e3");
    expect(afterWhite.fullmove).toBe(1);

    const afterBlack = makeMove(
      afterWhite,
      squareIndex("e7"),
      squareIndex("e5"),
    );
    expect(afterBlack.turn).toBe("w");
    expect(afterBlack.enPassant).toBe("e6");
    expect(afterBlack.fullmove).toBe(2);
  });

  it("removes the captured pawn on an en passant move", () => {
    const position = parseFEN("4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 1");
    const next = makeMove(position, squareIndex("d5"), squareIndex("e6"));
    expect(pieceAt(next.board, squareIndex("d5"))).toBeNull();
    expect(pieceAt(next.board, squareIndex("e5"))).toBeNull();
    expect(pieceAt(next.board, squareIndex("e6"))).toEqual({
      color: "w",
      type: "p",
    });
    expect(next.enPassant).toBeNull();
  });

  it("handles black en passant captures", () => {
    const position = parseFEN("4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1");
    const next = makeMove(position, squareIndex("d4"), squareIndex("e3"));
    expect(pieceAt(next.board, squareIndex("e4"))).toBeNull();
    expect(pieceAt(next.board, squareIndex("e3"))).toEqual({
      color: "b",
      type: "p",
    });
    expect(next.turn).toBe("w");
  });

  it("promotes to the requested piece", () => {
    const position = parseFEN("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const next = makeMove(
      position,
      squareIndex("a7"),
      squareIndex("a8"),
      "n",
    );
    expect(pieceAt(next.board, squareIndex("a8"))).toEqual({
      color: "w",
      type: "n",
    });
    expect(next.turn).toBe("b");
  });

  it("updates castling rights when a rook is captured", () => {
    const position = parseFEN("4k2r/6P1/8/8/8/8/8/4K3 w k - 0 1");
    const next = makeMove(
      position,
      squareIndex("g7"),
      squareIndex("h8"),
      "q",
    );
    expect(pieceAt(next.board, squareIndex("h8"))).toEqual({
      color: "w",
      type: "q",
    });
    expect(next.castling).toBe("-");
  });

  it("rejects illegal moves and wrong turns", () => {
    const start = parseFEN(START);
    expect(() =>
      makeMove(start, squareIndex("e2"), squareIndex("e5")),
    ).toThrow(/Illegal pawn move/);
    expect(() =>
      makeMove(start, squareIndex("e7"), squareIndex("e5")),
    ).toThrow(/Illegal pawn move/);
    expect(() =>
      makeMove(start, squareIndex("e2"), squareIndex("e4"), "q"),
    ).toThrow(/Illegal pawn move/);
  });

  it("does not mutate the original position", () => {
    const start = parseFEN(START);
    const original = parseFEN(START);
    makeMove(start, squareIndex("e2"), squareIndex("e4"));
    expect(start.board).toEqual(original.board);
    expect(start.turn).toBe("w");
  });

  it("validates through applyMove as well", () => {
    const start = parseFEN(START);
    const move = getPawnMoves(start, squareIndex("e2")).find(
      (candidate) => candidate.to === squareIndex("e4"),
    );
    expect(move).toBeDefined();
    if (!move) return;
    expect(applyMove(start, move).turn).toBe("b");
    expect(() =>
      applyMove(start, { ...move, to: squareIndex("e5") }),
    ).toThrow(/Illegal pawn move/);
  });
});
