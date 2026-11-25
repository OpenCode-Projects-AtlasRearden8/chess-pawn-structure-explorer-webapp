import { describe, expect, it } from "vitest";
import { lessons } from "../src/data/lessons";
import {
  STORAGE_KEY,
  addLabMove,
  clearProgress,
  completedLessonCount,
  emptyProgress,
  isLessonComplete,
  lessonQuizScore,
  loadProgress,
  recordAnswer,
  saveProgress,
  setLastLesson,
  totalQuizScore,
  type StorageLike,
} from "../src/ui/progress";

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe("local progress", () => {
  it("starts empty", () => {
    const storage = new MemoryStorage();
    const progress = loadProgress(storage);
    expect(progress.answers).toEqual({});
    expect(progress.lastLessonId).toBeNull();
    expect(progress.labMoves).toBe(0);
  });

  it("round-trips through storage", () => {
    const storage = new MemoryStorage();
    const progress = {
      version: 1 as const,
      answers: { "basics-capture": { choice: 1, correct: true } },
      lastLessonId: "pawn-basics",
      labMoves: 4,
    };
    saveProgress(progress, storage);
    expect(loadProgress(storage)).toEqual(progress);
  });

  it("recovers from corrupted or unexpected storage", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadProgress(storage)).toEqual(emptyProgress());

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 99,
        answers: {
          good: { choice: 1, correct: true },
          badChoice: { choice: "x", correct: true },
          badCorrect: { choice: 1, correct: "yes" },
          nullish: null,
        },
        lastLessonId: 7,
        labMoves: -3,
      }),
    );
    const progress = loadProgress(storage);
    expect(progress.version).toBe(1);
    expect(progress.answers).toEqual({ good: { choice: 1, correct: true } });
    expect(progress.lastLessonId).toBeNull();
    expect(progress.labMoves).toBe(0);
  });

  it("records answers and allows retries after a wrong answer", () => {
    const questionId = "basics-capture";
    let progress = recordAnswer(emptyProgress(), questionId, 0, false);
    expect(progress.answers[questionId]).toEqual({ choice: 0, correct: false });

    progress = recordAnswer(progress, questionId, 1, true);
    expect(progress.answers[questionId]).toEqual({ choice: 1, correct: true });
  });

  it("does not downgrade a correct answer", () => {
    const questionId = "basics-capture";
    const progress = recordAnswer(emptyProgress(), questionId, 1, true);
    const retried = recordAnswer(progress, questionId, 0, false);
    expect(retried).toBe(progress);
    expect(retried.answers[questionId]).toEqual({ choice: 1, correct: true });
  });

  it("tracks lesson completion and scores", () => {
    const lesson = lessons[0];
    expect(lesson).toBeDefined();
    if (!lesson) return;

    let progress = emptyProgress();
    expect(isLessonComplete(progress, lesson)).toBe(false);
    expect(lessonQuizScore(progress, lesson)).toEqual({
      correct: 0,
      total: lesson.quiz.length,
    });

    lesson.quiz.forEach((question) => {
      progress = recordAnswer(progress, question.id, question.answer, true);
    });

    expect(isLessonComplete(progress, lesson)).toBe(true);
    expect(lessonQuizScore(progress, lesson).correct).toBe(lesson.quiz.length);
    expect(completedLessonCount(progress, lessons)).toBe(1);

    const total = totalQuizScore(progress, lessons);
    expect(total.correct).toBe(lesson.quiz.length);
    expect(total.total).toBe(
      lessons.reduce((sum, item) => sum + item.quiz.length, 0),
    );
  });

  it("updates last lesson and lab moves immutably", () => {
    const progress = emptyProgress();
    const next = setLastLesson(progress, "passed-pawn");
    expect(progress.lastLessonId).toBeNull();
    expect(next.lastLessonId).toBe("passed-pawn");

    const moved = addLabMove(next);
    expect(next.labMoves).toBe(0);
    expect(moved.labMoves).toBe(1);
  });

  it("clears stored progress", () => {
    const storage = new MemoryStorage();
    saveProgress(
      {
        version: 1,
        answers: { "basics-capture": { choice: 1, correct: true } },
        lastLessonId: "pawn-basics",
        labMoves: 2,
      },
      storage,
    );
    const cleared = clearProgress(storage);
    expect(cleared).toEqual(emptyProgress());
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
});
