# Status

## What was built

A complete static web app for beginner chess pawn-structure study, built with
Vite, TypeScript, and no runtime framework.

- Six lessons: pawn basics, isolated pawns, doubled pawns, passed pawns, pawn
  chains, and reading a mixed structure.
- Interactive SVG boards with amber structure highlights and green plan arrows.
- Twelve mini-quiz questions with explanations, retry, and per-lesson scoring.
- Progress persisted in `localStorage`, with a reset control and resume of the
  last visited lesson.
- A Pawn Lab with legal pawn move highlighting, captures, en passant,
  promotion selection, undo, reset, structure hints, and live structure counts.
- Accessible controls, keyboard-focusable board squares, responsive layout,
  reduced-motion support, and a local-only privacy posture.
- Chess core for FEN parsing, square helpers, pawn move generation, move
  application, and isolated/doubled/passed/chain detection.
- 56 automated tests across board parsing, move validation, structure
  detection, progress storage, and lesson-content consistency.
- README, MIT LICENSE, favicon, and this status file.

Credit: **Asdale Dynamics, LLC**. License copyright line:
`Copyright (c) 2026 Asdale Dynamics, LLC`.

## How to run

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

Production build and preview:

```bash
npm run build
npm run preview
```

Tests and type checking:

```bash
npm test
npm run typecheck
```

The production output is written to `dist/`. The Vite base path is relative, so
the build can be served from a subdirectory on a static host.

## Verification results

All commands were run in this folder on the final code.

- `npm run typecheck`: passed.
- `npm test`: passed, 5 test files and 56 tests.
- `npm run build`: passed. Vite 8.3.8 transformed 12 modules and produced
  `dist/index.html`, a CSS bundle, and a JS bundle.
- Headless Chrome smoke test against the production preview:
  - page title and initial lesson render correctly
  - two SVG boards render (lesson board and Pawn Lab)
  - quiz cards render; answering a question saves progress and updates score
  - lesson navigation changes the board and highlights
  - structure-highlight toggle removes and restores highlights
  - Pawn Lab selects a pawn, shows legal targets, moves e2-e4, updates turn and
    move count, persists lab moves, and undo restores the prior position
  - reset progress clears localStorage after confirmation
  - no runtime exceptions or console errors were observed

## Known gaps

- The Pawn Lab moves pawns only. Check, checkmate, castling, and full-game
  legality are intentionally out of scope. Kings are displayed but do not move.
- Structure detection is educational and deliberately simple. It does not
  evaluate pawn quality, king safety, space, or full positional nuance.
- The lab board state is not restored after a page reload; only progress
  counters and quiz answers persist.
- Promotion is supported in the lab, but there is no full non-pawn move set
  afterward.
- No automated browser test is committed. The headless Chrome check was run
  manually during development; the committed tests are unit tests.
- No backend, sync, accounts, analytics, or network requests exist by design.
- No GitHub Actions or other CI workflow files were added, per project
  instructions.
- No remote repository was created and nothing was pushed.
