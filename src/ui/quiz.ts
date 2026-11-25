import type { Lesson, QuizQuestion } from "../data/lessons";
import type { ProgressState } from "./progress";

export interface QuizHandlers {
  onAnswer: (questionId: string, choice: number, correct: boolean) => void;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function renderQuestion(
  question: QuizQuestion,
  index: number,
  progress: ProgressState,
  handlers: QuizHandlers,
): HTMLElement {
  const card = element("article", "quiz-card");
  const record = progress.answers[question.id];
  const solved = record?.correct === true;

  const header = element("div", "quiz-card-header");
  const number = element("span", "quiz-number");
  number.textContent = String(index + 1).padStart(2, "0");
  const prompt = element("h4", "quiz-prompt");
  prompt.textContent = question.prompt;
  header.append(number, prompt);
  card.append(header);

  const options = element("div", "quiz-options");
  options.setAttribute("role", "group");
  options.setAttribute("aria-label", question.prompt);

  question.options.forEach((option, optionIndex) => {
    const button = element("button", "quiz-option");
    button.type = "button";
    button.dataset.choice = String(optionIndex);

    const badge = element("span", "quiz-option-badge");
    badge.textContent = String.fromCharCode(65 + optionIndex);
    const label = element("span", "quiz-option-label");
    label.textContent = option;
    button.append(badge, label);

    if (record) {
      if (optionIndex === question.answer) button.classList.add("is-correct");
      if (optionIndex === record.choice && !record.correct) {
        button.classList.add("is-wrong");
      }
      if (optionIndex === record.choice) button.classList.add("is-chosen");
    }

    if (solved) {
      button.disabled = true;
    } else {
      button.addEventListener("click", () => {
        handlers.onAnswer(question.id, optionIndex, optionIndex === question.answer);
      });
    }

    options.append(button);
  });

  card.append(options);

  if (record) {
    const feedback = element(
      "div",
      `quiz-feedback ${record.correct ? "is-correct" : "is-wrong"}`,
    );
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");

    const verdict = element("strong", "quiz-verdict");
    verdict.textContent = record.correct
      ? "Correct."
      : "Not quite. The correct answer is highlighted; try again.";
    const explanation = element("span", "quiz-explanation");
    explanation.textContent = question.explanation;
    feedback.append(verdict, explanation);
    card.append(feedback);
  }

  return card;
}

export function renderQuiz(
  host: HTMLElement,
  lesson: Lesson,
  progress: ProgressState,
  handlers: QuizHandlers,
): void {
  host.replaceChildren();
  lesson.quiz.forEach((question, index) => {
    host.append(renderQuestion(question, index, progress, handlers));
  });
}
