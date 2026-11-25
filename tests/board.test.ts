import { describe, expect, it } from "vitest";
import {
  findKing,
  isValidSquare,
  parseFEN,
  pieceAt,
  squareIndex,
  squareName,
  toFEN,
} from "../src/chess/board";

describe("square helpers", () => {
  it("round-trips every square index and name", () => {
    for (let index = 0; index < 64; index += 1) {
      expect(squareIndex(squareName(index))).toBe(index);
    }
  });

  it("maps the corners correctly", () => {
    expect(squareName(0)).toBe("a8");
    expect(squareName(7)).toBe("h8");
    expect(squareName(56)).toBe("a1");
    expect(squareName(63)).toBe("h1");
  });

  it("validates square names", () => {
    expect(isValidSquare("e4")).toBe(true);
    expect(isValidSquare("a1")).toBe(true);
    expect(isValidSquare("h8")).toBe(true);
    expect(isValidSquare("i4")).toBe(false);
    expect(isValidSquare("e9")).toBe(false);
    expect(isValidSquare("e0")).toBe(false);
    expect(isValidSquare("")).toBe(false);
    expect(isValidSquare("e44")).toBe(false);
  });

  it("throws for invalid square names and indexes", () => {
    expect(() => squareIndex("z9")).toThrow(/Invalid square name/);
    expect(() => squareName(64)).toThrow(/0 to 63/);
    expect(() => squareName(-1)).toThrow(/0 to 63/);
    expect(() => squareName(1.5)).toThrow(/0 to 63/);
  });
});

describe("parseFEN", () => {
  it("parses an empty board with defaults", () => {
    const position = parseFEN("8/8/8/8/8/8/8/8 w - - 0 1");
    expect(position.board).toHaveLength(64);
    expect(position.board.every((piece) => piece === null)).toBe(true);
    expect(position.turn).toBe("w");
    expect(position.castling).toBe("-");
    expect(position.enPassant).toBeNull();
    expect(position.halfmove).toBe(0);
    expect(position.fullmove).toBe(1);
  });

  it("parses pieces, turn, castling, en passant, and clocks", () => {
    const position = parseFEN(
      "r3k2r/8/8/8/8/8/8/R3K2R b KQkq e3 12 34",
    );
    expect(pieceAt(position.board, squareIndex("a8"))).toEqual({
      color: "b",
      type: "r",
    });
    expect(pieceAt(position.board, squareIndex("e1"))).toEqual({
      color: "w",
      type: "k",
    });
    expect(pieceAt(position.board, squareIndex("e8"))).toEqual({
      color: "b",
      type: "k",
    });
    expect(position.turn).toBe("b");
    expect(position.castling).toBe("KQkq");
    expect(position.enPassant).toBe("e3");
    expect(position.halfmove).toBe(12);
    expect(position.fullmove).toBe(34);
  });

  it("uses sensible defaults for omitted optional fields", () => {
    const position = parseFEN("8/8/8/8/8/8/8/8");
    expect(position.turn).toBe("w");
    expect(position.castling).toBe("-");
    expect(position.enPassant).toBeNull();
    expect(position.fullmove).toBe(1);
  });

  it("rejects malformed FEN strings", () => {
    expect(() => parseFEN("")).toThrow(/empty/i);
    expect(() => parseFEN("8/8/8/8/8/8/8 w - - 0 1")).toThrow(/8 ranks/);
    expect(() => parseFEN("45/8/8/8/8/8/8/8 w - - 0 1")).toThrow(/8 files/);
    expect(() => parseFEN("8/8/8/8/8/8/8/8 x - - 0 1")).toThrow(
      /active color/,
    );
    expect(() => parseFEN("8/8/8/8/8/8/8/8 w Z - 0 1")).toThrow(/castling/);
    expect(() => parseFEN("8/8/8/8/8/8/8/8 w - z9 0 1")).toThrow(
      /en passant/,
    );
    expect(() => parseFEN("8/8/8/8/8/8/8/8 w - - x 1")).toThrow(
      /non-negative integers/,
    );
    expect(() => parseFEN("4k3/8/8/8/8/8/8/4K2X w - - 0 1")).toThrow(
      /Invalid piece/,
    );
  });

  it("round-trips through toFEN", () => {
    const fen = "4k3/pp3ppp/8/4P3/3P4/2P5/PP3PPP/4K3 w - - 0 1";
    expect(toFEN(parseFEN(fen))).toBe(fen);
  });

  it("finds kings", () => {
    const position = parseFEN("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(findKing(position.board, "w")).toBe(squareIndex("e1"));
    expect(findKing(position.board, "b")).toBe(squareIndex("e8"));
    expect(findKing(parseFEN("8/8/8/8/8/8/8/8 w - - 0 1").board, "w")).toBe(
      null,
    );
  });
});
