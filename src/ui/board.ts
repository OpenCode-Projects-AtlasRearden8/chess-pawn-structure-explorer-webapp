import { FILES, pieceAt, rankOf, squareName } from "../chess/board";
import type { Piece, PieceType, Position } from "../chess/types";

const SVG_NS = "http://www.w3.org/2000/svg";
const SIZE = 400;
const SQUARE = 50;

const GLYPHS: Record<PieceType, string> = {
  p: "\u265F",
  n: "\u265E",
  b: "\u265D",
  r: "\u265C",
  q: "\u265B",
  k: "\u265A",
};

const PIECE_NAMES: Record<PieceType, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export interface BoardArrow {
  from: number;
  to: number;
}

export interface BoardState {
  position: Position;
  highlights: number[];
  arrows: BoardArrow[];
  selected: number | null;
  legalTargets: number[];
  lastMove: { from: number; to: number } | null;
  interactive: boolean;
}

let arrowCounter = 0;

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function squareCenter(index: number): { x: number; y: number } {
  const file = index % 8;
  const rank = 8 - Math.floor(index / 8);
  return {
    x: file * SQUARE + SQUARE / 2,
    y: (8 - rank) * SQUARE + SQUARE / 2,
  };
}

function pieceLabel(piece: Piece): string {
  return `${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}`;
}

export class PawnBoard {
  readonly element: SVGSVGElement;
  private state: BoardState;
  private readonly onSquareClick?: (index: number) => void;
  private readonly arrowId: string;

  constructor(
    host: HTMLElement,
    state: BoardState,
    onSquareClick?: (index: number) => void,
  ) {
    this.state = state;
    this.onSquareClick = onSquareClick;
    this.arrowId = `pawn-arrowhead-${(arrowCounter += 1)}`;
    this.element = svg("svg", {
      viewBox: `0 0 ${SIZE} ${SIZE}`,
      class: "chess-board",
      role: "group",
      "aria-label":
        "Chess board. Pawns are highlighted to show the lesson structure.",
    });
    host.classList.add("board-shell");
    host.replaceChildren(this.element);
    host.addEventListener("click", this.handleClick);
    host.addEventListener("keydown", this.handleKeydown);
    this.render();
  }

  update(next: Partial<BoardState>): void {
    this.state = { ...this.state, ...next };
    this.render();
  }

  getState(): BoardState {
    return this.state;
  }

  private handleClick = (event: MouseEvent): void => {
    this.dispatch(event.target);
  };

