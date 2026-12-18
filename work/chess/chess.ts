import "./chess.css";

/* Piece 01, the analysis board.

   Morphy's Opera Game, played on a board that knows the rules rather than a picture of one.
   The move generator below is the whole piece: castling, en passant, promotion and check are
   all decided here, so the board can refuse an illegal move and the move list can print the
   right notation. The evaluation is arithmetic on the position, not a search: material,
   mobility and the centre, which is enough to draw an honest curve over the game. */

type Color = "w" | "b";

interface Castling {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

interface State {
  board: string[];
  turn: Color;
  castle: Castling;
  ep: number | null;
}

interface Move {
  from: number;
  to: number;
  promo?: string;
  castle?: "K" | "Q";
  ep?: boolean;
}

const FILES = "abcdefgh";
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/* Index 0 is a8, so white moves towards the top of the array and the board can be drawn in
   document order without flipping anything. */
const name = (i: number) => FILES[i % 8] + (8 - Math.floor(i / 8));
const fileOf = (i: number) => i % 8;
const rankOf = (i: number) => Math.floor(i / 8);
const other = (c: Color): Color => (c === "w" ? "b" : "w");
const colourOf = (piece: string): Color => (piece === piece.toUpperCase() ? "w" : "b");

function fromBoardString(rows: string): string[] {
  const board: string[] = [];
  for (const row of rows.split("/")) {
    for (const ch of row) {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) board.push("");
      else board.push(ch);
    }
  }
  return board;
}

const startState = (): State => ({
  board: fromBoardString(START),
  turn: "w",
  castle: { K: true, Q: true, k: true, q: true },
  ep: null,
});

const clone = (state: State): State => ({
  board: [...state.board],
  turn: state.turn,
  castle: { ...state.castle },
  ep: state.ep,
});

const KNIGHT = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];
const BISHOP = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const KING = [...BISHOP, ...ROOK];

function onBoard(file: number, rank: number) {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8;
}

const at = (state: State, file: number, rank: number) =>
  onBoard(file, rank) ? state.board[rank * 8 + file] : "";

function pseudoMoves(state: State): Move[] {
  const moves: Move[] = [];
  const me = state.turn;
  for (let from = 0; from < 64; from++) {
    const piece = state.board[from];
    if (!piece || colourOf(piece) !== me) continue;
    const type = piece.toUpperCase();
    const file = fileOf(from);
    const rank = rankOf(from);

    if (type === "P") {
      const step = me === "w" ? -1 : 1;
      const startRank = me === "w" ? 6 : 1;
      const promoRank = me === "w" ? 0 : 7;
      const one = rank + step;
      if (onBoard(file, one) && !at(state, file, one)) {
        const to = one * 8 + file;
        if (one === promoRank) for (const promo of ["Q", "R", "B", "N"]) moves.push({ from, to, promo });
        else moves.push({ from, to });
        if (rank === startRank) {
          const two = rank + step * 2;
          if (!at(state, file, two)) moves.push({ from, to: two * 8 + file });
        }
      }
      for (const df of [-1, 1]) {
        const captureRank = rank + step;
        const captureFile = file + df;
        if (!onBoard(captureFile, captureRank)) continue;
        const target = captureRank * 8 + captureFile;
        const occupant = state.board[target];
        if (occupant && colourOf(occupant) !== me) {
          if (captureRank === promoRank) for (const promo of ["Q", "R", "B", "N"]) moves.push({ from, to: target, promo });
          else moves.push({ from, to: target });
        } else if (state.ep === target) {
          moves.push({ from, to: target, ep: true });
        }
      }
      continue;
    }

    if (type === "N" || type === "K") {
      const steps = type === "N" ? KNIGHT : KING;
      for (const [df, dr] of steps) {
        const target = at(state, file + df, rank + dr);
        if (target === "" && !onBoard(file + df, rank + dr)) continue;
        if (target && colourOf(target) === me) continue;
        if (!onBoard(file + df, rank + dr)) continue;
        moves.push({ from, to: (rank + dr) * 8 + file + df });
      }
    } else {
      const rays = type === "B" ? BISHOP : type === "R" ? ROOK : KING;
      for (const [df, dr] of rays) {
        let f = file + df;
        let r = rank + dr;
        while (onBoard(f, r)) {
          const target = state.board[r * 8 + f];
          if (!target) moves.push({ from, to: r * 8 + f });
          else {
            if (colourOf(target) !== me) moves.push({ from, to: r * 8 + f });
            break;
          }
          f += df;
          r += dr;
        }
      }
    }
  }

  /* Castling, decided here rather than left to the squares: the king may not start in
     check, may not pass through an attacked square, and the rook has to still be home. */
  const home = me === "w" ? 60 : 4;
  if (state.board[home] && state.board[home].toUpperCase() === "K" && !attacked(state, home, other(me))) {
    const kingSide = me === "w" ? state.castle.K : state.castle.k;
    const queenSide = me === "w" ? state.castle.Q : state.castle.q;
    if (kingSide && !state.board[home + 1] && !state.board[home + 2] &&
        !attacked(state, home + 1, other(me)) && !attacked(state, home + 2, other(me))) {
      moves.push({ from: home, to: home + 2, castle: "K" });
    }
    if (queenSide && !state.board[home - 1] && !state.board[home - 2] && !state.board[home - 3] &&
        !attacked(state, home - 1, other(me)) && !attacked(state, home - 2, other(me))) {
      moves.push({ from: home, to: home - 2, castle: "Q" });
    }
  }

  return moves;
}

