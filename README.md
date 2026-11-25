# Pawn Structure Explorer

A beginner-friendly, local-first web app for learning four chess pawn
structures: isolated pawns, doubled pawns, passed pawns, and pawn chains.

Each lesson pairs a plain-English explanation with an interactive SVG board,
highlighted structure squares, example plan arrows, and a short mini-quiz.
Progress is saved in the browser with `localStorage`. There is no account, no
tracking, and no network access at runtime.

Built and maintained by **Asdale Dynamics, LLC**.

## What it teaches

- How pawns move and capture
- How to recognize isolated, doubled, and passed pawns
- How diagonal pawn chains work and where they point
- The plans each structure suggests for both sides
- How to read a complete pawn skeleton

The **Pawn Lab** is an interactive sandbox for moving pawns. It highlights legal
pawn moves, supports captures, en passant, and promotion, and updates a live
count of the structures on the board. Kings are shown but are spectators in the
lab, because the focus is pawn movement and structure.

## Features

- Interactive, responsive SVG chess board
- Six guided lessons with structure highlights and plan arrows
- Twelve mini-quiz questions with explanations and retry
- Progress saved locally, with a reset button
- Pawn lab with move validation, undo, reset, promotion chooser, and structure
  hints
- Keyboard-accessible board squares and controls
- No frameworks, no runtime dependencies, no tracking
- Unit tests for board parsing, pawn move validation, structure detection, and
  lesson content

## Quick start

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Vite prints the local development URL (usually `http://localhost:5173`).

### Production build

```bash
npm run build
npm run preview
```

The static site is written to `dist/`. Because Vite is configured with a
relative base path, the built files can be served from any static host or
subdirectory.

### Tests and type checking

```bash
npm test
npm run typecheck
```

## How progress works

The app stores one small JSON object under the key
`asdale-pawn-structures-progress-v1` in `localStorage`:

- quiz answers, including whether each answer is correct
- the last visited lesson
- a count of lab moves

A lesson is marked complete when every quiz question in that lesson has been
answered correctly. Wrong answers can be retried. If storage is unavailable,
the app still works for the current session. The reset button removes the saved
progress after confirmation.

## Project structure

```text
src/
  chess/
    board.ts        FEN parsing, square helpers, serialization
    moves.ts        Pawn move generation, en passant, promotion, applyMove
    structures.ts   Isolated, doubled, passed, chain detection and summaries
    types.ts        Shared chess types
  data/
    lessons.ts      Lesson copy, FEN positions, plan arrows, quizzes
  ui/
    board.ts        Interactive SVG board renderer
    progress.ts     localStorage progress model
    quiz.ts         Quiz rendering and feedback
  main.ts           App wiring and Pawn Lab behavior
  styles.css        Visual design and responsive layout
tests/
  board.test.ts
  moves.test.ts
  structures.test.ts
  progress.test.ts
  lessons.test.ts
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

The automated tests cover:

- square-name validation and FEN parsing errors
- one-step, two-step, capture, edge-file, promotion, and en passant moves
- move application, turn changes, castling-right updates, and illegal moves
- isolated, doubled, passed, and chain detection for both colors
- localStorage sanitization and lesson completion logic
- consistency of every lesson FEN, arrow, quiz, and structure highlight

A headless Chrome smoke test was also used during development to verify that
the board renders, lesson navigation works, quizzes save progress, the pawn lab
moves and undoes pawns, and no runtime exceptions occur.

## Scope and limitations

This is a teaching tool, not a full chess engine. The Pawn Lab only moves pawns;
it does not implement check, castling, or full game rules. Structure detection
is intentionally simple and educational, not a deep positional evaluation.
There is no backend, analytics, or external API.

## License

MIT License. See [LICENSE](LICENSE).

Copyright (c) 2026 Asdale Dynamics, LLC