  private handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const squareElement = target.closest("[data-square]");
    if (!squareElement) return;
    event.preventDefault();
    this.dispatch(squareElement);
  };

  private dispatch(target: EventTarget | null): void {
    if (!this.state.interactive || !this.onSquareClick) return;
    if (!(target instanceof Element)) return;
    const squareElement = target.closest("[data-square]");
    if (!squareElement) return;
    const index = Number(squareElement.getAttribute("data-square"));
    if (Number.isInteger(index) && index >= 0 && index < 64) {
      this.onSquareClick(index);
    }
  }

  private render(): void {
    const focusedSquare =
      document.activeElement instanceof Element
        ? document.activeElement
            .closest("[data-square]")
            ?.getAttribute("data-square")
        : null;

    this.element.replaceChildren();
    this.element.setAttribute(
      "aria-label",
      this.state.interactive
        ? "Interactive chess board. Select a pawn, then select a highlighted destination."
        : "Chess board showing a pawn structure.",
    );

    const defs = svg("defs");
    const marker = svg("marker", {
      id: this.arrowId,
      viewBox: "0 0 10 10",
      refX: 8,
      refY: 5,
      markerWidth: 6,
      markerHeight: 6,
      orient: "auto-start-reverse",
    });
    const arrowHead = svg("path", {
      d: "M 0 0 L 10 5 L 0 10 z",
      class: "board-arrow-head",
    });
    marker.append(arrowHead);
    defs.append(marker);
    this.element.append(defs);

    const highlightSet = new Set(this.state.highlights);
    const targetSet = new Set(this.state.legalTargets);

    for (let index = 0; index < 64; index += 1) {
      const file = index % 8;
      const row = Math.floor(index / 8);
      const x = file * SQUARE;
      const y = row * SQUARE;
      const rank = rankOf(index);
      const piece = pieceAt(this.state.position.board, index);
      const name = squareName(index);

      const group = svg("g", {
        class: `board-square-group${this.state.interactive ? " is-interactive" : ""}`,
        "data-square": index,
        role: this.state.interactive ? "button" : "img",
        "aria-label": piece ? `${name}, ${pieceLabel(piece)}` : `${name}, empty`,
      });

      if (
        this.state.interactive &&
        (piece || targetSet.has(index) || this.state.selected === index)
      ) {
        group.setAttribute("tabindex", "0");
      }

      group.append(
        svg("rect", {
          x,
          y,
          width: SQUARE,
          height: SQUARE,
          class: `board-square ${(file + row) % 2 === 0 ? "is-light" : "is-dark"}`,
        }),
      );

      if (
        this.state.lastMove &&
        (this.state.lastMove.from === index || this.state.lastMove.to === index)
      ) {
        group.append(
          svg("rect", {
            x,
            y,
            width: SQUARE,
            height: SQUARE,
            class: "board-last-move",
          }),
        );
      }

      if (highlightSet.has(index)) {
        group.append(
          svg("rect", {
            x: x + 2.5,
            y: y + 2.5,
            width: SQUARE - 5,
            height: SQUARE - 5,
            rx: 5,
            class: "board-highlight",
          }),
        );
      }

      if (this.state.selected === index) {
        group.append(
          svg("rect", {
            x: x + 2,
            y: y + 2,
            width: SQUARE - 4,
            height: SQUARE - 4,
            rx: 5,
            class: "board-selected",
          }),
        );
      }

      if (targetSet.has(index)) {
        if (piece) {
          group.append(
            svg("circle", {
              cx: x + SQUARE / 2,
              cy: y + SQUARE / 2,
              r: 20,
              class: "board-target is-capture",
            }),
          );
        } else {
          group.append(
            svg("circle", {
              cx: x + SQUARE / 2,
              cy: y + SQUARE / 2,
              r: 7,
              class: "board-target",
            }),
          );
        }
      }

      if (piece) {
        const text = svg("text", {
          x: x + SQUARE / 2,
          y: y + SQUARE / 2 + 1,
          class: `board-piece is-${piece.color}`,
          "text-anchor": "middle",
          "dominant-baseline": "central",
          "aria-hidden": "true",
        });
        text.textContent = GLYPHS[piece.type];
        group.append(text);
      }

      if (row === 7) {
        const fileLabel = svg("text", {
          x: x + SQUARE - 4,
          y: y + SQUARE - 4,
          class: "board-coord",
          "text-anchor": "end",
        });
        fileLabel.textContent = FILES[file] ?? "";
        group.append(fileLabel);
      }

      if (file === 0) {
        const rankLabel = svg("text", {
          x: x + 4,
          y: y + 11,
          class: "board-coord",
        });
        rankLabel.textContent = String(rank);
        group.append(rankLabel);
      }

      this.element.append(group);
    }

    for (const arrow of this.state.arrows) {
      const start = squareCenter(arrow.from);
      const end = squareCenter(arrow.to);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy) || 1;
      const trim = 18;
      const line = svg("line", {
        x1: start.x + (dx / length) * trim,
        y1: start.y + (dy / length) * trim,
        x2: end.x - (dx / length) * trim,
        y2: end.y - (dy / length) * trim,
        class: "board-arrow",
        "marker-end": `url(#${this.arrowId})`,
      });
      const title = svg("title");
      title.textContent = `Plan arrow from ${squareName(arrow.from)} to ${squareName(arrow.to)}`;
      line.append(title);
      this.element.append(line);
    }

    if (focusedSquare !== null && this.state.interactive) {
      const nextFocus = this.element.querySelector(
        `[data-square="${focusedSquare}"]`,
      );
      if (nextFocus instanceof SVGElement) {
        (nextFocus as SVGElement & { focus?: () => void }).focus?.();
      }
    }
  }
}
