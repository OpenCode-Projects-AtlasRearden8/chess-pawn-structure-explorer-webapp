import type { HighlightKind } from "../chess/structures";

export interface PlanArrow {
  from: string;
  to: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  kicker: string;
  summary: string;
  points: string[];
  plan: string;
  fen: string;
  highlight: HighlightKind;
  arrows: PlanArrow[];
  quiz: QuizQuestion[];
}

export const lessons: Lesson[] = [
  {
    id: "pawn-basics",
    title: "Meet the pawns",
    kicker: "Start here",
    summary:
      "Pawns are the skeleton of every chess position. They move forward, capture diagonally, and never go backward.",
    points: [
      "A pawn moves one square forward. On its first move it may move two squares.",
      "Pawns capture one square diagonally forward, not straight ahead.",
      "Pawns cannot move backward, so every pawn push permanently changes the position.",
    ],
    plan:
      "Before moving a pawn, ask what it protects and what it stops protecting. A pawn move is a long-term decision, even when it looks small.",
    fen: "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1",
    highlight: "all",
    arrows: [{ from: "e2", to: "e4" }],
    quiz: [
      {
        id: "basics-capture",
        prompt: "How does a pawn capture?",
        options: [
          "Straight forward, one square",
          "Diagonally forward, one square",
          "Like a knight",
          "Backward, one square",
        ],
        answer: 1,
        explanation:
          "Pawns capture diagonally forward. Their normal forward move does not capture.",
      },
      {
        id: "basics-double",
        prompt: "Which pawn may move two squares in one turn?",
        options: [
          "Any pawn that has already moved",
          "A pawn still on its starting rank, if both squares are empty",
          "Only the e-pawn",
          "Only a pawn on the edge of the board",
        ],
        answer: 1,
        explanation:
          "White pawns on rank 2 and black pawns on rank 7 may advance two squares if the path is clear.",
      },
    ],
  },
  {
    id: "isolated-pawn",
    title: "Isolated pawns",
    kicker: "Structure 1 of 4",
    summary:
      "An isolated pawn has no friendly pawns on the files next to it. It cannot be defended by another pawn, so pieces must do the job.",
    points: [
      "No friendly pawns on the adjacent files means the pawn is isolated.",
      "It often comes with open files nearby, which can give rooks activity.",
      "The opponent's usual plan is to blockade the pawn and trade pieces.",
    ],
    plan:
      "Use the open files and the activity that comes with them. If the pawn is under pressure, defend it with pieces or trade it at the right moment. The opponent should blockade the pawn and simplify.",
    fen: "4k3/ppp2ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1",
    highlight: "isolated",
    arrows: [{ from: "d4", to: "d5" }],
    quiz: [
      {
        id: "isolated-what",
        prompt: "What makes a pawn isolated?",
        options: [
          "It has no friendly pawns on the adjacent files",
          "It cannot move forward",
          "It is on the edge of the board",
          "It is protected by its king",
        ],
        answer: 0,
        explanation:
          "Isolation is about pawn neighbors, not the edge of the board or the king.",
      },
      {
        id: "isolated-plan",
        prompt: "What is a typical plan when you have an isolated pawn?",
        options: [
          "Trade all your pieces immediately",
          "Use the open files and piece activity it creates",
          "Push it every single move",
          "Move your king in front of it",
        ],
        answer: 1,
        explanation:
          "An isolated pawn is a weakness, but the open files and space around it can give your pieces real activity.",
      },
    ],
  },
  {
    id: "doubled-pawns",
    title: "Doubled pawns",
    kicker: "Structure 2 of 4",
    summary:
      "Doubled pawns are two friendly pawns on the same file. They can be a weakness, but they also open a file for a rook.",
    points: [
      "Two friendly pawns on one file are doubled. Three would be tripled.",
      "The front pawn often blocks the rear pawn, so they are less mobile.",
      "Doubled pawns create half-open files, which rooks can use.",
    ],
    plan:
      "Trade one of the doubled pawns if you can, then use the half-open file for a rook. Push the front pawn only when it helps the position; the rear pawn may need to support it.",
    fen: "4k3/pp3ppp/8/8/2P5/2P5/PP3PPP/4K3 w - - 0 1",
    highlight: "doubled",
    arrows: [{ from: "c4", to: "c5" }],
    quiz: [
      {
        id: "doubled-what",
        prompt: "What are doubled pawns?",
        options: [
          "Two friendly pawns on the same file",
          "Two pawns on adjacent files",
          "A pawn that has promoted",
          "Pawns of opposite colors facing each other",
        ],
        answer: 0,
        explanation:
          "Doubled pawns share a file. That makes them less flexible, but it also opens a file when one is traded.",
      },
      {
        id: "doubled-plan",
        prompt: "What is a sensible plan with doubled pawns?",
        options: [
          "Trade one and use the half-open file for a rook",
          "March both pawns forward together",
          "Put a rook behind your king",
          "Avoid using rooks entirely",
        ],
        answer: 0,
        explanation:
          "A half-open file can be an asset. Trading one doubled pawn can turn the structure into useful activity.",
      },
    ],
  },
  {
    id: "passed-pawn",
    title: "Passed pawns",
    kicker: "Structure 3 of 4",
    summary:
      "A passed pawn has no enemy pawns on its file or the files beside it ahead of it. Nothing but pieces stands between it and promotion.",
    points: [
      "Passed pawns are dangerous because they want to promote.",
      "They become stronger in the endgame, when there are fewer pieces to stop them.",
      "A passed pawn can also be isolated; that makes it strong but sometimes vulnerable.",
    ],
    plan:
      "Escort the pawn with your king and keep your pieces active. Do not block it with your own pieces. The defender should blockade the pawn and trade pieces.",
    fen: "4k3/pp4pp/8/4P3/5P2/8/PP4PP/4K3 w - - 0 1",
    highlight: "passed",
    arrows: [
      { from: "e5", to: "e6" },
      { from: "e6", to: "e7" },
      { from: "e7", to: "e8" },
    ],
    quiz: [
      {
        id: "passed-what",
        prompt: "A passed pawn has...",
        options: [
          "No enemy pawns on its file or adjacent files ahead of it",
          "No pieces anywhere in front of it",
          "Reached the fifth rank",
          "Been doubled at some point",
        ],
        answer: 0,
        explanation:
          "Pieces can still block a passed pawn. The definition only concerns enemy pawns on the pawn's file and neighboring files.",
      },
      {
        id: "passed-plan",
        prompt: "How do you usually help a passed pawn?",
        options: [
          "Escort it with the king and keep it moving",
          "Block it with your own pieces",
          "Trade all the pawns",
          "Push it backward",
        ],
        answer: 0,
        explanation:
          "The king is an excellent escort in the endgame, and active pieces help clear the path.",
      },
    ],
  },
  {
    id: "pawn-chains",
    title: "Pawn chains",
    kicker: "Structure 4 of 4",
    summary:
      "A pawn chain is a diagonal line of friendly pawns that protect each other. The front pawn is the head; the pawns behind it are the base.",
    points: [
      "Chains are diagonally connected friendly pawns, two or more.",
      "The head of the chain is the most advanced pawn. The base is at the back.",
      "Chains point in a direction, and that direction usually suggests where to attack.",
    ],
    plan:
      "Attack in the direction the chain points, and support the head when you push it. If you are defending, pressure the base of the chain, where the pawns are often less protected.",
    fen: "4k3/pp3ppp/8/4P3/3P4/2P5/PP3PPP/4K3 w - - 0 1",
    highlight: "chains",
    arrows: [
      { from: "e5", to: "e6" },
      { from: "f2", to: "f4" },
    ],
    quiz: [
      {
        id: "chains-what",
        prompt: "What is a pawn chain?",
        options: [
          "Diagonally connected friendly pawns that support each other",
          "Pawns on the same file",
          "Pawns that have captured",
          "Any group of three pawns",
        ],
        answer: 0,
        explanation:
          "The diagonal connection is the key. Each pawn in the chain can protect the one in front of it.",
      },
      {
        id: "chains-plan",
        prompt: "Where does a pawn chain usually suggest you attack?",
        options: [
          "In the direction the chain points",
          "Behind your own chain",
          "On the side where you have no pawns",
          "With your king only",
        ],
        answer: 0,
        explanation:
          "A chain points toward the side where you have more space. That is usually where your attack belongs.",
      },
    ],
  },
  {
    id: "reading-structures",
    title: "Reading the whole skeleton",
    kicker: "Put it together",
    summary:
      "Real positions mix structures. Scan the pawn skeleton first: weak pawns, open files, chain directions, and passed pawns.",
    points: [
      "This position has a white chain from b2 to e5 and a short black chain from d5 to f7.",
      "White's e5 pawn is stopped by Black's e6 pawn, so it is not passed.",
      "Both sides have pawns on adjacent files, so there are no isolated pawns here.",
    ],
    plan:
      "Start with one question: what changed in the pawn skeleton? Then look for open files, weak pawns, and the direction each chain points. That gives you a plan before you calculate moves.",
    fen: "4k3/ppp2ppp/4p3/3pP3/3P4/2P5/PP3PPP/4K3 w - - 0 1",
    highlight: "all",
    arrows: [{ from: "f2", to: "f4" }],
    quiz: [
      {
        id: "reading-blockade",
        prompt: "Which structure is especially vulnerable to a blockade?",
        options: [
          "A passed pawn",
          "A doubled pawn",
          "A pawn chain",
          "A pawn still on its starting square",
        ],
        answer: 0,
        explanation:
          "A blockading piece directly in front of a passed pawn can stop it from advancing, especially if the pawn has no support.",
      },
      {
        id: "reading-first",
        prompt: "What should you notice first in a pawn structure?",
        options: [
          "The pawn skeleton: weak pawns, open files, and chain directions",
          "The number of kings",
          "The color of the squares",
          "How much time is on the clock",
        ],
        answer: 0,
        explanation:
          "Pawn structure gives you the long-term map. Piece placement and tactics come after you understand the skeleton.",
      },
    ],
  },
];

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}