function attacked(state: State, square: number, by: Color): boolean {
  const file = fileOf(square);
  const rank = rankOf(square);
  const pawnRank = rank + (by === "w" ? 1 : -1);
  for (const df of [-1, 1]) {
    const piece = at(state, file + df, pawnRank);
    if (piece && piece === (by === "w" ? "P" : "p")) return true;
  }
  for (const [df, dr] of KNIGHT) {
    const piece = at(state, file + df, rank + dr);
    if (piece && piece === (by === "w" ? "N" : "n")) return true;
  }
  for (const [df, dr] of KING) {
    const piece = at(state, file + df, rank + dr);
    if (piece && piece === (by === "w" ? "K" : "k")) return true;
  }
  for (const [df, dr] of BISHOP) {
    let f = file + df;
    let r = rank + dr;
    while (onBoard(f, r)) {
      const piece = state.board[r * 8 + f];
      if (piece) {
        if (colourOf(piece) === by && "BQ".includes(piece.toUpperCase())) return true;
        break;
      }
      f += df;
      r += dr;
    }
  }
  for (const [df, dr] of ROOK) {
    let f = file + df;
    let r = rank + dr;
    while (onBoard(f, r)) {
      const piece = state.board[r * 8 + f];
      if (piece) {
        if (colourOf(piece) === by && "RQ".includes(piece.toUpperCase())) return true;
        break;
      }
      f += df;
      r += dr;
    }
  }
  return false;
}

function apply(state: State, move: Move): State {
  const next = clone(state);
  const piece = next.board[move.from];
  const colour = colourOf(piece);
  next.board[move.from] = "";
  next.board[move.to] = move.promo ? (colour === "w" ? move.promo : move.promo.toLowerCase()) : piece;

  if (move.ep) {
    const capturedRank = rankOf(move.to) + (colour === "w" ? 1 : -1);
    next.board[capturedRank * 8 + fileOf(move.to)] = "";
  }

  if (move.castle) {
    const home = colour === "w" ? 60 : 4;
    if (move.castle === "K") {
      next.board[home + 1] = next.board[home + 3];
      next.board[home + 3] = "";
    } else {
      next.board[home - 1] = next.board[home - 4];
      next.board[home - 4] = "";
    }
  }

  /* A rook that moves or is captured takes its castling right with it. */
  const touch = (square: number) => {
    if (square === 63) next.castle.K = false;
    if (square === 56) next.castle.Q = false;
    if (square === 7) next.castle.k = false;
    if (square === 0) next.castle.q = false;
  };
  touch(move.from);
  touch(move.to);
  if (piece.toUpperCase() === "K") {
    if (colour === "w") { next.castle.K = false; next.castle.Q = false; }
    else { next.castle.k = false; next.castle.q = false; }
  }

  next.ep = null;
  if (piece.toUpperCase() === "P" && Math.abs(rankOf(move.to) - rankOf(move.from)) === 2) {
    next.ep = (rankOf(move.from) + rankOf(move.to)) / 2 * 8 + fileOf(move.from);
  }

  next.turn = other(state.turn);
  return next;
}

