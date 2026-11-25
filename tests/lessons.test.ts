import { describe, expect, it } from "vitest";
import { isValidSquare, parseFEN } from "../src/chess/board";
import {
  getChainPawns,
  getDoubledPawns,
  getIsolatedPawns,
  getPassedPawns,
  getPawns,
  highlightSquares,
} from "../src/chess/structures";
import { lessons } from "../src/data/lessons";

describe("lesson content", () => {
  it("has unique lesson and quiz ids", () => {
    const lessonIds = lessons.map((lesson) => lesson.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);

    const questionIds = lessons.flatMap((lesson) =>
      lesson.quiz.map((question) => question.id),
    );
    expect(new Set(questionIds).size).toBe(questionIds.length);
  });

  it("uses valid FEN positions and plan arrows", () => {
    for (const lesson of lessons) {
      expect(() => parseFEN(lesson.fen)).not.toThrow();
      for (const arrow of lesson.arrows) {
        expect(isValidSquare(arrow.from)).toBe(true);
        expect(isValidSquare(arrow.to)).toBe(true);
      }
    }
  });

  it("has well-formed quiz questions", () => {
    for (const lesson of lessons) {
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(2);
      for (const question of lesson.quiz) {
        expect(question.options.length).toBeGreaterThanOrEqual(2);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.explanation.length).toBeGreaterThan(20);
      }
    }
  });

  it("highlights pawns that actually match the lesson structure", () => {
    for (const lesson of lessons) {
      const board = parseFEN(lesson.fen).board;
      const highlighted = highlightSquares(board, lesson.highlight);
      expect(highlighted.length).toBeGreaterThan(0);

      if (lesson.highlight === "isolated") {
        const isolated = new Set([
          ...getIsolatedPawns(board, "w"),
          ...getIsolatedPawns(board, "b"),
        ]);
        expect(highlighted.every((index) => isolated.has(index))).toBe(true);
      }

      if (lesson.highlight === "doubled") {
        const doubled = new Set([
          ...getDoubledPawns(board, "w"),
          ...getDoubledPawns(board, "b"),
        ]);
        expect(highlighted.every((index) => doubled.has(index))).toBe(true);
      }

      if (lesson.highlight === "passed") {
        const passed = new Set([
          ...getPassedPawns(board, "w"),
          ...getPassedPawns(board, "b"),
        ]);
        expect(highlighted.every((index) => passed.has(index))).toBe(true);
      }

      if (lesson.highlight === "chains") {
        const chainPawns = new Set([
          ...getChainPawns(board, "w"),
          ...getChainPawns(board, "b"),
        ]);
        expect(highlighted.every((index) => chainPawns.has(index))).toBe(true);
      }

      if (lesson.highlight === "all") {
        expect(highlighted).toHaveLength(
          getPawns(board, "w").length + getPawns(board, "b").length,
        );
      }
    }
  });
});
