import {
  applyMove,
  BOARD_SIZE,
  boardSignature,
  getLegalMoves,
  opponentOf,
} from './rules';
import type { Board, Move, Player, RuleVariant } from './types';

export interface SearchResult {
  bestMove: Move | null;
  /** Score from `maximizingPlayer` perspective in centipawns (100 = 1 man) */
  score: number;
  depthReached: number;
  nodes: number;
  moveScores: { move: Move; score: number }[];
}

const INF = 1_000_000;

/**
 * Evaluates the board from `perspective` player's point of view (in centipawns, 100 = 1 man).
 */
export function evaluateBoard(
  board: Board,
  perspective: Player,
  variant: RuleVariant
): number {
  const kingValue = variant === 'brazilian' ? 330 : 220;
  let lightScore = 0;
  let darkScore = 0;
  let lightPieces = 0;
  let darkPieces = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;

      const isCenterCol = c >= 2 && c <= 5;
      const isCenterRow = r >= 2 && r <= 5;
      const isEdge = c === 0 || c === 7;

      let val = 0;
      if (p.isKing) {
        val += kingValue;
        // Central & main diagonal control for flying kings
        if (isCenterCol && isCenterRow) val += 22;
        if (r + c === 7) val += 14; // a1-h8 main diagonal
      } else {
        val += 100;
        const advance = p.color === 'light' ? 7 - r : r;
        val += advance * 6;

        // Center control
        if (isCenterCol && isCenterRow) val += 14;
        else if (isCenterCol) val += 6;

        // Edge penalty for regular men
        if (isEdge) val -= 7;

        // Back-rank defense bonus (guards against opponent promotion)
        if ((p.color === 'light' && r === 7) || (p.color === 'dark' && r === 0)) {
          val += 16;
        }

        // Protected by friendly piece diagonally behind
        const backR = p.color === 'light' ? r + 1 : r - 1;
        if (backR >= 0 && backR < BOARD_SIZE) {
          const leftSupport = c - 1 >= 0 && board[backR][c - 1]?.color === p.color;
          const rightSupport = c + 1 < BOARD_SIZE && board[backR][c + 1]?.color === p.color;
          if (leftSupport || rightSupport) val += 8;
          if (leftSupport && rightSupport) val += 5;
        }
      }

      if (p.color === 'light') {
        lightScore += val;
        lightPieces++;
      } else {
        darkScore += val;
        darkPieces++;
      }
    }
  }

  if (lightPieces === 0) return perspective === 'light' ? -50000 : 50000;
  if (darkPieces === 0) return perspective === 'dark' ? -50000 : 50000;

  // Endgame: encourage advancing toward promotion / trading down when ahead
  const totalPieces = lightPieces + darkPieces;
  if (totalPieces <= 8) {
    if (lightScore > darkScore + 90) {
      lightScore += (12 - totalPieces) * 8;
    } else if (darkScore > lightScore + 90) {
      darkScore += (12 - totalPieces) * 8;
    }
  }

  const raw = lightScore - darkScore;
  return perspective === 'light' ? raw : -raw;
}

function orderMoves(moves: Move[], preferredMove?: Move | null): Move[] {
  return [...moves].sort((a, b) => {
    if (preferredMove && a.notation === preferredMove.notation) return -1;
    if (preferredMove && b.notation === preferredMove.notation) return 1;
    if (b.captures.length !== a.captures.length) return b.captures.length - a.captures.length;
    if (a.promotes !== b.promotes) return a.promotes ? -1 : 1;
    // Prefer central destination
    const aCenter = Math.abs(3.5 - a.to.col) + Math.abs(3.5 - a.to.row);
    const bCenter = Math.abs(3.5 - b.to.col) + Math.abs(3.5 - b.to.row);
    return aCenter - bCenter;
  });
}