function kingSquare(state: State, colour: Color): number {
  const king = colour === "w" ? "K" : "k";
  return state.board.indexOf(king);
}

function inCheck(state: State, colour: Color): boolean {
  const king = kingSquare(state, colour);
  return king >= 0 && attacked(state, king, other(colour));
}

function legalMoves(state: State): Move[] {
  const mine = state.turn;
  return pseudoMoves(state).filter((move) => {
    const after = apply(state, move);
    return !inCheck(after, mine);
  });
}

/* ---------- notation ---------- */
function toSAN(state: State, move: Move): string {
  const piece = state.board[move.from];
  const type = piece.toUpperCase();
  let text: string;

  if (move.castle) {
    text = move.castle === "K" ? "O-O" : "O-O-O";
  } else if (type === "P") {
    const capture = state.board[move.to] !== "" || move.ep;
    text = (capture ? FILES[fileOf(move.from)] + "x" : "") + name(move.to);
    if (move.promo) text += "=" + move.promo;
  } else {
    const rivals = legalMoves(state).filter(
      (other_) =>
        other_.to === move.to &&
        other_.from !== move.from &&
        state.board[other_.from] &&
        state.board[other_.from].toUpperCase() === type,
    );
    let disambiguation = "";
    if (rivals.length) {
      const sameFile = rivals.some((r) => fileOf(r.from) === fileOf(move.from));
      const sameRank = rivals.some((r) => rankOf(r.from) === rankOf(move.from));
      if (!sameFile) disambiguation = FILES[fileOf(move.from)];
      else if (!sameRank) disambiguation = String(8 - rankOf(move.from));
      else disambiguation = name(move.from);
    }
    text = type + disambiguation + (state.board[move.to] !== "" ? "x" : "") + name(move.to);
  }

  const after = apply(state, move);
  if (inCheck(after, after.turn)) text += legalMoves(after).length === 0 ? "#" : "+";
  return text;
}

