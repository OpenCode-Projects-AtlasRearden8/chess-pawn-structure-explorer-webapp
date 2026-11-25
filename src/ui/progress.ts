import type { Lesson } from "../data/lessons";

export const STORAGE_KEY = "asdale-pawn-structures-progress-v1";

export interface AnswerRecord {
  choice: number;
  correct: boolean;
}

export interface ProgressState {
  version: 1;
  answers: Record<string, AnswerRecord>;
  lastLessonId: string | null;
  labMoves: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function emptyProgress(): ProgressState {
  return {
    version: 1,
    answers: {},
    lastLessonId: null,
    labMoves: 0,
  };
}

export function browserStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isAnswerRecord(value: unknown): value is AnswerRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.choice === "number" &&
    Number.isInteger(record.choice) &&
    record.choice >= 0 &&
    typeof record.correct === "boolean"
  );
}

export function loadProgress(
  storage: StorageLike | null = browserStorage(),
): ProgressState {
  if (!storage) return emptyProgress();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return emptyProgress();

    const data = parsed as Record<string, unknown>;
    const answers: Record<string, AnswerRecord> = {};
    if (typeof data.answers === "object" && data.answers !== null) {
      for (const [id, record] of Object.entries(
        data.answers as Record<string, unknown>,
      )) {
        if (isAnswerRecord(record)) {
          answers[id] = { choice: record.choice, correct: record.correct };
        }
      }
    }

    return {
      version: 1,
      answers,
      lastLessonId:
        typeof data.lastLessonId === "string" ? data.lastLessonId : null,
      labMoves:
        typeof data.labMoves === "number" &&
        Number.isInteger(data.labMoves) &&
        data.labMoves >= 0
          ? data.labMoves
          : 0,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(
  progress: ProgressState,
  storage: StorageLike | null = browserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable or full. The app still works for this session.
  }
}

export function clearProgress(
  storage: StorageLike | null = browserStorage(),
): ProgressState {
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }
  return emptyProgress();
}

export function recordAnswer(
  progress: ProgressState,
  questionId: string,
  choice: number,
  correct: boolean,
): ProgressState {
  const existing = progress.answers[questionId];
  if (existing?.correct) return progress;

  return {
    ...progress,
    answers: {
      ...progress.answers,
      [questionId]: { choice, correct },
    },
  };
}

export function setLastLesson(
  progress: ProgressState,
  lessonId: string,
): ProgressState {
  return { ...progress, lastLessonId: lessonId };
}

export function addLabMove(progress: ProgressState): ProgressState {
  return { ...progress, labMoves: progress.labMoves + 1 };
}

export function lessonQuizScore(
  progress: ProgressState,
  lesson: Lesson,
): { correct: number; total: number } {
  const correct = lesson.quiz.filter(
    (question) => progress.answers[question.id]?.correct === true,
  ).length;
  return { correct, total: lesson.quiz.length };
}

export function isLessonComplete(
  progress: ProgressState,
  lesson: Lesson,
): boolean {
  return lesson.quiz.every(
    (question) => progress.answers[question.id]?.correct === true,
  );
}

export function completedLessonCount(
  progress: ProgressState,
  lessonList: Lesson[],
): number {
  return lessonList.filter((lesson) => isLessonComplete(progress, lesson))
    .length;
}

export function totalQuizScore(
  progress: ProgressState,
  lessonList: Lesson[],
): { correct: number; total: number } {
  let correct = 0;
  let total = 0;
  for (const lesson of lessonList) {
    const score = lessonQuizScore(progress, lesson);
    correct += score.correct;
    total += score.total;
  }
  return { correct, total };
}