export function searchBestMove(
  board: Board,
  player: Player,
  variant: RuleVariant,
  options?: {
    maxDepth?: number;
    timeBudgetMs?: number;
    randomness?: number;
  }
): SearchResult {
  const maxDepth = options?.maxDepth ?? 6;
  const timeBudgetMs = options?.timeBudgetMs ?? 280;
  const randomness = options?.randomness ?? 0;

  const legal = getLegalMoves(board, player, variant);
  if (legal.length === 0) {
    return { bestMove: null, score: -50000, depthReached: 0, nodes: 0, moveScores: [] };
  }
  if (legal.length === 1 && randomness === 0) {
    // Still compute a quick 3-ply eval for coach accuracy
    const after = applyMove(board, legal[0]);
    const evalScore = -negamax(after, opponentOf(player), variant, 2, -INF, INF, Date.now() + 80, { count: 0 });
    return {
      bestMove: legal[0],
      score: evalScore,
      depthReached: 2,
      nodes: 1,
      moveScores: [{ move: legal[0], score: evalScore }],
    };
  }

  const startTime = Date.now();
  const deadline = startTime + timeBudgetMs;
  const counter = { count: 0 };
  const tt = new Map<string, { depth: number; score: number }>();

  let bestMoveOverall: Move = legal[0];
  let bestScoreOverall = 0;
  let lastCompletedScores: { move: Move; score: number }[] = [];
  let depthReached = 0;

  for (let depth = 1; depth <= maxDepth; depth++) {
    if (depth > 1 && Date.now() >= deadline) break;

    const ordered = orderMoves(legal, bestMoveOverall);
    const currentMoveScores: { move: Move; score: number }[] = [];
    let alpha = -INF;
    const beta = INF;
    let iterationBest = ordered[0];
    let iterationBestScore = -INF;
    let aborted = false;

    for (const move of ordered) {
      if (depth > 1 && Date.now() >= deadline) {
        aborted = true;
        break;
      }
      const nextBoard = applyMove(board, move);
      const isCapture = move.captures.length > 0;
      const ext = isCapture && depth < 4 ? 1 : 0;
      const score = -negamax(
        nextBoard,
        opponentOf(player),
        variant,
        depth - 1 + ext,
        -beta,
        -alpha,
        deadline,
        counter,
        tt
      );

      currentMoveScores.push({ move, score });
      if (score > iterationBestScore) {
        iterationBestScore = score;
        iterationBest = move;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    if (!aborted) {
      bestMoveOverall = iterationBest;
      bestScoreOverall = iterationBestScore;
      lastCompletedScores = currentMoveScores.sort((a, b) => b.score - a.score);
      depthReached = depth;
      // Forced win found
      if (bestScoreOverall > 40000) break;
    }
  }

  // Optional slight randomness for Beginner/Intermediate AI
  if (randomness > 0 && lastCompletedScores.length > 1) {
    const topScore = lastCompletedScores[0].score;
    const candidates = lastCompletedScores.filter((m) => topScore - m.score <= randomness);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (picked) {
      bestMoveOverall = picked.move;
      bestScoreOverall = picked.score;
    }
  }

  return {
    bestMove: bestMoveOverall,
    score: bestScoreOverall,
    depthReached,
    nodes: counter.count,
    moveScores: lastCompletedScores,
  };
}

function negamax(
  board: Board,
  player: Player,
  variant: RuleVariant,
  depth: number,
  alpha: number,
  beta: number,
  deadline: number,
  counter: { count: number },
  tt?: Map<string, { depth: number; score: number }>
): number {
  counter.count++;

  if ((counter.count & 255) === 0 && Date.now() >= deadline) {
    return evaluateBoard(board, player, variant);
  }

  const legal = getLegalMoves(board, player, variant);
  if (legal.length === 0) {
    return -50000 - depth * 10; // Prefer faster wins / slower losses
  }

  const hasCaptures = legal[0].captures.length > 0;

  // Quiescence: don't stop on a capture position
  if (depth <= 0) {
    if (hasCaptures && depth > -3) {
      depth = 1;
    } else {
      return evaluateBoard(board, player, variant);
    }
  }

  const sig = tt ? boardSignature(board, player) : '';
  if (tt) {
    const cached = tt.get(sig);
    if (cached && cached.depth >= depth) {
      return cached.score;
    }
  }

  const ordered = orderMoves(legal);
  let best = -INF;

  for (const move of ordered) {
    const next = applyMove(board, move);
    const score = -negamax(
      next,
      opponentOf(player),
      variant,
      depth - 1,
      -beta,
      -alpha,
      deadline,
      counter,
      tt
    );
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  if (tt && tt.size < 25000) {
    tt.set(sig, { depth, score: best });
  }

  return best;
}

export function getDifficultyParams(
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'master'
): { maxDepth: number; timeBudgetMs: number; randomness: number } {
  switch (difficulty) {
    case 'beginner':
      return { maxDepth: 2, timeBudgetMs: 60, randomness: 75 };
    case 'intermediate':
      return { maxDepth: 4, timeBudgetMs: 140, randomness: 25 };
    case 'advanced':
      return { maxDepth: 6, timeBudgetMs: 260, randomness: 0 };
    case 'master':
      return { maxDepth: 8, timeBudgetMs: 420, randomness: 0 };
  }
}