const normalise = (san: string) => san.replace(/[+#!?]/g, "").replace(/e\.p\./i, "").trim();

function moveFromSAN(state: State, san: string): Move | null {
  const wanted = normalise(san);
  for (const move of legalMoves(state)) {
    if (normalise(toSAN(state, move)) === wanted) return move;
  }
  return null;
}

/* ---------- the game ---------- */
const GAME = [
  "e4", "e5", "Nf3", "d6", "d4", "Bg4", "dxe5", "Bxf3", "Qxf3", "dxe5", "Bc4", "Nf6",
  "Qb3", "Qe7", "Nc3", "c6", "Bg5", "b5", "Nxb5", "cxb5", "Bxb5+", "Nbd7", "O-O-O", "Rd8",
  "Rxd7", "Rxd7", "Rd1", "Qe6", "Bxd7+", "Nxd7", "Qb8+", "Nxb8", "Rd8#",
];

interface Ply {
  move: Move;
  san: string;
  state: State;
}

const line: Ply[] = [];
let position = startState();
for (const san of GAME) {
  const move = moveFromSAN(position, san);
  if (!move) break;
  const after = apply(position, move);
  line.push({ move, san: toSAN(position, move), state: after });
  position = after;
}

/* The game as played, kept apart from the line on screen: a variation forks from the game,
   and the curve is always drawn over the game so the shape stays put. */
const gameStates: State[] = [startState()];
{
  let state = startState();
  for (const ply of line) {
    state = ply.state;
    gameStates.push(state);
  }
}

const PIECE_VALUE: Record<string, number> = { P: 1, N: 3.2, B: 3.3, R: 5, Q: 9, K: 0 };
const CENTRE = new Set([27, 28, 35, 36]); // d5, e5, d4, e4

function evaluate(state: State): number {
  let score = 0;
  for (const piece of state.board) {
    if (!piece) continue;
    const value = PIECE_VALUE[piece.toUpperCase()] ?? 0;
    score += colourOf(piece) === "w" ? value : -value;
  }

  const mobility = (colour: Color) => {
    const saved = state.turn;
    state.turn = colour;
    const count = pseudoMoves(state).length;
    state.turn = saved;
    return count;
  };
  score += (mobility("w") - mobility("b")) * 0.02;

  state.board.forEach((piece, square) => {
    if (!piece) return;
    const type = piece.toUpperCase();
    if ((type === "P" || type === "N") && CENTRE.has(square)) {
      score += colourOf(piece) === "w" ? 0.08 : -0.08;
    }
  });

  return Math.round(score * 100) / 100;
}

const curveValues = gameStates.map((state) => evaluate(state));

/* ---------- the page ---------- */
const boardEl = document.querySelector<HTMLElement>("[data-board]")!;
const listEl = document.querySelector<HTMLElement>("[data-move-list]")!;
const curveEl = document.querySelector<SVGSVGElement>("[data-curve]")!;
const scrubEl = document.querySelector<HTMLElement>("[data-scrub]")!;
const fillEl = document.querySelector<HTMLElement>("[data-eval-fill]")!;
const scoreEl = document.querySelector<HTMLElement>("[data-eval-score]")!;
const curveScoreEl = document.querySelector<HTMLElement>("[data-curve-score]")!;
const verdictEl = document.querySelector<HTMLElement>("[data-verdict]")!;
const turnEl = document.querySelector<HTMLElement>("[data-turn]")!;
const countEl = document.querySelector<HTMLElement>("[data-ply-count]")!;
const totalEl = document.querySelector<HTMLElement>("[data-ply-total]")!;

let ply = line.length;
let selected: number | null = null;

const GLYPH: Record<string, string> = {
  K: "\u2654", Q: "\u2655", R: "\u2656", B: "\u2657", N: "\u2658", P: "\u2659",
  k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F",
};

const stateNow = (): State => (ply === 0 ? startState() : line[ply - 1].state);

function formatScore(value: number): string {
  const shown = Math.abs(value) < 0.05 ? 0 : value;
  const text = Math.abs(shown).toFixed(1);
  if (shown > 0) return "+" + text;
  if (shown < 0) return "-" + text;
  return "0.0";
}

function renderBoard() {
  const state = stateNow();
  const targets = new Map<number, Move>();
  if (selected !== null) {
    for (const move of legalMoves(state)) if (move.from === selected) targets.set(move.to, move);
  }
  const last = ply > 0 ? line[ply - 1].move : null;

  boardEl.replaceChildren();
  for (let square = 0; square < 64; square++) {
    const piece = state.board[square];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sq";
    if ((fileOf(square) + rankOf(square)) % 2 === 0) button.classList.add("sq--dark");
    if (last && last.from === square) button.classList.add("sq--from");
    if (last && last.to === square) button.classList.add("sq--to");
    if (selected === square) button.classList.add("sq--sel");
    button.dataset.square = String(square);
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", name(square) + (piece ? " " + piece : ""));

    if (piece) {
      const glyph = document.createElement("span");
      glyph.textContent = GLYPH[piece] ?? "";
      glyph.className = colourOf(piece) === "w" ? "sq--white" : "sq--black";
      button.append(glyph);
    }

    if (targets.has(square)) {
      const marker = document.createElement("span");
      marker.className = piece || targets.get(square)!.ep ? "sq__ring" : "sq__dot";
      button.append(marker);
    }

    if (rankOf(square) === 7) {
      const file = document.createElement("span");
      file.className = "sq__file";
      file.textContent = FILES[fileOf(square)].toUpperCase();
      button.append(file);
    }
    if (fileOf(square) === 0) {
      const rank = document.createElement("span");
      rank.className = "sq__rank";
      rank.textContent = String(8 - rankOf(square));
      button.append(rank);
    }

    boardEl.append(button);
  }
}

function renderList() {
  listEl.replaceChildren();
  for (let i = 0; i < line.length; i += 2) {
    const number = document.createElement("li");
    number.className = "moves__no";
    number.textContent = String(i / 2 + 1) + ".";
    listEl.append(number);

    for (const [offset, colour] of [[0, "w"], [1, "b"]] as const) {
      const plyIndex = i + offset;
      const cell = document.createElement("li");
      cell.className = "moves__ply";
      if (plyIndex < line.length) {
        cell.textContent = line[plyIndex].san;
        if (plyIndex === ply - 1) cell.classList.add("is-now");
      } else {
        cell.textContent = "";
      }
      listEl.append(cell);
      void colour;
    }
  }
  const current = listEl.querySelector(".is-now");
  current?.scrollIntoView({ block: "nearest" });
}

function renderCurve() {
  const width = 420;
  const height = 120;
  const mid = height / 2;
  const span = Math.max(1, curveValues.length - 1);
  curveEl.replaceChildren();

  const dash = document.createElementNS("http://www.w3.org/2000/svg", "line");
  dash.setAttribute("x1", "0");
  dash.setAttribute("x2", String(width));
  dash.setAttribute("y1", String(mid));
  dash.setAttribute("y2", String(mid));
  dash.setAttribute("stroke", "rgba(242,241,234,0.28)");
  dash.setAttribute("stroke-dasharray", "3 4");
  curveEl.append(dash);

  const point = (value: number, index: number) => {
    const clamped = Math.max(-3, Math.min(3, value));
    return [((index / span) * width).toFixed(2), (mid - (clamped / 3) * (mid - 8)).toFixed(2)];
  };

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute(
    "d",
    curveValues.map((value, index) => (index === 0 ? "M" : "L") + point(value, index).join(",")).join(" "),
  );
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#f2f1ea");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linejoin", "round");
  curveEl.append(path);

  const marker = document.createElementNS("http://www.w3.org/2000/svg", "line");
  const x = ((ply / span) * width).toFixed(2);
  marker.setAttribute("x1", x);
  marker.setAttribute("x2", x);
  marker.setAttribute("y1", "0");
  marker.setAttribute("y2", String(height));
  marker.setAttribute("stroke", "#c05a52");
  marker.setAttribute("stroke-width", "1.5");
  curveEl.append(marker);
}

function render() {
  const state = stateNow();
  const value = evaluate(state);
  renderBoard();
  renderList();
  renderCurve();

  scoreEl.textContent = formatScore(value);
  if (curveScoreEl) curveScoreEl.textContent = formatScore(value);
  fillEl.style.transform = `scaleY(${(0.5 + Math.max(-0.45, Math.min(0.45, Math.tanh(value / 3) * 0.45))).toFixed(3)})`;
  verdictEl.textContent = Math.abs(value) < 0.5 ? "Level" : value > 0 ? "White better" : "Black better";
  turnEl.textContent = state.turn === "w" ? "White to move" : "Black to move";
  countEl.textContent = String(ply);
  totalEl.textContent = String(line.length);

  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-nav]")) {
    const at = button.dataset.nav;
    button.disabled = (at === "start" || at === "prev") ? ply === 0 : ply >= line.length;
  }
}

