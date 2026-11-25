import { describe, expect, it } from "vitest";
import { parseFEN, squareIndex, squareName } from "../src/chess/board";
import {
  getChainPawns,
  getDoubledPawns,
  getIsolatedPawns,
  getPassedPawns,
  getPawnChains,
  getPawns,
  highlightSquares,
  isDoubledPawn,
  isIsolatedPawn,
  isPassedPawn,
  pawnsByFile,
  summarizePawns,
} from "../src/chess/structures";
import type { Board } from "../src/chess/types";

function names(indexes: number[]): string[] {
  return indexes.map((index) => squareName(index)).sort();
}

function boardFrom(fen: string): Board {
  return parseFEN(fen).board;
}

const ISOLATED_FEN = "4k3/ppp2ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1";
const DOUBLED_FEN = "4k3/pp3ppp/8/8/2P5/2P5/PP3PPP/4K3 w - - 0 1";
const PASSED_FEN = "4k3/pp4pp/8/4P3/5P2/8/PP4PP/4K3 w - - 0 1";
const CHAIN_FEN = "4k3/pp3ppp/8/4P3/3P4/2P5/PP3PPP/4K3 w - - 0 1";
const MIXED_FEN = "4k3/ppp2ppp/4p3/3pP3/3P4/2P5/PP3PPP/4K3 w - - 0 1";

describe("pawn structure detection", () => {
  it("finds isolated pawns", () => {
    const board = boardFrom(ISOLATED_FEN);
    expect(names(getIsolatedPawns(board, "w"))).toEqual(["d4"]);
    expect(names(getIsolatedPawns(board, "b"))).toEqual([]);
    expect(isIsolatedPawn(board, squareIndex("d4"))).toBe(true);
  });

  it("does not call a pawn isolated when an adjacent file has a friend", () => {
    const board = boardFrom("4k3/8/8/8/3P4/8/2P5/4K3 w - - 0 1");
    expect(isIsolatedPawn(board, squareIndex("d4"))).toBe(false);
    expect(getIsolatedPawns(board, "w")).toEqual([]);
  });

  it("finds doubled pawns on the same file", () => {
    const board = boardFrom(DOUBLED_FEN);
    expect(names(getDoubledPawns(board, "w"))).toEqual(["c3", "c4"]);
    expect(isDoubledPawn(board, squareIndex("c3"))).toBe(true);
    expect(isDoubledPawn(board, squareIndex("c4"))).toBe(true);
    expect(isDoubledPawn(board, squareIndex("a2"))).toBe(false);
  });

  it("groups pawns by file", () => {
    const files = pawnsByFile(boardFrom(DOUBLED_FEN), "w");
    expect(files.get(2)?.map((index) => squareName(index))).toEqual([
      "c4",
      "c3",
    ]);
    expect(files.get(0)?.map((index) => squareName(index))).toEqual(["a2"]);
  });

  it("finds passed pawns for both colors", () => {
    const board = boardFrom(PASSED_FEN);
    expect(names(getPassedPawns(board, "w"))).toEqual(["e5"]);
    expect(getPassedPawns(board, "b")).toEqual([]);
    expect(isPassedPawn(board, squareIndex("e5"))).toBe(true);
  });

  it("treats an enemy pawn ahead on the same file as a blocker", () => {
    const board = boardFrom("4k3/8/8/3p4/3P4/8/8/4K3 w - - 0 1");
    expect(isPassedPawn(board, squareIndex("d4"))).toBe(false);
  });

  it("does not count an enemy pawn behind as a blocker", () => {
    const board = boardFrom("4k3/8/8/4P3/4p3/8/8/4K3 w - - 0 1");
    expect(isPassedPawn(board, squareIndex("e5"))).toBe(true);
  });

  it("detects a passed black pawn", () => {
    const board = boardFrom("4k3/8/8/8/4p3/8/PP4PP/4K3 b - - 0 1");
    expect(names(getPassedPawns(board, "b"))).toEqual(["e4"]);
  });

  it("finds diagonal pawn chains", () => {
    const board = boardFrom(CHAIN_FEN);
    const chains = getPawnChains(board, "w");
    expect(chains).toHaveLength(1);
    expect(names(chains[0] ?? [])).toEqual(["b2", "c3", "d4", "e5"]);
    expect(names(getChainPawns(board, "w"))).toEqual([
      "b2",
      "c3",
      "d4",
      "e5",
    ]);
  });

  it("finds a short chain for black", () => {
    const board = boardFrom(MIXED_FEN);
    const chains = getPawnChains(board, "b");
    expect(chains).toHaveLength(1);
    expect(names(chains[0] ?? [])).toEqual(["d5", "e6", "f7"]);
  });

  it("does not treat pawns on the same rank as a chain", () => {
    const board = boardFrom("4k3/8/8/8/8/8/PP6/4K3 w - - 0 1");
    expect(getPawnChains(board, "w")).toEqual([]);
    expect(getChainPawns(board, "w")).toEqual([]);
  });

  it("highlights the requested structure", () => {
    const isolated = boardFrom(ISOLATED_FEN);
    expect(names(highlightSquares(isolated, "isolated"))).toEqual(["d4"]);
    expect(highlightSquares(isolated, "none")).toEqual([]);

    const doubled = boardFrom(DOUBLED_FEN);
    expect(names(highlightSquares(doubled, "doubled"))).toEqual(["c3", "c4"]);

    const passed = boardFrom(PASSED_FEN);
    expect(names(highlightSquares(passed, "passed"))).toEqual(["e5"]);

    const chains = boardFrom(CHAIN_FEN);
    expect(names(highlightSquares(chains, "chains"))).toEqual([
      "b2",
      "c3",
      "d4",
      "e5",
    ]);

    const mixed = boardFrom(MIXED_FEN);
    expect(highlightSquares(mixed, "all")).toHaveLength(16);
  });

  it("summarizes a mixed position", () => {
    const board = boardFrom(MIXED_FEN);
    const summary = summarizePawns(board);
    expect(getPawns(board, "w")).toHaveLength(8);
    expect(getPawns(board, "b")).toHaveLength(8);
    expect(summary.isolated).toEqual([]);
    expect(summary.doubled).toEqual([]);
    expect(summary.passed.w).toEqual([]);
    expect(summary.passed.b).toEqual([]);
    expect(summary.chains.w).toHaveLength(1);
    expect(summary.chains.b).toHaveLength(1);
  });

  it("returns false for non-pawns and empty squares", () => {
    const board = boardFrom(MIXED_FEN);
    expect(isIsolatedPawn(board, squareIndex("e8"))).toBe(false);
    expect(isDoubledPawn(board, squareIndex("e1"))).toBe(false);
    expect(isPassedPawn(board, squareIndex("a3"))).toBe(false);
  });
});
