import "./styles.css";
import { parseFEN, pieceAt, squareIndex, squareName } from "./chess/board";
import { applyMove, findPawnMove, getPawnMoves, movesTo } from "./chess/moves";
import {
  highlightSquares,
  summarizePawns,
  type HighlightKind,
} from "./chess/structures";
import type { Position, PromotionPiece } from "./chess/types";
import { lessons } from "./data/lessons";
import { PawnBoard, type BoardArrow, type BoardState } from "./ui/board";
import {
  addLabMove,
  clearProgress,
  completedLessonCount,
  isLessonComplete,
  lessonQuizScore,
  loadProgress,
  recordAnswer,
  saveProgress,
  setLastLesson,
  totalQuizScore,
  type ProgressState,
} from "./ui/progress";
import { renderQuiz } from "./ui/quiz";

const HIGHLIGHT_LABELS: Record<HighlightKind, string> = {
  isolated: "Isolated pawns",
  doubled: "Doubled pawns",
  passed: "Passed pawns",
  chains: "Pawn chain",
  all: "Every pawn",
  none: "No structure highlight",
};

const LAB_START_FEN = "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1";

function must<T extends Element>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing required element: ${selector}`);
  return node;
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const positionCache = new Map<string, Position>();

function positionFor(fen: string): Position {
  const cached = positionCache.get(fen);
  if (cached) return cached;
  const position = parseFEN(fen);
  positionCache.set(fen, position);
  return position;
}

function lessonPosition(lessonId: string): Position {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) throw new Error(`Unknown lesson: ${lessonId}`);
  return positionFor(lesson.fen);
}

function arrowsFor(lessonId: string): BoardArrow[] {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) return [];
  return lesson.arrows.map((arrow) => ({
    from: squareIndex(arrow.from),
    to: squareIndex(arrow.to),
  }));
}

function lessonBoardState(
  lessonId: string,
  showHighlights: boolean,
  showArrows: boolean,
): BoardState {
  const position = lessonPosition(lessonId);
  const lesson = lessons.find((item) => item.id === lessonId);
  return {
    position,
    highlights:
      showHighlights && lesson
        ? highlightSquares(position.board, lesson.highlight)
        : [],
    arrows: showArrows ? arrowsFor(lessonId) : [],
    selected: null,
    legalTargets: [],
    lastMove: null,
    interactive: false,
  };
}

function labStartPosition(): Position {
  return positionFor(LAB_START_FEN);
}

function uniqueTargets(position: Position, from: number): number[] {
  return [...new Set(getPawnMoves(position, from).map((move) => move.to))];
}

function hintSquares(position: Position): number[] {
  const summary = summarizePawns(position.board);
  return [
    ...new Set([
      ...summary.isolated,
      ...summary.doubled,
      ...summary.passed.w,
      ...summary.passed.b,
      ...summary.chains.w.flat(),
      ...summary.chains.b.flat(),
    ]),
  ];
}

let progress: ProgressState = loadProgress();

const savedIndex = lessons.findIndex(
  (lesson) => lesson.id === progress.lastLessonId,
);
let currentIndex = savedIndex >= 0 ? savedIndex : 0;

let showHighlights = true;
let showArrows = true;

const heroScore = must<HTMLElement>("#hero-score");
const heroBar = must<HTMLElement>("#hero-progress-bar");
const heroTrack = must<HTMLElement>("#hero-progress-track");
const heroCopy = must<HTMLElement>("#hero-progress-copy");
const sidebarLabel = must<HTMLElement>("#sidebar-progress-label");
const sidebarBar = must<HTMLElement>("#sidebar-progress-bar");
const sidebarTrack = must<HTMLElement>("#sidebar-progress-track");
const sidebarCopy = must<HTMLElement>("#sidebar-progress-copy");

const lessonPanel = must<HTMLElement>("#lesson-panel");
const lessonKicker = must<HTMLElement>("#lesson-kicker");
const lessonTitle = must<HTMLElement>("#lesson-title");
const lessonSummary = must<HTMLElement>("#lesson-summary");
const lessonScore = must<HTMLElement>("#lesson-score");
const lessonPoints = must<HTMLUListElement>("#lesson-points");
const lessonPlan = must<HTMLElement>("#lesson-plan");
const lessonCaption = must<HTMLElement>("#lesson-caption");
const quizHost = must<HTMLElement>("#quiz-host");
const quizProgress = must<HTMLElement>("#quiz-progress");
const lessonNav = must<HTMLOListElement>("#lesson-nav");
const prevButton = must<HTMLButtonElement>("#prev-lesson");
const nextButton = must<HTMLButtonElement>("#next-lesson");
const toggleHighlight = must<HTMLButtonElement>("#toggle-highlight");
const toggleArrows = must<HTMLButtonElement>("#toggle-arrows");
const resetProgressButton = must<HTMLButtonElement>("#reset-progress");

const lessonBoardHost = must<HTMLElement>("#lesson-board-host");
const lessonBoard = new PawnBoard(
  lessonBoardHost,
  lessonBoardState(lessons[currentIndex]?.id ?? "pawn-basics", true, true),
);

const labBoardHost = must<HTMLElement>("#lab-board-host");
const labTurn = must<HTMLElement>("#lab-turn");
const labMoveCount = must<HTMLElement>("#lab-move-count");
const labUndoButton = must<HTMLButtonElement>("#lab-undo");
const labResetButton = must<HTMLButtonElement>("#lab-reset");
const labHintsButton = must<HTMLButtonElement>("#lab-hints");
const labPromotion = must<HTMLElement>("#lab-promotion");
const labPromoCancelled = must<HTMLButtonElement>("#lab-promo-cancel");
const labSummaryList = must<HTMLElement>("#lab-summary-list");

let labPosition = labStartPosition();
let labHistory: Array<{
  position: Position;
  lastMove: { from: number; to: number } | null;
}> = [];
let labSelected: number | null = null;
let labTargets: number[] = [];
let labLastMove: { from: number; to: number } | null = null;
let labPendingPromotion: { from: number; to: number } | null = null;
let labShowHints = false;

function setPressed(button: HTMLButtonElement, pressed: boolean): void {
  button.setAttribute("aria-pressed", String(pressed));
  button.classList.toggle("is-on", pressed);
}

function updateProgressSummary(): void {
  const complete = completedLessonCount(progress, lessons);
  const total = lessons.length;
  const quiz = totalQuizScore(progress, lessons);
  const percent = total === 0 ? 0 : Math.round((complete / total) * 100);

  heroScore.textContent = `${complete} / ${total}`;
  heroBar.style.width = `${percent}%`;
  heroTrack.setAttribute("aria-valuemax", String(total));
  heroTrack.setAttribute("aria-valuenow", String(complete));

  const completeText =
    complete === total
      ? `Tour complete! ${quiz.correct} of ${quiz.total} quiz answers correct.`
      : `${complete} of ${total} lessons complete \u00b7 ${quiz.correct} / ${quiz.total} quiz answers correct`;
  heroCopy.textContent = completeText;

  sidebarLabel.textContent = `${complete} / ${total}`;
  sidebarBar.style.width = `${percent}%`;
  sidebarTrack.setAttribute("role", "progressbar");
  sidebarTrack.setAttribute("aria-valuemin", "0");
  sidebarTrack.setAttribute("aria-valuemax", String(total));
  sidebarTrack.setAttribute("aria-valuenow", String(complete));
  sidebarCopy.textContent = `${complete} of ${total} lessons complete`;
}

function buildLessonNav(): void {
  lessonNav.replaceChildren();
  lessons.forEach((lesson, index) => {
    const item = make("li", "lesson-nav-item-wrap");
    const button = make("button", "lesson-nav-item");
    button.type = "button";

    const number = make(
      "span",
      "nav-number",
      String(index + 1).padStart(2, "0"),
    );
    const text = make("span", "nav-text");
    const title = make("span", "nav-title", lesson.title);
    const kicker = make("span", "nav-kicker", lesson.kicker);
    text.append(title, kicker);

    const status = make("span", "nav-status");
    status.setAttribute("aria-hidden", "true");

    button.append(number, text, status);
    button.addEventListener("click", () => goToLesson(index));
    item.append(button);
    lessonNav.append(item);
  });
}

function updateNav(): void {
  const buttons = lessonNav.querySelectorAll<HTMLButtonElement>(
    ".lesson-nav-item",
  );
  buttons.forEach((button, index) => {
    const lesson = lessons[index];
    if (!lesson) return;
    const complete = isLessonComplete(progress, lesson);
    button.classList.toggle("is-active", index === currentIndex);
    button.classList.toggle("is-complete", complete);
    if (index === currentIndex) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
    const status = button.querySelector<HTMLElement>(".nav-status");
    if (status) status.textContent = complete ? "\u2713" : "";
    const score = lessonQuizScore(progress, lesson);
    button.setAttribute(
      "aria-label",
      `${lesson.title}. ${lesson.kicker}. ${score.correct} of ${score.total} quiz answers correct${complete ? ", complete" : ""}.`,
    );
  });
}

function updateLessonMeta(): void {
  const lesson = lessons[currentIndex];
  if (!lesson) return;
  const score = lessonQuizScore(progress, lesson);
  lessonScore.textContent = `${score.correct} / ${score.total} quiz correct`;
  quizProgress.textContent =
    score.correct === score.total
      ? "Complete"
      : `${score.correct} of ${score.total} correct`;
}

function updateLessonCaption(): void {
  const lesson = lessons[currentIndex];
  if (!lesson) return;
  if (!showHighlights) {
    lessonCaption.textContent =
      "Structure highlight is off. Turn it on to see the pawns this lesson is about.";
    return;
  }
  const position = lessonPosition(lesson.id);
  const squares = highlightSquares(position.board, lesson.highlight);
  const names = squares.map((index) => squareName(index)).join(", ");
  lessonCaption.textContent =
    squares.length === 0
      ? `${HIGHLIGHT_LABELS[lesson.highlight]}.`
      : `${HIGHLIGHT_LABELS[lesson.highlight]}: ${names}.`;
}

function updateLessonBoard(): void {
  const lesson = lessons[currentIndex];
  if (!lesson) return;
  lessonBoard.update(lessonBoardState(lesson.id, showHighlights, showArrows));
  updateLessonCaption();
}

function handleAnswer(
  questionId: string,
  choice: number,
  correct: boolean,
): void {
  const lesson = lessons[currentIndex];
  if (!lesson) return;
  const next = recordAnswer(progress, questionId, choice, correct);
  if (next !== progress) {
    progress = setLastLesson(next, lesson.id);
    saveProgress(progress);
  }
  renderQuiz(quizHost, lesson, progress, { onAnswer: handleAnswer });
  updateLessonMeta();
  updateNav();
  updateProgressSummary();
}

function renderLesson(): void {
  const lesson = lessons[currentIndex];
  if (!lesson) return;

  lessonKicker.textContent = lesson.kicker;
  lessonTitle.textContent = lesson.title;
  lessonSummary.textContent = lesson.summary;

  lessonPoints.replaceChildren();
  for (const point of lesson.points) {
    lessonPoints.append(make("li", undefined, point));
  }
  lessonPlan.textContent = lesson.plan;

  updateLessonBoard();
  updateLessonMeta();
  renderQuiz(quizHost, lesson, progress, { onAnswer: handleAnswer });

  prevButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === lessons.length - 1;

  updateNav();
  updateProgressSummary();
}

function goToLesson(index: number): void {
  if (index < 0 || index >= lessons.length || index === currentIndex) return;
  const lesson = lessons[index];
  if (!lesson) return;
  currentIndex = index;
  progress = setLastLesson(progress, lesson.id);
  saveProgress(progress);
  renderLesson();
  if (window.matchMedia("(max-width: 920px)").matches) {
    lessonPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  lessonPanel.focus({ preventScroll: true });
}

function syncLabStatus(): void {
  labTurn.textContent =
    labPosition.turn === "w" ? "White to move" : "Black to move";
  labTurn.dataset.turn = labPosition.turn;
  labMoveCount.textContent = `${progress.labMoves} lab ${
    progress.labMoves === 1 ? "move" : "moves"
  }`;
  labUndoButton.disabled = labHistory.length === 0;
}

function renderLabSummary(): void {
  const summary = summarizePawns(labPosition.board);
  const rows: Array<[string, string]> = [
    ["Isolated", String(summary.isolated.length)],
    ["Doubled", String(summary.doubled.length)],
    [
      "Passed",
      `${summary.passed.w.length} white \u00b7 ${summary.passed.b.length} black`,
    ],
    [
      "Chains",
      `${summary.chains.w.length} white \u00b7 ${summary.chains.b.length} black`,
    ],
  ];

  labSummaryList.replaceChildren();
  for (const [label, value] of rows) {
    labSummaryList.append(make("dt", undefined, label));
    labSummaryList.append(make("dd", undefined, value));
  }
}

function renderLab(): void {
  labBoard.update({
    position: labPosition,
    highlights: labShowHints ? hintSquares(labPosition) : [],
    arrows: [],
    selected: labSelected,
    legalTargets: labTargets,
    lastMove: labLastMove,
    interactive: true,
  });
  syncLabStatus();
  renderLabSummary();
}

function hidePromotion(): void {
  labPromotion.hidden = true;
  labPendingPromotion = null;
}

function showPromotion(): void {
  labPromotion.hidden = false;
  const first = labPromotion.querySelector<HTMLButtonElement>("button");
  first?.focus();
}

function commitLabMove(move: ReturnType<typeof findPawnMove>): void {
  if (!move) return;
  labHistory.push({ position: labPosition, lastMove: labLastMove });
  labPosition = applyMove(labPosition, move);
  labLastMove = { from: move.from, to: move.to };
  labSelected = null;
  labTargets = [];
  hidePromotion();
  progress = addLabMove(progress);
  saveProgress(progress);
  renderLab();
}

function handleLabClick(index: number): void {
  if (labPendingPromotion) return;

  if (labSelected !== null) {
    const candidates = movesTo(labPosition, labSelected, index);
    if (candidates.length > 1) {
      labPendingPromotion = { from: labSelected, to: index };
      showPromotion();
      return;
    }
    if (candidates.length === 1) {
      commitLabMove(candidates[0] ?? null);
      return;
    }
  }

  const piece = pieceAt(labPosition.board, index);
  if (piece && piece.type === "p" && piece.color === labPosition.turn) {
    if (labSelected === index) {
      labSelected = null;
      labTargets = [];
    } else {
      labSelected = index;
      labTargets = uniqueTargets(labPosition, index);
    }
  } else {
    labSelected = null;
    labTargets = [];
  }
  renderLab();
}

const labBoard = new PawnBoard(
  labBoardHost,
  {
    position: labPosition,
    highlights: [],
    arrows: [],
    selected: null,
    legalTargets: [],
    lastMove: null,
    interactive: true,
  },
  handleLabClick,
);

buildLessonNav();
setPressed(toggleHighlight, showHighlights);
setPressed(toggleArrows, showArrows);
renderLesson();
renderLab();

toggleHighlight.addEventListener("click", () => {
  showHighlights = !showHighlights;
  setPressed(toggleHighlight, showHighlights);
  updateLessonBoard();
});

toggleArrows.addEventListener("click", () => {
  showArrows = !showArrows;
  setPressed(toggleArrows, showArrows);
  updateLessonBoard();
});

prevButton.addEventListener("click", () => goToLesson(currentIndex - 1));
nextButton.addEventListener("click", () => goToLesson(currentIndex + 1));

resetProgressButton.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Reset all lesson progress and quiz answers? This cannot be undone.",
  );
  if (!confirmed) return;
  progress = clearProgress();
  currentIndex = 0;
  renderLesson();
  syncLabStatus();
});

labUndoButton.addEventListener("click", () => {
  const previous = labHistory.pop();
  if (!previous) return;
  labPosition = previous.position;
  labLastMove = previous.lastMove;
  labSelected = null;
  labTargets = [];
  hidePromotion();
  renderLab();
});

labResetButton.addEventListener("click", () => {
  labPosition = labStartPosition();
  labHistory = [];
  labSelected = null;
  labTargets = [];
  labLastMove = null;
  hidePromotion();
  renderLab();
});

labHintsButton.addEventListener("click", () => {
  labShowHints = !labShowHints;
  setPressed(labHintsButton, labShowHints);
  renderLab();
});

labPromotion
  .querySelectorAll<HTMLButtonElement>("[data-promo]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      if (!labPendingPromotion) return;
      const value = button.dataset.promo;
      if (value !== "q" && value !== "r" && value !== "b" && value !== "n") {
        return;
      }
      const promotion = value as PromotionPiece;
      const move = findPawnMove(
        labPosition,
        labPendingPromotion.from,
        labPendingPromotion.to,
        promotion,
      );
      if (move) {
        commitLabMove(move);
      } else {
        hidePromotion();
        renderLab();
      }
    });
  });

labPromoCancelled.addEventListener("click", () => {
  labSelected = null;
  labTargets = [];
  hidePromotion();
  renderLab();
});