function go(next: number) {
  ply = Math.max(0, Math.min(line.length, next));
  selected = null;
  render();
}

boardEl.addEventListener("click", (event) => {
  const square = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
  if (!square) return;
  const index = Number(square.dataset.square);
  const state = stateNow();
  const piece = state.board[index];

  if (selected !== null) {
    const move = legalMoves(state).find((candidate) => candidate.from === selected && candidate.to === index);
    if (move) {
      /* A move from here forks the line: whatever came after this ply is dropped, and the
         new move takes its place. */
      const san = toSAN(state, move);
      const after = apply(state, move);
      line.length = ply;
      line.push({ move, san, state: after });
      ply = line.length;
      selected = null;
      render();
      return;
    }
    if (piece && colourOf(piece) === state.turn) {
      selected = index;
      render();
      return;
    }
    selected = null;
    render();
    return;
  }

  if (piece && colourOf(piece) === state.turn) {
    selected = index;
    render();
  }
});

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-nav]")) {
  button.addEventListener("click", () => {
    const at = button.dataset.nav;
    if (at === "start") go(0);
    if (at === "prev") go(ply - 1);
    if (at === "next") go(ply + 1);
    if (at === "end") go(line.length);
  });
}

let scrubbing = false;
const scrubTo = (clientX: number) => {
  const box = scrubEl.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
  go(Math.round(ratio * (line.length)));
};

scrubEl.addEventListener("pointerdown", (event) => {
  scrubbing = true;
  scrubEl.setPointerCapture(event.pointerId);
  scrubTo(event.clientX);
});
scrubEl.addEventListener("pointermove", (event) => {
  if (scrubbing) scrubTo(event.clientX);
});
scrubEl.addEventListener("pointerup", (event) => {
  scrubbing = false;
  scrubEl.releasePointerCapture(event.pointerId);
});
scrubEl.addEventListener("pointercancel", () => {
  scrubbing = false;
});

/* The board is a grid of buttons, so the keyboard already reaches every square. The arrow
   keys are left alone: they move between squares, which is what a grid should do. */

render();
go(Math.min(24, line.length));
